"""
Employee Management System - SQLAlchemy Models (Simplified 5-Table Structure)
Contains models for admins, employees, tasks, assignments, and activity log
"""

from sqlalchemy import Column, String, Integer, Boolean, DateTime, Text, ForeignKey, Enum as SQLEnum, DECIMAL, ARRAY, Date
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
import uuid
import enum

Base = declarative_base()


# =====================================================
# ENUMS
# =====================================================

class AdminRole(str, enum.Enum):
    """Admin role options"""
    SUPER_ADMIN = "super_admin"
    ADMIN = "admin"
    MANAGER = "manager"
    SUPERVISOR = "supervisor"


class AdminStatus(str, enum.Enum):
    """Admin status options"""
    ACTIVE = "active"
    INACTIVE = "inactive"
    SUSPENDED = "suspended"


class EmployeeStatus(str, enum.Enum):
    """Employee status options"""
    ACTIVE = "active"
    INACTIVE = "inactive"
    ON_LEAVE = "on_leave"


class TaskStatus(str, enum.Enum):
    """Task status options"""
    PENDING = "pending"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    CANCELLED = "cancelled"
    ON_HOLD = "on_hold"


class TaskPriority(str, enum.Enum):
    """Task priority levels"""
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    URGENT = "urgent"


class AssignmentStatus(str, enum.Enum):
    """Assignment status options"""
    ASSIGNED = "assigned"
    ACCEPTED = "accepted"
    WORKING = "working"
    COMPLETED = "completed"
    DECLINED = "declined"


class ActivityType(str, enum.Enum):
    """Activity/notification types"""
    TASK_CREATED = "task_created"
    TASK_UPDATED = "task_updated"
    TASK_COMPLETED = "task_completed"
    TASK_ASSIGNED = "task_assigned"
    STATUS_CHANGED = "status_changed"
    EMPLOYEE_ADDED = "employee_added"
    COMMENT_ADDED = "comment_added"
    DEADLINE_CHANGED = "deadline_changed"


# =====================================================
# MODELS
# =====================================================

class Admin(Base):
    """Admin model with role-based permissions"""
    __tablename__ = "admins"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    profile_id = Column(UUID(as_uuid=True), nullable=False, unique=True, index=True)
    admin_code = Column(String(50), unique=True, nullable=False, index=True)
    full_name = Column(String(255), nullable=False)
    email = Column(String(255), nullable=False)
    
    role = Column(
        SQLEnum(AdminRole, name="admin_role_enum"),
        nullable=False,
        default=AdminRole.ADMIN
    )
    
    # Permissions
    can_manage_employees = Column(Boolean, default=True)
    can_manage_tasks = Column(Boolean, default=True)
    can_manage_admins = Column(Boolean, default=False)
    can_view_reports = Column(Boolean, default=True)
    can_delete_data = Column(Boolean, default=False)
    can_export_data = Column(Boolean, default=True)
    
    department_access = Column(ARRAY(Text), nullable=True)
    
    status = Column(
        SQLEnum(AdminStatus, name="admin_status_enum"),
        nullable=False,
        default=AdminStatus.ACTIVE,
        index=True
    )
    
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
    last_login_at = Column(DateTime, nullable=True)
    
    phone = Column(String(50), nullable=True)
    notes = Column(Text, nullable=True)
    
    def __repr__(self):
        return f"<Admin {self.admin_code} - {self.role}>"


