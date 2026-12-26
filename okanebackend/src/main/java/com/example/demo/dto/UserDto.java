package com.example.demo.dto;

import java.time.LocalDateTime;

import com.example.demo.entity.AuthProvider;
import com.example.demo.entity.User;

public class UserDto {

    private Integer userId;
    private String fullName;
    private String email;
    private String phone;
    private String currency;
    private String roleName;
    private String provider;
    private String profilePicture;
    private Boolean emailVerified;
    private Boolean onboardingCompleted;
    private String occupation;
    private String country;
    private Double monthlyIncome;
    private Double monthlyBudget;
    private String financialGoals;
    private String notificationPreference;
    private String themePreference;
    private LocalDateTime createdAt;

    public UserDto() {
    }

    public static UserDto fromEntity(User user) {
        UserDto dto = new UserDto();
        dto.setUserId(user.getUserId());
        dto.setFullName(user.getFullName());
        dto.setEmail(user.getEmail());
        dto.setPhone(user.getPhone());
        dto.setCurrency(user.getCurrency());
        dto.setRoleName(user.getRole() != null ? user.getRole().getRoleName() : "ROLE_USER");
        dto.setProvider(user.getProvider() != null ? user.getProvider().name() : AuthProvider.LOCAL.name());
        dto.setProfilePicture(user.getProfilePicture());
        dto.setEmailVerified(user.getEmailVerified());
        dto.setOnboardingCompleted(user.getOnboardingCompleted());
        dto.setOccupation(user.getOccupation());
        dto.setCountry(user.getCountry());
        dto.setMonthlyIncome(user.getMonthlyIncome());
        dto.setMonthlyBudget(user.getMonthlyBudget());
        dto.setFinancialGoals(user.getFinancialGoals());
        dto.setNotificationPreference(user.getNotificationPreference());
        dto.setThemePreference(user.getThemePreference());
        dto.setCreatedAt(user.getCreatedAt());
        return dto;
    }

    public Integer getUserId() {
        return userId;
    }

    public void setUserId(Integer userId) {
        this.userId = userId;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getCurrency() {
        return currency;
    }

    public void setCurrency(String currency) {
        this.currency = currency;
    }

    public String getRoleName() {
        return roleName;
    }

    public void setRoleName(String roleName) {
        this.roleName = roleName;
    }

    public String getProvider() {
        return provider;
    }

    public void setProvider(String provider) {
        this.provider = provider;
    }

    public String getProfilePicture() {
        return profilePicture;
    }

    public void setProfilePicture(String profilePicture) {
        this.profilePicture = profilePicture;
    }

    public Boolean getEmailVerified() {
        return emailVerified;
    }

    public void setEmailVerified(Boolean emailVerified) {
        this.emailVerified = emailVerified;
    }

    public Boolean getOnboardingCompleted() {
        return onboardingCompleted;
    }

    public void setOnboardingCompleted(Boolean onboardingCompleted) {
        this.onboardingCompleted = onboardingCompleted;
    }

    public String getOccupation() {
        return occupation;
    }

    public void setOccupation(String occupation) {
        this.occupation = occupation;
    }

    public String getCountry() {
        return country;
    }

    public void setCountry(String country) {
        this.country = country;
    }

    public Double getMonthlyIncome() {
        return monthlyIncome;
    }

    public void setMonthlyIncome(Double monthlyIncome) {
        this.monthlyIncome = monthlyIncome;
    }

    public Double getMonthlyBudget() {
        return monthlyBudget;
    }

    public void setMonthlyBudget(Double monthlyBudget) {
        this.monthlyBudget = monthlyBudget;
    }

    public String getFinancialGoals() {
        return financialGoals;
    }

    public void setFinancialGoals(String financialGoals) {
        this.financialGoals = financialGoals;
    }

    public String getNotificationPreference() {
        return notificationPreference;
    }

    public void setNotificationPreference(String notificationPreference) {
        this.notificationPreference = notificationPreference;
    }

    public String getThemePreference() {
        return themePreference;
    }

    public void setThemePreference(String themePreference) {
        this.themePreference = themePreference;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}
