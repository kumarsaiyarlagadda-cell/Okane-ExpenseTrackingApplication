package com.example.demo.service;

import java.util.Collections;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier;
import com.google.api.client.http.javanet.NetHttpTransport;
import com.google.api.client.json.gson.GsonFactory;
import com.example.demo.dto.AuthResponse;
import com.example.demo.dto.UserDto;
import com.example.demo.entity.AuthProvider;
import com.example.demo.entity.Role;
import com.example.demo.entity.User;
import com.example.demo.exception.GoogleAuthenticationException;
import com.example.demo.repository.RoleRepository;
import com.example.demo.repository.UserRepository;
import com.example.demo.util.JwtUtil;

@Service
public class GoogleAuthService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final JwtUtil jwtUtil;
    private final UserService userService;
    private final GoogleIdTokenVerifier verifier;
    private final NotificationService notificationService;

    public GoogleAuthService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            JwtUtil jwtUtil,
            UserService userService,
            NotificationService notificationService,
            @Value("${google.client-id}") String googleClientId) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.jwtUtil = jwtUtil;
        this.userService = userService;
        this.notificationService = notificationService;
        this.verifier = new GoogleIdTokenVerifier.Builder(
                new NetHttpTransport(),
                GsonFactory.getDefaultInstance())
                .setAudience(Collections.singletonList(googleClientId))
                .build();
    }

    public AuthResponse authenticateWithGoogle(String idToken) {
        GoogleIdToken googleIdToken = verifyIdToken(idToken);
        GoogleIdToken.Payload payload = googleIdToken.getPayload();

        String googleId = payload.getSubject();
        String email = payload.getEmail();
        boolean emailVerified = Boolean.TRUE.equals(payload.getEmailVerified());
        String fullName = (String) payload.get("name");
        String profilePicture = (String) payload.get("picture");

        if (email == null || email.isBlank()) {
            throw new GoogleAuthenticationException("Google account email is missing");
        }

        if (!emailVerified) {
            throw new GoogleAuthenticationException("Google account email is not verified");
        }

        User user = userRepository.findByGoogleId(googleId).orElse(null);

        if (user == null) {
            user = userRepository.findByEmail(email).orElse(null);
        }

        if (user != null) {
            user = linkOrUpdateExistingUser(user, googleId, fullName, profilePicture, emailVerified);
        } else {
            user = createGoogleUser(googleId, email, fullName, profilePicture, emailVerified);
        }

        String token = jwtUtil.generateToken(user);
        UserDto userDto = UserDto.fromEntity(user);
        boolean onboardingCompleted = Boolean.TRUE.equals(user.getOnboardingCompleted());
        notificationService.createSecurity(user, "New sign-in", "A new sign-in to your Okane account was detected.", "security:login:" + System.currentTimeMillis());

        return new AuthResponse(token, "Google authentication successful", userDto, onboardingCompleted);
    }

    private GoogleIdToken verifyIdToken(String idToken) {
        try {
            GoogleIdToken googleIdToken = verifier.verify(idToken);
            if (googleIdToken == null) {
                throw new GoogleAuthenticationException("Invalid Google ID token");
            }
            return googleIdToken;
        } catch (GoogleAuthenticationException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new GoogleAuthenticationException("Failed to verify Google ID token: " + ex.getMessage());
        }
    }

    private User linkOrUpdateExistingUser(
            User user,
            String googleId,
            String fullName,
            String profilePicture,
            boolean emailVerified) {

        if (user.getGoogleId() == null) {
            user.setGoogleId(googleId);
        }

        if (profilePicture != null && !profilePicture.isBlank()) {
            user.setProfilePicture(profilePicture);
        }

        user.setEmailVerified(emailVerified);

        if (fullName != null && !fullName.isBlank()
                && (user.getFullName() == null || user.getFullName().isBlank()
                || user.getFullName().equals(user.getEmail().split("@")[0]))) {
            user.setFullName(fullName);
        }

        return userRepository.save(user);
    }

    private User createGoogleUser(
            String googleId,
            String email,
            String fullName,
            String profilePicture,
            boolean emailVerified) {

        Role role = roleRepository.findByRoleName("ROLE_USER")
                .or(() -> roleRepository.findByRoleName("USER"))
                .orElseThrow(() -> new GoogleAuthenticationException("USER role not found"));

        User user = new User();
        user.setEmail(email);
        user.setGoogleId(googleId);
        user.setProvider(AuthProvider.GOOGLE);
        user.setPassword(null);
        user.setFullName(fullName != null && !fullName.isBlank() ? fullName : email.split("@")[0]);
        user.setProfilePicture(profilePicture);
        user.setEmailVerified(emailVerified);
        user.setOnboardingCompleted(false);
        user.setCurrency("INR");
        user.setRole(role);

        User savedUser = userRepository.save(user);
        userService.seedDefaultCategories(savedUser);
        return savedUser;
    }
}
