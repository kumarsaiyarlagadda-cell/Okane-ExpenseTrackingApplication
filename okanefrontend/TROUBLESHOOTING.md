# Google OAuth Troubleshooting Guide

## Button Not Working? Follow These Steps

### ✅ Step 1: Configure Google Client ID

The most common reason the button doesn't work is that the Google Client ID is not configured.

**Check your `.env` file:**

```bash
# Open .env file in okanefrontend directory
```

You should see:
```env
VITE_GOOGLE_CLIENT_ID=your-actual-client-id-here.apps.googleusercontent.com
```

**If it still says `your-google-client-id`, the button won't work!**

#### How to Get Your Client ID:

1. Go to: https://console.cloud.google.com/
2. Create a new project (or select existing)
3. Go to: **APIs & Services** → **Credentials**
4. Click **"Create Credentials"** → **"OAuth client ID"**
5. Choose **"Web application"**
6. Add to **Authorized JavaScript origins**: `http://localhost:5173`
7. Click **Create**
8. Copy the **Client ID** (looks like: `123456789012-abc...xyz.apps.googleusercontent.com`)
9. Paste it in your `.env` file

**After updating `.env`, you MUST restart the dev server!**

```bash
# Stop the server (Ctrl+C)
# Then restart:
npm run dev
```

---

### ✅ Step 2: Check Browser Console

Open your browser's Developer Tools (F12 or Right-click → Inspect) and go to the **Console** tab.

#### Expected Messages (Good):

```
✅ No errors
✅ Google Identity Services script loaded
```

#### Warning Messages (Needs Configuration):

```
⚠️ "Google Client ID not configured. Set VITE_GOOGLE_CLIENT_ID in .env file."
```

**Solution:** Follow Step 1 to configure Client ID

#### Error Messages (Problems):

```
❌ "Failed to load Google Identity Services"
```

**Possible causes:**
- Internet connection issue
- Firewall blocking Google scripts
- Ad blocker blocking Google
- Browser extensions interfering

**Solutions:**
- Check internet connection
- Disable ad blockers for localhost
- Try incognito/private mode
- Try a different browser

---

### ✅ Step 3: Test the Button

1. Open: `http://localhost:5173/signin`
2. Look for "Continue with Google" button
3. Click the button

#### What Should Happen:

- Button text changes to: "Connecting with Google..."
- After a moment, Google popup window appears
- You see Google account selection screen

#### What Might Happen (Issues):

**Nothing happens when clicking:**
- Check console for errors
- Verify Client ID is configured (Step 1)
- Check if dev server restarted after `.env` change

**"Google Sign-In is not configured" error:**
- Client ID not set in `.env`
- Restart dev server after setting Client ID

**"Google Sign-In is still loading" error:**
- Google script still downloading
- Wait a moment and try again
- Check internet connection

**Popup blocked:**
- Browser blocked the popup
- Allow popups for localhost:5173
- Look for popup blocker icon in address bar

---

### ✅ Step 4: Verify Environment Variable

Check if Vite is reading the environment variable:

```javascript
// Open browser console and type:
console.log(import.meta.env.VITE_GOOGLE_CLIENT_ID);
```

**Expected output:**
```
"123456789012-abc...xyz.apps.googleusercontent.com"
```

**If you see:**
- `undefined` → `.env` file not found or named incorrectly
- `"your-google-client-id"` → Placeholder not replaced
- Empty string → Variable not set

**Solutions:**
- Ensure file is named exactly `.env` (not `.env.txt`)
- Place `.env` in the root of `okanefrontend/` directory
- Restart dev server after creating/modifying `.env`

---

### ✅ Step 5: Check Google Cloud Console Configuration

If Client ID is set but authentication still fails:

1. Go to: https://console.cloud.google.com/
2. Navigate to: **APIs & Services** → **Credentials**
3. Click on your OAuth Client ID
4. Check **Authorized JavaScript origins**

**Must include:**
```
http://localhost:5173
```

**Also check:**
- OAuth consent screen is configured
- Your email is added to test users (if in testing mode)
- Client ID status is active (not deleted)

---

### ✅ Step 6: Test with Backend

If button works but authentication fails after Google returns:

#### Check Backend is Running:

```bash
# Backend should be running on port 8081
curl http://localhost:8081/
```

#### Check Backend Logs:

Look for errors when `/auth/google` endpoint is called.

Common backend issues:
- `/auth/google` endpoint not implemented
- Token verification failing
- Database connection issues
- Google API client not configured

#### Test Backend Endpoint Manually:

```bash
# This should NOT return 404
curl -X POST http://localhost:8081/auth/google \
  -H "Content-Type: application/json" \
  -d '{"idToken":"test"}'
```

