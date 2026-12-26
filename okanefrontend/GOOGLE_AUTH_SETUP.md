# Google OAuth Authentication Setup Guide

## Overview

This guide explains how to complete the Google OAuth authentication setup for Okane. The frontend integration is now complete, but you need to configure both Google Cloud Console and the backend server.

---

## ✅ What's Already Implemented

### Frontend (React + Vite)
- ✅ Google Sign-In buttons on Sign In and Sign Up pages
- ✅ Google Identity Services SDK integration
- ✅ Invisible overlay that triggers Google's authentication popup
- ✅ Automatic token exchange with backend
- ✅ Session management and redirect logic
- ✅ One-tap sign-in on Sign In page
- ✅ Error handling and user feedback
- ✅ Loading states during authentication

### Backend (Spring Boot)
- ✅ Google API Client dependency in pom.xml
- ✅ `/auth/google` endpoint structure (needs implementation if not done)
- ✅ JWT authentication infrastructure
- ✅ User model with provider field support
- ✅ Environment variable configuration

---

## 🔧 Step 1: Google Cloud Console Setup

### 1.1 Create a Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Click "Select a project" → "New Project"
3. Name: `Okane Finance Tracker` (or your preference)
4. Click "Create"

### 1.2 Enable Google Identity Services

1. In your project, go to "APIs & Services" → "Library"
2. Search for "Google+ API" or "Google Identity Services"
3. Click "Enable"

### 1.3 Configure OAuth Consent Screen

1. Go to "APIs & Services" → "OAuth consent screen"
2. Select "External" (unless you have a Google Workspace account)
3. Click "Create"

**Fill in the required fields:**
- **App name**: Okane Finance Tracker
- **User support email**: Your email
- **App logo**: (Optional) Upload your Okane logo
- **Developer contact email**: Your email

**Scopes**:
- Click "Add or Remove Scopes"
- Add these scopes (minimum required):
  - `openid`
  - `email`
  - `profile`
- Click "Save and Continue"

**Test users** (while in development):
- Add your email and any test accounts
- Click "Save and Continue"

### 1.4 Create OAuth 2.0 Credentials

1. Go to "APIs & Services" → "Credentials"
2. Click "Create Credentials" → "OAuth client ID"
3. **Application type**: Web application
4. **Name**: Okane Web Client

**Authorized JavaScript origins**:
```
http://localhost:5173
http://localhost:3000
https://yourdomain.com
```

**Authorized redirect URIs**:
```
http://localhost:5173
http://localhost:3000
https://yourdomain.com
```

5. Click "Create"
6. **Copy your Client ID** - you'll need this in the next step
7. **DO NOT share your Client Secret publicly** - it should only be used on the backend

---

## 🔐 Step 2: Configure Environment Variables

### 2.1 Frontend Configuration

Create or update `.env` file in the **frontend root** (`okanefrontend/`):

```env
VITE_GOOGLE_CLIENT_ID=YOUR_ACTUAL_CLIENT_ID_HERE.apps.googleusercontent.com
```

**Example:**
```env
VITE_GOOGLE_CLIENT_ID=123456789012-abcdefghijklmnopqrstuvwxyz123456.apps.googleusercontent.com
```

⚠️ **Important**: 
- Replace `YOUR_ACTUAL_CLIENT_ID_HERE` with your real Client ID from Google Cloud Console
- Do NOT commit the actual Client ID to public repositories
- The `.env` file is already in `.gitignore`

### 2.2 Backend Configuration

Update `application.properties` in **backend** (`okanebackend/src/main/resources/`):

The property is already configured to read from environment variable:
```properties
google.client-id=${GOOGLE_CLIENT_ID:your-google-client-id.apps.googleusercontent.com}
```

Set the environment variable before starting the Spring Boot server:

**Windows PowerShell:**
```powershell
$env:GOOGLE_CLIENT_ID="YOUR_ACTUAL_CLIENT_ID_HERE.apps.googleusercontent.com"
```

**Windows Command Prompt:**
```cmd
set GOOGLE_CLIENT_ID=YOUR_ACTUAL_CLIENT_ID_HERE.apps.googleusercontent.com
```

**Linux/Mac:**
```bash
export GOOGLE_CLIENT_ID="YOUR_ACTUAL_CLIENT_ID_HERE.apps.googleusercontent.com"
```

---

## 💻 Step 3: Backend Implementation

### 3.1 Verify User Model

