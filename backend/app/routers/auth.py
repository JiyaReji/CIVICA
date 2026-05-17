from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from sqlalchemy.orm import Session
from ..models import models, database
from .. import schemas
from ..core import auth_utils
from ..core.config import get_upload_dir
from datetime import timedelta, timezone, datetime
import logging
import uuid
import shutil

logger = logging.getLogger(__name__)
router = APIRouter(tags=["auth"])

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="api/auth/login")

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(database.get_db)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, auth_utils.SECRET_KEY, algorithms=[auth_utils.ALGORITHM])
        email: str = payload.get("sub")
        if email is None:
            raise credentials_exception
        token_data = schemas.TokenData(email=email)
    except JWTError:
        raise credentials_exception
    user = db.query(models.User).filter(models.User.email == token_data.email).first()
    if user is None:
        raise credentials_exception
    return user

@router.post("/signup")
def signup(user: schemas.UserCreate, db: Session = Depends(database.get_db)):
    try:
        # Check if user already exists
        db_user = db.query(models.User).filter(models.User.email == user.email).first()
        if db_user:
            raise HTTPException(status_code=400, detail="Email already registered")
        
        db_username = db.query(models.User).filter(models.User.username == user.username).first()
        if db_username:
            raise HTTPException(status_code=400, detail="Username already taken")

        # Create new user
        hashed_password = auth_utils.get_password_hash(user.password)
        new_user = models.User(
            username=user.username,
            email=user.email,
            full_name=user.full_name,
            hashed_password=hashed_password,
            phone_number=user.phone_number,
            city=user.city,
            id_proof_type=user.id_proof_type,
            id_proof_number=user.id_proof_number,
            is_2fa_enabled=user.is_2fa_enabled,
            privacy_anonymous=user.privacy_anonymous,
            privacy_show_name=user.privacy_show_name
        )
        db.add(new_user)
        db.commit()
        db.refresh(new_user)
        
        # Generate token and return like login
        access_token_expires = timedelta(minutes=auth_utils.ACCESS_TOKEN_EXPIRE_MINUTES)
        access_token = auth_utils.create_access_token(
            data={"sub": new_user.email}, expires_delta=access_token_expires
        )
        return {"access_token": access_token, "token_type": "bearer", "username": new_user.username}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Signup error: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Signup failed: {str(e)}")

