# Employee Management System

A complete employee management system with skill-based task assignment, tracking dashboard, and analytics.

## Overview

This system allows administrators to:
- Manage employees and their skills
- Create and assign tasks based on employee skills
- Track task progress and status changes
- Monitor employee workload distribution
- View comprehensive analytics and reports

## Features Implemented

### 1. Database Schema ✅
**File:** `database/employee_management.sql`

Tables created:
- **employees** - Employee profiles with department, position, and status
- **skills** - Master skills list with categories (technical, management, creative, communication, analytical)
- **employee_skills** - Many-to-many relationship tracking employee proficiency levels
- **tasks** - Task details with priority (low, medium, high, urgent) and status (pending, in_progress, completed, cancelled, on_hold)
- **task_assignments** - Links tasks to employees with assignment notes
- **task_status_history** - Audit trail for all status changes
- **task_notifications** - Notification queue for employees

Features:
- Row-Level Security (RLS) policies for admin-only management
- Automatic triggers for timestamp updates
- Views for dashboard analytics (employee_workload, task_statistics, skill_coverage)
- Indexes for performance optimization
- Foreign key constraints with CASCADE deletes

### 2. Backend Models ✅
**File:** `backend/models/employee_management.py`

SQLAlchemy models with proper relationships:
- Employee, Skill, EmployeeSkill models
- Task, TaskAssignment, TaskStatusHistory models
- TaskNotification model
- Enum definitions for status, priority, proficiency levels

### 3. Pydantic Schemas ✅
**File:** `backend/schemas/employee_management.py`

Request/response validation schemas:
- CRUD schemas for employees, skills, and tasks
- Dashboard analytics schemas
- Filter and search schemas
- Pagination support

### 4. API Endpoints ✅
**File:** `backend/routers/employee_management.py`

**Base URL:** `/api/employee-management`

#### Admin Endpoints (require admin authentication)

**Skill Management:**
- `POST /skills` - Create skill
- `GET /skills` - List skills (with category filter)
- `GET /skills/{id}` - Get skill details
- `PUT /skills/{id}` - Update skill
- `DELETE /skills/{id}` - Delete skill

**Employee Management:**
- `POST /employees` - Create employee
- `GET /employees` - List employees (filters: department, status, skill_id, position, search)
- `GET /employees/{id}` - Get employee details with statistics
- `PUT /employees/{id}` - Update employee
- `DELETE /employees/{id}` - Deactivate employee (soft delete)
- `POST /employees/{id}/skills` - Add skill to employee
- `DELETE /employees/{id}/skills/{skill_id}` - Remove skill from employee

**Task Management:**
- `POST /tasks` - Create task
- `GET /tasks` - List tasks (filters: status, priority, assigned_to, is_overdue, search)
- `GET /tasks/{id}` - Get task details with history
- `PUT /tasks/{id}` - Update task
- `DELETE /tasks/{id}` - Delete task
- `POST /tasks/{id}/assign` - Assign task to employee(s)
- `PUT /tasks/{id}/status` - Update task status
- `GET /tasks/{id}/history` - Get status change history

**Dashboard & Analytics:**
- `GET /dashboard/overview` - Overview statistics (employees, tasks, completion rate)
- `GET /dashboard/employee-workload` - Employee workload distribution
- `GET /dashboard/task-stats` - Task statistics by status and priority
- `GET /dashboard/skill-coverage` - Skill availability across team
- `GET /dashboard/overdue-tasks` - List of overdue tasks

#### Employee Endpoints (require user authentication)
- `GET /my-tasks` - Get tasks assigned to current user
- `PUT /my-tasks/{id}/status` - Update status of assigned task
- `GET /my-notifications` - Get notifications
- `PUT /my-notifications/mark-read` - Mark notifications as read

### 5. Main App Integration ✅
**File:** `backend/main.py`

Employee management router added to the FastAPI application.

### 6. Frontend Dashboard ✅

