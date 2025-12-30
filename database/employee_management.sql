-- =====================================================
-- SIMPLIFIED EMPLOYEE MANAGEMENT SYSTEM (5 TABLES)
-- Complete Schema - Ready to Use
-- =====================================================

-- Drop existing tables if they exist (careful in production!)
DROP TABLE IF EXISTS activity_log CASCADE;
DROP TABLE IF EXISTS task_assignments CASCADE;
DROP TABLE IF EXISTS tasks CASCADE;
DROP TABLE IF EXISTS employees CASCADE;
DROP TABLE IF EXISTS admins CASCADE;
DROP TABLE IF EXISTS task_notifications CASCADE;
DROP TABLE IF EXISTS task_status_history CASCADE;
DROP TABLE IF EXISTS employee_skills CASCADE;
DROP TABLE IF EXISTS skills CASCADE;

-- Drop existing views
DROP VIEW IF EXISTS employee_workload CASCADE;
DROP VIEW IF EXISTS task_statistics CASCADE;
DROP VIEW IF EXISTS skill_coverage CASCADE;
DROP VIEW IF EXISTS employee_workload_summary CASCADE;
DROP VIEW IF EXISTS task_summary CASCADE;
DROP VIEW IF EXISTS admin_activity_summary CASCADE;

-- =====================================================
-- TABLE 1: ADMINS
-- =====================================================
CREATE TABLE admins (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
    admin_code VARCHAR(50) UNIQUE NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    
    role VARCHAR(50) NOT NULL DEFAULT 'admin' 
        CHECK (role IN ('super_admin', 'admin', 'manager', 'supervisor')),
    
    can_manage_employees BOOLEAN DEFAULT TRUE,
    can_manage_tasks BOOLEAN DEFAULT TRUE,
    can_manage_admins BOOLEAN DEFAULT FALSE,
    can_view_reports BOOLEAN DEFAULT TRUE,
    can_delete_data BOOLEAN DEFAULT FALSE,
    can_export_data BOOLEAN DEFAULT TRUE,
    
    department_access TEXT[],
    
    status VARCHAR(20) NOT NULL DEFAULT 'active' 
        CHECK (status IN ('active', 'inactive', 'suspended')),
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_login_at TIMESTAMP WITH TIME ZONE,
    
    phone VARCHAR(50),
    notes TEXT
);

CREATE INDEX idx_admins_profile_id ON admins(profile_id);
CREATE INDEX idx_admins_role ON admins(role);
CREATE INDEX idx_admins_status ON admins(status);

-- =====================================================
-- TABLE 2: EMPLOYEES
-- =====================================================
CREATE TABLE employees (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
    employee_code VARCHAR(50) UNIQUE NOT NULL,
    full_name VARCHAR(255),
    email VARCHAR(255),
    department VARCHAR(100),
    position VARCHAR(100),
    skills TEXT[],
    phone VARCHAR(50),
    status VARCHAR(20) NOT NULL DEFAULT 'active' 
        CHECK (status IN ('active', 'inactive', 'on_leave')),
    joined_date DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_employees_profile_id ON employees(profile_id);
CREATE INDEX idx_employees_status ON employees(status);
CREATE INDEX idx_employees_department ON employees(department);
CREATE INDEX idx_employees_skills ON employees USING GIN(skills);

-- =====================================================
-- TABLE 3: TASKS
-- =====================================================
CREATE TABLE tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    
    status VARCHAR(20) NOT NULL DEFAULT 'pending' 
        CHECK (status IN ('pending', 'in_progress', 'completed', 'cancelled', 'on_hold')),
    priority VARCHAR(20) NOT NULL DEFAULT 'medium' 
        CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
    
    start_date DATE,
    deadline TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    
    is_urgent BOOLEAN DEFAULT FALSE,
    is_recurring BOOLEAN DEFAULT FALSE,
    requires_approval BOOLEAN DEFAULT FALSE,
    
    estimated_hours DECIMAL(10,2),
    actual_hours DECIMAL(10,2),
    progress_percentage INTEGER DEFAULT 0 CHECK (progress_percentage >= 0 AND progress_percentage <= 100),
    
    created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    notes TEXT,
    tags TEXT[]
);

