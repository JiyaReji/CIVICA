from sqlalchemy import Column, Integer, String, Float, DateTime, Boolean, ForeignKey, Text, Enum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from .database import Base
import enum

class IssueStatus(str, enum.Enum):
    PENDING = "Pending"
    IN_PROGRESS = "In Progress"
    RESOLVED = "Resolved"
    UNRESOLVED = "Unresolved"

class ReactionType(str, enum.Enum):
    LIKE = "Like"
    DISLIKE = "Dislike"

class PollChoice(str, enum.Enum):
    RESOLVED = "Resolved"
    UNDER_CONSTRUCTION = "Under Construction"
    NOT_RESOLVED = "Not Resolved"

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True)
    email = Column(String, unique=True, index=True)
    full_name = Column(String, nullable=True)
    hashed_password = Column(String)
    is_authority = Column(Boolean, default=False)
    
    # Extended Profile Fields (Figma UI Support)
    phone_number = Column(String, nullable=True)
    city = Column(String, nullable=True)
    id_proof_type = Column(String, nullable=True) # aadhaar, pan, license, passport
    id_proof_number = Column(String, nullable=True)
    bio = Column(Text, nullable=True)
    website = Column(String, nullable=True)
    
    # Privacy & Security
    is_2fa_enabled = Column(Boolean, default=False)
    privacy_anonymous = Column(Boolean, default=False)
    privacy_show_name = Column(Boolean, default=True)
    
    # Profile
    profile_image_url = Column(String, nullable=True)
    cover_image_url = Column(String, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Rewards
    stars = Column(Integer, default=0)
    is_coupon_eligible = Column(Boolean, default=False)
    
    issues = relationship("Issue", back_populates="reporter")
    comments = relationship("Comment", back_populates="author")
    reactions = relationship("Reaction", back_populates="user")
    poll_votes = relationship("PollVote", back_populates="user")

class Issue(Base):
    __tablename__ = "issues"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, index=True)
    description = Column(Text)
    issue_type = Column(String)  # Pothole, Water, etc.
    
    # Media
    image_url = Column(String, nullable=True)
    audio_url = Column(String, nullable=True)
    video_url = Column(String, nullable=True)  # NEW: Video support
    
    # Location
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    address = Column(String, nullable=True)
    city = Column(String, nullable=True)
    district = Column(String, nullable=True)
    
    # Status & AI
    status = Column(String, default=IssueStatus.PENDING)
    confidence_score = Column(Float, default=0.0)
    urgency_level = Column(String, nullable=True)
    sentiment_score = Column(Float, default=0.0)
    
    # NEW: Language & Transcription
    language_detected = Column(String, nullable=True)  # en, hi, ml
    transcription_confidence = Column(Float, nullable=True)
    original_transcription = Column(Text, nullable=True)  # Original language text
    
    # NEW: AI Image Detection
    ai_detection_passed = Column(Boolean, default=True)
    ai_detection_score = Column(Float, nullable=True)
    ai_detection_method = Column(String, nullable=True)
    
    # Authority
    complaint_text = Column(Text, nullable=True)
    authority_email = Column(String, nullable=True)
    email_sent_at = Column(DateTime, nullable=True)
    
    # Blockchain
    blockchain_hash = Column(String, nullable=True)
    
    # Per-post Anonymity
    is_anonymous = Column(Boolean, default=False)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    reporter_id = Column(Integer, ForeignKey("users.id"))
    reporter = relationship("User", back_populates="issues")
    
    comments = relationship("Comment", back_populates="issue")
    reactions = relationship("Reaction", back_populates="issue")
    poll_votes = relationship("PollVote", back_populates="issue")
    video_analysis = relationship("VideoAnalysis", back_populates="issue", uselist=False)


class Comment(Base):
    __tablename__ = "comments"

    id = Column(Integer, primary_key=True, index=True)
    text = Column(Text)
    sentiment = Column(String, nullable=True) # Positive/Negative from AI
    
    # Resolution Intelligence
    suggests_resolution = Column(Boolean, default=False)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    issue_id = Column(Integer, ForeignKey("issues.id"))
    issue = relationship("Issue", back_populates="comments")
    
    author_id = Column(Integer, ForeignKey("users.id"))
    author = relationship("User", back_populates="comments")

