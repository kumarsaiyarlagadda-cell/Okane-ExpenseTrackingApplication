package com.example.demo.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.demo.dto.AuthResponse;
import com.example.demo.dto.GoogleAuthRequest;
import com.example.demo.dto.LoginRequest;
import com.example.demo.dto.SignupRequest;
import com.example.demo.dto.UserDto;
import com.example.demo.entity.User;
import com.example.demo.exception.GoogleAuthenticationException;
import com.example.demo.service.GoogleAuthService;
import com.example.demo.service.UserService;
import com.example.demo.util.JwtUtil;

import jakarta.validation.Valid;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/auth")
@Validated
public class AuthController {

    private final UserService userService;
    private final GoogleAuthService googleAuthService;
    private final JwtUtil jwtUtil;
    private final com.example.demo.service.NotificationService notificationService;

    public AuthController(UserService userService, GoogleAuthService googleAuthService, JwtUtil jwtUtil, com.example.demo.service.NotificationService notificationService) {
        this.userService = userService;
        this.googleAuthService = googleAuthService;
        this.jwtUtil = jwtUtil;
        this.notificationService = notificationService;
    }

    @PostMapping("/signup")
    public ResponseEntity<?> signup(@Valid @RequestBody SignupRequest request) {
        try {
            User user = new User();
            user.setFullName(request.getFullName());
            user.setEmail(request.getEmail());
            user.setPassword(request.getPassword());
            user.setPhone(request.getPhone());
            user.setCurrency(request.getCurrency());

            User saved = userService.saveUser(user);
            String token = jwtUtil.generateToken(saved);
            UserDto userDto = UserDto.fromEntity(saved);

            Map<String, Object> response = new HashMap<>();
            response.put("message", "User registered successfully");
            response.put("token", token);
            response.put("user", userDto);
            response.put("onboardingCompleted", Boolean.TRUE.equals(saved.getOnboardingCompleted()));
            return new ResponseEntity<>(response, HttpStatus.CREATED);
        } catch (Exception e) {
            Map<String, String> err = new HashMap<>();
            err.put("error", e.getMessage());
            return new ResponseEntity<>(err, HttpStatus.BAD_REQUEST);
        }
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest request) {
        User user = userService.loginUser(request.getEmail(), request.getPassword());

        if (user == null) {
            Map<String, String> err = new HashMap<>();
            err.put("error", "Invalid email or password");
            return new ResponseEntity<>(err, HttpStatus.UNAUTHORIZED);
        }

        String token = jwtUtil.generateToken(user);
        UserDto userDto = UserDto.fromEntity(user);
        notificationService.createSecurity(user, "New sign-in", "A new sign-in to your Okane account was detected.", "security:login:" + System.currentTimeMillis());

        return ResponseEntity.ok(new AuthResponse(
                token,
                "Login Successful",
                userDto,
                Boolean.TRUE.equals(user.getOnboardingCompleted())));
    }

    @PostMapping("/google")
    public ResponseEntity<?> googleLogin(@Valid @RequestBody GoogleAuthRequest request) {
        try {
            AuthResponse response = googleAuthService.authenticateWithGoogle(request.getIdToken());
            return ResponseEntity.ok(response);
        } catch (GoogleAuthenticationException ex) {
            Map<String, String> err = new HashMap<>();
            err.put("error", ex.getMessage());
            return new ResponseEntity<>(err, HttpStatus.UNAUTHORIZED);
        }
    }
}