CREATE INDEX idx_tasks_status ON tasks(status);
CREATE INDEX idx_tasks_priority ON tasks(priority);
CREATE INDEX idx_tasks_deadline ON tasks(deadline);
CREATE INDEX idx_tasks_created_by ON tasks(created_by);
CREATE INDEX idx_tasks_tags ON tasks USING GIN(tags);

-- =====================================================
-- TABLE 4: TASK_ASSIGNMENTS
-- =====================================================
CREATE TABLE task_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    
    assigned_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    assigned_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    role VARCHAR(50),
    
    employee_status VARCHAR(20) DEFAULT 'assigned' 
        CHECK (employee_status IN ('assigned', 'accepted', 'working', 'completed', 'declined')),
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    
    time_spent_hours DECIMAL(10,2) DEFAULT 0,
    last_activity_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    assignment_notes TEXT,
    completion_notes TEXT,
    
    UNIQUE(task_id, employee_id)
);

CREATE INDEX idx_task_assignments_task_id ON task_assignments(task_id);
CREATE INDEX idx_task_assignments_employee_id ON task_assignments(employee_id);
CREATE INDEX idx_task_assignments_status ON task_assignments(employee_status);

-- =====================================================
-- TABLE 5: ACTIVITY_LOG
-- =====================================================
CREATE TABLE activity_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    activity_type VARCHAR(50) NOT NULL 
        CHECK (activity_type IN (
            'task_created', 'task_updated', 'task_completed', 
            'task_assigned', 'status_changed', 'employee_added',
            'comment_added', 'deadline_changed'
        )),
    
    task_id UUID REFERENCES tasks(id) ON DELETE CASCADE,
    employee_id UUID REFERENCES employees(id) ON DELETE CASCADE,
    performed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    
    old_value TEXT,
    new_value TEXT,
    message TEXT,
    
    is_notification BOOLEAN DEFAULT TRUE,
    is_read BOOLEAN DEFAULT FALSE,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_activity_log_task_id ON activity_log(task_id);
CREATE INDEX idx_activity_log_employee_id ON activity_log(employee_id);
CREATE INDEX idx_activity_log_notification ON activity_log(is_notification, is_read);
CREATE INDEX idx_activity_log_created_at ON activity_log(created_at DESC);

-- =====================================================
-- HELPER FUNCTION: Check if task is overdue
-- =====================================================
CREATE OR REPLACE FUNCTION is_task_overdue(task_deadline TIMESTAMP WITH TIME ZONE, task_status VARCHAR)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN task_deadline IS NOT NULL 
        AND task_deadline < NOW() 
        AND task_status NOT IN ('completed', 'cancelled');
END;
$$ LANGUAGE plpgsql STABLE;

-- =====================================================
-- TRIGGERS
-- =====================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_admins_updated_at 
    BEFORE UPDATE ON admins 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_employees_updated_at 
    BEFORE UPDATE ON employees 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_tasks_updated_at 
    BEFORE UPDATE ON tasks 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE OR REPLACE FUNCTION set_task_completed_at()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status = 'completed' AND (OLD.status IS NULL OR OLD.status != 'completed') THEN
        NEW.completed_at = NOW();
    ELSIF NEW.status != 'completed' THEN
        NEW.completed_at = NULL;
    END IF;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER task_completed_trigger
    BEFORE UPDATE ON tasks
    FOR EACH ROW EXECUTE FUNCTION set_task_completed_at();

