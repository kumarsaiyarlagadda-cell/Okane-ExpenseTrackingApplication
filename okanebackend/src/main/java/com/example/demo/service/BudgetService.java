package com.example.demo.service;

import java.util.List;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import com.example.demo.dto.BudgetDto;
import com.example.demo.entity.Budget;
import com.example.demo.entity.User;
import com.example.demo.repository.BudgetRepository;

@Service
public class BudgetService {

    private final BudgetRepository budgetRepository;
    private final NotificationService notificationService;

    public BudgetService(BudgetRepository budgetRepository, NotificationService notificationService) {
        this.budgetRepository = budgetRepository;
        this.notificationService = notificationService;
    }

    public List<BudgetDto> getBudgetsByUser(User user) {
        return budgetRepository.findByUser(user).stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    public BudgetDto createBudget(BudgetDto dto, User user) {
        // Avoid duplicate budgets for same month and year
        budgetRepository.findByUserAndMonthAndYear(user, dto.getMonth(), dto.getYear())
                .ifPresent(existing -> {
                    throw new RuntimeException("Budget already set for month " + dto.getMonth() + "/" + dto.getYear());
                });

        Budget budget = new Budget();
        budget.setAmount(dto.getAmount());
        budget.setMonth(dto.getMonth());
        budget.setYear(dto.getYear());
        budget.setUser(user);

        Budget saved = budgetRepository.save(budget);
        notificationService.evaluateBudget(user, java.time.LocalDate.of(saved.getYear(), saved.getMonth(), 1));
        return convertToDto(saved);
    }

    public BudgetDto updateBudget(Integer budgetId, BudgetDto dto, User user) {
        Budget budget = budgetRepository.findById(budgetId)
                .orElseThrow(() -> new RuntimeException("Budget not found"));

        if (!budget.getUser().getUserId().equals(user.getUserId())) {
            throw new RuntimeException("Access denied");
        }

        // Check if there is another budget for the new month/year
        budgetRepository.findByUserAndMonthAndYear(user, dto.getMonth(), dto.getYear())
                .ifPresent(existing -> {
                    if (!existing.getBudgetId().equals(budgetId)) {
                        throw new RuntimeException("Budget already set for month " + dto.getMonth() + "/" + dto.getYear());
                    }
                });

        budget.setAmount(dto.getAmount());
        budget.setMonth(dto.getMonth());
        budget.setYear(dto.getYear());

        Budget updated = budgetRepository.save(budget);
        notificationService.evaluateBudget(user, java.time.LocalDate.of(updated.getYear(), updated.getMonth(), 1));
        return convertToDto(updated);
    }

    public void deleteBudget(Integer budgetId, User user) {
        Budget budget = budgetRepository.findById(budgetId)
                .orElseThrow(() -> new RuntimeException("Budget not found"));

        if (!budget.getUser().getUserId().equals(user.getUserId())) {
            throw new RuntimeException("Access denied");
        }

        budgetRepository.delete(budget);
    }

    public BudgetDto convertToDto(Budget budget) {
        BudgetDto dto = new BudgetDto();
        dto.setBudgetId(budget.getBudgetId());
        dto.setAmount(budget.getAmount());
        dto.setMonth(budget.getMonth());
        dto.setYear(budget.getYear());
        return dto;
    }
}
