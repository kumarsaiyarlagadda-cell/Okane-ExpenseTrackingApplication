# Google OAuth Testing Guide

## Quick Start Testing

After completing the setup in `GOOGLE_AUTH_SETUP.md`, follow these steps to test the implementation.

---

## Pre-Test Checklist

- [ ] Backend server running on `http://localhost:8081`
- [ ] Frontend dev server running on `http://localhost:5173`
- [ ] `.env` file has valid `VITE_GOOGLE_CLIENT_ID`
- [ ] Backend has `GOOGLE_CLIENT_ID` environment variable set
- [ ] PostgreSQL database is running
- [ ] Google Cloud Console OAuth configured correctly

---

## Test 1: Sign Up with Google (New User)

### Steps:
1. Open browser in **incognito/private mode**
2. Navigate to `http://localhost:5173/signup`
3. Look for the "Continue with Google" button
4. Click the button

### Expected Behavior:
- ✅ Google authentication popup appears
- ✅ Shows list of your Google accounts
- ✅ After selecting account, requests permissions
- ✅ After granting, popup closes
- ✅ Success message: "Google sign-up successful! Setting up your experience..."
- ✅ Redirects to `/onboarding` after ~800ms

### Onboarding Flow:
5. Complete the onboarding steps:
   - Select currency
   - Set financial preferences
   - Add initial categories
   - Set financial goals
6. Click "Get Started" or "Complete"

### Expected Result:
- ✅ Redirects to `/dashboard`
- ✅ Dashboard shows your Google name
- ✅ Profile picture visible (if available)
- ✅ Empty financial data (no fake transactions)
- ✅ Fresh slate for new user

### Database Verification:
Open PostgreSQL and run:
```sql
SELECT user_id, email, full_name, provider, google_id, profile_image, onboarding_completed 
FROM users 
WHERE email = 'your-google-email@gmail.com';
```

Expected values:
- `provider` = 'GOOGLE'
- `google_id` = (Google account ID)
- `profile_image` = (Google profile picture URL)
- `onboarding_completed` = true
- `password` = null (or empty)

---

## Test 2: Sign In with Google (Existing User)

### Steps:
1. Click "Logout" from dashboard
2. Navigate to `http://localhost:5173/signin`
3. Look for "Continue with Google" button
4. Click the button

### Expected Behavior:
- ✅ Google authentication popup appears (or One Tap UI)
- ✅ Recognizes your Google account
- ✅ May skip permission screen (already granted)
- ✅ Success message: "Google sign-in successful! Redirecting..."
- ✅ Redirects directly to `/dashboard` (skips onboarding)

### Expected Result:
- ✅ Logged into the same account
- ✅ All previous data intact
- ✅ Same profile picture
- ✅ No duplicate account created

### Database Verification:
```sql
SELECT COUNT(*) FROM users WHERE email = 'your-google-email@gmail.com';
```
Should return: `1` (only one account)

---

## Test 3: Email Already Exists (Account Conflict)

### Setup:
1. Create an account with email/password first:
   - Go to `/signup`
   - Use email: `test@example.com`
   - Password: `password123`
   - Complete registration

### Steps:
2. Log out
3. Go to `/signup`
4. Click "Continue with Google"
5. Select Google account with email: `test@example.com`

### Expected Behavior:
- ✅ Google authentication completes
- ✅ Backend detects email conflict
- ✅ Error message shown: "An account already exists with this email. Please sign in using your existing method."
- ✅ Stays on signup page
- ✅ No duplicate account created

### Database Verification:
```sql
SELECT user_id, email, provider, google_id 
FROM users 
WHERE email = 'test@example.com';
```

Should show:
- Only 1 user
- `provider` = 'LOCAL'
- `google_id` = null

---

## Test 4: User Cancels Google Authentication

### Steps:
1. Go to `/signin` or `/signup`
2. Click "Continue with Google"
3. When popup appears, click "Cancel" or close the popup

### Expected Behavior:
- ✅ Popup closes
- ✅ Returns to sign in/up page
- ✅ Error message: "Google sign-in was cancelled." or similar
- ✅ Can try again
- ✅ No account created

---

## Test 5: Network Error Handling

### Steps:
1. Stop the backend server
2. Go to `/signin`
3. Click "Continue with Google"
4. Complete Google authentication

