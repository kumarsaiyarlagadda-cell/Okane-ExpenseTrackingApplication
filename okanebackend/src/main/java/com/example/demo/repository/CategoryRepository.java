package com.example.demo.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import com.example.demo.entity.Category;
import com.example.demo.entity.User;
import java.util.List;

public interface CategoryRepository extends JpaRepository<Category, Integer> {
    List<Category> findByUser(User user);
    List<Category> findByUserAndType(User user, String type);
}
