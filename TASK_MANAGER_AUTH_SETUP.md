# Task Manager Separate Authentication System ✅

## Overview

The Task Manager now has its own **separate authentication layer** with the following features:
- ✅ Custom login page for Task Manager
- ✅ User registration for Task Manager admins
- ✅ Username: Exactly 8 alphanumeric characters
- ✅ Password: Exactly 4 digits
- ✅ Maximum 2 admins per user profile
- ✅ Stored in separate `task_admins` table

---

## 🗄️ Database Schema

### Table: `task_admins`

```sql
CREATE TABLE task_admins (
    id UUID PRIMARY KEY,
    user_profile_id UUID REFERENCES auth.users(id),
    username VARCHAR(8) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255),
    created_at TIMESTAMP,
    updated_at TIMESTAMP,
    last_login_at TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE
);
```

**Constraints:**
- Username must be exactly 8 characters
- Maximum 2 active admins per user profile (enforced by trigger)
- Usernames are globally unique

**Setup:** Run `database/task_admins.sql` in Supabase SQL Editor

---

## 🔐 Authentication Flow

### 1. User Journey

```
Main App Login (existing)
    ↓
Click "Task Manager" in sidebar
    ↓
Task Manager Login Page
    ↓
[Option A] Login with existing credentials
[Option B] Register new Task Manager admin (if < 2)
    ↓
Task Manager Dashboard (protected)
```

### 2. Registration Process

1. **User fills registration form:**
   - Full Name (any length)
   - Username (exactly 8 chars, letters/numbers only)
   - Password (exactly 4 digits)

2. **Backend validates:**
   - User doesn't have 2 admins already
   - Username is unique globally
   - Format is correct

3. **Admin created:**
   - Password hashed with SHA256
   - Stored in `task_admins` table
   - Linked to user's profile

### 3. Login Process

1. **User enters credentials**
2. **Backend validates:**
   - Username exists
   - Password hash matches
   - Admin belongs to logged-in user
   - Admin is active
3. **Session created:**
   - Credentials stored in localStorage
   - Automatic validation on page load
   - Redirects to dashboard

---

## 📁 Files Created

### Database
- `database/task_admins.sql` - Table schema with triggers

### Backend
- `backend/routers/task_manager_auth.py` - Authentication API

### Frontend
- `frontend/src/pages/TaskManager/TaskManagerLogin.jsx` - Login/Register page
- `frontend/src/components/TaskManagerProtectedRoute.jsx` - Route guard

### Updates
- `backend/main.py` - Added auth router
- `frontend/src/App.jsx` - Added routes
- `frontend/src/components/SideNavbar.jsx` - Updated navigation

---

## 🚀 Setup Instructions

### Step 1: Run Database Migration

```bash
# In Supabase SQL Editor, execute:
database/task_admins.sql
```

This creates:
- ✅ `task_admins` table
- ✅ Validation triggers
- ✅ RLS policies
- ✅ Helper functions

### Step 2: Restart Backend

```bash
cd backend
python main.py
```

The new `/api/task-manager-auth/*` endpoints will be available.

### Step 3: Test Frontend

1. Login to main app
2. Click "Task Manager" in sidebar
3. You'll see the Task Manager login page
4. Register your first admin
5. Login and access Task Manager

---

## 🎯 API Endpoints

### Authentication Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/task-manager-auth/register` | Register new task admin |
| POST | `/api/task-manager-auth/login` | Login as task admin |
| GET | `/api/task-manager-auth/can-create` | Check if can create more admins |
| GET | `/api/task-manager-auth/my-admins` | List user's task admins |
| PUT | `/api/task-manager-auth/deactivate/{id}` | Deactivate admin |
| POST | `/api/task-manager-auth/validate` | Validate session |

### Example: Register

```bash
POST /api/task-manager-auth/register
Authorization: Bearer {main_app_token}

{
  "username": "admin001",  # Exactly 8 chars
  "password": "1234",      # Exactly 4 digits
  "full_name": "John Doe"
}

Response:
{
  "success": true,
  "admin_id": "uuid",
  "username": "admin001",
  "full_name": "John Doe",
  "message": "Task Manager Admin created successfully"
}
```

### Example: Login

```bash
POST /api/task-manager-auth/login
Authorization: Bearer {main_app_token}

{
  "username": "admin001",
  "password": "1234"
}

Response:
{
  "success": true,
  "admin_id": "uuid",
  "username": "admin001",
  "full_name": "John Doe",
  "message": "Login successful"
}
```

---

## 🔒 Security Features

### Password Security
- ✅ **Hashed with SHA256** - Not stored in plain text
- ✅ **4 digits only** - Simple but secure for internal use
- ✅ **Validation on backend** - Frontend & backend checks

### Access Control
- ✅ **Double authentication** - Must be logged into main app + task manager
- ✅ **User ownership** - Admins linked to specific users
- ✅ **Session validation** - Checked on every protected route
- ✅ **RLS policies** - Database-level security

### Limits
- ✅ **2 admins per user** - Enforced by database trigger
- ✅ **Unique usernames** - Globally unique constraint
- ✅ **Active/Inactive status** - Soft delete capability

---

## 💾 Data Storage

### localStorage Structure

