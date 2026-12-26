package com.example.demo.controller;

import java.security.Principal;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;
import com.example.demo.dto.CategoryDto;
import com.example.demo.entity.User;
import com.example.demo.service.CategoryService;
import com.example.demo.service.UserService;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/categories")
@Validated
public class CategoryController {

    private final CategoryService categoryService;
    private final UserService userService;

    public CategoryController(CategoryService categoryService, UserService userService) {
        this.categoryService = categoryService;
        this.userService = userService;
    }

    @GetMapping
    public ResponseEntity<List<CategoryDto>> getCategories(Principal principal) {
        User user = userService.getUserByEmail(principal.getName());
        userService.seedDefaultCategories(user);
        return ResponseEntity.ok(categoryService.getCategoriesByUser(user));
    }

    @PostMapping
    public ResponseEntity<CategoryDto> createCategory(@Valid @RequestBody CategoryDto dto, Principal principal) {
        User user = userService.getUserByEmail(principal.getName());
        return ResponseEntity.ok(categoryService.createCategory(dto, user));
    }

    @PutMapping("/{id}")
    public ResponseEntity<CategoryDto> updateCategory(@PathVariable("id") Integer id, @Valid @RequestBody CategoryDto dto, Principal principal) {
        User user = userService.getUserByEmail(principal.getName());
        return ResponseEntity.ok(categoryService.updateCategory(id, dto, user));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteCategory(@PathVariable("id") Integer id, Principal principal) {
        User user = userService.getUserByEmail(principal.getName());
        categoryService.deleteCategory(id, user);
        return ResponseEntity.ok().build();
    }
}