class Reaction(Base):
    __tablename__ = "reactions"

    id = Column(Integer, primary_key=True, index=True)
    reaction_type = Column(String) # LIKE, DISLIKE
    
    user_id = Column(Integer, ForeignKey("users.id"))
    issue_id = Column(Integer, ForeignKey("issues.id"))
    
    user = relationship("User", back_populates="reactions")
    issue = relationship("Issue", back_populates="reactions")

class PollVote(Base):
    __tablename__ = "poll_votes"

    id = Column(Integer, primary_key=True, index=True)
    choice = Column(String) # Resolved, Under Construction, Not Resolved
    
    user_id = Column(Integer, ForeignKey("users.id"))
    issue_id = Column(Integer, ForeignKey("issues.id"))
    
    user = relationship("User", back_populates="poll_votes")
    issue = relationship("Issue", back_populates="poll_votes")

class Authority(Base):
    __tablename__ = "authorities"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True)
    email = Column(String, unique=True, index=True)
    hashed_password = Column(String)
    
    # Authority specific fields
    full_name = Column(String, nullable=True)
    department = Column(String, nullable=True) # e.g. PWD, Health, Police
    jurisdiction = Column(String, nullable=True) # e.g. Zone 1, Ward 10
    badge_number = Column(String, nullable=True)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class AIDetectionLog(Base):
    """Log all AI image detection attempts"""
    __tablename__ = "ai_detection_logs"
    
    id = Column(Integer, primary_key=True, index=True)
    image_path = Column(String, nullable=False)
    detection_result = Column(Boolean, nullable=False)  # True = AI detected, False = authentic
    detection_reason = Column(Text, nullable=True)
    detection_method = Column(String, nullable=True)  # metadata, variance, caption, model
    confidence_score = Column(Float, nullable=True)
    
    # User tracking
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    ip_address = Column(String, nullable=True)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class VideoAnalysis(Base):
    """Store video processing results"""
    __tablename__ = "video_analysis"
    
    id = Column(Integer, primary_key=True, index=True)
    issue_id = Column(Integer, ForeignKey("issues.id"), nullable=False, unique=True)
    video_path = Column(String, nullable=False)
    
    # Processing details
    frames_extracted = Column(Integer, default=0)
    detected_objects = Column(Text, nullable=True)  # JSON string
    analysis_summary = Column(Text, nullable=True)
    processing_time_seconds = Column(Float, nullable=True)
    
    # Detection results
    primary_issue_type = Column(String, nullable=True)
    confidence_score = Column(Float, nullable=True)
    severity_level = Column(String, nullable=True)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    issue = relationship("Issue", back_populates="video_analysis")


class RejectedMediaLog(Base):
    """Audit log for rejected (fake/malicious) media. Manual review fallback reference."""
    __tablename__ = "rejected_media_logs"

    id = Column(Integer, primary_key=True, index=True)
    media_path = Column(String, nullable=False)
    media_type = Column(String, nullable=True)  # image, video, audio
    rejection_reason = Column(Text, nullable=False)
    confidence_score = Column(Float, nullable=True)
    detection_method = Column(String, nullable=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class UrgencyAuditLog(Base):
    """Audit log for urgency score components (transparency and debugging)."""
    __tablename__ = "urgency_audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    issue_id = Column(Integer, ForeignKey("issues.id"), nullable=False)
    urgency_level = Column(String, nullable=False)  # CRITICAL, HIGH, NORMAL, LOW
    components_json = Column(Text, nullable=True)  # JSON: severity, sentiment, keywords, time_sensitivity, etc.
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class IdempotencyKey(Base):
    """Store idempotency keys for POST /create to return original response on retry."""
    __tablename__ = "idempotency_keys"

    id = Column(Integer, primary_key=True, index=True)
    key = Column(String(256), unique=True, nullable=False, index=True)
    issue_id = Column(Integer, ForeignKey("issues.id"), nullable=True)
    response_body = Column(Text, nullable=False)  # JSON of original response
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class PointsLedger(Base):
    """Audit ledger for points: every delta (award/deduction) with reason and issue_id."""
    __tablename__ = "points_ledger"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    reason = Column(String(128), nullable=False)  # complaint_submitted, reaction, vote, etc.
    issue_id = Column(Integer, ForeignKey("issues.id"), nullable=True, index=True)
    delta = Column(Integer, nullable=False)  # +10, -5, etc.
    created_at = Column(DateTime(timezone=True), server_default=func.now())

