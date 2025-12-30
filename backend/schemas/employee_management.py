"""
Employee Management System - Pydantic Schemas (Simplified 5-Table Structure)
Request/response validation models for all employee management endpoints
"""

from pydantic import BaseModel, Field, validator
from typing import Optional, List, Dict, Any
from datetime import datetime, date, timezone
from enum import Enum


# =====================================================
# ENUMS (matching database enums)
# =====================================================

class AdminRole(str, Enum):
    """Admin role options"""
    SUPER_ADMIN = "super_admin"
    ADMIN = "admin"
    MANAGER = "manager"
    SUPERVISOR = "supervisor"


class AdminStatus(str, Enum):
    """Admin status options"""
    ACTIVE = "active"
    INACTIVE = "inactive"
    SUSPENDED = "suspended"


class EmployeeStatus(str, Enum):
    """Employee status options"""
    ACTIVE = "active"
    INACTIVE = "inactive"
    ON_LEAVE = "on_leave"


class TaskStatus(str, Enum):
    """Task status options"""
    PENDING = "pending"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    CANCELLED = "cancelled"
    ON_HOLD = "on_hold"


class TaskPriority(str, Enum):
    """Task priority levels"""
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    URGENT = "urgent"


class AssignmentStatus(str, Enum):
    """Assignment status options"""
    ASSIGNED = "assigned"
    ACCEPTED = "accepted"
    WORKING = "working"
    COMPLETED = "completed"
    DECLINED = "declined"


class ActivityType(str, Enum):
    """Activity types"""
    TASK_CREATED = "task_created"
    TASK_UPDATED = "task_updated"
    TASK_COMPLETED = "task_completed"
    TASK_ASSIGNED = "task_assigned"
    STATUS_CHANGED = "status_changed"
    EMPLOYEE_ADDED = "employee_added"
    COMMENT_ADDED = "comment_added"
    DEADLINE_CHANGED = "deadline_changed"


# =====================================================
# ADMIN SCHEMAS
# =====================================================

class AdminCreate(BaseModel):
    """Schema for creating a new admin"""
    profile_id: str = Field(..., description="UUID of the user profile")
    admin_code: str = Field(..., min_length=1, max_length=50)
    full_name: str = Field(..., min_length=1, max_length=255)
    email: str = Field(..., max_length=255)
    role: AdminRole = AdminRole.ADMIN
    phone: Optional[str] = Field(None, max_length=50)
    notes: Optional[str] = None


class AdminUpdate(BaseModel):
    """Schema for updating admin details"""
    admin_code: Optional[str] = Field(None, min_length=1, max_length=50)
    full_name: Optional[str] = Field(None, min_length=1, max_length=255)
    email: Optional[str] = Field(None, max_length=255)
    role: Optional[AdminRole] = None
    can_manage_employees: Optional[bool] = None
    can_manage_tasks: Optional[bool] = None
    can_manage_admins: Optional[bool] = None
    status: Optional[AdminStatus] = None
    phone: Optional[str] = None
    notes: Optional[str] = None


class AdminResponse(BaseModel):
    """Schema for admin response"""
    id: str
    profile_id: str
    admin_code: str
    full_name: str
    email: str
    role: AdminRole
    can_manage_employees: bool
    can_manage_tasks: bool
    can_manage_admins: bool
    can_view_reports: bool
    can_delete_data: bool
    can_export_data: bool
    status: AdminStatus
    created_at: datetime
    phone: Optional[str] = None
    
    class Config:
        from_attributes = True


# =====================================================
# EMPLOYEE SCHEMAS
# =====================================================

class EmployeeCreate(BaseModel):
    """Schema for creating a new employee"""
    # employee_code will be auto-generated
    full_name: Optional[str] = Field(None, max_length=255)
    email: Optional[str] = Field(None, max_length=255)
    department: Optional[str] = Field(None, max_length=100)
    position: Optional[str] = Field(None, max_length=100)
    skills: Optional[List[str]] = None  # Array of skill names
    phone: Optional[str] = Field(None, max_length=50)
    status: EmployeeStatus = EmployeeStatus.ACTIVE
    # profile_id will be set automatically from authenticated user