The User entity should have these fields (likely already present):

```java
@Entity
@Table(name = "users")
public class User {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long userId;
    
    private String email;
    private String password; // nullable for Google users
    private String fullName;
    private String provider; // "LOCAL", "GOOGLE"
    private String googleId; // Google account identifier
    private String profileImage; // Google profile picture URL
    
    // ... other fields
}
```

### 3.2 Google Authentication Endpoint

The `/auth/google` endpoint should be implemented in `AuthController.java`. Here's the expected flow:

```java
@RestController
@RequestMapping("/auth")
public class AuthController {
    
    @Autowired
    private UserService userService;
    
    @Autowired
    private JwtUtil jwtUtil;
    
    @Value("${google.client-id}")
    private String googleClientId;
    
    @PostMapping("/google")
    public ResponseEntity<?> authenticateWithGoogle(@RequestBody GoogleAuthRequest request) {
        try {
            // 1. Verify the ID token with Google
            GoogleIdTokenVerifier verifier = new GoogleIdTokenVerifier.Builder(
                new NetHttpTransport(), 
                new GsonFactory()
            )
            .setAudience(Collections.singletonList(googleClientId))
            .build();
            
            GoogleIdToken idToken = verifier.verify(request.getIdToken());
            
            if (idToken == null) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "Invalid Google token"));
            }
            
            // 2. Extract user information from token
            GoogleIdToken.Payload payload = idToken.getPayload();
            String googleId = payload.getSubject();
            String email = payload.getEmail();
            String name = (String) payload.get("name");
            String picture = (String) payload.get("picture");
            
            // 3. Check if user exists
            User user = userService.findByGoogleId(googleId);
            boolean isNewUser = false;
            
            if (user == null) {
                // Check if email already exists (email/password account)
                user = userService.findByEmail(email);
                
                if (user != null && !"GOOGLE".equals(user.getProvider())) {
                    // Email exists with local account
                    return ResponseEntity.status(HttpStatus.CONFLICT)
                        .body(Map.of("error", 
                            "An account already exists with this email. " +
                            "Please sign in using your existing method."));
                }
                
                // Create new Google user
                user = new User();
                user.setEmail(email);
                user.setFullName(name);
                user.setGoogleId(googleId);
                user.setProvider("GOOGLE");
                user.setProfileImage(picture);
                user.setCurrency("INR"); // Default
                user.setOnboardingCompleted(false);
                user = userService.save(user);
                isNewUser = true;
            }
            
            // 4. Generate JWT token
            String jwtToken = jwtUtil.generateToken(user.getEmail());
            
            // 5. Return response
            return ResponseEntity.ok(Map.of(
                "token", jwtToken,
                "user", user,
                "onboardingCompleted", user.isOnboardingCompleted()
            ));
            
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("error", "Google authentication failed"));
        }
    }
}
```

### 3.3 Required DTOs

**GoogleAuthRequest.java:**
```java
@Data
public class GoogleAuthRequest {
    private String idToken;
}
```

### 3.4 UserService Updates

Add these methods to `UserService`:

```java
public User findByGoogleId(String googleId) {
    return userRepository.findByGoogleId(googleId).orElse(null);
}

public User findByEmail(String email) {
    return userRepository.findByEmail(email).orElse(null);
}
```

### 3.5 UserRepository Updates

Add these methods to `UserRepository`:

```java
@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);
    Optional<User> findByGoogleId(String googleId);
}
```

---

## 🚀 Step 4: Testing

### 4.1 Start the Backend Server

```bash
cd okanebackend
mvn spring-boot:run
```

Or set the environment variable and run:
```powershell
$env:GOOGLE_CLIENT_ID="your-client-id.apps.googleusercontent.com"
cd okanebackend
mvn spring-boot:run
```

Backend should start on: `http://localhost:8081`

### 4.2 Start the Frontend Development Server

```bash
cd okanefrontend
npm run dev
```

Frontend should start on: `http://localhost:5173`

### 4.3 Test Sign Up Flow

1. Open `http://localhost:5173/signup`
2. Click "Continue with Google"
3. Google popup should appear
4. Select your Google account
5. Grant permissions
6. You should be redirected to `/onboarding`
7. Complete onboarding
8. You should reach the dashboard

**Verify in database:**
- New user created with `provider='GOOGLE'`
- `googleId` field populated
- `email` matches your Google account
- `fullName` matches your Google name
- `profileImage` contains Google profile picture URL

