package com.example.demo.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import com.example.demo.entity.Role;
import com.example.demo.repository.RoleRepository;

@Component
public class DataInitializer implements CommandLineRunner {

    private final RoleRepository roleRepository;
    private final JdbcTemplate jdbcTemplate;

    public DataInitializer(RoleRepository roleRepository, JdbcTemplate jdbcTemplate) {
        this.roleRepository = roleRepository;
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public void run(String... args) throws Exception {
        repairCategorySchema();

        if (roleRepository.findByRoleName("ROLE_USER").isEmpty()) {
            Role userRole = new Role();
            userRole.setRoleName("ROLE_USER");
            roleRepository.save(userRole);
        }

        if (roleRepository.findByRoleName("ROLE_ADMIN").isEmpty()) {
            Role adminRole = new Role();
            adminRole.setRoleName("ROLE_ADMIN");
            roleRepository.save(adminRole);
        }
    }

    private void repairCategorySchema() {
        jdbcTemplate.execute("ALTER TABLE categories ADD COLUMN IF NOT EXISTS type VARCHAR(20)");
        jdbcTemplate.update("UPDATE categories SET type = 'EXPENSE' WHERE type IS NULL");
        jdbcTemplate.execute("ALTER TABLE categories ALTER COLUMN type SET NOT NULL");
        Integer legacyColumnCount = jdbcTemplate.queryForObject("""
            SELECT COUNT(*)
            FROM information_schema.columns
            WHERE table_name = 'categories' AND column_name = 'category_type'
            """, Integer.class);
        if (legacyColumnCount != null && legacyColumnCount > 0) {
            jdbcTemplate.execute("ALTER TABLE categories ALTER COLUMN category_type DROP NOT NULL");
        }
    }
}
