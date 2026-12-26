package com.example.demo.controller;

import java.security.Principal;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;
import com.example.demo.dto.SavingsGoalDto;
import com.example.demo.entity.User;
import com.example.demo.service.SavingsGoalService;
import com.example.demo.service.UserService;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/goals")
@Validated
public class SavingsGoalController {

    private final SavingsGoalService savingsGoalService;
    private final UserService userService;

    public SavingsGoalController(SavingsGoalService savingsGoalService, UserService userService) {
        this.savingsGoalService = savingsGoalService;
        this.userService = userService;
    }

    @GetMapping
    public ResponseEntity<List<SavingsGoalDto>> getGoals(Principal principal) {
        User user = userService.getUserByEmail(principal.getName());
        return ResponseEntity.ok(savingsGoalService.getSavingsGoalsByUser(user));
    }

    @PostMapping
    public ResponseEntity<SavingsGoalDto> createGoal(@Valid @RequestBody SavingsGoalDto dto, Principal principal) {
        User user = userService.getUserByEmail(principal.getName());
        return ResponseEntity.ok(savingsGoalService.createSavingsGoal(dto, user));
    }

    @PutMapping("/{id}")
    public ResponseEntity<SavingsGoalDto> updateGoal(
            @PathVariable("id") Integer id,
            @Valid @RequestBody SavingsGoalDto dto,
            Principal principal) {
        User user = userService.getUserByEmail(principal.getName());
        return ResponseEntity.ok(savingsGoalService.updateSavingsGoal(id, dto, user));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteGoal(@PathVariable("id") Integer id, Principal principal) {
        User user = userService.getUserByEmail(principal.getName());
        savingsGoalService.deleteSavingsGoal(id, user);
        return ResponseEntity.ok().build();
    }
}
