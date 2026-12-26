package com.example.demo.service;

import java.util.List;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import com.example.demo.dto.TransactionDto;
import com.example.demo.entity.Category;
import com.example.demo.entity.Transaction;
import com.example.demo.entity.User;
import com.example.demo.repository.TransactionRepository;

@Service
public class TransactionService {

    private final TransactionRepository transactionRepository;
    private final CategoryService categoryService;
    private final NotificationService notificationService;

    public TransactionService(TransactionRepository transactionRepository, CategoryService categoryService, NotificationService notificationService) {
        this.transactionRepository = transactionRepository;
        this.categoryService = categoryService;
        this.notificationService = notificationService;
    }

    public List<TransactionDto> getTransactionsByUser(User user) {
        return transactionRepository.findByUserUserId(user.getUserId()).stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    public TransactionDto getTransactionById(Integer id, User user) {
        Transaction transaction = transactionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Transaction not found"));

        if (!transaction.getUser().getUserId().equals(user.getUserId())) {
            throw new RuntimeException("Access denied");
        }

        return convertToDto(transaction);
    }

    public TransactionDto saveTransaction(TransactionDto dto, User user) {
        Transaction transaction = new Transaction();
        transaction.setTitle(dto.getTitle());
        transaction.setAmount(dto.getAmount());
        transaction.setType(dto.getType());
        transaction.setDescription(dto.getDescription());
        transaction.setTransactionDate(dto.getTransactionDate());
        transaction.setPaymentMethod(dto.getPaymentMethod() != null ? dto.getPaymentMethod() : "UPI");
        transaction.setUser(user);

        Category category = categoryService.getCategoryEntity(dto.getCategoryId(), user);
        transaction.setCategory(category);

        Transaction saved = transactionRepository.save(transaction);
        notificationService.afterTransaction(saved);
        return convertToDto(saved);
    }

    public TransactionDto updateTransaction(Integer id, TransactionDto dto, User user) {
        Transaction transaction = transactionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Transaction not found"));

        if (!transaction.getUser().getUserId().equals(user.getUserId())) {
            throw new RuntimeException("Access denied");
        }

        transaction.setTitle(dto.getTitle());
        transaction.setAmount(dto.getAmount());
        transaction.setType(dto.getType());
        transaction.setDescription(dto.getDescription());
        transaction.setTransactionDate(dto.getTransactionDate());
        if (dto.getPaymentMethod() != null) {
            transaction.setPaymentMethod(dto.getPaymentMethod());
        }

        Category category = categoryService.getCategoryEntity(dto.getCategoryId(), user);
        transaction.setCategory(category);

        Transaction saved = transactionRepository.save(transaction);
        return convertToDto(saved);
    }

    public void deleteTransaction(Integer id, User user) {
        Transaction transaction = transactionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Transaction not found"));

        if (!transaction.getUser().getUserId().equals(user.getUserId())) {
            throw new RuntimeException("Access denied");
        }

        transactionRepository.delete(transaction);
    }

    public TransactionDto convertToDto(Transaction transaction) {
        TransactionDto dto = new TransactionDto();
        dto.setTransactionId(transaction.getTransactionId());
        dto.setTitle(transaction.getTitle());
        dto.setAmount(transaction.getAmount());
        dto.setType(transaction.getType());
        dto.setDescription(transaction.getDescription());
        dto.setTransactionDate(transaction.getTransactionDate());
        dto.setPaymentMethod(transaction.getPaymentMethod() != null ? transaction.getPaymentMethod() : "UPI");
        if (transaction.getCategory() != null) {
            dto.setCategoryId(transaction.getCategory().getCategoryId());
            dto.setCategoryName(transaction.getCategory().getCategoryName());
        }
        return dto;
    }
}