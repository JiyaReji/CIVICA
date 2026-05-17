from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from sqlalchemy.orm import Session
from ..models import models, database
from .. import schemas
from ..core import auth_utils
from ..core.status_transition import validate_status_transition, InvalidStateTransitionError
from datetime import timedelta, datetime
from typing import List

router = APIRouter(tags=["auth-authority"])
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="api/authority/login")

def get_current_authority(token: str = Depends(oauth2_scheme), db: Session = Depends(database.get_db)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, auth_utils.SECRET_KEY, algorithms=[auth_utils.ALGORITHM])
        email: str = payload.get("sub")
        role: str = payload.get("role")
        if email is None or role != "authority":
            raise credentials_exception
        token_data = schemas.TokenData(email=email, role=role)
    except JWTError:
        raise credentials_exception
    authority = db.query(models.Authority).filter(models.Authority.email == token_data.email).first()
    if authority is None:
        raise credentials_exception
    return authority

@router.post("/signup", response_model=schemas.AuthorityResponse)
def signup(authority: schemas.AuthorityCreate, db: Session = Depends(database.get_db)):
    # Check if authority already exists
    db_authority = db.query(models.Authority).filter(models.Authority.email == authority.email).first()
    if db_authority:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    db_username = db.query(models.Authority).filter(models.Authority.username == authority.username).first()
    if db_username:
        raise HTTPException(status_code=400, detail="Username already taken")

    # Create new authority
    hashed_password = auth_utils.get_password_hash(authority.password)
    new_authority = models.Authority(
        username=authority.username,
        email=authority.email,
        full_name=authority.full_name,
        department=authority.department,
        jurisdiction=authority.jurisdiction,
        badge_number=authority.badge_number,
        hashed_password=hashed_password
    )
    db.add(new_authority)
    db.commit()
    db.refresh(new_authority)
    return new_authority

@router.post("/login", response_model=schemas.Token)
def login(credentials: schemas.AuthorityLogin, db: Session = Depends(database.get_db)):
    authority = db.query(models.Authority).filter(models.Authority.email == credentials.email).first()
    if not authority or not auth_utils.verify_password(credentials.password, authority.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    access_token_expires = timedelta(minutes=auth_utils.ACCESS_TOKEN_EXPIRE_MINUTES)
    # Add role='authority' to token
    access_token = auth_utils.create_access_token(
        data={"sub": authority.email, "role": "authority"}, 
        expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer", "username": authority.username}

@router.put("/issues/{issue_id}/status")
def update_issue_status(
    issue_id: int,
    status_update: dict,
    db: Session = Depends(database.get_db)
):
    issue = db.query(models.Issue).filter(models.Issue.id == issue_id).first()
    if not issue:
        raise HTTPException(status_code=404, detail="Issue not found")
        
    new_status = status_update.get("status")
    if not new_status:
        raise HTTPException(status_code=400, detail="Missing 'status' in request body")
        
    try:
        validate_status_transition(issue.status, new_status)
    except InvalidStateTransitionError as e:
        raise HTTPException(status_code=400, detail=str(e))
        
    previous_status = str(issue.status)
    issue.status = status_transition.normalize_status(new_status)

    # Award stars when issue is first resolved
    star_awarded = False
    if issue.status == models.IssueStatus.RESOLVED and previous_status != models.IssueStatus.RESOLVED:
        if issue.reporter_id:
            reporter = db.query(models.User).filter(models.User.id == issue.reporter_id).first()
            if reporter is not None:
                reporter.stars = (reporter.stars or 0) + 1
                star_awarded = True

                # Coupon eligibility: every 10 stars
                if reporter.stars > 0 and reporter.stars % 10 == 0:
                    reporter.is_coupon_eligible = True

                print(f"[REWARD] Awarded star to '{reporter.username}' (id={reporter.id}). Total stars: {reporter.stars}")

                # Log to points ledger (no commit inside)
                try:
                    from ..services.points_ledger_service import add_points_ledger_entry
                    add_points_ledger_entry(
                        db=db,
                        user_id=reporter.id,
                        reason="issue_resolved_reward",
                        delta=1,
                        issue_id=issue.id
                    )
                except Exception as ledger_err:
                    print(f"[REWARD] Failed to log ledger entry: {ledger_err}")

    # Single atomic commit
    db.commit()
    db.refresh(issue)
    
    return {"status": "success", "issue_id": issue.id, "new_status": issue.status, "star_awarded": star_awarded}

@router.get("/dashboard", response_model=List[schemas.PostResponse])
def get_authority_dashboard(
    current_authority: models.Authority = Depends(get_current_authority),
    db: Session = Depends(database.get_db)
):
    """Get issues relevant to the authority's department."""
    department = current_authority.department or "General"
    
    dept_email_map = {
        "PWD": "pwd@gov.in",
        "Water Authority": "waterboard@gov.in",
        "Municipality": "sanitation@gov.in",
    }
    
    # General / superadmin sees ALL issues
    if department == "General":
        issues = db.query(models.Issue).order_by(models.Issue.created_at.desc()).all()
    else:
        # Specific department: match by their email, the department's generic email, or issue type
        auth_emails = [current_authority.email]
        dept_email = dept_email_map.get(department)
        if dept_email:
            auth_emails.append(dept_email)
        
        issues = db.query(models.Issue).filter(
            (models.Issue.authority_email.in_(auth_emails)) |
            (models.Issue.issue_type.ilike(f"%{department}%"))
        ).order_by(models.Issue.created_at.desc()).all()
    
    # Convert to PostResponse including engagement counts (standard feed logic)
    from .posts import get_feed
    # We can't easily call get_feed directly as it returns dicts, but we need PostResponse
    # So we'll manually enrich here or refactor posts.py later. For now, manual enrichment.
    results = []
    for issue in issues:
        likes = db.query(models.Reaction).filter(models.Reaction.issue_id == issue.id, models.Reaction.reaction_type == "Like").count()
        dislikes = db.query(models.Reaction).filter(models.Reaction.issue_id == issue.id, models.Reaction.reaction_type == "Dislike").count()
        
        # Build PostResponse compatible object
        issue_data = schemas.PostResponse.from_orm(issue)
        issue_data.likes_count = likes
        issue_data.dislikes_count = dislikes
        issue_data.comments_count = len(issue.comments)
        results.append(issue_data)
        
    return results

@router.get("/stats", response_model=schemas.AuthorityDashboardStats)
def get_authority_stats(
    current_authority: models.Authority = Depends(get_current_authority),
    db: Session = Depends(database.get_db)
):
    """Get statistics for the authority's department."""
    department = current_authority.department or "General"
    dept_email_map = {
        "PWD": "pwd@gov.in",
        "Water Authority": "waterboard@gov.in",
        "Municipality": "sanitation@gov.in"
    }
    auth_email = dept_email_map.get(department, "authority@gov.in")

    base_query = db.query(models.Issue).filter(models.Issue.authority_email == auth_email)
    
    total = base_query.count()
    pending = base_query.filter(models.Issue.status == models.IssueStatus.PENDING).count()
    resolved = base_query.filter(models.Issue.status == models.IssueStatus.RESOLVED).count()
    critical = base_query.filter(models.Issue.urgency_level == "Critical").count()
    
    rate = (resolved / total * 100) if total > 0 else 0.0
    
    return schemas.AuthorityDashboardStats(
        total_department_issues=total,
        pending_department_issues=pending,
        resolved_department_issues=resolved,
        critical_department_issues=critical,
        resolution_rate=round(rate, 1),
        department_name=department
    )
