package com.example.demo.controller;

import java.security.Principal;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;
import com.example.demo.dto.TransactionDto;
import com.example.demo.entity.User;
import com.example.demo.service.TransactionService;
import com.example.demo.service.UserService;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/transactions")
@Validated
public class TransactionController {

    private final TransactionService transactionService;
    private final UserService userService;

    public TransactionController(TransactionService transactionService, UserService userService) {
        this.transactionService = transactionService;
        this.userService = userService;
    }

    @GetMapping
    public ResponseEntity<List<TransactionDto>> getTransactions(Principal principal) {
        User user = userService.getUserByEmail(principal.getName());
        return ResponseEntity.ok(transactionService.getTransactionsByUser(user));
    }

    @GetMapping("/{id}")
    public ResponseEntity<TransactionDto> getTransactionById(@PathVariable("id") Integer id, Principal principal) {
        User user = userService.getUserByEmail(principal.getName());
        return ResponseEntity.ok(transactionService.getTransactionById(id, user));
    }

    @PostMapping
    public ResponseEntity<TransactionDto> createTransaction(@Valid @RequestBody TransactionDto dto, Principal principal) {
        User user = userService.getUserByEmail(principal.getName());
        return ResponseEntity.ok(transactionService.saveTransaction(dto, user));
    }

    @PutMapping("/{id}")
    public ResponseEntity<TransactionDto> updateTransaction(
            @PathVariable("id") Integer id,
            @Valid @RequestBody TransactionDto dto,
            Principal principal) {
        User user = userService.getUserByEmail(principal.getName());
        return ResponseEntity.ok(transactionService.updateTransaction(id, dto, user));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteTransaction(@PathVariable("id") Integer id, Principal principal) {
        User user = userService.getUserByEmail(principal.getName());
        transactionService.deleteTransaction(id, user);
        return ResponseEntity.ok().build();
    }
}