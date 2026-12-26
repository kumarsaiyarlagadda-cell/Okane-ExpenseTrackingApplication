package com.example.demo.service;

import java.time.LocalDate;
import java.time.format.TextStyle;
import java.util.*;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import com.example.demo.dto.DashboardResponse;
import com.example.demo.dto.TransactionDto;
import com.example.demo.entity.SavingsGoal;
import com.example.demo.entity.Transaction;
import com.example.demo.entity.User;
import com.example.demo.repository.SavingsGoalRepository;
import com.example.demo.repository.TransactionRepository;

@Service
public class DashboardService {

    private final TransactionRepository transactionRepository;
    private final SavingsGoalRepository savingsGoalRepository;
    private final TransactionService transactionService;

    public DashboardService(
            TransactionRepository transactionRepository,
            SavingsGoalRepository savingsGoalRepository,
            TransactionService transactionService) {
        this.transactionRepository = transactionRepository;
        this.savingsGoalRepository = savingsGoalRepository;
        this.transactionService = transactionService;
    }

    public DashboardResponse getDashboardData(User user) {
        List<Transaction> transactions = transactionRepository.findByUserUserId(user.getUserId());
        List<SavingsGoal> savingsGoals = savingsGoalRepository.findByUser(user);

        // Sort transactions by date desc for recent list
        List<Transaction> sortedTransactions = transactions.stream()
                .sorted(Comparator.comparing(Transaction::getTransactionDate).reversed())
                .collect(Collectors.toList());

        List<TransactionDto> recent = sortedTransactions.stream()
                .limit(5)
                .map(transactionService::convertToDto)
                .collect(Collectors.toList());

        double totalIncome = 0.0;
        double totalExpense = 0.0;
        double monthlyIncome = 0.0;
        double monthlySpending = 0.0;

        LocalDate today = LocalDate.now();
        int currentMonth = today.getMonthValue();
        int currentYear = today.getYear();

        for (Transaction t : transactions) {
            double amt = t.getAmount();
            boolean isIncome = "INCOME".equalsIgnoreCase(t.getType());
            boolean isCurrentMonth = t.getTransactionDate().getMonthValue() == currentMonth 
                                  && t.getTransactionDate().getYear() == currentYear;

            if (isIncome) {
                totalIncome += amt;
                if (isCurrentMonth) {
                    monthlyIncome += amt;
                }
            } else {
                totalExpense += amt;
                if (isCurrentMonth) {
                    monthlySpending += amt;
                }
            }
        }

        double totalBalance = totalIncome - totalExpense;

        double savingsSum = savingsGoals.stream()
                .mapToDouble(SavingsGoal::getCurrentAmount)
                .sum();

        // Calculate charts data (grouped by month for the last 6 months)
        List<Map<String, Object>> charts = new ArrayList<>();
        // Let's build map of month-key (e.g. "2026-08") to totals
        Map<String, double[]> monthlyTotals = new LinkedHashMap<>();

        // Generate last 6 months in order
        for (int i = 5; i >= 0; i--) {
            LocalDate mDate = today.minusMonths(i);
            String label = mDate.getMonth().getDisplayName(TextStyle.SHORT, Locale.ENGLISH);
            String key = mDate.getYear() + "-" + String.format("%02d", mDate.getMonthValue());
            monthlyTotals.put(key, new double[]{0.0, 0.0}); // index 0: income, 1: expense
        }

        for (Transaction t : transactions) {
            LocalDate date = t.getTransactionDate();
            String key = date.getYear() + "-" + String.format("%02d", date.getMonthValue());
            if (monthlyTotals.containsKey(key)) {
                double[] totals = monthlyTotals.get(key);
                if ("INCOME".equalsIgnoreCase(t.getType())) {
                    totals[0] += t.getAmount();
                } else {
                    totals[1] += t.getAmount();
                }
            }
        }

        for (Map.Entry<String, double[]> entry : monthlyTotals.entrySet()) {
            String key = entry.getKey();
            int yr = Integer.parseInt(key.split("-")[0]);
            int mn = Integer.parseInt(key.split("-")[1]);
            String monthLabel = LocalDate.of(yr, mn, 1).getMonth().getDisplayName(TextStyle.SHORT, Locale.ENGLISH);

            Map<String, Object> chartPoint = new HashMap<>();
            chartPoint.put("name", monthLabel);
            chartPoint.put("income", entry.getValue()[0]);
            chartPoint.put("expense", entry.getValue()[1]);
            charts.add(chartPoint);
        }

        DashboardResponse response = new DashboardResponse();
        response.setTotalBalance(totalBalance);
        response.setTotalIncome(totalIncome);
        response.setTotalExpense(totalExpense);
        response.setSavings(savingsSum);
        response.setMonthlyIncome(monthlyIncome);
        response.setMonthlySpending(monthlySpending);
        response.setRecentTransactions(recent);
        response.setChartsData(charts);

        return response;
    }
}
