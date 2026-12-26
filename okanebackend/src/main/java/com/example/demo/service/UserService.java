package com.example.demo.service;

import java.util.List;
import java.util.Optional;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.demo.dto.OnboardingRequest;
import com.example.demo.dto.ProfileUpdateRequest;
import com.example.demo.entity.AuthProvider;
import com.example.demo.entity.Role;
import com.example.demo.entity.User;
import com.example.demo.repository.CategoryRepository;
import com.example.demo.repository.RoleRepository;
import com.example.demo.repository.UserRepository;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final CategoryRepository categoryRepository;
    private final PasswordEncoder passwordEncoder;
    private final NotificationService notificationService;

    public UserService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            CategoryRepository categoryRepository,
            PasswordEncoder passwordEncoder, NotificationService notificationService) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.categoryRepository = categoryRepository;
        this.passwordEncoder = passwordEncoder;
        this.notificationService = notificationService;
    }

    public User saveUser(User user) {
        if (userRepository.findByEmail(user.getEmail()).isPresent()) {
            throw new RuntimeException("Email already exists");
        }

        if (user.getPhone() != null && !user.getPhone().isBlank()) {
            if (userRepository.findByPhone(user.getPhone()).isPresent()) {
                throw new RuntimeException("Phone number already exists");
            }
        } else {
            user.setPhone(null);
        }

        if (user.getFullName() == null || user.getFullName().isBlank()) {
            user.setFullName(user.getEmail().split("@")[0]);
        }

        if (user.getCurrency() == null || user.getCurrency().isBlank()) {
            user.setCurrency("INR");
        }

        Role role = roleRepository.findByRoleName("ROLE_USER")
                .or(() -> roleRepository.findByRoleName("USER"))
                .orElseThrow(() -> new RuntimeException("USER role not found"));

        user.setRole(role);
        user.setProvider(AuthProvider.LOCAL);
        user.setEmailVerified(false);
        user.setOnboardingCompleted(false);
        user.setPassword(passwordEncoder.encode(user.getPassword()));

        User savedUser = userRepository.save(user);
        seedDefaultCategories(savedUser);
        return savedUser;
    }

    @Transactional
    public void seedDefaultCategories(User user) {
        if (!categoryRepository.findByUser(user).isEmpty()) {
            return;
        }

        String[] incomeCategories = {"Salary", "Freelance", "Investments", "Other Income"};
        String[] expenseCategories = {
            "Food & Dining", "Rent & Housing", "Utilities", "Transportation",
            "Entertainment", "Shopping", "Healthcare", "Education"
        };

        for (String catName : incomeCategories) {
            com.example.demo.entity.Category cat = new com.example.demo.entity.Category();
            cat.setCategoryName(catName);
            cat.setType("INCOME");
            cat.setUser(user);
            categoryRepository.save(cat);
        }

        for (String catName : expenseCategories) {
            com.example.demo.entity.Category cat = new com.example.demo.entity.Category();
            cat.setCategoryName(catName);
            cat.setType("EXPENSE");
            cat.setUser(user);
            categoryRepository.save(cat);
        }
    }

    public List<User> getAllUsers() {
        return userRepository.findAll();
    }

    public User getUserByEmail(String email) {
        return userRepository.findByEmail(email).orElse(null);
    }

    public User getUserByPhone(String phone) {
        return userRepository.findByPhone(phone).orElse(null);
    }

    public User loginUser(String email, String password) {
        User user = userRepository.findByEmail(email).orElse(null);
        if (user == null) {
            return null;
        }

        if (user.getPassword() == null) {
            return null;
        }

        if (!passwordEncoder.matches(password, user.getPassword())) {
            return null;
        }

        return user;
    }

    public User updateProfile(String email, ProfileUpdateRequest request) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        String phone = request.getPhone();
        if (phone != null && !phone.isBlank()) {
            Optional<User> existingUserWithPhone = userRepository.findByPhone(phone);
            if (existingUserWithPhone.isPresent()
                    && !existingUserWithPhone.get().getUserId().equals(user.getUserId())) {
                throw new RuntimeException("Phone number is already taken");
            }
            user.setPhone(phone);
        }

        if (request.getFullName() != null && !request.getFullName().isBlank()) {
            user.setFullName(request.getFullName());
        }

        if (request.getCurrency() != null && !request.getCurrency().isBlank()) {
            user.setCurrency(request.getCurrency());
        }

        if (request.getOccupation() != null && !request.getOccupation().isBlank()) {
            user.setOccupation(request.getOccupation());
        }

        if (request.getCountry() != null && !request.getCountry().isBlank()) {
            user.setCountry(request.getCountry());
        }

        if (request.getMonthlyIncome() != null) {
            user.setMonthlyIncome(request.getMonthlyIncome());
        }

        if (request.getMonthlyBudget() != null) {
            user.setMonthlyBudget(request.getMonthlyBudget());
        }

        if (request.getThemePreference() != null && !request.getThemePreference().isBlank()) {
            user.setThemePreference(request.getThemePreference());
        }

        if (request.getNotificationPreference() != null && !request.getNotificationPreference().isBlank()) {
            user.setNotificationPreference(request.getNotificationPreference());
        }

        return userRepository.save(user);
    }

    public User completeOnboarding(String email, OnboardingRequest request) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (request.getCurrency() != null && !request.getCurrency().isBlank()) {
            user.setCurrency(request.getCurrency());
        }

        if (request.getCountry() != null && !request.getCountry().isBlank()) {
            user.setCountry(request.getCountry());
        }

        if (request.getOccupation() != null && !request.getOccupation().isBlank()) {
            user.setOccupation(request.getOccupation());
        }

        if (request.getMonthlyIncome() != null) {
            user.setMonthlyIncome(request.getMonthlyIncome());
        }

        if (request.getMonthlyBudget() != null) {
            user.setMonthlyBudget(request.getMonthlyBudget());
        }

        if (request.getFinancialGoals() != null && !request.getFinancialGoals().isEmpty()) {
            user.setFinancialGoals(String.join(",", request.getFinancialGoals()));
        }

        if (request.getNotificationPreference() != null && !request.getNotificationPreference().isBlank()) {
            user.setNotificationPreference(request.getNotificationPreference());
        }

        if (request.getThemePreference() != null && !request.getThemePreference().isBlank()) {
            user.setThemePreference(request.getThemePreference());
        }

        if (request.getFullName() != null && !request.getFullName().isBlank()) {
            user.setFullName(request.getFullName());
        }

        user.setOnboardingCompleted(true);
        return userRepository.save(user);
    }

    public void changePassword(String email, String currentPassword, String newPassword) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (user.getProvider() == AuthProvider.GOOGLE && user.getPassword() == null) {
            throw new RuntimeException("Password change is not available for Google sign-in accounts");
        }

        if (user.getPassword() == null) {
            throw new RuntimeException("Password change is not available for this account");
        }

        if (!passwordEncoder.matches(currentPassword, user.getPassword())) {
            throw new RuntimeException("Incorrect current password");
        }

        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);
        notificationService.createSecurity(user, "Password changed", "Your Okane password was changed successfully.", "security:password:" + System.currentTimeMillis());
    }
}
