# 🚀 START HERE - Make Google Button Work

## The button isn't working because you need to configure your Google Client ID.

Follow these 3 simple steps:

---

## Step 1: Get Google Client ID (5 minutes)

### 1.1 Go to Google Cloud Console
Open: https://console.cloud.google.com/

### 1.2 Create Project (if needed)
- Click "Select a project" at the top
- Click "New Project"
- Name: `Okane` or whatever you like
- Click "Create"

### 1.3 Enable API
- In the left sidebar, click **"APIs & Services"**
- Click **"Library"**
- Search for: **"Google+ API"** or **"People API"**
- Click **"Enable"**

### 1.4 Configure Consent Screen
- Go to **"APIs & Services"** → **"OAuth consent screen"**
- Select **"External"** (unless you have Google Workspace)
- Click **"Create"**

Fill in:
- **App name**: Okane
- **User support email**: your-email@gmail.com
- **Developer contact**: your-email@gmail.com
- Click **"Save and Continue"**

On Scopes page:
- Just click **"Save and Continue"** (default scopes are fine)

On Test users page:
- Click **"Add Users"**
- Add your email address
- Click **"Save and Continue"**

### 1.5 Create OAuth Client ID
- Go to **"APIs & Services"** → **"Credentials"**
- Click **"Create Credentials"** → **"OAuth client ID"**

Configure:
- **Application type**: Web application
- **Name**: Okane Web Client

**Authorized JavaScript origins:**
- Click **"Add URI"**
- Enter: `http://localhost:5173`
- Click **"Add URI"** again (for production later)
- Enter: `http://localhost:3000` (backup port)

**Authorized redirect URIs:**
- Click **"Add URI"**
- Enter: `http://localhost:5173`

Click **"Create"**

### 1.6 Copy Your Client ID

You'll see a popup with your credentials:

```
Client ID: 123456789012-abcdefghijklmnopqrstuvwxyz123456.apps.googleusercontent.com
Client secret: GOCSPX-xxxxxxxxxxxxx
```

**Copy the Client ID** (the long one ending in `.apps.googleusercontent.com`)

⚠️ **DO NOT share this publicly!**

---

## Step 2: Configure Your Project (1 minute)

### 2.1 Open the `.env` file

In your `okanefrontend` folder, find the `.env` file.

**Before:**
```env
VITE_GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
```

**After:**
```env
VITE_GOOGLE_CLIENT_ID=123456789012-abcdefghijklmnopqrstuvwxyz123456.apps.googleusercontent.com
```

Replace `your-google-client-id` with your **actual Client ID** from Step 1.6

### 2.2 Save the file

---

## Step 3: Restart Everything (1 minute)

### 3.1 Stop the dev server
In your terminal running `npm run dev`, press `Ctrl+C`

### 3.2 Start it again
```bash
npm run dev
```

### 3.3 Refresh your browser
Go to: `http://localhost:5173/signin`

Press `Ctrl+Shift+R` (hard refresh)

---

## ✅ TEST IT!

1. Go to: `http://localhost:5173/signin`
2. Click: **"Continue with Google"**
3. A Google popup should appear
4. Select your Google account
5. Click "Continue" or "Allow"
6. ✅ You should be authenticated!

---

## ❌ Still Not Working?

### Check Console for Errors

1. Press `F12` to open Developer Tools
2. Go to **Console** tab
3. Click the button again
4. Look for errors

**If you see:**
```
⚠️ "Google Client ID not configured"
```

→ You didn't update `.env` correctly or didn't restart the server

**If you see:**
```
❌ "Failed to load Google Identity Services"
```

→ Check your internet connection or disable ad blockers

**If nothing happens:**
→ Make sure you **saved** the `.env` file and **restarted** the dev server

---

## 🔍 Quick Debug

Open browser console (F12) and type:

```javascript
console.log(import.meta.env.VITE_GOOGLE_CLIENT_ID);
```

**Should show:**
```
"123456789012-abc...xyz.apps.googleusercontent.com"
```

**If it shows:**
- `undefined` → `.env` file not found or not loaded
- `"your-google-client-id"` → You didn't replace the placeholder
- Your actual ID → Configuration is correct! ✅

---

## 📚 Need More Help?

- **Detailed Setup**: See `GOOGLE_AUTH_SETUP.md`
- **Troubleshooting**: See `TROUBLESHOOTING.md`
- **Testing Guide**: See `GOOGLE_AUTH_TESTING.md`

---

## Backend Setup (If Needed)

The frontend is now configured. If authentication still fails after Google returns, you need to set up the backend:

### Set Backend Environment Variable

**Windows PowerShell:**
```powershell
$env:GOOGLE_CLIENT_ID="123456789012-abc...xyz.apps.googleusercontent.com"
cd okanebackend
mvn spring-boot:run
```

**Windows Command Prompt:**
```cmd
set GOOGLE_CLIENT_ID=123456789012-abc...xyz.apps.googleusercontent.com
cd okanebackend
mvn spring-boot:run
```

The `/auth/google` endpoint needs to be implemented to verify the token. See `GOOGLE_AUTH_SETUP.md` for complete backend implementation.

---

## Summary

✅ **What you need:**
1. Google Client ID from Google Cloud Console
2. Put it in `.env` file
3. Restart dev server
4. Click button

✅ **What should happen:**
- Button click → Google popup → Select account → Authenticated!

✅ **Common mistake:**
- Forgetting to restart dev server after changing `.env`

---

**That's it! The button should now work. 🎉**

If it still doesn't work after following these steps, check `TROUBLESHOOTING.md` or open an issue with:
- Console errors
- Your debug output
- What happens when you click the button
