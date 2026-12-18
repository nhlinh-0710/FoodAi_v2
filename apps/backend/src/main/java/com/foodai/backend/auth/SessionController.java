package com.foodai.backend.auth;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;

@RestController
public record SessionController(JdbcTemplate jdbc) {
    @PostMapping("/api/v1/session/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(@AuthenticationPrincipal CurrentUser user) {
        jdbc.update("UPDATE users SET token_version=token_version+1 WHERE id=? AND token_version=?",user.userId(),user.tokenVersion());
    }
}
