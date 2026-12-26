package com.example.demo.dto;

import java.util.List;
import java.util.Map;

public class DashboardResponse {
    private Double totalBalance;
    private Double totalIncome;
    private Double totalExpense;
    private Double savings;
    private Double monthlySpending;
    private Double monthlyIncome;
    private List<TransactionDto> recentTransactions;
    private List<Map<String, Object>> chartsData; // List of months with income and expense: [{ "month": "Jan", "income": 4000, "expense": 2400 }]

    public DashboardResponse() {}

    public Double getTotalBalance() {
        return totalBalance;
    }

    public void setTotalBalance(Double totalBalance) {
        this.totalBalance = totalBalance;
    }

    public Double getTotalIncome() {
        return totalIncome;
    }

    public void setTotalIncome(Double totalIncome) {
        this.totalIncome = totalIncome;
    }

    public Double getTotalExpense() {
        return totalExpense;
    }

    public void setTotalExpense(Double totalExpense) {
        this.totalExpense = totalExpense;
    }

    public Double getSavings() {
        return savings;
    }

    public void setSavings(Double savings) {
        this.savings = savings;
    }

    public Double getMonthlySpending() {
        return monthlySpending;
    }

    public void setMonthlySpending(Double monthlySpending) {
        this.monthlySpending = monthlySpending;
    }

    public Double getMonthlyIncome() {
        return monthlyIncome;
    }

    public void setMonthlyIncome(Double monthlyIncome) {
        this.monthlyIncome = monthlyIncome;
    }

    public List<TransactionDto> getRecentTransactions() {
        return recentTransactions;
    }

    public void setRecentTransactions(List<TransactionDto> recentTransactions) {
        this.recentTransactions = recentTransactions;
    }

    public List<Map<String, Object>> getChartsData() {
        return chartsData;
    }

    public void setChartsData(List<Map<String, Object>> chartsData) {
        this.chartsData = chartsData;
    }
}