#### Pages Created:

**Dashboard** - `frontend/src/pages/EmployeeManagement/Dashboard.jsx`
- Overview statistics (active employees, total tasks, completion rate)
- Quick action cards for navigation
- Employee workload table
- Overdue tasks list
- Visual charts and metrics

**Employee List** - `frontend/src/pages/EmployeeManagement/EmployeeList.jsx`
- Grid view of all employees
- Filter by status, department
- Search by employee code, position
- Display employee skills with proficiency levels
- Edit and deactivate actions

**Task Board** - `frontend/src/pages/EmployeeManagement/TaskBoard.jsx`
- Kanban-style board with 5 columns (Pending, In Progress, On Hold, Completed, Cancelled)
- Drag-and-drop status updates (visual representation)
- Filter by priority and assigned employee
- Task cards with priority badges
- Overdue task indicators
- Quick status change buttons

**Skill Matrix** - `frontend/src/pages/EmployeeManagement/SkillMatrix.jsx`
- Comprehensive skill coverage table
- Filter by skill category
- Proficiency level distribution (Expert, Advanced, Intermediate, Beginner)
- Coverage visualization with progress bars
- Statistics cards (total skills, average coverage, expert skills)

#### Components Created:

**EmployeeCard** - `frontend/src/components/EmployeeManagement/EmployeeCard.jsx`
- Reusable employee display card
- Shows employee info, skills, and actions
- Color-coded status and proficiency badges

**TaskCard** - `frontend/src/components/EmployeeManagement/TaskCard.jsx`
- Reusable task display card
- Priority and status indicators
- Deadline display with overdue warning
- Quick action buttons for status changes

**AssignTaskModal** - `frontend/src/components/EmployeeManagement/AssignTaskModal.jsx`
- Modal for assigning tasks to employees
- Employee search and filter
- Multi-select with checkbox list
- Optional assignment notes
- Shows employee skills for better matching

## Setup Instructions

### 1. Database Setup

Run the SQL schema to create all tables:

```bash
psql -U your_username -d your_database -f database/employee_management.sql
```

Or execute through Supabase dashboard:
1. Go to SQL Editor in Supabase
2. Copy contents of `database/employee_management.sql`
3. Execute the script

### 2. Backend Setup

No additional setup needed - the router is already integrated into `main.py`.

### 3. Frontend Integration

Add routes to your React Router configuration:

```javascript
// In your App.jsx or router configuration
import Dashboard from './pages/EmployeeManagement/Dashboard';
import EmployeeList from './pages/EmployeeManagement/EmployeeList';
import TaskBoard from './pages/EmployeeManagement/TaskBoard';
import SkillMatrix from './pages/EmployeeManagement/SkillMatrix';

// Add routes
<Route path="/employee-management" element={<Dashboard />} />
<Route path="/employee-management/employees" element={<EmployeeList />} />
<Route path="/employee-management/tasks" element={<TaskBoard />} />
<Route path="/employee-management/skills" element={<SkillMatrix />} />
```

### 4. Navigation

Add to your sidebar navigation:

```javascript
{
  name: 'Employee Management',
  icon: Users,
  path: '/employee-management',
  adminOnly: true
}
```

## Usage Guide

### For Administrators

#### Adding Employees
1. Navigate to Employee Management → Employees
2. Click "Add Employee"
3. Fill in profile_id (user UUID), employee_code, department, position
4. Submit to create employee

#### Managing Skills
1. Go to Employee Management → Skills
2. Click "Add Skill" to create new skills
3. Assign skills to employees with proficiency levels:
   - Beginner - Learning the skill
   - Intermediate - Can work independently
   - Advanced - Expert user with deep knowledge
   - Expert - Can teach others and solve complex problems

#### Creating Tasks
1. Navigate to Employee Management → Tasks
2. Click "Create Task"
3. Fill in task details:
   - Title and description
   - Priority (Low, Medium, High, Urgent)
   - Deadline
