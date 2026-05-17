from pydantic import BaseModel, EmailStr, field_validator
from typing import Optional, List
from datetime import datetime

class UserBase(BaseModel):
    username: str
    email: EmailStr
    full_name: Optional[str] = None

class UserCreate(UserBase):
    password: str
    phone_number: Optional[str] = None
    city: Optional[str] = None
    id_proof_type: Optional[str] = None
    id_proof_number: Optional[str] = None
    is_2fa_enabled: bool = False
    privacy_anonymous: bool = False
    privacy_show_name: bool = True

    @field_validator('id_proof_number', mode='before')
    @classmethod
    def validate_aadhaar(cls, v, info):
        id_proof_type = (info.data or {}).get('id_proof_type')
        if v and id_proof_type == 'aadhaar':
            if not str(v).isdigit() or len(str(v)) != 12:
                raise ValueError('Aadhaar number must be exactly 12 digits')
        return v

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(UserBase):
    id: int
    is_authority: bool
    phone_number: Optional[str] = None
    city: Optional[str] = None
    id_proof_type: Optional[str] = None
    id_proof_number: Optional[str] = None
    is_2fa_enabled: bool = False
    privacy_anonymous: bool = False
    privacy_show_name: bool = True
    profile_image_url: Optional[str] = None
    stars: int = 0
    is_coupon_eligible: bool = False
    issues_count: int = 0
    resolved_count: int = 0
    created_at: Optional[datetime] = None
    bio: Optional[str] = None
    website: Optional[str] = None
    cover_image_url: Optional[str] = None

    class Config:
        from_attributes = True


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    phone_number: Optional[str] = None
    city: Optional[str] = None
    bio: Optional[str] = None
    website: Optional[str] = None
    privacy_anonymous: Optional[bool] = None
    privacy_show_name: Optional[bool] = None

class Token(BaseModel):
    access_token: str
    token_type: str
    username: Optional[str] = None

class TokenData(BaseModel):
    email: Optional[str] = None
    role: Optional[str] = None # Added role for distinguishing User vs Authority

class AuthorityBase(BaseModel):
    username: str
    email: EmailStr
    full_name: Optional[str] = None
    department: Optional[str] = None
    jurisdiction: Optional[str] = None
    badge_number: Optional[str] = None

class AuthorityCreate(AuthorityBase):
    password: str

class AuthorityLogin(BaseModel):
    email: EmailStr
    password: str

class AuthorityResponse(AuthorityBase):
    id: int

    class Config:
        from_attributes = True

class AuthorityDashboardStats(BaseModel):
    total_department_issues: int
    pending_department_issues: int
    resolved_department_issues: int
    critical_department_issues: int
    resolution_rate: float
    department_name: str

# --- POSTS / ISSUES ---

class PostBase(BaseModel):
    title: str
    description: str
    issue_type: str = "General"
    location_manual: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    address: Optional[str] = None
    city: Optional[str] = None
    district: Optional[str] = None
    is_anonymous: bool = False
    # Media
    image_url: Optional[str] = None
    video_url: Optional[str] = None
    audio_url: Optional[str] = None

class PostCreate(PostBase):
    pass

class PostResponse(PostBase):
    id: int
    status: str
    created_at: datetime
    updated_at: Optional[datetime] = None
    
    # AI & Analysis
    confidence_score: float = 0.0
    urgency_level: Optional[str] = None
    sentiment_score: float = 0.0
    ai_category: Optional[str] = None # Mapped from issue_type or AI detection
    
    # User
    reporter: Optional[UserResponse] = None
    
    # Counts
    comments_count: Optional[int] = 0
    likes_count: Optional[int] = 0
    dislikes_count: Optional[int] = 0
    
    # New fields
    language_detected: Optional[str] = None
    original_transcription: Optional[str] = None
    ai_detection_passed: bool = True
    blockchain_hash: Optional[str] = None

    class Config:
        from_attributes = True

# --- COMMENTS ---

class CommentBase(BaseModel):
    text: str

class CommentCreate(CommentBase):
    pass

class CommentResponse(CommentBase):
    id: int
    created_at: datetime
    sentiment: Optional[str] = None
    suggests_resolution: bool = False
    author: Optional[UserResponse] = None
    
    class Config:
        from_attributes = True

# --- ANALYTICS ---

class AnalyticsResponse(BaseModel):
    total_issues: int
    resolved_issues: int
    pending_issues: int
    avg_resolution_time_hours: float
    critical_issues: int

class HeatmapPoint(BaseModel):
    lat: float
    lng: float
    weight: float # urgency or density

# --- REACTIONS & VOTES ---

class VoteCreate(BaseModel):
    choice: str # Resolved, Under Construction, Not Resolved

class ReactionCreate(BaseModel):
    reaction_type: str # Like, Dislike
