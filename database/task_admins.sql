-- =====================================================
-- TASK MANAGER ADMINS - Separate Authentication
-- =====================================================

-- Drop existing table if exists
DROP TABLE IF EXISTS task_admins CASCADE;

-- Create task_admins table
CREATE TABLE task_admins (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_profile_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    username VARCHAR(8) UNIQUE NOT NULL CHECK (length(username) = 8),
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_login_at TIMESTAMP WITH TIME ZONE,
    is_active BOOLEAN DEFAULT TRUE
);

-- Create indexes
CREATE INDEX idx_task_admins_user_profile ON task_admins(user_profile_id);
CREATE INDEX idx_task_admins_username ON task_admins(username);
CREATE INDEX idx_task_admins_active ON task_admins(is_active);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to check admin limit before insert
CREATE OR REPLACE FUNCTION check_task_admin_limit()
RETURNS TRIGGER AS $$
BEGIN
    IF (SELECT COUNT(*) FROM task_admins WHERE user_profile_id = NEW.user_profile_id AND is_active = TRUE) >= 2 THEN
        RAISE EXCEPTION 'Maximum 2 task admins allowed per user profile';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to enforce limit
CREATE TRIGGER task_admin_limit_trigger
    BEFORE INSERT ON task_admins
    FOR EACH ROW
    EXECUTE FUNCTION check_task_admin_limit();

-- Update timestamp trigger
CREATE TRIGGER update_task_admins_updated_at 
    BEFORE UPDATE ON task_admins 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Enable RLS
ALTER TABLE task_admins ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- Users can view their own task admins
CREATE POLICY "Users can view own task admins" ON task_admins
    FOR SELECT USING (user_profile_id = auth.uid());

-- Users can create task admins (limited by trigger)
CREATE POLICY "Users can create task admins" ON task_admins
    FOR INSERT WITH CHECK (user_profile_id = auth.uid());

-- Users can update their own task admins
CREATE POLICY "Users can update own task admins" ON task_admins
    FOR UPDATE USING (user_profile_id = auth.uid());

-- Users can delete their own task admins
CREATE POLICY "Users can delete own task admins" ON task_admins
    FOR DELETE USING (user_profile_id = auth.uid());

-- Function to validate task admin credentials
CREATE OR REPLACE FUNCTION validate_task_admin(p_username VARCHAR, p_password_hash VARCHAR)
RETURNS TABLE(
    admin_id UUID,
    user_profile_id UUID,
    username VARCHAR,
    full_name VARCHAR,
    is_active BOOLEAN
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        ta.id,
        ta.user_profile_id,
        ta.username,
        ta.full_name,
        ta.is_active
    FROM task_admins ta
    WHERE ta.username = p_username 
    AND ta.password_hash = p_password_hash
    AND ta.is_active = TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to update last login
CREATE OR REPLACE FUNCTION update_task_admin_login(p_admin_id UUID)
RETURNS VOID AS $$
BEGIN
    UPDATE task_admins 
    SET last_login_at = NOW() 
    WHERE id = p_admin_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if user can create more task admins
CREATE OR REPLACE FUNCTION can_create_task_admin(p_user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN (SELECT COUNT(*) FROM task_admins WHERE user_profile_id = p_user_id AND is_active = TRUE) < 2;
END;
$$ LANGUAGE plpgsql;

-- View to see task admin summary
CREATE OR REPLACE VIEW task_admin_summary AS
SELECT 
    ta.id,
    ta.user_profile_id,
    ta.username,
    ta.full_name,
    ta.created_at,
    ta.last_login_at,
    ta.is_active,
    au.email as user_email
FROM task_admins ta
JOIN auth.users au ON ta.user_profile_id = au.id
ORDER BY ta.created_at DESC;

-- Comments
COMMENT ON TABLE task_admins IS 'Separate authentication for task manager section';
COMMENT ON COLUMN task_admins.username IS 'Exactly 8 characters username';
COMMENT ON COLUMN task_admins.password_hash IS 'Hashed 4-digit password';
COMMENT ON FUNCTION check_task_admin_limit IS 'Enforces maximum 2 task admins per user profile';

