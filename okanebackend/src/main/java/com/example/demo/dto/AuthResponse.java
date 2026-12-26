package com.example.demo.dto;

public class AuthResponse {

    private String token;
    private String message;
    private UserDto user;
    private boolean onboardingCompleted;

    public AuthResponse() {
    }

    public AuthResponse(String token, String message, UserDto user, boolean onboardingCompleted) {
        this.token = token;
        this.message = message;
        this.user = user;
        this.onboardingCompleted = onboardingCompleted;
    }

    public String getToken() {
        return token;
    }

    public void setToken(String token) {
        this.token = token;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public UserDto getUser() {
        return user;
    }

    public void setUser(UserDto user) {
        this.user = user;
    }

    public boolean isOnboardingCompleted() {
        return onboardingCompleted;
    }

    public void setOnboardingCompleted(boolean onboardingCompleted) {
        this.onboardingCompleted = onboardingCompleted;
    }
}
