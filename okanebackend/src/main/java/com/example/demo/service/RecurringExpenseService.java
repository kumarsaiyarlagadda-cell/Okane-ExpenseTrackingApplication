package com.example.demo.service;

import java.util.List;
import org.springframework.stereotype.Service;
import com.example.demo.entity.RecurringExpense;
import com.example.demo.entity.User;
import com.example.demo.repository.RecurringExpenseRepository;

@Service
public class RecurringExpenseService {

    private final RecurringExpenseRepository recurringExpenseRepository;
    private final NotificationService notificationService;

    public RecurringExpenseService(RecurringExpenseRepository recurringExpenseRepository, NotificationService notificationService) {
        this.recurringExpenseRepository = recurringExpenseRepository;
        this.notificationService = notificationService;
    }

    public List<RecurringExpense> getRecurringExpensesByUser(User user) {
        return recurringExpenseRepository.findByUserUserId(user.getUserId());
    }

    public RecurringExpense saveRecurringExpense(RecurringExpense recurring, User user) {
        recurring.setUser(user);
        if (recurring.getStatus() == null || recurring.getStatus().isBlank()) {
            recurring.setStatus("ACTIVE");
        }
        if (recurring.getFrequency() == null || recurring.getFrequency().isBlank()) {
            recurring.setFrequency("MONTHLY");
        }
        RecurringExpense saved = recurringExpenseRepository.save(recurring);
        notificationService.notifyRecurringPayments(user);
        return saved;
    }

    public RecurringExpense updateRecurringExpense(Integer id, RecurringExpense updated, User user) {
        RecurringExpense existing = recurringExpenseRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Recurring expense not found"));

        if (!existing.getUser().getUserId().equals(user.getUserId())) {
            throw new RuntimeException("Access denied");
        }

        existing.setTitle(updated.getTitle());
        existing.setAmount(updated.getAmount());
        existing.setCategoryName(updated.getCategoryName());
        existing.setFrequency(updated.getFrequency());
        existing.setNextDueDate(updated.getNextDueDate());
        existing.setPaymentMethod(updated.getPaymentMethod());
        if (updated.getStatus() != null) {
            existing.setStatus(updated.getStatus());
        }

        RecurringExpense saved = recurringExpenseRepository.save(existing);
        notificationService.notifyRecurringPayments(user);
        return saved;
    }

    public void deleteRecurringExpense(Integer id, User user) {
        RecurringExpense existing = recurringExpenseRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Recurring expense not found"));

        if (!existing.getUser().getUserId().equals(user.getUserId())) {
            throw new RuntimeException("Access denied");
        }

        recurringExpenseRepository.delete(existing);
    }
}
