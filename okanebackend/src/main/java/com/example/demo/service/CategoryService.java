package com.example.demo.service;

import java.util.List;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import com.example.demo.dto.CategoryDto;
import com.example.demo.entity.Category;
import com.example.demo.entity.User;
import com.example.demo.repository.CategoryRepository;

@Service
public class CategoryService {

    private final CategoryRepository categoryRepository;

    public CategoryService(CategoryRepository categoryRepository) {
        this.categoryRepository = categoryRepository;
    }

    public List<CategoryDto> getCategoriesByUser(User user) {
        return categoryRepository.findByUser(user).stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    public CategoryDto createCategory(CategoryDto dto, User user) {
        Category category = new Category();
        category.setCategoryName(dto.getCategoryName());
        category.setType(dto.getType());
        category.setUser(user);
        Category saved = categoryRepository.save(category);
        return convertToDto(saved);
    }

    public CategoryDto updateCategory(Integer categoryId, CategoryDto dto, User user) {
        Category category = categoryRepository.findById(categoryId)
                .orElseThrow(() -> new RuntimeException("Category not found"));

        if (!category.getUser().getUserId().equals(user.getUserId())) {
            throw new RuntimeException("Access denied");
        }

        category.setCategoryName(dto.getCategoryName());
        category.setType(dto.getType());
        Category updated = categoryRepository.save(category);
        return convertToDto(updated);
    }

    public void deleteCategory(Integer categoryId, User user) {
        Category category = categoryRepository.findById(categoryId)
                .orElseThrow(() -> new RuntimeException("Category not found"));

        if (!category.getUser().getUserId().equals(user.getUserId())) {
            throw new RuntimeException("Access denied");
        }

        categoryRepository.delete(category);
    }

    public Category getCategoryEntity(Integer categoryId, User user) {
        Category category = categoryRepository.findById(categoryId)
                .orElseThrow(() -> new RuntimeException("Category not found"));

        if (!category.getUser().getUserId().equals(user.getUserId())) {
            throw new RuntimeException("Access denied");
        }
        return category;
    }

    public CategoryDto convertToDto(Category category) {
        return new CategoryDto(category.getCategoryId(), category.getCategoryName(), category.getType());
    }
}