### Expected Behavior:
- ✅ Google popup works (talks to Google, not your backend)
- ✅ After authentication, attempts to contact backend
- ✅ Error message: "Network error. Please check your connection and try again."
- ✅ Button becomes clickable again
- ✅ User can retry

---

## Test 6: Google One Tap (Auto Prompt)

### Steps:
1. Sign in with Google successfully
2. Log out
3. Navigate to `/signin` page

### Expected Behavior:
- ✅ "One Tap" prompt appears automatically at top-right
- ✅ Shows your Google account
- ✅ Click to sign in instantly
- ✅ OR dismiss and use manual button instead

Note: One Tap is enabled on Sign In page, disabled on Sign Up page.

---

## Test 7: Session Persistence

### Steps:
1. Sign in with Google
2. Navigate to different dashboard pages:
   - `/dashboard`
   - `/transactions`
   - `/budgets`
   - `/savings`
3. Refresh the page
4. Close tab and reopen
5. Check localStorage in DevTools

### Expected Behavior:
- ✅ Stays logged in across navigation
- ✅ Stays logged in after page refresh
- ✅ Token stored in localStorage
- ✅ User data stored in localStorage
- ✅ Provider='GOOGLE' stored

### localStorage Keys:
```javascript
localStorage.getItem('token')      // JWT token
localStorage.getItem('user')       // User object (JSON)
localStorage.getItem('provider')   // 'GOOGLE'
```

---

## Test 8: Protected Routes

### Steps:
1. Without signing in, try to access:
   - `http://localhost:5173/dashboard`
   - `http://localhost:5173/transactions`

### Expected Behavior:
- ✅ Redirects to `/signin` automatically
- ✅ Cannot access protected pages without authentication
- ✅ After signing in with Google, can access all pages

---

## Test 9: Logout Functionality

### Steps:
1. Sign in with Google
2. Go to dashboard
3. Click your profile picture or settings
4. Click "Logout" or "Sign Out"

### Expected Behavior:
- ✅ Redirects to landing page or sign in page
- ✅ Token removed from localStorage
- ✅ User data cleared
- ✅ Cannot access dashboard anymore
- ✅ Attempting to access dashboard redirects to sign in

---

## Test 10: Multiple Google Accounts

### Steps:
1. Sign up with first Google account
2. Log out
3. Go to `/signup`
4. Click "Continue with Google"
5. Select a different Google account

### Expected Behavior:
- ✅ Creates separate account for second Google user
- ✅ Each user has isolated data
- ✅ Switching accounts shows different dashboards
- ✅ No data leakage between accounts

### Database Verification:
```sql
SELECT user_id, email, full_name, provider, google_id 
FROM users 
WHERE provider = 'GOOGLE';
```

Should show:
- Multiple users
- Different `google_id` values
- Different email addresses

---

## Test 11: Mobile Responsiveness

### Steps:
1. Open Chrome DevTools
2. Toggle device toolbar (mobile view)
3. Navigate to `/signin`
4. Click "Continue with Google"

### Expected Behavior:
- ✅ Button properly sized on mobile
- ✅ Google popup adapted for mobile
- ✅ Authentication flow works on mobile
- ✅ No layout issues

---

## Test 12: Profile Picture Display

### Steps:
1. Sign in with Google account that has profile picture
2. Go to `/dashboard`
3. Look for user profile section
4. Go to `/profile` or settings

### Expected Behavior:
- ✅ Profile picture visible in navigation
- ✅ Profile picture visible in user dropdown
- ✅ Profile picture shows in profile settings
- ✅ Image loads correctly (Google CDN URL)

---

## Browser Console Checks

### Open DevTools Console

**Should NOT see:**
- ❌ "Google Client ID is not configured" warning
- ❌ JavaScript errors
- ❌ Failed network requests (except when testing errors)
- ❌ CORS errors
- ❌ 401/403 errors after successful sign in

**Should see:**
- ✅ Google Identity Services script loaded
- ✅ Successful API calls to `/auth/google`
- ✅ Token received and stored
- ✅ User object received

---

## Network Tab Checks

### Filter: `/auth/google`

