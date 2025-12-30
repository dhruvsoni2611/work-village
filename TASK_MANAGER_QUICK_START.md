# 🚀 Task Manager - Quick Start (3 Steps)

## ✅ What You Got

Your Task Manager now has **separate login authentication**:
- 🔐 Custom username (8 chars) + password (4 digits)
- 👥 Max 2 admins per user
- 🎨 Beautiful login page
- 🔒 Secure authentication

---

## 🏃 Quick Start (3 Steps)

### Step 1: Run Database Migration (30 seconds)

1. Open **Supabase Dashboard**
2. Go to **SQL Editor**
3. Copy & paste contents of: `database/task_admins.sql`
4. Click **Run**
5. ✅ You should see "Success"

### Step 2: Restart Backend (10 seconds)

```bash
cd backend
python main.py
```

Look for: ✅ **Application startup complete**

### Step 3: Access & Register (2 minutes)

1. **Login to your main app** (existing login)
2. **Click "Task Manager"** in sidebar
3. You'll see a **blue login page**
4. **Click "Register" tab**
5. **Fill the form:**
   ```
   Full Name: John Admin
   Username: johnadm1  (exactly 8 characters)
   Password: 1234      (exactly 4 digits)
   ```
6. **Click "Create Admin Account"**
7. **Switch to "Login" tab**
8. **Login with your credentials**
9. **🎉 You're in the Task Manager!**

---

## 📝 Quick Reference

### Credentials Format
- **Username:** Exactly 8 characters (letters/numbers)
- **Password:** Exactly 4 digits

### Examples
✅ Good:
- Username: `admin123`, `johndoe1`, `testuser`
- Password: `1234`, `0000`, `9876`

❌ Bad:
- Username: `admin` (too short), `admin@123` (special chars)
- Password: `12` (too short), `abcd` (not digits)

### Limits
- Maximum **2 admins** per user profile
- Usernames are **globally unique**

---

## 🎯 What's Next?

After logging in, you can:
- ✅ Manage employees
- ✅ Create & assign tasks
- ✅ Track progress
- ✅ View dashboard

---

## 📚 Full Documentation

- **Setup Guide:** `TASK_MANAGER_AUTH_SETUP.md`
- **Complete Docs:** `TASK_MANAGER_READY_WITH_AUTH.md`

---

## 🐛 Troubleshooting

**Can't login?**
- Double-check username (8 chars exactly)
- Double-check password (4 digits exactly)

**Can't register?**
- Make sure username is unique
- Check if you already have 2 admins

**Backend errors?**
- Did you run the database migration?
- Did you restart the backend?

---

**That's it! Happy Task Managing! 🎊**

