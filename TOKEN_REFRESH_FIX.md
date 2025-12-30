# 🔄 Token Expired - Quick Fix Guide

## 🐛 Error Analysis

**Current Errors:**
- `422 Unprocessable Content` → Token validation failing
- `Session from session_id claim in JWT does not exist` → Token expired/invalid
- `401 Unauthorized` → Authentication failed

**Root Cause:** Your stored authentication token has expired and needs to be refreshed.

---

## ✅ **Quick Fix (2 Options)**

### **Option 1: Re-login (Recommended)**
1. **Clear browser storage:**
   ```javascript
   // Open browser console (F12)
   localStorage.clear();
   sessionStorage.clear();
   location.reload();
   ```

2. **Login again:**
   - Go to your app login page
   - Enter your credentials
   - This will generate a fresh token

3. **Test Task Manager:**
   - Click "Task Manager"
   - Try adding an employee
   - Should work now! ✅

### **Option 2: Manual Token Refresh**
If you don't want to logout, try this:
```javascript
// In browser console
localStorage.removeItem('authToken');
location.reload();
// Then login again
```

---

## 🔍 **Why This Happens**

### **Token Lifecycle:**
1. **Login** → Get fresh token (valid for ~1 hour)
2. **Use app** → Token stored in localStorage
3. **Time passes** → Token expires
4. **Try action** → Token invalid → 401 error

### **Your Situation:**
- Token was valid when you first logged in
- Over time it expired
- Now backend rejects it as invalid

---

## 🚀 **Test After Fix**

### **Expected Flow:**
1. **Clear storage** → Remove expired token
2. **Reload page** → Fresh start
3. **Login** → Get new valid token
4. **Task Manager** → Works with new token ✅

### **Verify Token:**
```javascript
// After login, check in console:
const token = localStorage.getItem('authToken');
console.log('Token exists:', !!token);
console.log('Token preview:', token.substring(0, 20) + '...');
```

---

## 💡 **Prevention Tips**

### **For Future:**
- **Regular re-login** if you see auth errors
- **Close browser** when done to clear tokens
- **Use incognito** for testing to avoid token conflicts

### **Token Validity:**
- Tokens typically last **1 hour**
- Supabase auto-refreshes if session is active
- Manual refresh needed if session expires

---

## 🔧 **Technical Details**

### **Token Storage:**
```javascript
// Where tokens are stored
localStorage.setItem('authToken', 'eyJhbGciOiJIUzI1NiIs...');
localStorage.getItem('authToken'); // Used by frontend
```

### **Validation Process:**
```
Frontend → Sends token in Authorization header
Backend → Validates with Supabase
Supabase → Checks if token is valid & not expired
Result → ✅ Success or ❌ 401 Unauthorized
```

---

## 🎯 **Next Steps**

1. **Follow Option 1 above** (clear and re-login)
2. **Test employee creation**
3. **Should work perfectly!**

---

## 📞 **If Still Issues**

If you still get errors after re-login:

1. **Check backend is running:**
   ```bash
   cd backend
   python main.py
   ```

2. **Verify database was updated:**
   - Schema changes applied
   - Backend restarted

3. **Check browser:**
   - No extensions blocking localStorage
   - Try incognito mode

---

## 🎉 **This is Normal!**

Token expiry is **completely normal** and expected behavior. This happens to all apps with JWT authentication.

**Just re-login and you'll be good to go!** 🚀

