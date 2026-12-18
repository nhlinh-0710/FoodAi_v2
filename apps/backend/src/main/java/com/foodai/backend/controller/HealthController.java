package com.foodai.backend.controller;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;

@RestController
public record HealthController(JdbcTemplate db) {
    @GetMapping("/api/health")
    public ResponseEntity<?> checkHealth() {
        try {
            db.queryForObject("SELECT 1 FROM flyway_schema_history WHERE success = 1 LIMIT 1",Integer.class);
            return ResponseEntity.ok(Map.of("status","OK","database","AVAILABLE"));
        } catch (org.springframework.dao.DataAccessException ex) {
            return ResponseEntity.status(503).body(Map.of("status","DEGRADED","database","UNAVAILABLE"));
        }
    }
}
