"""
Employee Management Router - Simplified 5-Table Structure
Provides admin-protected endpoints for managing employees, tasks, and assignments
"""

from fastapi import APIRouter, HTTPException, Depends, Query, status
from typing import Optional, List
from datetime import datetime, timedelta, timezone
import os
import logging
from supabase import create_client, Client

from auth import get_admin_user, get_current_user, User
from typing import List
from schemas.employee_management import (
    # Employee schemas
    EmployeeCreate, EmployeeUpdate, EmployeeResponse, EmployeeListResponse,
    EmployeeDetailResponse,
    # Task schemas
    TaskCreate, TaskUpdate, TaskResponse, TaskListResponse,
    TaskStatusUpdate, TaskAssignRequest, TaskAssignmentResponse,
    # Notification schemas
    NotificationResponse, NotificationListResponse, NotificationMarkReadRequest,
    # Dashboard schemas
    DashboardOverviewResponse, EmployeeWorkloadResponse, EmployeeWorkloadItem,
    TaskStatsResponse, TaskStatsItem, OverdueTasksResponse, OverdueTaskItem,
    # Admin schemas
    AdminCreate, AdminUpdate, AdminResponse,
    # Common schemas
    SuccessResponse, ErrorResponse,
    # Enums
    EmployeeStatus, TaskStatus, TaskPriority
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/employee-management", tags=["employee-management"])

# Initialize Supabase client
supabase_url = os.getenv("SUPABASE_URL")
supabase_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY") or os.getenv("SUPABASE_ANON_KEY")
supabase: Client = create_client(supabase_url, supabase_key)


# =====================================================
# ADMIN MANAGEMENT ENDPOINTS
# =====================================================

@router.post("/admins", response_model=AdminResponse, status_code=status.HTTP_201_CREATED)
async def create_admin(
    admin: AdminCreate,
    current_admin: User = Depends(get_admin_user)
):
    """Create a new admin (Super Admin only)"""
    try:
        response = supabase.table("admins").insert({
            "profile_id": admin.profile_id,
            "admin_code": admin.admin_code,
            "full_name": admin.full_name,
            "email": admin.email,
            "role": admin.role.value,
            "phone": admin.phone,
            "notes": admin.notes
        }).execute()
        
        if not response.data:
            raise HTTPException(status_code=400, detail="Failed to create admin")
        
        return response.data[0]
    except Exception as e:
        logger.error(f"Error creating admin: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/admins", response_model=List[AdminResponse])
async def list_admins(
    admin: User = Depends(get_admin_user)
):
    """List all admins (Admin only)"""
    try:
        response = supabase.table("admins").select("*").order("created_at", desc=True).execute()
        return response.data
    except Exception as e:
        logger.error(f"Error listing admins: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# =====================================================
# EMPLOYEE MANAGEMENT ENDPOINTS (Admin Only)
# =====================================================

@router.post("/employees", response_model=EmployeeResponse, status_code=status.HTTP_201_CREATED)
async def create_employee(
    employee: EmployeeCreate,
    user: User = Depends(get_current_user)
):
    """Create a new employee"""
    try:
        # Auto-generate employee code
        try:
            # Try to use the database function first
            code_response = supabase.rpc('generate_employee_code').execute()
            if code_response.data and isinstance(code_response.data, list) and len(code_response.data) > 0:
                employee_code = code_response.data[0]
                # Handle if it's a dict or direct value
                if isinstance(employee_code, dict):
                    employee_code = employee_code.get('generate_employee_code', employee_code)
            elif code_response.data:
                employee_code = code_response.data
            else:
                raise Exception("No data returned from RPC")
        except Exception as rpc_error:
            print(f"RPC failed, using fallback: {rpc_error}")
            # Fallback: query existing codes and generate next one
            try:
                existing_codes = supabase.table("employees").select("employee_code").execute()
                max_num = 0
                if existing_codes.data:
                    for emp in existing_codes.data:
                        if emp.get('employee_code') and emp['employee_code'].startswith('EMP'):
                            try:
                                num = int(emp['employee_code'][3:])  # Remove 'EMP' prefix
                                max_num = max(max_num, num)
                            except ValueError:
                                continue
                employee_code = f"EMP{max_num + 1:03d}"
            except Exception as fallback_error:
                print(f"Fallback also failed: {fallback_error}")
                # Ultimate fallback
                import uuid
                employee_code = f"EMP{str(uuid.uuid4())[:8].upper()}"

        response = supabase.table("employees").insert({
            "profile_id": user.id,  # Use authenticated user's profile_id
            "employee_code": employee_code,  # Auto-generated
            "full_name": employee.full_name,
            "email": employee.email,
            "department": employee.department,
            "position": employee.position,
            "skills": employee.skills or [],
            "phone": employee.phone,
            "status": employee.status.value
        }).execute()
        
        if not response.data:
            raise HTTPException(status_code=400, detail="Failed to create employee")
        
        return response.data[0]
    except Exception as e:
        logger.error(f"Error creating employee: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/employees", response_model=EmployeeListResponse)
async def list_employees(
    department: Optional[str] = None,
    status: Optional[EmployeeStatus] = None,
    position: Optional[str] = None,
    has_skill: Optional[str] = None,
    search: Optional[str] = None,
    admin: User = Depends(get_admin_user)
):
    """List all employees with optional filtering (Admin only)"""
    try:
        query = supabase.table("employees").select("*")
        
        if department:
            query = query.eq("department", department)
        
        if status:
            query = query.eq("status", status.value)
        
        if position:
            query = query.eq("position", position)
        
        if search:
            query = query.or_(f"employee_code.ilike.%{search}%,full_name.ilike.%{search}%,email.ilike.%{search}%")
        
        response = query.order("created_at", desc=True).execute()
        
        employees_data = response.data
        
        # Filter by skill if specified (since skills are stored as array)
        if has_skill:
            employees_data = [
                emp for emp in employees_data 
                if emp.get("skills") and has_skill in emp["skills"]
            ]
        
        return {
            "success": True,
            "employees": employees_data,
            "total": len(employees_data)
        }
    except Exception as e:
        logger.error(f"Error listing employees: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/employees/{employee_id}", response_model=EmployeeDetailResponse)
async def get_employee(
    employee_id: str,
    admin: User = Depends(get_admin_user)
):
    """Get employee details with task statistics (Admin only)"""
    try:
        # Get employee data
        emp_response = supabase.table("employees").select("*").eq("id", employee_id).execute()
        
        if not emp_response.data:
            raise HTTPException(status_code=404, detail="Employee not found")
        
        employee_data = emp_response.data[0]
        
        # Get task statistics
        tasks_response = supabase.table("task_assignments").select(
            "task_id, tasks(status, deadline)"
        ).eq("employee_id", employee_id).execute()
        
        tasks = tasks_response.data
        active_tasks = sum(1 for t in tasks if t["tasks"]["status"] in ["pending", "in_progress"])
        completed_tasks = sum(1 for t in tasks if t["tasks"]["status"] == "completed")
        pending_tasks = sum(1 for t in tasks if t["tasks"]["status"] == "pending")
        
        # Get overdue tasks
        now = datetime.now(timezone.utc)
        overdue_tasks = sum(
            1 for t in tasks
            if t["tasks"]["status"] not in ["completed", "cancelled"]
            and t["tasks"]["deadline"]
            and datetime.fromisoformat(t["tasks"]["deadline"].replace('Z', '+00:00')) < now
        )
        
        return {
            "success": True,
            "employee": employee_data,
            "active_tasks": active_tasks,
            "completed_tasks": completed_tasks,
            "pending_tasks": pending_tasks,
            "overdue_tasks": overdue_tasks
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting employee: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/employees/{employee_id}", response_model=EmployeeResponse)
async def update_employee(
    employee_id: str,
    employee: EmployeeUpdate,
    admin: User = Depends(get_admin_user)
):
    """Update employee details (Admin only)"""
    try:
        update_data = {}
        if employee.employee_code is not None:
            update_data["employee_code"] = employee.employee_code
        if employee.full_name is not None:
            update_data["full_name"] = employee.full_name
        if employee.email is not None:
            update_data["email"] = employee.email
        if employee.department is not None:
            update_data["department"] = employee.department
        if employee.position is not None:
            update_data["position"] = employee.position
        if employee.skills is not None:
            update_data["skills"] = employee.skills
        if employee.phone is not None:
            update_data["phone"] = employee.phone
        if employee.status is not None:
            update_data["status"] = employee.status.value
        
        if not update_data:
            raise HTTPException(status_code=400, detail="No fields to update")
        
        response = supabase.table("employees").update(update_data).eq("id", employee_id).execute()
        
        if not response.data:
            raise HTTPException(status_code=404, detail="Employee not found")
        
        return response.data[0]
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating employee: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/employees/{employee_id}", response_model=SuccessResponse)
async def deactivate_employee(
    employee_id: str,
    admin: User = Depends(get_admin_user)
):
    """Deactivate employee (soft delete) (Admin only)"""
    try:
        response = supabase.table("employees").update({
            "status": EmployeeStatus.INACTIVE.value
        }).eq("id", employee_id).execute()
        
        if not response.data:
            raise HTTPException(status_code=404, detail="Employee not found")
        
        return {"success": True, "message": "Employee deactivated successfully"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deactivating employee: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# =====================================================
# TASK MANAGEMENT ENDPOINTS (Admin Only)
# =====================================================

@router.post("/tasks", response_model=TaskResponse, status_code=status.HTTP_201_CREATED)
async def create_task(
    task: TaskCreate,
    admin: User = Depends(get_admin_user)
):
    """Create a new task (Admin only)"""
    try:
        task_data = {
            "title": task.title,
            "description": task.description,
            "priority": task.priority.value,
            "status": task.status.value,
            "is_urgent": task.is_urgent,
            "is_recurring": task.is_recurring,
            "requires_approval": task.requires_approval,
            "estimated_hours": task.estimated_hours,
            "tags": task.tags or [],
            "notes": task.notes,
            "created_by": admin.id
        }
        
        if task.start_date:
            task_data["start_date"] = task.start_date.isoformat()
        if task.deadline:
            task_data["deadline"] = task.deadline.isoformat()
        
        response = supabase.table("tasks").insert(task_data).execute()
        
        if not response.data:
            raise HTTPException(status_code=400, detail="Failed to create task")
        
        task_result = response.data[0]
        task_result["assignments"] = []
        task_result["is_overdue"] = False
        
        return task_result
    except Exception as e:
        logger.error(f"Error creating task: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/tasks", response_model=TaskListResponse)
async def list_tasks(
    status: Optional[TaskStatus] = None,
    priority: Optional[TaskPriority] = None,
    assigned_to: Optional[str] = None,
    is_overdue: Optional[bool] = None,
    has_tag: Optional[str] = None,
    search: Optional[str] = None,
    admin: User = Depends(get_admin_user)
):
    """List all tasks with optional filtering (Admin only)"""
    try:
        query = supabase.table("tasks").select(
            "*, task_assignments(employee_id, assigned_at, role, employee_status, employees(employee_code, full_name))"
        )
        
        if status:
            query = query.eq("status", status.value)
        
        if priority:
            query = query.eq("priority", priority.value)
        
        if search:
            query = query.or_(f"title.ilike.%{search}%,description.ilike.%{search}%")
        
        response = query.order("created_at", desc=True).execute()
        
        tasks_data = response.data
        
        # Filter by assigned employee
        if assigned_to:
            tasks_data = [
                task for task in tasks_data 
                if any(ta["employee_id"] == assigned_to for ta in task.get("task_assignments", []))
            ]
        
        # Filter by tag
        if has_tag:
            tasks_data = [
                task for task in tasks_data 
                if task.get("tags") and has_tag in task["tags"]
            ]
        
        # Compute is_overdue and format assignments
        now = datetime.now(timezone.utc)
        for task in tasks_data:
            # Compute is_overdue
            task["is_overdue"] = (
                task.get("deadline") is not None
                and datetime.fromisoformat(task["deadline"].replace('Z', '+00:00')) < now
                and task["status"] not in ["completed", "cancelled"]
            )
            
            # Format assignments
            assignments = []
            for ta in task.get("task_assignments", []):
                emp = ta.get("employees", {})
                assignments.append({
                    "task_id": task["id"],
                    "employee_id": ta["employee_id"],
                    "employee_code": emp.get("employee_code", ""),
                    "employee_name": emp.get("full_name", ""),
                    "assigned_at": ta["assigned_at"],
                    "role": ta.get("role"),
                    "employee_status": ta.get("employee_status", "assigned"),
                    "notes": None
                })
            task["assignments"] = assignments
            task.pop("task_assignments", None)
        
        # Filter overdue if requested
        if is_overdue is not None:
            tasks_data = [task for task in tasks_data if task["is_overdue"] == is_overdue]
        
        return {
            "success": True,
            "tasks": tasks_data,
            "total": len(tasks_data)
        }
    except Exception as e:
        logger.error(f"Error listing tasks: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/tasks/{task_id}", response_model=TaskResponse)
async def get_task(
    task_id: str,
    admin: User = Depends(get_admin_user)
):
    """Get task details (Admin only)"""
    try:
        response = supabase.table("tasks").select(
            "*, task_assignments(employee_id, assigned_at, role, employee_status, employees(employee_code, full_name))"
        ).eq("id", task_id).execute()
        
        if not response.data:
            raise HTTPException(status_code=404, detail="Task not found")
        
        task_data = response.data[0]
        
        # Compute is_overdue
        now = datetime.now(timezone.utc)
        task_data["is_overdue"] = (
            task_data.get("deadline") is not None
            and datetime.fromisoformat(task_data["deadline"].replace('Z', '+00:00')) < now
            and task_data["status"] not in ["completed", "cancelled"]
        )
        
        # Format assignments
        assignments = []
        for ta in task_data.get("task_assignments", []):
            emp = ta.get("employees", {})
            assignments.append({
                "task_id": task_data["id"],
                "employee_id": ta["employee_id"],
                "employee_code": emp.get("employee_code", ""),
                "employee_name": emp.get("full_name", ""),
                "assigned_at": ta["assigned_at"],
                "role": ta.get("role"),
                "employee_status": ta.get("employee_status", "assigned"),
                "notes": None
            })
        task_data["assignments"] = assignments
        task_data.pop("task_assignments", None)
        
        return task_data
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting task: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/tasks/{task_id}", response_model=TaskResponse)
async def update_task(
    task_id: str,
    task: TaskUpdate,
    admin: User = Depends(get_admin_user)
):
    """Update task details (Admin only)"""
    try:
        update_data = {}
        if task.title is not None:
            update_data["title"] = task.title
        if task.description is not None:
            update_data["description"] = task.description
        if task.priority is not None:
            update_data["priority"] = task.priority.value
        if task.status is not None:
            update_data["status"] = task.status.value
        if task.start_date is not None:
            update_data["start_date"] = task.start_date.isoformat()
        if task.deadline is not None:
            # Ensure deadline is timezone-aware before formatting
            if task.deadline.tzinfo is None:
                # If naive, assume UTC
                deadline_aware = task.deadline.replace(tzinfo=timezone.utc)
            else:
                deadline_aware = task.deadline
            update_data["deadline"] = deadline_aware.isoformat()
        if task.is_urgent is not None:
            update_data["is_urgent"] = task.is_urgent
        if task.is_recurring is not None:
            update_data["is_recurring"] = task.is_recurring
        if task.requires_approval is not None:
            update_data["requires_approval"] = task.requires_approval
        if task.estimated_hours is not None:
            update_data["estimated_hours"] = task.estimated_hours
        if task.actual_hours is not None:
            update_data["actual_hours"] = task.actual_hours
        if task.progress_percentage is not None:
            update_data["progress_percentage"] = task.progress_percentage
        if task.tags is not None:
            update_data["tags"] = task.tags
        if task.notes is not None:
            update_data["notes"] = task.notes
        
        if not update_data:
            raise HTTPException(status_code=400, detail="No fields to update")
        
        response = supabase.table("tasks").update(update_data).eq("id", task_id).execute()
        
        if not response.data:
            raise HTTPException(status_code=404, detail="Task not found")
        
        task_data = response.data[0]
        task_data["assignments"] = []
        task_data["is_overdue"] = False
        
        return task_data
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating task: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/tasks/{task_id}", response_model=SuccessResponse)
async def delete_task(
    task_id: str,
    admin: User = Depends(get_admin_user)
):
    """Delete task (Admin only)"""
    try:
        response = supabase.table("tasks").delete().eq("id", task_id).execute()
        
        if not response.data:
            raise HTTPException(status_code=404, detail="Task not found")
        
        return {"success": True, "message": "Task deleted successfully"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting task: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/tasks/{task_id}/assign", response_model=SuccessResponse)
async def assign_task(
    task_id: str,
    assignment: TaskAssignRequest,
    admin: User = Depends(get_admin_user)
):
    """Assign task to one or more employees (Admin only)"""
    try:
        # Check if task exists
        task_check = supabase.table("tasks").select("id, title").eq("id", task_id).execute()
        if not task_check.data:
            raise HTTPException(status_code=404, detail="Task not found")
        
        # Assign to each employee
        for employee_id in assignment.employee_ids:
            # Check if already assigned
            existing = supabase.table("task_assignments").select("*").eq(
                "task_id", task_id
            ).eq("employee_id", employee_id).execute()
            
            if not existing.data:
                supabase.table("task_assignments").insert({
                    "task_id": task_id,
                    "employee_id": employee_id,
                    "role": assignment.role,
                    "assignment_notes": assignment.notes,
                    "assigned_by": admin.id
                }).execute()
        
        return {
            "success": True,
            "message": f"Task assigned to {len(assignment.employee_ids)} employee(s) successfully"
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error assigning task: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/tasks/{task_id}/status", response_model=SuccessResponse)
async def update_task_status(
    task_id: str,
    status_update: TaskStatusUpdate,
    admin: User = Depends(get_admin_user)
):
    """Update task status (Admin only)"""
    try:
        update_data = {"status": status_update.status.value}
        if status_update.notes:
            update_data["notes"] = status_update.notes
        
        response = supabase.table("tasks").update(update_data).eq("id", task_id).execute()
        
        if not response.data:
            raise HTTPException(status_code=404, detail="Task not found")
        
        return {"success": True, "message": "Task status updated successfully"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating task status: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# =====================================================
# DASHBOARD & ANALYTICS ENDPOINTS (Admin Only)
# =====================================================

@router.get("/dashboard/overview", response_model=DashboardOverviewResponse)
async def get_dashboard_overview(
    user: User = Depends(get_current_user)
):
    """Get dashboard overview statistics (All users)"""
    try:
        # Get employee counts
        employees = supabase.table("employees").select("status").execute()
        total_employees = len(employees.data)
        active_employees = sum(1 for e in employees.data if e["status"] == "active")
        inactive_employees = sum(1 for e in employees.data if e["status"] == "inactive")
        on_leave_employees = sum(1 for e in employees.data if e["status"] == "on_leave")
        
        # Get task counts and check overdue
        tasks = supabase.table("tasks").select("status, priority, deadline").execute()
        total_tasks = len(tasks.data)
        pending_tasks = sum(1 for t in tasks.data if t["status"] == "pending")
        in_progress_tasks = sum(1 for t in tasks.data if t["status"] == "in_progress")
        completed_tasks = sum(1 for t in tasks.data if t["status"] == "completed")
        cancelled_tasks = sum(1 for t in tasks.data if t["status"] == "cancelled")
        on_hold_tasks = sum(1 for t in tasks.data if t["status"] == "on_hold")
        
        now = datetime.now(timezone.utc)
        overdue_tasks = sum(
            1 for t in tasks.data
            if t.get("deadline")
            and datetime.fromisoformat(t["deadline"].replace('Z', '+00:00')) < now
            and t["status"] not in ["completed", "cancelled"]
        )
        
        urgent_tasks = sum(1 for t in tasks.data if t["priority"] == "urgent")
        high_priority_tasks = sum(1 for t in tasks.data if t["priority"] == "high")
        
        completion_rate = (completed_tasks / total_tasks * 100) if total_tasks > 0 else 0.0
        avg_tasks = (total_tasks / active_employees) if active_employees > 0 else 0.0
        
        return {
            "success": True,
            "total_employees": total_employees,
            "active_employees": active_employees,
            "inactive_employees": inactive_employees,
            "on_leave_employees": on_leave_employees,
            "total_tasks": total_tasks,
            "pending_tasks": pending_tasks,
            "in_progress_tasks": in_progress_tasks,
            "completed_tasks": completed_tasks,
            "cancelled_tasks": cancelled_tasks,
            "on_hold_tasks": on_hold_tasks,
            "overdue_tasks": overdue_tasks,
            "urgent_tasks": urgent_tasks,
            "high_priority_tasks": high_priority_tasks,
            "completion_rate": round(completion_rate, 2),
            "average_tasks_per_employee": round(avg_tasks, 2)
        }
    except Exception as e:
        logger.error(f"Error getting dashboard overview: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/dashboard/employee-workload", response_model=EmployeeWorkloadResponse)
async def get_employee_workload(
    user: User = Depends(get_current_user)
):
    """Get employee workload distribution (All users)"""
    try:
        response = supabase.table("employee_workload_summary").select("*").execute()
        
        workload = []
        for item in response.data:
            workload.append({
                "employee_id": item["id"],
                "employee_code": item["employee_code"],
                "employee_name": item.get("full_name"),
                "department": item.get("department"),
                "position": item.get("position"),
                "total_tasks": item["total_tasks"] or 0,
                "pending_tasks": item["pending_tasks"] or 0,
                "in_progress_tasks": item["in_progress_tasks"] or 0,
                "completed_tasks": item["completed_tasks"] or 0,
                "overdue_tasks": item["overdue_tasks"] or 0,
                "total_hours_worked": float(item["total_hours_worked"] or 0)
            })
        
        return {
            "success": True,
            "workload": workload
        }
    except Exception as e:
        logger.error(f"Error getting employee workload: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/dashboard/task-stats", response_model=TaskStatsResponse)
async def get_task_stats(
    user: User = Depends(get_current_user)
):
    """Get task statistics by status and priority (All users)"""
    try:
        tasks = supabase.table("tasks").select("status, priority").execute()
        total_tasks = len(tasks.data)
        
        # Count by status
        status_counts = {}
        for task in tasks.data:
            status = task["status"]
            status_counts[status] = status_counts.get(status, 0) + 1
        
        by_status = [
            {
                "category": status,
                "count": count,
                "percentage": round(count / total_tasks * 100, 2) if total_tasks > 0 else 0
            }
            for status, count in status_counts.items()
        ]
        
        # Count by priority
        priority_counts = {}
        for task in tasks.data:
            priority = task["priority"]
            priority_counts[priority] = priority_counts.get(priority, 0) + 1
        
        by_priority = [
            {
                "category": priority,
                "count": count,
                "percentage": round(count / total_tasks * 100, 2) if total_tasks > 0 else 0
            }
            for priority, count in priority_counts.items()
        ]
        
        return {
            "success": True,
            "by_status": by_status,
            "by_priority": by_priority,
            "total_tasks": total_tasks
        }
    except Exception as e:
        logger.error(f"Error getting task stats: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/dashboard/overdue-tasks", response_model=OverdueTasksResponse)
async def get_overdue_tasks(
    user: User = Depends(get_current_user)
):
    """Get list of overdue tasks (All users)"""
    try:
        now = datetime.now(timezone.utc)
        
        response = supabase.table("tasks").select(
            "id, title, priority, status, deadline, task_assignments(employees(employee_code))"
        ).neq("status", "completed").neq("status", "cancelled").not_.is_("deadline", "null").execute()
        
        overdue_tasks = []
        for task in response.data:
            if task.get("deadline"):
                deadline = datetime.fromisoformat(task["deadline"].replace('Z', '+00:00'))
                if deadline < now:
                    days_overdue = (now - deadline).days
                    assigned_employees = [
                        ta["employees"]["employee_code"] 
                        for ta in task.get("task_assignments", []) 
                        if ta.get("employees")
                    ]
                    
                    overdue_tasks.append({
                        "task_id": task["id"],
                        "title": task["title"],
                        "priority": task["priority"],
                        "status": task["status"],
                        "deadline": task["deadline"],
                        "days_overdue": days_overdue,
                        "assigned_employees": assigned_employees
                    })
        
        overdue_tasks.sort(key=lambda x: x["days_overdue"], reverse=True)
        
        return {
            "success": True,
            "overdue_tasks": overdue_tasks,
            "total": len(overdue_tasks)
        }
    except Exception as e:
        logger.error(f"Error getting overdue tasks: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# =====================================================
# EMPLOYEE-FACING ENDPOINTS (Employee Access)
# =====================================================

@router.get("/my-tasks", response_model=TaskListResponse)
async def get_my_tasks(
    status: Optional[TaskStatus] = None,
    user: User = Depends(get_current_user)
):
    """Get tasks assigned to current user (Employee access)"""
    try:
        emp_response = supabase.table("employees").select("id").eq("profile_id", user.id).execute()
        
        if not emp_response.data:
            raise HTTPException(status_code=404, detail="Employee record not found")
        
        employee_id = emp_response.data[0]["id"]
        
        query = supabase.table("task_assignments").select(
            "*, tasks(*)"
        ).eq("employee_id", employee_id)
        
        response = query.execute()
        
        tasks_data = []
        now = datetime.now(timezone.utc)
        for assignment in response.data:
            task = assignment["tasks"]
            if status and task["status"] != status.value:
                continue
            
            task["is_overdue"] = (
                task.get("deadline") is not None
                and datetime.fromisoformat(task["deadline"].replace('Z', '+00:00')) < now
                and task["status"] not in ["completed", "cancelled"]
            )
            
            task["assignments"] = [{
                "task_id": task["id"],
                "employee_id": employee_id,
                "employee_code": "",
                "employee_name": user.name,
                "assigned_at": assignment["assigned_at"],
                "role": assignment.get("role"),
                "employee_status": assignment.get("employee_status", "assigned"),
                "notes": assignment.get("assignment_notes")
            }]
            tasks_data.append(task)
        
        return {
            "success": True,
            "tasks": tasks_data,
            "total": len(tasks_data)
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting my tasks: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/my-tasks/{task_id}/status", response_model=SuccessResponse)
async def update_my_task_status(
    task_id: str,
    status_update: TaskStatusUpdate,
    user: User = Depends(get_current_user)
):
    """Update status of task assigned to current user (Employee access)"""
    try:
        emp_response = supabase.table("employees").select("id").eq("profile_id", user.id).execute()
        
        if not emp_response.data:
            raise HTTPException(status_code=404, detail="Employee record not found")
        
        employee_id = emp_response.data[0]["id"]
        
        # Verify task is assigned to this employee
        assignment = supabase.table("task_assignments").select("*").eq(
            "task_id", task_id
        ).eq("employee_id", employee_id).execute()
        
        if not assignment.data:
            raise HTTPException(status_code=403, detail="Task not assigned to you")
        
        # Update task status
        response = supabase.table("tasks").update({
            "status": status_update.status.value
        }).eq("id", task_id).execute()
        
        if not response.data:
            raise HTTPException(status_code=404, detail="Task not found")
        
        return {"success": True, "message": "Task status updated successfully"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating my task status: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/my-notifications", response_model=NotificationListResponse)
async def get_my_notifications(
    is_read: Optional[bool] = None,
    user: User = Depends(get_current_user)
):
    """Get notifications for current user (Employee access)"""
    try:
        emp_response = supabase.table("employees").select("id").eq("profile_id", user.id).execute()
        
        if not emp_response.data:
            raise HTTPException(status_code=404, detail="Employee record not found")
        
        employee_id = emp_response.data[0]["id"]
        
        query = supabase.table("activity_log").select(
            "*, tasks(title)"
        ).eq("employee_id", employee_id).eq("is_notification", True)
        
        if is_read is not None:
            query = query.eq("is_read", is_read)
        
        response = query.order("created_at", desc=True).execute()
        
        notifications = []
        unread_count = 0
        for notif in response.data:
            notifications.append({
                "id": notif["id"],
                "task_id": notif.get("task_id"),
                "task_title": notif["tasks"]["title"] if notif.get("tasks") else None,
                "message": notif["message"],
                "is_read": notif["is_read"],
                "created_at": notif["created_at"]
            })
            if not notif["is_read"]:
                unread_count += 1
        
        return {
            "success": True,
            "notifications": notifications,
            "unread_count": unread_count,
            "total": len(notifications)
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting my notifications: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/my-notifications/mark-read", response_model=SuccessResponse)
async def mark_notifications_read(
    request: NotificationMarkReadRequest,
    user: User = Depends(get_current_user)
):
    """Mark notifications as read (Employee access)"""
    try:
        emp_response = supabase.table("employees").select("id").eq("profile_id", user.id).execute()
        
        if not emp_response.data:
            raise HTTPException(status_code=404, detail="Employee record not found")
        
        employee_id = emp_response.data[0]["id"]
        
        # Update notifications
        for notif_id in request.notification_ids:
            supabase.table("activity_log").update({
                "is_read": True
            }).eq("id", notif_id).eq("employee_id", employee_id).execute()
        
        return {
            "success": True,
            "message": f"Marked {len(request.notification_ids)} notification(s) as read"
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error marking notifications as read: {e}")
        raise HTTPException(status_code=500, detail=str(e))