class EmployeeUpdate(BaseModel):
    """Schema for updating employee details"""
    # employee_code cannot be updated (auto-generated)
    full_name: Optional[str] = Field(None, max_length=255)
    email: Optional[str] = Field(None, max_length=255)
    department: Optional[str] = Field(None, max_length=100)
    position: Optional[str] = Field(None, max_length=100)
    skills: Optional[List[str]] = None
    phone: Optional[str] = None
    status: Optional[EmployeeStatus] = None


class EmployeeResponse(BaseModel):
    """Schema for employee response"""
    id: str
    profile_id: str
    employee_code: str
    full_name: Optional[str] = None
    email: Optional[str] = None
    department: Optional[str] = None
    position: Optional[str] = None
    skills: Optional[List[str]] = None
    phone: Optional[str] = None
    status: EmployeeStatus
    joined_date: Optional[date] = None
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True


class EmployeeListResponse(BaseModel):
    """Schema for list of employees"""
    success: bool = True
    employees: List[EmployeeResponse]
    total: int


class EmployeeDetailResponse(BaseModel):
    """Schema for detailed employee information"""
    success: bool = True
    employee: EmployeeResponse
    active_tasks: int = 0
    completed_tasks: int = 0
    pending_tasks: int = 0
    overdue_tasks: int = 0


# =====================================================
# TASK SCHEMAS
# =====================================================

class TaskCreate(BaseModel):
    """Schema for creating a new task"""
    title: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    priority: TaskPriority = TaskPriority.MEDIUM
    status: TaskStatus = TaskStatus.PENDING
    start_date: Optional[date] = None
    deadline: Optional[datetime] = None
    is_urgent: bool = False
    is_recurring: bool = False
    requires_approval: bool = False
    estimated_hours: Optional[float] = None
    tags: Optional[List[str]] = None
    notes: Optional[str] = None
    
    @validator('deadline')
    def deadline_must_be_future(cls, v):
        if v:
            # Ensure both datetimes are timezone-aware for comparison
            now = datetime.now(timezone.utc)

            # If v is naive, assume it's in UTC
            if v.tzinfo is None:
                v = v.replace(tzinfo=timezone.utc)

            if v < now:
                raise ValueError('Deadline must be in the future')
        return v


class TaskUpdate(BaseModel):
    """Schema for updating task details"""
    title: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = None
    priority: Optional[TaskPriority] = None
    status: Optional[TaskStatus] = None
    start_date: Optional[date] = None
    deadline: Optional[datetime] = None
    is_urgent: Optional[bool] = None
    is_recurring: Optional[bool] = None
    requires_approval: Optional[bool] = None
    estimated_hours: Optional[float] = None
    actual_hours: Optional[float] = None
    progress_percentage: Optional[int] = None
    tags: Optional[List[str]] = None
    notes: Optional[str] = None


class TaskStatusUpdate(BaseModel):
    """Schema for updating task status"""
    status: TaskStatus
    notes: Optional[str] = None


class TaskAssignRequest(BaseModel):
    """Schema for assigning task to employees"""
    employee_ids: List[str] = Field(..., min_items=1)
    role: Optional[str] = None
    notes: Optional[str] = None


class TaskAssignmentResponse(BaseModel):
    """Schema for task assignment response"""
    task_id: str
    employee_id: str
    employee_code: Optional[str] = None
    employee_name: Optional[str] = None
    assigned_at: datetime
    role: Optional[str] = None
    employee_status: AssignmentStatus
    notes: Optional[str] = None


class TaskResponse(BaseModel):
    """Schema for task response"""
    id: str
    title: str
    description: Optional[str] = None
    priority: TaskPriority
    status: TaskStatus
    start_date: Optional[date] = None
    deadline: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    is_urgent: bool
    is_recurring: bool
    requires_approval: bool
    estimated_hours: Optional[float] = None
    actual_hours: Optional[float] = None
    progress_percentage: int
    created_by: str
    created_at: datetime
    updated_at: datetime
    notes: Optional[str] = None
    tags: Optional[List[str]] = None
    assignments: List[TaskAssignmentResponse] = []
    is_overdue: bool = False
    
    class Config:
        from_attributes = True


class TaskListResponse(BaseModel):
    """Schema for list of tasks"""
    success: bool = True
    tasks: List[TaskResponse]
    total: int


# =====================================================
# ACTIVITY LOG SCHEMAS
# =====================================================