**Request:**
```json
POST http://localhost:8081/auth/google
{
  "idToken": "eyJhbGciOiJSUzI1NiIsImtpZCI6..." 
}
```

**Response (Success):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6...",
  "user": {
    "userId": 1,
    "email": "user@gmail.com",
    "fullName": "John Doe",
    "provider": "GOOGLE",
    "googleId": "1234567890",
    "profileImage": "https://lh3.googleusercontent.com/...",
    "currency": "INR",
    "onboardingCompleted": false
  },
  "onboardingCompleted": false
}
```

---

## Common Issues & Fixes

### Issue: "Invalid Google token"
**Cause:** Client ID mismatch between frontend and backend
**Fix:** Ensure both use the exact same Client ID

### Issue: Popup blocked
**Cause:** Browser popup blocker
**Fix:** Allow popups for localhost:5173

### Issue: "Third-party cookies blocked"
**Cause:** Browser privacy settings
**Fix:** Enable third-party cookies or use Chrome for testing

### Issue: "Origin not allowed"
**Cause:** Authorized origins not configured
**Fix:** Add `http://localhost:5173` to Google Cloud Console

### Issue: Button does nothing
**Cause:** Google SDK not loaded or JavaScript error
**Fix:** Check console for errors, verify VITE_GOOGLE_CLIENT_ID set

---

## Performance Checks

### Sign In/Up Speed:
- Google popup should appear in < 1 second
- After authentication, redirect in < 2 seconds
- Total flow: < 5 seconds

### Page Load:
- Google Identity Services script: < 500ms
- Button render: Immediate
- No blocking/frozen UI

---

## Security Verification

### Check these are secure:
- [ ] Client Secret NOT in frontend code
- [ ] Client Secret NOT in Git repository
- [ ] Token verification happens on backend
- [ ] JWT tokens have expiration
- [ ] Users can only access their own data
- [ ] CORS properly configured
- [ ] HTTPS in production (not localhost)

### Test unauthorized access:
1. Get JWT token from localStorage
2. Modify the token
3. Try to access `/users/profile`
4. Should return 401 Unauthorized

---

## Success Criteria

All tests pass when:
- ✅ Users can sign up with Google
- ✅ Users can sign in with Google
- ✅ Account conflicts handled properly
- ✅ Users see their Google profile info
- ✅ Session persists across page refreshes
- ✅ Logout clears session
- ✅ Protected routes work correctly
- ✅ No security vulnerabilities
- ✅ Error messages are user-friendly
- ✅ No duplicate accounts created
- ✅ Data isolated per user

---

## Final Production Testing

Before deploying to production:

1. Test with production URLs (not localhost)
2. Verify HTTPS is working
3. Test with multiple real users
4. Verify email notifications (if applicable)
5. Check analytics/logging
6. Load test authentication endpoint
7. Verify error monitoring
8. Test on multiple browsers:
   - Chrome
   - Firefox
   - Safari
   - Edge
9. Test on mobile devices:
   - iOS Safari
   - Chrome Android

---

## Support & Debugging

If issues persist after following this guide:

1. Check `GOOGLE_AUTH_SETUP.md` for configuration steps
2. Review browser console for JavaScript errors
3. Check backend logs for authentication errors
4. Verify database schema matches User model
5. Test with a fresh database
6. Try different Google accounts
7. Clear browser cache and cookies

---

## Test Report Template

```
Date: [Date]
Tester: [Name]
Environment: [Local/Staging/Production]

Test Results:
[ ] Test 1: Sign Up - PASS/FAIL
[ ] Test 2: Sign In - PASS/FAIL
[ ] Test 3: Account Conflict - PASS/FAIL
[ ] Test 4: User Cancel - PASS/FAIL
[ ] Test 5: Network Error - PASS/FAIL
[ ] Test 6: One Tap - PASS/FAIL
[ ] Test 7: Session - PASS/FAIL
[ ] Test 8: Protected Routes - PASS/FAIL
[ ] Test 9: Logout - PASS/FAIL
[ ] Test 10: Multiple Accounts - PASS/FAIL
[ ] Test 11: Mobile - PASS/FAIL
[ ] Test 12: Profile Picture - PASS/FAIL

Issues Found:
1. [Description]
2. [Description]

Notes:
[Additional observations]
```

---

**Happy Testing! 🚀**
