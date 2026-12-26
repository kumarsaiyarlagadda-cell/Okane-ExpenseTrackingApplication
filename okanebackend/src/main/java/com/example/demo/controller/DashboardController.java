package com.example.demo.controller;

import java.security.Principal;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import com.example.demo.dto.DashboardResponse;
import com.example.demo.entity.User;
import com.example.demo.service.DashboardService;
import com.example.demo.service.UserService;

@RestController
@RequestMapping("/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;
    private final UserService userService;

    public DashboardController(DashboardService dashboardService, UserService userService) {
        this.dashboardService = dashboardService;
        this.userService = userService;
    }

    @GetMapping
    public ResponseEntity<DashboardResponse> getDashboard(Principal principal) {
        User user = userService.getUserByEmail(principal.getName());
        return ResponseEntity.ok(dashboardService.getDashboardData(user));
    }
}