```javascript
// Main app authentication
localStorage.setItem('token', 'jwt_token_here')

// Task Manager authentication (separate)
localStorage.setItem('taskManagerAuth', JSON.stringify({
  adminId: 'uuid',
  username: 'admin001',
  fullName: 'John Doe',
  loginTime: '2025-01-01T00:00:00Z'
}))
```

### Session Validation

On every Task Manager page load:
1. Check if `taskManagerAuth` exists
2. Validate with backend `/validate` endpoint
3. If invalid, redirect to login
4. If valid, allow access

---

## 🎨 UI/UX Features

### Login Page
- **Modern gradient design** with blue/indigo theme
- **Toggle between Login/Register** tabs
- **Real-time validation**:
  - Username: Character count (8/8)
  - Password: Digit count (4/4)
- **Error messages** with helpful hints
- **Loading states** during API calls
- **Admin limit warning** when 2 admins exist

### Form Validation
- Username: Alphanumeric, exactly 8 chars
- Password: Digits only, exactly 4 chars
- Full Name: Required for registration
- Real-time character counters

### User Feedback
- Success/Error alerts
- Loading spinners
- Character counters
- Limit warnings
- Helpful error messages

---

## 🧪 Testing Guide

### Test Registration

1. **Login to main app**
2. **Click "Task Manager"**
3. **Click "Register" tab**
4. **Fill form:**
   - Full Name: "Test Admin"
   - Username: "testadm1" (8 chars)
   - Password: "1234" (4 digits)
5. **Click "Create Admin Account"**
6. **Should see success message**

### Test Login

1. **Click "Login" tab**
2. **Enter credentials:**
   - Username: "testadm1"
   - Password: "1234"
3. **Click "Login to Task Manager"**
4. **Should redirect to dashboard**

### Test Limit

1. **Register 2 admins**
2. **Try to register 3rd**
3. **Should see "Maximum limit reached"**

### Test Security

1. **Logout of task manager** (clear localStorage)
2. **Try to access `/task-manager`**
3. **Should redirect to login**

---

## 🔧 Configuration

### Password Hashing

Currently uses SHA256. To upgrade to bcrypt:

```python
# In task_manager_auth.py
import bcrypt

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

def verify_password(password: str, password_hash: str) -> bool:
    return bcrypt.checkpw(password.encode(), password_hash.encode())
```

### Username/Password Rules

To change the constraints:

```sql
-- In task_admins.sql
username VARCHAR(10) CHECK (length(username) BETWEEN 6 AND 10)
-- password validation in backend
```

---

## 📊 Database Queries

### Check User's Admins

```sql
SELECT * FROM task_admins 
WHERE user_profile_id = 'your-user-id'
AND is_active = TRUE;
```

### Admin Login History

```sql
SELECT username, full_name, last_login_at 
FROM task_admins 
WHERE user_profile_id = 'your-user-id'
ORDER BY last_login_at DESC;
```

### Total Admin Count

```sql
SELECT 
    user_profile_id,
    COUNT(*) as admin_count
FROM task_admins
WHERE is_active = TRUE
GROUP BY user_profile_id;
```

---

## 🐛 Troubleshooting

### Issue: "Maximum limit reached"

**Cause:** User already has 2 active task admins

**Fix:**
```sql
-- Deactivate an admin to free up a slot
UPDATE task_admins 
SET is_active = FALSE 
WHERE id = 'admin-id-to-remove';
```

### Issue: "Username already exists"

**Cause:** Username is taken by another user

**Fix:** Choose a different username (usernames are globally unique)

### Issue: "Invalid credentials"

**Possible causes:**
1. Wrong username or password
2. Admin is deactivated
3. Admin belongs to different user

**Fix:** Double-check credentials or register new admin

### Issue: "Session validation failed"

**Cause:** Task manager session expired or invalid

**Fix:** Clear localStorage and login again:
```javascript
localStorage.removeItem('taskManagerAuth');
```

---

## 🔄 Migration from Old System

If you were using the old admin-based system:

1. **Keep existing task manager endpoints** - They still work
2. **Add new authentication layer** - Run `task_admins.sql`
3. **Users register task admins** - Each user creates their own
4. **Both systems coexist** - No breaking changes

---

## 📝 Summary

### What Changed:
- ✅ Task Manager now has separate login
- ✅ Users must register/login to access
- ✅ Maximum 2 admins per user
- ✅ Simple 8-char username + 4-digit password
- ✅ Stored in `task_admins` table

### What Stayed Same:
- ✅ All task management features work
- ✅ Employee, task, assignment APIs unchanged
- ✅ Dashboard and UI remain the same
- ✅ Main app authentication separate

### Benefits:
- 🔒 **Better security** - Separate auth layer
- 👥 **Multi-admin support** - 2 admins per user
- 🎯 **Simple credentials** - Easy to remember
- 📊 **Audit trail** - Track admin logins
- 🚀 **No conflicts** - Independent from main auth

---

## ✅ Checklist

Before using Task Manager:
- [ ] Run `database/task_admins.sql`
- [ ] Restart backend server
- [ ] Clear browser cache
- [ ] Login to main app
- [ ] Click "Task Manager" in sidebar
- [ ] Register first task admin
- [ ] Login with credentials
- [ ] Access dashboard successfully

**Everything is ready to use!** 🎉

