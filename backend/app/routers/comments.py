from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from ..models import models, database
from ..services import integration_service
from ..services.points_ledger_service import add_points_ledger_entry
from datetime import datetime

router = APIRouter(tags=["comments"])

@router.post("/{issue_id}")
async def add_comment(
    issue_id: int, 
    text: str, 
    username: str, 
    db: Session = Depends(database.get_db)
):
    # 1. Verify Issue
    issue = db.query(models.Issue).filter(models.Issue.id == issue_id).first()
    if not issue:
        raise HTTPException(status_code=404, detail="Issue not found")

    # 2. Get User
    user = db.query(models.User).filter(models.User.username == username).first()
    if not user:
        user = models.User(username=username, email=f"{username}@example.com")
        db.add(user)
        db.commit()
    
    # 3. Add Comment
    new_comment = models.Comment(
        text=text,
        issue_id=issue_id,
        author_id=user.id
    )
    db.add(new_comment)
    db.commit()
    
    # Award points for commenting
    try:
        add_points_ledger_entry(
            db=db,
            user_id=user.id,
            reason="comment_added",
            delta=5,
            issue_id=issue_id
        )
    except Exception as pts_err:
        pass
    
    # 4. Analyze Resolution Status
    # Get all comments for this issue to see consensus
    all_comments = db.query(models.Comment).filter(models.Comment.issue_id == issue_id).all()
    comment_texts = [c.text for c in all_comments]
    
    new_status_label = integration_service.analyze_comments_resolution(comment_texts)
    
    # Map label to Enum
    status_map = {
        "Resolved": models.IssueStatus.RESOLVED,
        "Under Development": models.IssueStatus.IN_PROGRESS,
        "Not Resolved": models.IssueStatus.UNRESOLVED
    }
    
    derived_status = status_map.get(new_status_label, models.IssueStatus.UNRESOLVED)
    
    # Update Issue Status if changed
    if issue.status != derived_status:
        issue.status = derived_status
        db.commit()
        
    return {
        "status": "success", 
        "comment_id": new_comment.id,
        "new_issue_status": derived_status
    }

@router.get("/{issue_id}")
def get_comments(issue_id: int, db: Session = Depends(database.get_db)):
    comments = db.query(models.Comment).filter(models.Comment.issue_id == issue_id).all()
    result = []
    for c in comments:
        result.append({
            "id": c.id,
            "text": c.text,
            "author": c.author.username if c.author else "Anonymous",
            "created_at": c.created_at
        })
    return result
