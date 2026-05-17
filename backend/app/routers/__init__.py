"""
API Routers for Civica Platform
"""
from . import auth
from . import auth_authority
from . import posts
from . import comments
from . import analytics
from . import maps
from . import video

__all__ = [
    "auth",
    "auth_authority",
    "posts",
    "comments",
    "analytics",
    "maps",
    "video"
]
