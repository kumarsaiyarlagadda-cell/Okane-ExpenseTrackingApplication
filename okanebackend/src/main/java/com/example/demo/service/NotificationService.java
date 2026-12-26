package com.example.demo.service;

import java.time.LocalDate;
import java.time.YearMonth;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.example.demo.dto.NotificationDto;
import com.example.demo.dto.NotificationPreferencesDto;
import com.example.demo.entity.Budget;
import com.example.demo.entity.Notification;
import com.example.demo.entity.NotificationType;
import com.example.demo.entity.SavingsGoal;
import com.example.demo.entity.Transaction;
import com.example.demo.entity.User;
import com.example.demo.repository.BudgetRepository;
import com.example.demo.repository.NotificationRepository;
import com.example.demo.repository.RecurringExpenseRepository;
import com.example.demo.repository.SavingsGoalRepository;
import com.example.demo.repository.TransactionRepository;
import com.example.demo.repository.UserRepository;

@Service
public class NotificationService {
    private final NotificationRepository notificationRepository;
    private final TransactionRepository transactionRepository;
    private final BudgetRepository budgetRepository;
    private final SavingsGoalRepository goalRepository;
    private final RecurringExpenseRepository recurringRepository;
    private final UserRepository userRepository;
    private final ObjectMapper objectMapper;

    public NotificationService(
            NotificationRepository notificationRepository,
            TransactionRepository transactionRepository,
            BudgetRepository budgetRepository,
            SavingsGoalRepository goalRepository,
            RecurringExpenseRepository recurringRepository,
            UserRepository userRepository,
            ObjectMapper objectMapper) {
        this.notificationRepository = notificationRepository;
        this.transactionRepository = transactionRepository;
        this.budgetRepository = budgetRepository;
        this.goalRepository = goalRepository;
        this.recurringRepository = recurringRepository;
        this.userRepository = userRepository;
        this.objectMapper = objectMapper;
    }

    public List<NotificationDto> getNotifications(User user, int limit) {
        int safeLimit = Math.max(1, Math.min(limit, 50));
        return notificationRepository.findByUserOrderByCreatedAtDesc(user, PageRequest.of(0, safeLimit))
                .stream().map(NotificationDto::fromEntity).collect(Collectors.toList());
    }

    public long getUnreadCount(User user) {
        return notificationRepository.countByUserAndIsReadFalse(user);
    }

    @Transactional
    public void markRead(Integer id, User user) {
        Notification notification = notificationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Notification not found"));
        assertOwner(notification, user);
        notification.setRead(true);
        notificationRepository.save(notification);
    }

    @Transactional
    public void markAllRead(User user) {
        List<Notification> notifications = notificationRepository.findByUserOrderByCreatedAtDesc(user);
        notifications.forEach(notification -> notification.setRead(true));
        notificationRepository.saveAll(notifications);
    }

    @Transactional
    public void delete(Integer id, User user) {
        Notification notification = notificationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Notification not found"));
        assertOwner(notification, user);
        notificationRepository.delete(notification);
    }

    @Transactional
    public Notification createIfEnabled(
            User user, NotificationType type, String title, String message,
            String priority, String actionUrl, String dedupeKey) {
        if (!isEnabled(user, type)) return null;
        return create(user, type, title, message, priority, actionUrl, dedupeKey);
    }

    @Transactional
    public Notification createSecurity(User user, String title, String message, String dedupeKey) {
        return create(user, NotificationType.SECURITY_ALERT, title, message, "HIGH", "/profile", dedupeKey);
    }

    private Notification create(
            User user, NotificationType type, String title, String message,
            String priority, String actionUrl, String dedupeKey) {
        if (dedupeKey != null && notificationRepository.findByUserAndDedupeKey(user, dedupeKey).isPresent()) {
            return null;
        }
        Notification notification = new Notification();
        notification.setUser(user);
        notification.setType(type);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setPriority(priority);
        notification.setActionUrl(actionUrl);
        notification.setDedupeKey(dedupeKey == null ? type.name() + ":" + System.nanoTime() : dedupeKey);
        return notificationRepository.save(notification);
    }

    public void createSyncStatus(User user) {
        createIfEnabled(user, NotificationType.SYNC_STATUS, "Sync complete",
                "Your Okane data is up to date.", "NORMAL", "/dashboard",
                "sync:" + java.time.LocalDateTime.now().withSecond(0).withNano(0));
    }