**Expected:** Error message (because token is invalid, but endpoint exists)
**Bad:** 404 Not Found (endpoint doesn't exist)

---

### ✅ Step 7: Check Network Tab

1. Open Developer Tools → **Network** tab
2. Click "Continue with Google" button
3. Look for requests to:
   - `https://accounts.google.com/gsi/client` (Google SDK)
   - `http://localhost:8081/auth/google` (Your backend)

#### If you see:

**`/auth/google` returns 404:**
- Backend endpoint not implemented
- Backend not running

**`/auth/google` returns 500:**
- Backend error (check backend logs)
- Database issue
- Token verification issue

**Network error / CORS error:**
- Backend not running
- Backend CORS not configured
- Wrong backend URL

---

### ✅ Step 8: Common Issues & Quick Fixes

#### Issue: Button clicks but nothing happens

**Quick Fix:**
```bash
# 1. Check .env has real Client ID
cat .env

# 2. Restart dev server
npm run dev

# 3. Hard refresh browser (Ctrl+Shift+R)
```

#### Issue: "Third-party cookies blocked"

**Quick Fix:**
- Enable third-party cookies in browser settings
- Or use Chrome for testing (better compatibility)

#### Issue: Popup opens but immediately closes

**Possible causes:**
- Redirect URI not authorized
- Client ID mismatch
- OAuth consent screen not configured

**Quick Fix:**
- Check Google Cloud Console configuration
- Ensure `http://localhost:5173` is in authorized origins

#### Issue: Works once, then stops working

**Quick Fix:**
```bash
# Clear browser cache and localStorage
# Open Console and run:
localStorage.clear();
# Then refresh page
```

---

### ✅ Step 9: Test Configuration Script

Create a test file to verify everything:

**test-google-config.html** (in `okanefrontend/public/`):

```html
<!DOCTYPE html>
<html>
<head>
    <title>Test Google OAuth</title>
    <script src="https://accounts.google.com/gsi/client" async defer></script>
</head>
<body>
    <h1>Google OAuth Test</h1>
    <div id="g_id_onload"
         data-client_id="YOUR_CLIENT_ID_HERE"
         data-callback="handleCredentialResponse">
    </div>
    <div class="g_id_signin" data-type="standard"></div>

    <script>
        function handleCredentialResponse(response) {
            console.log("Token received:", response.credential);
            alert("Google authentication successful!");
        }
    </script>
</body>
</html>
```

Replace `YOUR_CLIENT_ID_HERE` and open: `http://localhost:5173/test-google-config.html`

If this works, your Google configuration is correct.

---

### ✅ Step 10: Detailed Debug Mode

Add debug logging to see exactly what's happening:

**Open `src/auth/useGoogleSignIn.js` and add:**

```javascript
const triggerGoogleSignIn = useCallback(() => {
    console.log("🔘 Button clicked!");
    console.log("📝 Client ID configured:", isGoogleConfigured());
    console.log("🌐 Google SDK loaded:", !!window.google?.accounts?.id);
    
    if (!isGoogleConfigured()) {
      console.error("❌ Client ID not configured!");
      if (onError) {
        onError("Google Sign-In is not configured. Please contact support.");
      }
      return;
    }

    if (window.google?.accounts?.id) {
      console.log("✅ Triggering Google prompt...");
      window.google.accounts.id.prompt();
    } else {
      console.error("❌ Google SDK not loaded!");
      if (onError) {
        onError("Google Sign-In is still loading. Please try again.");
      }
    }
  }, [onError]);
```

Now check console when clicking the button to see debug output.

---

### ✅ Step 11: Environment File Checklist

Verify your `.env` file:

```bash
# Check file exists
ls -la .env

# Check file contents
cat .env

# Check file is in correct location
pwd  # Should show: .../okanefrontend
```

**File location:**
```
okanefrontend/
├── src/
├── public/
├── .env          ← Must be here!
├── .env.example
├── package.json
└── vite.config.js
```

**File content:**
```env
VITE_GOOGLE_CLIENT_ID=actual-client-id.apps.googleusercontent.com
```

**Common mistakes:**
- ❌ File named `.env.txt` or `env` (no dot)
- ❌ File in wrong directory (e.g., in `src/`)
- ❌ Forgot to restart dev server
- ❌ Still has placeholder value
- ❌ Extra spaces or quotes around value

---

### ✅ Complete Test Checklist

Run through this checklist:

- [ ] `.env` file exists in `okanefrontend/` root
- [ ] `.env` contains real Client ID (not placeholder)
- [ ] Client ID format: `xxx-yyy.apps.googleusercontent.com`
- [ ] Dev server restarted after changing `.env`
- [ ] Browser console shows no errors
- [ ] `import.meta.env.VITE_GOOGLE_CLIENT_ID` returns actual ID
- [ ] Google Cloud Console has Client ID created
- [ ] `http://localhost:5173` in authorized origins
- [ ] OAuth consent screen configured
- [ ] Backend server running on port 8081
- [ ] Backend `/auth/google` endpoint implemented
- [ ] Popups allowed for localhost
- [ ] Third-party cookies enabled
- [ ] Internet connection working
- [ ] No ad blockers interfering

---

### 🆘 Still Not Working?

If you've tried everything above:

1. **Share these details:**
   - Browser console errors (screenshot)
   - Network tab showing failed requests
   - `.env` file content (with Client ID redacted)
   - Backend logs when clicking button

2. **Try minimal test:**
   - Create new React project
   - Add only Google authentication
   - If it works there, something else in Okane is interfering

3. **Alternative approach:**
   - Use a different browser
   - Try on a different computer
   - Test with a different Google account

---

### 📧 Getting Help

When asking for help, provide:

1. **What happens when you click the button?**
   - Nothing? Error? Popup? Something else?

2. **Browser console output**
   - Copy all errors and warnings

3. **Environment check**
   - `console.log(import.meta.env.VITE_GOOGLE_CLIENT_ID)`

4. **Network tab**
   - Screenshot of requests when clicking button

5. **Configuration**
   - Is Client ID configured? (yes/no, don't share actual ID)
   - Did you restart dev server?
   - Is backend running?

---

## Quick Command Reference

```bash
# Check if .env file exists
ls -la .env

# View .env contents
cat .env

# Restart frontend dev server
npm run dev

# Check if backend is running
curl http://localhost:8081/

# Clear browser storage
# Run in browser console:
localStorage.clear();
```

---

**Most issues are fixed by:**
1. ✅ Setting real Client ID in `.env`
2. ✅ Restarting dev server
3. ✅ Hard refreshing browser (Ctrl+Shift+R)

Try these three steps first! 🚀