@router.post("/login", response_model=schemas.Token)
def login(credentials: schemas.UserLogin, db: Session = Depends(database.get_db)):
    user = db.query(models.User).filter(models.User.email == credentials.email).first()
    if not user or not auth_utils.verify_password(credentials.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    access_token_expires = timedelta(minutes=auth_utils.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = auth_utils.create_access_token(
        data={"sub": user.email}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer", "username": user.username}

@router.get("/me", response_model=schemas.UserResponse)
def read_users_me(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(database.get_db)
):
    # Calculate counts
    issues_count = db.query(models.Issue).filter(models.Issue.reporter_id == current_user.id).count()
    resolved_count = db.query(models.Issue).filter(
        models.Issue.reporter_id == current_user.id,
        models.Issue.status == models.IssueStatus.RESOLVED
    ).count()
    
    # Attach to instance for Pydantic to pick up (from_attributes=True)
    current_user.issues_count = issues_count
    current_user.resolved_count = resolved_count
    
    # Ensure UTC awareness for serialization if field exists
    if hasattr(current_user, 'created_at') and current_user.created_at:
        if current_user.created_at.tzinfo is None:
            current_user.created_at = current_user.created_at.replace(tzinfo=timezone.utc)
    
    return current_user


@router.put("/me", response_model=schemas.UserResponse)
def update_profile(
    profile: schemas.UserUpdate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(database.get_db),
):
    """Update basic profile fields for the current user."""
    if profile.full_name is not None:
        current_user.full_name = profile.full_name
    if profile.phone_number is not None:
        current_user.phone_number = profile.phone_number
    if profile.city is not None:
        current_user.city = profile.city
    if profile.bio is not None:
        current_user.bio = profile.bio
    if profile.website is not None:
        current_user.website = profile.website
    if profile.privacy_anonymous is not None:
        current_user.privacy_anonymous = profile.privacy_anonymous
    if profile.privacy_show_name is not None:
        current_user.privacy_show_name = profile.privacy_show_name

    db.commit()
    db.refresh(current_user)
    
    # Recalculate counts for the response
    issues_count = db.query(models.Issue).filter(models.Issue.reporter_id == current_user.id).count()
    resolved_count = db.query(models.Issue).filter(
        models.Issue.reporter_id == current_user.id,
        models.Issue.status == models.IssueStatus.RESOLVED
    ).count()
    
    current_user.issues_count = issues_count
    current_user.resolved_count = resolved_count
    
    # Ensure UTC awareness for serialization if field exists
    if hasattr(current_user, 'created_at') and current_user.created_at:
        if current_user.created_at.tzinfo is None:
            current_user.created_at = current_user.created_at.replace(tzinfo=timezone.utc)
            
    return current_user


@router.post("/me/profile-picture", response_model=schemas.UserResponse)
async def upload_profile_picture(
    file: UploadFile = File(...),
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(database.get_db),
):
    """Upload or replace the current user's profile picture."""
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Only image files are allowed")

    upload_root = get_upload_dir()
    profile_dir = upload_root / "profile_pics"
    profile_dir.mkdir(parents=True, exist_ok=True)

    extension = (file.filename or "").split(".")[-1] if "." in (file.filename or "") else "png"
    filename = f"user_{current_user.id}_{uuid.uuid4().hex}.{extension}"
    file_path = profile_dir / filename

    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # Public URL served via /uploads mount
    web_path = f"/uploads/profile_pics/{filename}"
    current_user.profile_image_url = web_path

    db.commit()
    db.refresh(current_user)
    
    # Recalculate counts for the response
    issues_count = db.query(models.Issue).filter(models.Issue.reporter_id == current_user.id).count()
    resolved_count = db.query(models.Issue).filter(
        models.Issue.reporter_id == current_user.id,
        models.Issue.status == models.IssueStatus.RESOLVED
    ).count()
    
    current_user.issues_count = issues_count
    current_user.resolved_count = resolved_count
    
    # Ensure UTC awareness for serialization if field exists
    if hasattr(current_user, 'created_at') and current_user.created_at:
        if current_user.created_at.tzinfo is None:
            current_user.created_at = current_user.created_at.replace(tzinfo=timezone.utc)
            
    return current_user


@router.post("/me/cover-photo", response_model=schemas.UserResponse)
async def upload_cover_photo(
    file: UploadFile = File(...),
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(database.get_db),
):
    """Upload or replace the current user's cover photo."""
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Only image files are allowed")

    upload_root = get_upload_dir()
    cover_dir = upload_root / "cover_photos"
    cover_dir.mkdir(parents=True, exist_ok=True)

    extension = (file.filename or "").split(".")[-1] if "." in (file.filename or "") else "png"
    filename = f"user_cover_{current_user.id}_{uuid.uuid4().hex}.{extension}"
    file_path = cover_dir / filename

    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # Public URL served via /uploads mount
    web_path = f"/uploads/cover_photos/{filename}"
    current_user.cover_image_url = web_path

    db.commit()
    db.refresh(current_user)
    
    # Recalculate counts for the response
    issues_count = db.query(models.Issue).filter(models.Issue.reporter_id == current_user.id).count()
    resolved_count = db.query(models.Issue).filter(
        models.Issue.reporter_id == current_user.id,
        models.Issue.status == models.IssueStatus.RESOLVED
    ).count()
    
    current_user.issues_count = issues_count
    current_user.resolved_count = resolved_count
    
    # Ensure UTC awareness for serialization if field exists
    if hasattr(current_user, 'created_at') and current_user.created_at:
        if current_user.created_at.tzinfo is None:
            current_user.created_at = current_user.created_at.replace(tzinfo=timezone.utc)
            
    return current_user