4. Assign to one or multiple employees
5. Track progress on the Kanban board

#### Monitoring Progress
- **Dashboard**: View overall statistics and metrics
- **Employee Workload**: See task distribution across team
- **Overdue Tasks**: Identify tasks needing attention
- **Skill Coverage**: Ensure adequate skill distribution

### For Employees

Employees can:
1. View their assigned tasks at `/my-tasks`
2. Update task status (Start, Complete, Hold)
3. View notifications for new assignments
4. Track their own progress

## Data Models

### Task Status Flow
```
pending → in_progress → completed
              ↓
           on_hold → in_progress
              ↓
          cancelled
```

### Priority Levels
- **Urgent**: Critical tasks requiring immediate attention
- **High**: Important tasks with near-term deadlines
- **Medium**: Standard priority tasks
- **Low**: Nice-to-have tasks without time pressure

### Employee Status
- **Active**: Currently working
- **Inactive**: No longer with organization
- **On Leave**: Temporarily unavailable

### Skill Categories
- **Technical**: Programming, tools, technologies
- **Management**: Leadership, planning, coordination
- **Creative**: Design, content, innovation
- **Communication**: Writing, presentation, collaboration
- **Analytical**: Data analysis, problem-solving, research

## Security

### Row-Level Security (RLS)
- All tables have RLS enabled
- Admins can manage all records
- Employees can only view their own data
- Proper authentication required for all endpoints

### Authorization
- Admin endpoints use `get_admin_user` dependency
- Employee endpoints use `get_current_user` dependency
- Checks against profiles table for admin status

## Analytics & Reporting

### Available Metrics
- Total employees (by status)
- Total tasks (by status and priority)
- Completion rate percentage
- Average tasks per employee
- Overdue tasks count
- Employee workload distribution
- Skill coverage analysis

### Views for Performance
Pre-built database views for efficient queries:
- `employee_workload` - Task counts per employee
- `task_statistics` - Aggregated task metrics
- `skill_coverage` - Skill distribution analysis

## API Response Examples

### Get Dashboard Overview
```json
{
  "success": true,
  "total_employees": 25,
  "active_employees": 23,
  "total_tasks": 150,
  "pending_tasks": 30,
  "in_progress_tasks": 45,
  "completed_tasks": 70,
  "overdue_tasks": 5,
  "completion_rate": 46.67,
  "average_tasks_per_employee": 6.52
}
```

### Get Employee Details
```json
{
  "success": true,
  "employee": {
    "id": "uuid",
    "employee_code": "EMP001",
    "department": "Engineering",
    "position": "Senior Developer",
    "status": "active",
    "skills": [
      {
        "skill_id": 1,
        "skill_name": "Python",
        "skill_category": "technical",
        "proficiency_level": "expert"
      }
    ]
  },
  "active_tasks": 5,
  "completed_tasks": 15,
  "overdue_tasks": 1
}
```

## Troubleshooting

### Common Issues

**Issue**: "Employee record not found"
- Ensure employee record is created with correct profile_id
- Check that profile_id matches authenticated user's ID

**Issue**: "Unauthorized access"
- Verify user has admin privileges in profiles table
- Check authentication token is valid

**Issue**: "Task assignment failed"
- Ensure employee status is 'active'
- Verify task exists and is not cancelled

## Future Enhancements

Potential improvements:
- Email notifications for task assignments
- Recurring tasks support
- Task templates for common workflows
- Time tracking for tasks
- Advanced skill-based task auto-assignment
- Department-level analytics
- Export reports to PDF/Excel
- Calendar view for deadlines
- Mobile app support

## Support

For issues or questions:
1. Check the API documentation at `/docs` endpoint
2. Review console logs for error details
3. Verify database constraints are not violated
4. Ensure proper authentication headers are sent

## License

This employee management system is part of your application and follows the same license terms.