CREATE OR REPLACE FUNCTION log_task_status_change()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status != OLD.status THEN
        INSERT INTO activity_log (
            activity_type, task_id, old_value, new_value, message
        ) VALUES (
            'status_changed', 
            NEW.id, 
            OLD.status, 
            NEW.status,
            'Task status changed from ' || OLD.status || ' to ' || NEW.status
        );
    END IF;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER task_status_change_trigger
    AFTER UPDATE ON tasks
    FOR EACH ROW EXECUTE FUNCTION log_task_status_change();

CREATE OR REPLACE FUNCTION create_assignment_notification()
RETURNS TRIGGER AS $$
DECLARE
    task_title VARCHAR(255);
BEGIN
    SELECT title INTO task_title FROM tasks WHERE id = NEW.task_id;
    
    INSERT INTO activity_log (
        activity_type, task_id, employee_id, performed_by, message, is_notification
    ) VALUES (
        'task_assigned',
        NEW.task_id,
        NEW.employee_id,
        NEW.assigned_by,
        'You have been assigned to task: ' || task_title,
        TRUE
    );
    
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER assignment_notification_trigger
    AFTER INSERT ON task_assignments
    FOR EACH ROW EXECUTE FUNCTION create_assignment_notification();

-- =====================================================
-- HELPER FUNCTIONS
-- =====================================================

