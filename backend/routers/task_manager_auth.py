"""
Task Manager Authentication Router
Separate authentication system for task manager access
"""

from fastapi import APIRouter, HTTPException, Depends, status
from pydantic import BaseModel, Field
from typing import Optional
import hashlib
import os
import logging
from supabase import create_client, Client

from auth import get_current_user, User

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/task-manager-auth", tags=["task-manager-auth"])

# Initialize Supabase client
supabase_url = os.getenv("SUPABASE_URL")
supabase_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY") or os.getenv("SUPABASE_ANON_KEY")
supabase: Client = create_client(supabase_url, supabase_key)


# =====================================================
# SCHEMAS
# =====================================================

class TaskAdminRegister(BaseModel):
    """Schema for task admin registration"""
    username: str = Field(..., min_length=8, max_length=8, pattern="^[a-zA-Z0-9]{8}$")
    password: str = Field(..., min_length=4, max_length=4, pattern="^\d{4}$")
    full_name: str = Field(..., min_length=1, max_length=255)


class TaskAdminLogin(BaseModel):
    """Schema for task admin login"""
    username: str = Field(..., min_length=8, max_length=8)
    password: str = Field(..., min_length=4, max_length=4)


class TaskAdminResponse(BaseModel):
    """Schema for task admin response"""
    success: bool = True
    admin_id: str
    username: str
    full_name: str
    message: str


class CanCreateResponse(BaseModel):
    """Schema for checking if user can create more admins"""
    can_create: bool
    current_count: int
    max_allowed: int = 2


# =====================================================
# HELPER FUNCTIONS
# =====================================================

def hash_password(password: str) -> str:
    """Hash password using SHA256"""
    return hashlib.sha256(password.encode()).hexdigest()


def verify_password(password: str, password_hash: str) -> bool:
    """Verify password against hash"""
    return hash_password(password) == password_hash


# =====================================================
# ENDPOINTS
# =====================================================

@router.post("/register", response_model=TaskAdminResponse, status_code=status.HTTP_201_CREATED)
async def register_task_admin(
    admin_data: TaskAdminRegister,
    user: User = Depends(get_current_user)
):
    """
    Register a new task manager admin
    - Maximum 2 admins per user profile
    - Username must be exactly 8 characters (alphanumeric)
    - Password must be exactly 4 digits
    """
    try:
        # Check if user can create more task admins
        existing_admins = supabase.table("task_admins").select("id").eq(
            "user_profile_id", user.id
        ).eq("is_active", True).execute()
        
        if len(existing_admins.data) >= 2:
            raise HTTPException(
                status_code=400,
                detail="Maximum limit reached. You can only create 2 task manager admins."
            )
        
        # Check if username already exists
        username_check = supabase.table("task_admins").select("id").eq(
            "username", admin_data.username
        ).execute()
        
        if username_check.data:
            raise HTTPException(
                status_code=400,
                detail="Username already exists. Please choose a different username."
            )
        
        # Hash the password
        password_hash = hash_password(admin_data.password)
        
        # Create task admin
        response = supabase.table("task_admins").insert({
            "user_profile_id": user.id,
            "username": admin_data.username,
            "password_hash": password_hash,
            "full_name": admin_data.full_name,
            "is_active": True
        }).execute()
        
        if not response.data:
            raise HTTPException(status_code=400, detail="Failed to create task admin")
        
        admin = response.data[0]
        
        return {
            "success": True,
            "admin_id": admin["id"],
            "username": admin["username"],
            "full_name": admin["full_name"],
            "message": "Task Manager Admin created successfully"
        }
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error creating task admin: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/login", response_model=TaskAdminResponse)
async def login_task_admin(
    credentials: TaskAdminLogin,
    user: User = Depends(get_current_user)
):
    """
    Login as task manager admin
    - Validates username and password
    - Updates last login timestamp
    """
    try:
        # Hash the provided password
        password_hash = hash_password(credentials.password)
        
        # Find admin with matching credentials
        response = supabase.table("task_admins").select("*").eq(
            "username", credentials.username
        ).eq("password_hash", password_hash).eq("is_active", True).execute()
        
        if not response.data:
            raise HTTPException(
                status_code=401,
                detail="Invalid username or password"
            )
        
        admin = response.data[0]
        
        # Verify admin belongs to current user
        if admin["user_profile_id"] != user.id:
            raise HTTPException(
                status_code=403,
                detail="This task admin belongs to another user"
            )
        
        # Update last login timestamp
        supabase.table("task_admins").update({
            "last_login_at": "now()"
        }).eq("id", admin["id"]).execute()
        
        return {
            "success": True,
            "admin_id": admin["id"],
            "username": admin["username"],
            "full_name": admin["full_name"],
            "message": "Login successful"
        }
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error during task admin login: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/can-create", response_model=CanCreateResponse)
async def can_create_task_admin(
    user: User = Depends(get_current_user)
):
    """
    Check if user can create more task admins
    Returns current count and whether more can be created
    """
    try:
        response = supabase.table("task_admins").select("id").eq(
            "user_profile_id", user.id
        ).eq("is_active", True).execute()
        
        current_count = len(response.data)
        
        return {
            "can_create": current_count < 2,
            "current_count": current_count,
            "max_allowed": 2
        }
    
    except Exception as e:
        logger.error(f"Error checking task admin limit: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/my-admins")
async def get_my_task_admins(
    user: User = Depends(get_current_user)
):
    """
    Get list of task admins created by current user
    """
    try:
        response = supabase.table("task_admins").select(
            "id, username, full_name, created_at, last_login_at, is_active"
        ).eq("user_profile_id", user.id).order("created_at", desc=True).execute()
        
        return {
            "success": True,
            "admins": response.data,
            "total": len(response.data)
        }
    
    except Exception as e:
        logger.error(f"Error fetching task admins: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/deactivate/{admin_id}")
async def deactivate_task_admin(
    admin_id: str,
    user: User = Depends(get_current_user)
):
    """
    Deactivate a task admin
    """
    try:
        # Verify admin belongs to current user
        admin_check = supabase.table("task_admins").select("user_profile_id").eq(
            "id", admin_id
        ).execute()
        
        if not admin_check.data:
            raise HTTPException(status_code=404, detail="Task admin not found")
        
        if admin_check.data[0]["user_profile_id"] != user.id:
            raise HTTPException(
                status_code=403,
                detail="You can only deactivate your own task admins"
            )
        
        # Deactivate
        supabase.table("task_admins").update({
            "is_active": False
        }).eq("id", admin_id).execute()
        
        return {
            "success": True,
            "message": "Task admin deactivated successfully"
        }
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deactivating task admin: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/validate")
async def validate_task_admin_session(
    admin_id: str,
    user: User = Depends(get_current_user)
):
    """
    Validate task admin session
    Used to check if task admin is still valid
    """
    try:
        response = supabase.table("task_admins").select("*").eq(
            "id", admin_id
        ).eq("is_active", True).execute()
        
        if not response.data:
            raise HTTPException(status_code=401, detail="Invalid task admin session")
        
        admin = response.data[0]
        
        if admin["user_profile_id"] != user.id:
            raise HTTPException(status_code=403, detail="Session belongs to another user")
        
        return {
            "success": True,
            "valid": True,
            "admin": {
                "id": admin["id"],
                "username": admin["username"],
                "full_name": admin["full_name"]
            }
        }
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error validating task admin session: {e}")
        raise HTTPException(status_code=500, detail=str(e))

