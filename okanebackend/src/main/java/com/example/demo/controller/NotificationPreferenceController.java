package com.example.demo.controller;

import java.security.Principal;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import com.example.demo.dto.NotificationPreferencesDto;
import com.example.demo.entity.User;
import com.example.demo.service.NotificationService;
import com.example.demo.service.UserService;

@RestController
@RequestMapping("/users/notification-preferences")
public class NotificationPreferenceController {
    private final NotificationService notificationService;
    private final UserService userService;

    public NotificationPreferenceController(NotificationService notificationService, UserService userService) {
        this.notificationService = notificationService;
        this.userService = userService;
    }

    @GetMapping
    public ResponseEntity<NotificationPreferencesDto> get(Principal principal) {
        return ResponseEntity.ok(notificationService.getPreferences(user(principal)));
    }

    @PutMapping
    public ResponseEntity<NotificationPreferencesDto> save(
            @RequestBody NotificationPreferencesDto preferences, Principal principal) {
        return ResponseEntity.ok(notificationService.savePreferences(user(principal), preferences));
    }

    private User user(Principal principal) {
        return userService.getUserByEmail(principal.getName());
    }
}