CREATE OR REPLACE FUNCTION is_admin(user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM admins 
        WHERE profile_id = user_id 
        AND status = 'active'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION has_permission(user_id UUID, permission TEXT)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM admins 
        WHERE profile_id = user_id 
        AND status = 'active'
        AND (
            (permission = 'manage_employees' AND can_manage_employees = TRUE) OR
            (permission = 'manage_tasks' AND can_manage_tasks = TRUE) OR
            (permission = 'manage_admins' AND can_manage_admins = TRUE) OR
            (permission = 'view_reports' AND can_view_reports = TRUE) OR
            (permission = 'delete_data' AND can_delete_data = TRUE) OR
            (permission = 'export_data' AND can_export_data = TRUE)
        )
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================

ALTER TABLE admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_log ENABLE ROW LEVEL SECURITY;

-- Admin policies
CREATE POLICY "Super admins full access" ON admins FOR ALL 
    USING (EXISTS (
        SELECT 1 FROM admins a
        WHERE a.profile_id = auth.uid() 
        AND a.role = 'super_admin'
        AND a.status = 'active'
    ));

CREATE POLICY "Admins view others" ON admins FOR SELECT 
    USING (is_admin(auth.uid()));

CREATE POLICY "Admins update own profile" ON admins FOR UPDATE 
    USING (profile_id = auth.uid());

-- Employee policies
CREATE POLICY "Admins full access employees" ON employees FOR ALL 
    USING (is_admin(auth.uid()));

CREATE POLICY "Employees view own profile" ON employees FOR SELECT 
    USING (profile_id = auth.uid());

-- Task policies
CREATE POLICY "Admins full access tasks" ON tasks FOR ALL 
    USING (is_admin(auth.uid()));

CREATE POLICY "Employees view assigned tasks" ON tasks FOR SELECT 
    USING (EXISTS (
        SELECT 1 FROM task_assignments ta
        JOIN employees e ON e.id = ta.employee_id
        WHERE ta.task_id = tasks.id 
        AND e.profile_id = auth.uid()
    ));

-- Assignment policies
CREATE POLICY "Admins full access assignments" ON task_assignments FOR ALL 
    USING (is_admin(auth.uid()));

CREATE POLICY "Employees view own assignments" ON task_assignments FOR SELECT 
    USING (EXISTS (
        SELECT 1 FROM employees e
        WHERE e.id = task_assignments.employee_id 
        AND e.profile_id = auth.uid()
    ));

CREATE POLICY "Employees update own assignments" ON task_assignments FOR UPDATE 
    USING (EXISTS (
        SELECT 1 FROM employees e
        WHERE e.id = task_assignments.employee_id 
        AND e.profile_id = auth.uid()
    ));

-- Activity log policies
CREATE POLICY "Admins full access logs" ON activity_log FOR ALL 
    USING (is_admin(auth.uid()));

CREATE POLICY "Employees view own logs" ON activity_log FOR SELECT 
    USING (EXISTS (
        SELECT 1 FROM employees e
        WHERE e.id = activity_log.employee_id 
        AND e.profile_id = auth.uid()
    ));

-- =====================================================
-- VIEWS
-- =====================================================

CREATE OR REPLACE VIEW employee_workload_summary AS
SELECT 
    e.id,
    e.employee_code,
    e.full_name,
    e.department,
    e.position,
    COUNT(DISTINCT ta.task_id) as total_tasks,
    COUNT(DISTINCT CASE WHEN t.status = 'pending' THEN ta.task_id END) as pending_tasks,
    COUNT(DISTINCT CASE WHEN t.status = 'in_progress' THEN ta.task_id END) as in_progress_tasks,
    COUNT(DISTINCT CASE WHEN t.status = 'completed' THEN ta.task_id END) as completed_tasks,
    COUNT(DISTINCT CASE WHEN is_task_overdue(t.deadline, t.status) THEN ta.task_id END) as overdue_tasks,
    COALESCE(SUM(ta.time_spent_hours), 0) as total_hours_worked
FROM employees e
LEFT JOIN task_assignments ta ON e.id = ta.employee_id
LEFT JOIN tasks t ON ta.task_id = t.id
WHERE e.status = 'active'
GROUP BY e.id, e.employee_code, e.full_name, e.department, e.position;

CREATE OR REPLACE VIEW task_summary AS
SELECT 
    COUNT(*) as total_tasks,
    COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_tasks,
    COUNT(CASE WHEN status = 'in_progress' THEN 1 END) as in_progress_tasks,
    COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_tasks,
    COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled_tasks,
    COUNT(CASE WHEN is_task_overdue(deadline, status) THEN 1 END) as overdue_tasks,
    COUNT(CASE WHEN priority = 'urgent' THEN 1 END) as urgent_tasks,
    COUNT(CASE WHEN priority = 'high' THEN 1 END) as high_priority_tasks,
    ROUND(AVG(progress_percentage)::numeric, 2) as avg_progress,
    ROUND(AVG(CASE WHEN status = 'completed' THEN actual_hours END)::numeric, 2) as avg_completion_hours
FROM tasks;

CREATE OR REPLACE VIEW admin_activity_summary AS
SELECT 
    a.id,
    a.admin_code,
    a.full_name,
    a.role,
    a.last_login_at,
    COUNT(al.id) as total_actions,
    COUNT(CASE WHEN al.created_at > NOW() - INTERVAL '7 days' THEN 1 END) as actions_last_week,
    MAX(al.created_at) as last_action_at
FROM admins a
LEFT JOIN activity_log al ON al.performed_by = a.profile_id
WHERE a.status = 'active'
GROUP BY a.id, a.admin_code, a.full_name, a.role, a.last_login_at;

CREATE OR REPLACE VIEW tasks_with_overdue AS
SELECT 
    *,
    is_task_overdue(deadline, status) as is_overdue
FROM tasks;

-- =====================================================
-- COMMENTS
-- =====================================================

COMMENT ON TABLE admins IS 'Admin users with role-based permissions';
COMMENT ON TABLE employees IS 'Employee information with skills as TEXT array';
COMMENT ON TABLE tasks IS 'Tasks with embedded status, priority, and flags';
COMMENT ON TABLE task_assignments IS 'Links employees to tasks with tracking';
COMMENT ON TABLE activity_log IS 'Combined history and notifications';
COMMENT ON FUNCTION is_task_overdue IS 'Calculates if a task is overdue based on deadline and status';
COMMENT ON VIEW tasks_with_overdue IS 'Tasks view with computed is_overdue field';
