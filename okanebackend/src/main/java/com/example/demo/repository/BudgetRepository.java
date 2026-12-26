package com.example.demo.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import com.example.demo.entity.Budget;
import com.example.demo.entity.User;
import java.util.List;
import java.util.Optional;

public interface BudgetRepository extends JpaRepository<Budget, Integer> {
    List<Budget> findByUser(User user);
    Optional<Budget> findByUserAndMonthAndYear(User user, Integer month, Integer year);
}
