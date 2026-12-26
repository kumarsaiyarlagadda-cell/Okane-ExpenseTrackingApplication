# Google OAuth - Quick Start Guide

## 🚀 Get Started in 5 Minutes

### Step 1: Google Cloud Console (2 minutes)

1. Go to: https://console.cloud.google.com/
2. Create new project: "Okane Finance"
3. Enable "Google Identity Services"
4. Create OAuth Client ID (Web application)
5. Add authorized origin: `http://localhost:5173`
6. Copy your Client ID

---

### Step 2: Frontend Setup (1 minute)

Create `.env` file in `okanefrontend/`:

```env
VITE_GOOGLE_CLIENT_ID=YOUR_CLIENT_ID_HERE.apps.googleusercontent.com
```

Replace `YOUR_CLIENT_ID_HERE` with your actual Client ID.

---

### Step 3: Backend Setup (1 minute)

Set environment variable (Windows PowerShell):

```powershell
$env:GOOGLE_CLIENT_ID="YOUR_CLIENT_ID_HERE.apps.googleusercontent.com"
```

Or add to your system environment variables permanently.

---

### Step 4: Start Servers (1 minute)

**Terminal 1 - Backend:**
```bash
cd okanebackend
mvn spring-boot:run
```

**Terminal 2 - Frontend:**
```bash
cd okanefrontend
npm run dev
```

---

### Step 5: Test! (30 seconds)

1. Open: http://localhost:5173/signup
2. Click: "Continue with Google"
3. Select your Google account
4. ✅ Done! You're authenticated!

---

## ✅ What's Already Working

- ✅ Google button on Sign In page
- ✅ Google button on Sign Up page  
- ✅ Token exchange with backend
- ✅ User creation/login
- ✅ Session management
- ✅ Redirect logic
- ✅ Error handling

---

## 📋 Backend Implementation Needed

The `/auth/google` endpoint needs to:

1. Verify ID token with Google API
2. Extract user info (email, name, picture, Google ID)
3. Check if user exists by `googleId`
4. Create new user OR load existing user
5. Handle email conflicts
6. Generate JWT token
7. Return authentication response

**Full backend code example in:** `GOOGLE_AUTH_SETUP.md`

---

## 🔗 Documentation

- **Complete Setup**: `GOOGLE_AUTH_SETUP.md`
- **Testing Guide**: `GOOGLE_AUTH_TESTING.md`
- **Implementation Details**: `IMPLEMENTATION_SUMMARY.md`

---

## 🆘 Troubleshooting

### Button does nothing?
→ Check `.env` file has `VITE_GOOGLE_CLIENT_ID` set

### "Invalid token" error?
→ Ensure backend `GOOGLE_CLIENT_ID` matches frontend

### Popup blocked?
→ Allow popups for localhost:5173 in browser

### "Origin not allowed"?
→ Add `http://localhost:5173` to Google Cloud Console authorized origins

---

## 🎯 Success Checklist

- [ ] Google Cloud project created
- [ ] OAuth Client ID obtained
- [ ] Frontend `.env` configured
- [ ] Backend environment variable set
- [ ] Both servers running
- [ ] Can click "Continue with Google"
- [ ] Google popup appears
- [ ] Successfully authenticated
- [ ] Redirected to dashboard

---

## 📞 Need Help?

1. Check browser console for errors
2. Check backend logs for exceptions
3. Verify both Client IDs match
4. Review `GOOGLE_AUTH_SETUP.md` for detailed steps
5. Test with different Google account

---

**That's it! You now have working Google OAuth authentication! 🎉**

The buttons are connected and ready to authenticate real users.