    public void afterTransaction(Transaction transaction) {
        User user = transaction.getUser();
        String amount = formatAmount(user, transaction.getAmount());
        boolean income = "INCOME".equalsIgnoreCase(transaction.getType());
        String category = transaction.getCategory() != null ? transaction.getCategory().getCategoryName() : "your account";
        createIfEnabled(
                user,
                income ? NotificationType.INCOME_RECEIVED : NotificationType.EXPENSE_ADDED,
                income ? "Income received" : "Expense added",
                amount + " was added to " + category + ".",
                "NORMAL",
                "/transactions",
                "transaction:" + transaction.getTransactionId());
        evaluateBudget(user, transaction.getTransactionDate() == null ? LocalDate.now() : transaction.getTransactionDate());
    }

    public void evaluateBudget(User user, LocalDate date) {
        Budget budget = budgetRepository.findByUserAndMonthAndYear(user, date.getMonthValue(), date.getYear()).orElse(null);
        if (budget == null || budget.getAmount() == null || budget.getAmount() <= 0) return;
        double spent = transactionRepository.findByUserUserId(user.getUserId()).stream()
                .filter(t -> "EXPENSE".equalsIgnoreCase(t.getType()) && t.getTransactionDate() != null
                        && t.getTransactionDate().getMonthValue() == date.getMonthValue()
                        && t.getTransactionDate().getYear() == date.getYear())
                .mapToDouble(t -> t.getAmount() == null ? 0 : t.getAmount()).sum();
        double percentage = spent / budget.getAmount() * 100;
        int[] thresholds = {75, 90, 100};
        for (int threshold : thresholds) {
            if (percentage < threshold) continue;
            boolean exceeded = threshold == 100;
            String period = YearMonth.of(date.getYear(), date.getMonthValue()).toString();
            createIfEnabled(
                    user,
                    exceeded ? NotificationType.BUDGET_EXCEEDED : NotificationType.BUDGET_WARNING,
                    exceeded ? "Budget exceeded" : "Budget warning",
                    exceeded ? "Your monthly budget has been exceeded."
                            : "You've used " + threshold + "% of your monthly budget.",
                    exceeded ? "HIGH" : "NORMAL",
                    "/budgets",
                    "budget:" + budget.getBudgetId() + ":" + period + ":" + threshold);
        }
    }

    public void afterGoal(SavingsGoal goal, double previousPercentage) {
        User user = goal.getUser();
        double currentPercentage = percentage(goal.getCurrentAmount(), goal.getTargetAmount());
        int[] milestones = {25, 50, 75};
        for (int milestone : milestones) {
            if (previousPercentage < milestone && currentPercentage >= milestone) {
                createIfEnabled(
                        user, NotificationType.GOAL_PROGRESS, "Goal progress",
                        "You've reached " + milestone + "% of your " + goal.getGoalName() + " goal.",
                        "NORMAL", "/savings",
                        "goal:" + goal.getGoalId() + ":milestone:" + milestone);
            }
        }
        if (previousPercentage < 100 && currentPercentage >= 100) {
            createIfEnabled(
                    user, NotificationType.SAVINGS_MILESTONE, "Savings milestone",
                    "You've completed your " + goal.getGoalName() + " goal.",
                    "HIGH", "/savings", "goal:" + goal.getGoalId() + ":milestone:100");
        }
        notifyGoalDeadline(goal);
    }

    public void notifyGoalDeadline(SavingsGoal goal) {
        if (goal.getDeadline() == null || percentage(goal.getCurrentAmount(), goal.getTargetAmount()) >= 100) return;
        long days = ChronoUnit.DAYS.between(LocalDate.now(), goal.getDeadline());
        if (days >= 0 && days <= 7) {
            createIfEnabled(
                    goal.getUser(), NotificationType.GOAL_DEADLINE, "Goal deadline",
                    "Your " + goal.getGoalName() + " goal is due in "
                            + (days == 0 ? "today" : days + " days") + ".",
                    "HIGH", "/savings",
                    "goal:" + goal.getGoalId() + ":deadline:" + goal.getDeadline());
        }
    }

