package com.example.demo.dto;

public class NotificationPreferencesDto {
    private boolean budgetAlerts = true;
    private boolean expenseAlerts = true;
    private boolean incomeAlerts = true;
    private boolean goalReminders = true;
    private boolean recurringPaymentReminders = true;
    private boolean monthlyFinancialSummary = true;
    private boolean savingsMilestones = true;
    private boolean securityAlerts = true;
    private boolean syncNotifications = true;

    public boolean isBudgetAlerts() { return budgetAlerts; }
    public void setBudgetAlerts(boolean value) { budgetAlerts = value; }
    public boolean isExpenseAlerts() { return expenseAlerts; }
    public void setExpenseAlerts(boolean value) { expenseAlerts = value; }
    public boolean isIncomeAlerts() { return incomeAlerts; }
    public void setIncomeAlerts(boolean value) { incomeAlerts = value; }
    public boolean isGoalReminders() { return goalReminders; }
    public void setGoalReminders(boolean value) { goalReminders = value; }
    public boolean isRecurringPaymentReminders() { return recurringPaymentReminders; }
    public void setRecurringPaymentReminders(boolean value) { recurringPaymentReminders = value; }
    public boolean isMonthlyFinancialSummary() { return monthlyFinancialSummary; }
    public void setMonthlyFinancialSummary(boolean value) { monthlyFinancialSummary = value; }
    public boolean isSavingsMilestones() { return savingsMilestones; }
    public void setSavingsMilestones(boolean value) { savingsMilestones = value; }
    public boolean isSecurityAlerts() { return true; }
    public void setSecurityAlerts(boolean ignored) {}
    public boolean isSyncNotifications() { return syncNotifications; }
    public void setSyncNotifications(boolean value) { syncNotifications = value; }
}
