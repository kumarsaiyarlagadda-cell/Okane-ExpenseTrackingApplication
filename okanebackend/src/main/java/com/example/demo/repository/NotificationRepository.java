package com.example.demo.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import com.example.demo.entity.Notification;
import com.example.demo.entity.User;

public interface NotificationRepository extends JpaRepository<Notification, Integer> {
    List<Notification> findByUserOrderByCreatedAtDesc(User user, Pageable pageable);
    long countByUserAndIsReadFalse(User user);
    Optional<Notification> findByUserAndDedupeKey(User user, String dedupeKey);
    List<Notification> findByUserOrderByCreatedAtDesc(User user);
}