class ActivityLogResponse(BaseModel):
    """Schema for activity log response"""
    id: str
    activity_type: ActivityType
    task_id: Optional[str] = None
    employee_id: Optional[str] = None
    performed_by: Optional[str] = None
    old_value: Optional[str] = None
    new_value: Optional[str] = None
    message: Optional[str] = None
    is_notification: bool
    is_read: bool
    created_at: datetime
    
    class Config:
        from_attributes = True


class NotificationResponse(BaseModel):
    """Schema for notification response"""
    id: str
    task_id: Optional[str] = None
    task_title: Optional[str] = None
    message: str
    is_read: bool
    created_at: datetime


class NotificationListResponse(BaseModel):
    """Schema for list of notifications"""
    success: bool = True
    notifications: List[NotificationResponse]
    unread_count: int
    total: int


class NotificationMarkReadRequest(BaseModel):
    """Schema for marking notifications as read"""
    notification_ids: List[str]


# =====================================================
# DASHBOARD & ANALYTICS SCHEMAS
# =====================================================

class DashboardOverviewResponse(BaseModel):
    """Schema for dashboard overview statistics"""
    success: bool = True
    total_employees: int = 0
    active_employees: int = 0
    inactive_employees: int = 0
    on_leave_employees: int = 0
    total_tasks: int = 0
    pending_tasks: int = 0
    in_progress_tasks: int = 0
    completed_tasks: int = 0
    cancelled_tasks: int = 0
    on_hold_tasks: int = 0
    overdue_tasks: int = 0
    urgent_tasks: int = 0
    high_priority_tasks: int = 0
    completion_rate: float = 0.0
    average_tasks_per_employee: float = 0.0


class EmployeeWorkloadItem(BaseModel):
    """Schema for individual employee workload"""
    employee_id: str
    employee_code: str
    employee_name: Optional[str] = None
    department: Optional[str] = None
    position: Optional[str] = None
    total_tasks: int = 0
    pending_tasks: int = 0
    in_progress_tasks: int = 0
    completed_tasks: int = 0
    overdue_tasks: int = 0
    total_hours_worked: float = 0.0


class EmployeeWorkloadResponse(BaseModel):
    """Schema for employee workload distribution"""
    success: bool = True
    workload: List[EmployeeWorkloadItem]


class TaskStatsItem(BaseModel):
    """Schema for task statistics by category"""
    category: str
    count: int
    percentage: float


class TaskStatsResponse(BaseModel):
    """Schema for task statistics"""
    success: bool = True
    by_status: List[TaskStatsItem]
    by_priority: List[TaskStatsItem]
    total_tasks: int


class OverdueTaskItem(BaseModel):
    """Schema for overdue task information"""
    task_id: str
    title: str
    priority: TaskPriority
    status: TaskStatus
    deadline: datetime
    days_overdue: int
    assigned_employees: List[str] = []


class OverdueTasksResponse(BaseModel):
    """Schema for overdue tasks list"""
    success: bool = True
    overdue_tasks: List[OverdueTaskItem]
    total: int


# =====================================================
# FILTER & SEARCH SCHEMAS
# =====================================================

class EmployeeFilter(BaseModel):
    """Schema for filtering employees"""
    department: Optional[str] = None
    status: Optional[EmployeeStatus] = None
    position: Optional[str] = None
    has_skill: Optional[str] = None
    search: Optional[str] = None  # Search in name, email, employee_code


class TaskFilter(BaseModel):
    """Schema for filtering tasks"""
    status: Optional[TaskStatus] = None
    priority: Optional[TaskPriority] = None
    assigned_to: Optional[str] = None  # Employee ID
    created_by: Optional[str] = None
    deadline_before: Optional[datetime] = None
    deadline_after: Optional[datetime] = None
    search: Optional[str] = None  # Search in title, description
    is_overdue: Optional[bool] = None
    has_tag: Optional[str] = None


# =====================================================
# COMMON RESPONSE SCHEMAS
# =====================================================

class SuccessResponse(BaseModel):
    """Generic success response"""
    success: bool = True
    message: str


class ErrorResponse(BaseModel):
    """Generic error response"""
    success: bool = False
    error: str
    details: Optional[Dict[str, Any]] = None


class PaginationParams(BaseModel):
    """Schema for pagination parameters"""
    page: int = Field(1, ge=1)
    page_size: int = Field(20, ge=1, le=100)
    
    @property
    def offset(self) -> int:
        return (self.page - 1) * self.page_size
    
    @property
    def limit(self) -> int:
        return self.page_size
