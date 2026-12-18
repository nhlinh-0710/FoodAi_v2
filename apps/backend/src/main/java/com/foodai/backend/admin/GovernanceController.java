package com.foodai.backend.admin;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import com.foodai.backend.auth.CurrentUser;

@RestController
@RequestMapping("/api/v1/admin/governance")
public record GovernanceController(JdbcTemplate jdbc) {
    @GetMapping("/sources")
    public Object sources(@AuthenticationPrincipal CurrentUser actor){
        AdminAuthorization.require(actor);
        return jdbc.queryForList("""
            SELECT id, name_vi AS nameVi, nutrition_source AS nutritionSource, verification_status AS verificationStatus,
            data_quality AS dataQuality, nutrition_status AS nutritionStatus, estimation_method AS estimationMethod
            FROM food_variants ORDER BY food_id, display_order
        """);
    }
    @GetMapping("/history")
    public Object history(@AuthenticationPrincipal CurrentUser actor, @RequestParam(defaultValue="0") int page){
        AdminAuthorization.require(actor);
        return jdbc.queryForList("""
            SELECT id,resource_type AS resourceType,resource_id AS resourceId,revision,actor_id AS actorId,
            created_at AS createdAt,CAST(metadata_json AS CHAR) AS metadata
            FROM admin_catalog_metadata_history ORDER BY id DESC LIMIT 50 OFFSET ?
        """,Math.max(0L,page*50L));
    }
}
