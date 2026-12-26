package com.example.demo.service;

import java.util.List;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import com.example.demo.dto.SavingsGoalDto;
import com.example.demo.entity.SavingsGoal;
import com.example.demo.entity.User;
import com.example.demo.repository.SavingsGoalRepository;

@Service
public class SavingsGoalService {

    private final SavingsGoalRepository savingsGoalRepository;
    private final NotificationService notificationService;

    public SavingsGoalService(SavingsGoalRepository savingsGoalRepository, NotificationService notificationService) {
        this.savingsGoalRepository = savingsGoalRepository;
        this.notificationService = notificationService;
    }

    public List<SavingsGoalDto> getSavingsGoalsByUser(User user) {
        return savingsGoalRepository.findByUser(user).stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    public SavingsGoalDto createSavingsGoal(SavingsGoalDto dto, User user) {
        SavingsGoal goal = new SavingsGoal();
        goal.setGoalName(dto.getGoalName());
        goal.setTargetAmount(dto.getTargetAmount());
        goal.setCurrentAmount(dto.getCurrentAmount());
        goal.setDeadline(dto.getDeadline());
        goal.setUser(user);

        SavingsGoal saved = savingsGoalRepository.save(goal);
        notificationService.afterGoal(saved, 0);
        return convertToDto(saved);
    }

    public SavingsGoalDto updateSavingsGoal(Integer goalId, SavingsGoalDto dto, User user) {
        SavingsGoal goal = savingsGoalRepository.findById(goalId)
                .orElseThrow(() -> new RuntimeException("Savings Goal not found"));

        if (!goal.getUser().getUserId().equals(user.getUserId())) {
            throw new RuntimeException("Access denied");
        }

        double previousPercentage = goal.getTargetAmount() == null || goal.getTargetAmount() <= 0
                ? 0 : (goal.getCurrentAmount() == null ? 0 : goal.getCurrentAmount()) / goal.getTargetAmount() * 100;
        goal.setGoalName(dto.getGoalName());
        goal.setTargetAmount(dto.getTargetAmount());
        goal.setCurrentAmount(dto.getCurrentAmount());
        goal.setDeadline(dto.getDeadline());

        SavingsGoal updated = savingsGoalRepository.save(goal);
        notificationService.afterGoal(updated, previousPercentage);
        return convertToDto(updated);
    }

    public void deleteSavingsGoal(Integer goalId, User user) {
        SavingsGoal goal = savingsGoalRepository.findById(goalId)
                .orElseThrow(() -> new RuntimeException("Savings Goal not found"));

        if (!goal.getUser().getUserId().equals(user.getUserId())) {
            throw new RuntimeException("Access denied");
        }

        savingsGoalRepository.delete(goal);
    }

    public SavingsGoalDto convertToDto(SavingsGoal goal) {
        SavingsGoalDto dto = new SavingsGoalDto();
        dto.setGoalId(goal.getGoalId());
        dto.setGoalName(goal.getGoalName());
        dto.setTargetAmount(goal.getTargetAmount());
        dto.setCurrentAmount(goal.getCurrentAmount());
        dto.setDeadline(goal.getDeadline());
        return dto;
    }
}