    public void notifyRecurringPayments(User user) {
        recurringRepository.findByUserUserId(user.getUserId()).stream()
                .filter(payment -> "ACTIVE".equalsIgnoreCase(payment.getStatus()) && payment.getNextDueDate() != null)
                .filter(payment -> ChronoUnit.DAYS.between(LocalDate.now(), payment.getNextDueDate()) == 1)
                .forEach(payment -> createIfEnabled(
                        user, NotificationType.RECURRING_PAYMENT, "Upcoming payment",
                        formatAmount(user, payment.getAmount()) + " " + payment.getTitle() + " is due tomorrow.",
                        "HIGH", "/subscriptions",
                        "recurring:" + payment.getRecurringId() + ":" + payment.getNextDueDate()));
    }

    public void refresh(User user) {
        LocalDate today = LocalDate.now();
        evaluateBudget(user, today);
        goalRepository.findByUser(user).forEach(this::notifyGoalDeadline);
        notifyRecurringPayments(user);
    }

    @Scheduled(cron = "0 5 0 * * *")
    public void scheduledNotifications() {
        userRepository.findAll().forEach(user -> {
            refresh(user);
            if (LocalDate.now().getDayOfMonth() == 1) createMonthlySummary(user);
        });
    }

    private void createMonthlySummary(User user) {
        YearMonth month = YearMonth.now().minusMonths(1);
        Map<Boolean, Double> totals = transactionRepository.findByUserUserId(user.getUserId()).stream()
                .filter(t -> t.getTransactionDate() != null && YearMonth.from(t.getTransactionDate()).equals(month))
                .collect(Collectors.groupingBy(
                        t -> "INCOME".equalsIgnoreCase(t.getType()),
                        Collectors.summingDouble(t -> t.getAmount() == null ? 0 : t.getAmount())));
        double income = totals.getOrDefault(true, 0d);
        double expenses = totals.getOrDefault(false, 0d);
        double savings = income - expenses;
        String rate = income > 0 ? String.format("%.1f", savings / income * 100) : "0.0";
        String monthName = month.getMonth().toString().charAt(0)
                + month.getMonth().toString().substring(1).toLowerCase();
        createIfEnabled(
                user, NotificationType.MONTHLY_SUMMARY, "Monthly summary",
                monthName + " summary ready. You saved " + formatAmount(user, savings)
                        + " (" + rate + "% savings rate).",
                "NORMAL", "/reports", "summary:" + month);
    }

    public NotificationPreferencesDto getPreferences(User user) {
        if (user.getNotificationPreference() == null || user.getNotificationPreference().isBlank()) {
            return new NotificationPreferencesDto();
        }
        try {
            return objectMapper.readValue(user.getNotificationPreference(), NotificationPreferencesDto.class);
        } catch (Exception ignored) {
            return new NotificationPreferencesDto();
        }
    }

    @Transactional
    public NotificationPreferencesDto savePreferences(User user, NotificationPreferencesDto preferences) {
        preferences.setSecurityAlerts(true);
        try {
            user.setNotificationPreference(objectMapper.writeValueAsString(preferences));
        } catch (Exception ex) {
            throw new RuntimeException("Unable to save notification preferences", ex);
        }
        userRepository.save(user);
        return preferences;
    }

    private boolean isEnabled(User user, NotificationType type) {
        NotificationPreferencesDto preferences = getPreferences(user);
        return switch (type) {
            case BUDGET_WARNING, BUDGET_EXCEEDED -> preferences.isBudgetAlerts();
            case EXPENSE_ADDED -> preferences.isExpenseAlerts();
            case INCOME_RECEIVED -> preferences.isIncomeAlerts();
            case GOAL_PROGRESS, GOAL_DEADLINE -> preferences.isGoalReminders();
            case RECURRING_PAYMENT -> preferences.isRecurringPaymentReminders();
            case MONTHLY_SUMMARY -> preferences.isMonthlyFinancialSummary();
            case SAVINGS_MILESTONE -> preferences.isSavingsMilestones();
            case SYNC_STATUS -> preferences.isSyncNotifications();
            case SECURITY_ALERT -> true;
        };
    }

    private void assertOwner(Notification notification, User user) {
        if (!notification.getUser().getUserId().equals(user.getUserId())) throw new RuntimeException("Access denied");
    }

    private double percentage(Double current, Double target) {
        return target == null || target <= 0 || current == null ? 0 : current / target * 100;
    }

    private String formatAmount(User user, Double amount) {
        String currency = user.getCurrency() == null ? "INR" : user.getCurrency();
        return currency + " " + String.format("%.2f", amount == null ? 0 : amount);
    }
}
