package com.example.demo.controller;

import java.security.Principal;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import com.example.demo.dto.NotificationDto;
import com.example.demo.entity.User;
import com.example.demo.service.NotificationService;
import com.example.demo.service.UserService;

@RestController
@RequestMapping("/notifications")
public class NotificationController {
    private final NotificationService notificationService;
    private final UserService userService;

    public NotificationController(NotificationService notificationService, UserService userService) {
        this.notificationService = notificationService;
        this.userService = userService;
    }

    @GetMapping
    public ResponseEntity<List<NotificationDto>> getNotifications(
            Principal principal, @RequestParam(defaultValue = "25") int limit) {
        return ResponseEntity.ok(notificationService.getNotifications(currentUser(principal), limit));
    }

    @GetMapping("/unread-count")
    public ResponseEntity<Long> getUnreadCount(Principal principal) {
        return ResponseEntity.ok(notificationService.getUnreadCount(currentUser(principal)));
    }

    @PatchMapping("/{id}/read")
    public ResponseEntity<Void> markRead(@PathVariable Integer id, Principal principal) {
        notificationService.markRead(id, currentUser(principal));
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/read-all")
    public ResponseEntity<Void> markAllRead(Principal principal) {
        notificationService.markAllRead(currentUser(principal));
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Integer id, Principal principal) {
        notificationService.delete(id, currentUser(principal));
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/sync-status")
    public ResponseEntity<Void> syncStatus(Principal principal) {
        notificationService.createSyncStatus(currentUser(principal));
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/refresh")
    public ResponseEntity<Void> refresh(Principal principal) {
        notificationService.refresh(currentUser(principal));
        return ResponseEntity.noContent().build();
    }

    private User currentUser(Principal principal) {
        User user = userService.getUserByEmail(principal.getName());
        if (user == null) throw new RuntimeException("User not found");
        return user;
    }
}