class Employee(Base):
    """Employee model with skills stored as array"""
    __tablename__ = "employees"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    profile_id = Column(UUID(as_uuid=True), nullable=False, unique=True, index=True)
    employee_code = Column(String(50), unique=True, nullable=False, index=True)
    full_name = Column(String(255), nullable=True)
    email = Column(String(255), nullable=True)
    department = Column(String(100), nullable=True, index=True)
    position = Column(String(100), nullable=True)
    skills = Column(ARRAY(Text), nullable=True)  # Array of skill names
    phone = Column(String(50), nullable=True)
    
    status = Column(
        SQLEnum(EmployeeStatus, name="employee_status_enum"),
        nullable=False,
        default=EmployeeStatus.ACTIVE,
        index=True
    )
    
    joined_date = Column(Date, default=datetime.utcnow, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
    
    # Relationships
    task_assignments = relationship("TaskAssignment", back_populates="employee", cascade="all, delete-orphan")
    notifications = relationship("ActivityLog", back_populates="employee", foreign_keys="ActivityLog.employee_id")
    
    def __repr__(self):
        return f"<Employee {self.employee_code} - {self.position}>"


class Task(Base):
    """Task model with all details and flags"""
    __tablename__ = "tasks"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    
    status = Column(
        SQLEnum(TaskStatus, name="task_status_enum"),
        nullable=False,
        default=TaskStatus.PENDING,
        index=True
    )
    priority = Column(
        SQLEnum(TaskPriority, name="task_priority_enum"),
        nullable=False,
        default=TaskPriority.MEDIUM,
        index=True
    )
    
    start_date = Column(Date, nullable=True)
    deadline = Column(DateTime, nullable=True, index=True)
    completed_at = Column(DateTime, nullable=True)
    
    # Flags
    is_urgent = Column(Boolean, default=False)
    is_recurring = Column(Boolean, default=False)
    requires_approval = Column(Boolean, default=False)
    
    # Tracking
    estimated_hours = Column(DECIMAL(10, 2), nullable=True)
    actual_hours = Column(DECIMAL(10, 2), nullable=True)
    progress_percentage = Column(Integer, default=0)
    
    created_by = Column(UUID(as_uuid=True), nullable=False, index=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
    
    notes = Column(Text, nullable=True)
    tags = Column(ARRAY(Text), nullable=True)
    
    # Relationships
    assignments = relationship("TaskAssignment", back_populates="task", cascade="all, delete-orphan")
    activity_logs = relationship("ActivityLog", back_populates="task", foreign_keys="ActivityLog.task_id")
    
    def __repr__(self):
        return f"<Task {self.title} ({self.status})>"


class TaskAssignment(Base):
    """Task-Employee assignment with tracking"""
    __tablename__ = "task_assignments"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    task_id = Column(UUID(as_uuid=True), ForeignKey("tasks.id", ondelete="CASCADE"), nullable=False, index=True)
    employee_id = Column(UUID(as_uuid=True), ForeignKey("employees.id", ondelete="CASCADE"), nullable=False, index=True)
    
    assigned_at = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)
    assigned_by = Column(UUID(as_uuid=True), nullable=True)
    role = Column(String(50), nullable=True)
    
    employee_status = Column(
        SQLEnum(AssignmentStatus, name="assignment_status_enum"),
        nullable=False,
        default=AssignmentStatus.ASSIGNED,
        index=True
    )
    
    started_at = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)
    
    time_spent_hours = Column(DECIMAL(10, 2), default=0)
    last_activity_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    
    assignment_notes = Column(Text, nullable=True)
    completion_notes = Column(Text, nullable=True)
    
    # Relationships
    task = relationship("Task", back_populates="assignments")
    employee = relationship("Employee", back_populates="task_assignments")
    
    def __repr__(self):
        return f"<TaskAssignment task={self.task_id} employee={self.employee_id}>"


class ActivityLog(Base):
    """Activity log for history and notifications"""
    __tablename__ = "activity_log"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    
    activity_type = Column(
        SQLEnum(ActivityType, name="activity_type_enum"),
        nullable=False
    )
    
    task_id = Column(UUID(as_uuid=True), ForeignKey("tasks.id", ondelete="CASCADE"), nullable=True, index=True)
    employee_id = Column(UUID(as_uuid=True), ForeignKey("employees.id", ondelete="CASCADE"), nullable=True, index=True)
    performed_by = Column(UUID(as_uuid=True), nullable=True)
    
    old_value = Column(Text, nullable=True)
    new_value = Column(Text, nullable=True)
    message = Column(Text, nullable=True)
    
    is_notification = Column(Boolean, default=True, index=True)
    is_read = Column(Boolean, default=False, index=True)
    
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)
    
    # Relationships
    task = relationship("Task", back_populates="activity_logs", foreign_keys=[task_id])
    employee = relationship("Employee", back_populates="notifications", foreign_keys=[employee_id])
    
    def __repr__(self):
        return f"<ActivityLog {self.activity_type} at {self.created_at}>"


# =====================================================
# HELPER FUNCTIONS
# =====================================================

def get_active_employees_count(session):
    """Get count of active employees"""
    return session.query(Employee).filter(Employee.status == EmployeeStatus.ACTIVE).count()


def get_pending_tasks_count(session):
    """Get count of pending tasks"""
    return session.query(Task).filter(Task.status == TaskStatus.PENDING).count()


def get_employee_workload(session, employee_id: uuid.UUID):
    """Get task counts for a specific employee"""
    return session.query(Task).join(TaskAssignment).filter(
        TaskAssignment.employee_id == employee_id
    ).all()


def is_task_overdue(task):
    """Check if a task is overdue"""
    if not task.deadline or task.status in [TaskStatus.COMPLETED, TaskStatus.CANCELLED]:
        return False
    return task.deadline < datetime.now(timezone.utc)
