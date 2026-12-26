package com.example.demo.controller;

import java.security.Principal;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;
import com.example.demo.dto.BudgetDto;
import com.example.demo.entity.User;
import com.example.demo.service.BudgetService;
import com.example.demo.service.UserService;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/budgets")
@Validated
public class BudgetController {

    private final BudgetService budgetService;
    private final UserService userService;

    public BudgetController(BudgetService budgetService, UserService userService) {
        this.budgetService = budgetService;
        this.userService = userService;
    }

    @GetMapping
    public ResponseEntity<List<BudgetDto>> getBudgets(Principal principal) {
        User user = userService.getUserByEmail(principal.getName());
        return ResponseEntity.ok(budgetService.getBudgetsByUser(user));
    }

    @PostMapping
    public ResponseEntity<BudgetDto> createBudget(@Valid @RequestBody BudgetDto dto, Principal principal) {
        User user = userService.getUserByEmail(principal.getName());
        return ResponseEntity.ok(budgetService.createBudget(dto, user));
    }

    @PutMapping("/{id}")
    public ResponseEntity<BudgetDto> updateBudget(
            @PathVariable("id") Integer id,
            @Valid @RequestBody BudgetDto dto,
            Principal principal) {
        User user = userService.getUserByEmail(principal.getName());
        return ResponseEntity.ok(budgetService.updateBudget(id, dto, user));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteBudget(@PathVariable("id") Integer id, Principal principal) {
        User user = userService.getUserByEmail(principal.getName());
        budgetService.deleteBudget(id, user);
        return ResponseEntity.ok().build();
    }
}