### 4.4 Test Sign In Flow

1. Log out from Okane
2. Go to `http://localhost:5173/signin`
3. Click "Continue with Google"
4. Google popup appears (or One Tap if enabled)
5. Select the same Google account
6. You should be logged in directly to dashboard
7. All your previous data should be intact

### 4.5 Test Error Scenarios

**User cancels Google login:**
- Click "Continue with Google"
- Close the popup or click "Cancel"
- Should show: "Google sign-in was cancelled."

**Email already exists (local account):**
- Create an account with email/password
- Try to sign up with Google using the same email
- Should show conflict message

**Invalid/expired token:**
- Backend should reject and return error
- Frontend should show: "Google authentication failed."

---

## 🔒 Security Checklist

- ✅ Google Client ID configured via environment variable
- ✅ Client Secret never exposed in frontend code
- ✅ ID token verification on backend before accepting
- ✅ HTTPS in production (not localhost)
- ✅ OAuth state protection (handled by Google Identity Services)
- ✅ Proper session/JWT management
- ✅ User data isolation (users only access their own data)
- ✅ Account linking protection (doesn't auto-merge accounts)
- ✅ `.env` file in `.gitignore`
- ✅ CORS configured properly on backend

---

## 🐛 Troubleshooting

### "Google Client ID is not configured" warning

**Cause**: Environment variable not set or incorrect
**Fix**: Verify `.env` file contains correct `VITE_GOOGLE_CLIENT_ID`

### Google popup doesn't appear

**Possible causes:**
1. Ad blocker blocking Google Identity Services
2. Third-party cookies disabled
3. Client ID mismatch
4. Origin not authorized in Google Cloud Console

**Fix:**
- Disable ad blockers
- Enable third-party cookies for Google
- Verify Client ID matches
- Add `http://localhost:5173` to authorized origins

### "Invalid Google token" error

**Cause**: Token verification failed on backend
**Fix:**
- Ensure backend `GOOGLE_CLIENT_ID` matches frontend
- Token might be expired (shouldn't happen normally)
- Network issue between backend and Google servers

### "An account already exists with this email"

**Cause**: User previously registered with email/password
**Fix**: This is expected behavior. User should:
1. Sign in with email/password, OR
2. Implement account linking (advanced feature)

### Backend 401/403 errors

**Cause**: JWT or session issues
**Fix:**
- Check JWT is properly generated
- Verify token is being sent in Authorization header
- Check token expiration settings

---

## 📝 Additional Configuration

### Production Deployment

**Update authorized origins in Google Cloud Console:**
```
https://yourdomain.com
https://www.yourdomain.com
```

**Update environment variables:**
```env
# Frontend
VITE_GOOGLE_CLIENT_ID=your-production-client-id

# Backend
GOOGLE_CLIENT_ID=your-production-client-id
```

**Enable HTTPS:**
- Google OAuth requires HTTPS in production
- Use services like Let's Encrypt for free SSL certificates

### Optional: Account Linking

To allow users to link their Google account to an existing email/password account:

1. Add "Link Google Account" button in Profile/Settings
2. Verify user is authenticated before linking
3. Update user record to add `googleId`
4. Set `provider='BOTH'` or maintain the original

---

## 📚 Resources

- [Google Identity Services Documentation](https://developers.google.com/identity/gsi/web)
- [Google API Client for Java](https://developers.google.com/api-client-library/java/)
- [OAuth 2.0 Best Practices](https://datatracker.ietf.org/doc/html/draft-ietf-oauth-security-topics)

---

## ✅ Completion Checklist

- [ ] Google Cloud project created
- [ ] OAuth consent screen configured
- [ ] OAuth client ID created
- [ ] Client ID added to frontend `.env`
- [ ] Client ID added to backend environment
- [ ] Backend `/auth/google` endpoint implemented
- [ ] User model has `googleId` and `provider` fields
- [ ] Tested sign up with Google
- [ ] Tested sign in with Google
- [ ] Tested error scenarios
- [ ] Verified account conflict handling
- [ ] Tested logout
- [ ] Verified user data isolation

---

## 🎉 Success!

Once all steps are complete, users can:
1. Sign up with Google using one click
2. Sign in with Google seamlessly
3. Have their profile picture automatically set
4. Use both email/password and Google authentication
5. Maintain separate accounts if needed

The implementation follows OAuth 2.0 best practices and provides a secure, user-friendly authentication experience.
