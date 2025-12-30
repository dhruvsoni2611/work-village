# 🔧 JWT Token Error - Quick Fix

## 🐛 Error Message
```
invalid JWT: unable to parse or verify signature, 
token is malformed: token contains an invalid number of segments
```

## 🎯 Quick Solution

### Option 1: Clear and Re-login (Recommended)

**In your browser console (F12):**
```javascript
// Clear all storage
localStorage.clear();
sessionStorage.clear();

// Reload page
location.reload();
```

**Then:**
1. Login to your main app again
2. This will generate a fresh, valid token
3. Try Task Manager again

---

### Option 2: Fix Specific Token

**In browser console:**
```javascript
// Remove just the bad token
localStorage.removeItem('authToken');

// Reload
location.reload();
```

**Then login again.**

---

## 🔍 Why This Happened

Valid JWT tokens have 3 parts separated by dots:
```
header.payload.signature
```

Your token is missing parts or corrupted, causing the "invalid number of segments" error.

**Common causes:**
- Token got corrupted in localStorage
- Old/expired token format
- Partial token save

---

## ✅ After Clearing

1. **Login to main app** with your credentials
2. **Verify token is valid:**
   ```javascript
   // In console
   const token = localStorage.getItem('authToken');
   console.log('Token parts:', token.split('.').length);
   // Should show: 3
   ```
3. **Try Task Manager** again

---

## 🚀 It Should Work Now!

After clearing and re-logging in, you'll have a fresh valid token and Task Manager should work perfectly.

