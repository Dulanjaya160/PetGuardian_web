package com.petguardian.util;

import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
@Profile({"disabled"})
public class SchemaCleaner {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @PostConstruct
    public void cleanSchema() {
        System.out.println("Cleaning database schema for dev profile...");
        try {
            jdbcTemplate.execute("SET FOREIGN_KEY_CHECKS = 0;");
            jdbcTemplate.execute("DROP TABLE IF EXISTS vaccinations;");
            jdbcTemplate.execute("DROP TABLE IF EXISTS medical_records;");
            jdbcTemplate.execute("DROP TABLE IF EXISTS pet_passports;");
            jdbcTemplate.execute("SET FOREIGN_KEY_CHECKS = 1;");
            System.out.println("Schema cleaned successfully.");
        } catch (Exception e) {
            System.err.println("Error cleaning schema: " + e.getMessage());
        }
    }
}
