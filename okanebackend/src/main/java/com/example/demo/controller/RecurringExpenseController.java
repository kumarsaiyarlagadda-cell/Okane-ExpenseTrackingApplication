package com.example.demo.controller;

import java.security.Principal;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import com.example.demo.entity.RecurringExpense;
import com.example.demo.entity.User;
import com.example.demo.service.RecurringExpenseService;
import com.example.demo.service.UserService;

@RestController
@RequestMapping("/recurring-expenses")
public class RecurringExpenseController {

    private final RecurringExpenseService recurringExpenseService;
    private final UserService userService;

    public RecurringExpenseController(RecurringExpenseService recurringExpenseService, UserService userService) {
        this.recurringExpenseService = recurringExpenseService;
        this.userService = userService;
    }

    @GetMapping
    public ResponseEntity<List<RecurringExpense>> getRecurringExpenses(Principal principal) {
        User user = userService.getUserByEmail(principal.getName());
        return ResponseEntity.ok(recurringExpenseService.getRecurringExpensesByUser(user));
    }

    @PostMapping
    public ResponseEntity<RecurringExpense> createRecurringExpense(@RequestBody RecurringExpense recurring, Principal principal) {
        User user = userService.getUserByEmail(principal.getName());
        return ResponseEntity.ok(recurringExpenseService.saveRecurringExpense(recurring, user));
    }

    @PutMapping("/{id}")
    public ResponseEntity<RecurringExpense> updateRecurringExpense(@PathVariable("id") Integer id, @RequestBody RecurringExpense recurring, Principal principal) {
        User user = userService.getUserByEmail(principal.getName());
        return ResponseEntity.ok(recurringExpenseService.updateRecurringExpense(id, recurring, user));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteRecurringExpense(@PathVariable("id") Integer id, Principal principal) {
        User user = userService.getUserByEmail(principal.getName());
        recurringExpenseService.deleteRecurringExpense(id, user);
        return ResponseEntity.ok().build();
    }
}
