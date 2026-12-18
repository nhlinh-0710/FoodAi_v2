package com.foodai.backend.profile.controller;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import tools.jackson.databind.JsonNode;
import org.springframework.web.bind.annotation.RequestHeader;
import com.foodai.backend.auth.CurrentUser;
import com.foodai.backend.profile.dto.GoalPreviewResponse;
import com.foodai.backend.profile.dto.GoalsUpdateRequest;
import com.foodai.backend.profile.dto.MeResponse;
import com.foodai.backend.profile.service.UserService;

/**
 * Every endpoint resolves the identity from the authenticated SecurityContext
 * (JWT filter). No user id is ever accepted from the client, so a user can
 * never read or write another user's profile through this controller.
 */
@RestController
@RequestMapping("/api/v1/me")
public class UserController {

	private final UserService userService;

	public UserController(UserService userService) {
		this.userService = userService;
	}

    public record ProfileEdit(@jakarta.validation.constraints.NotNull JsonNode profile,
                              @jakarta.validation.constraints.NotNull JsonNode settings) {}

    @PatchMapping("/workspace")
    public MeResponse workspace(@AuthenticationPrincipal CurrentUser principal,
            @RequestHeader(value="If-Match", required=false) String revision,
            @jakarta.validation.Valid @RequestBody ProfileEdit edit) {
        long id = principal.userId();
        return userService.change(id, revision, () -> {
            userService.patchSettings(id, edit.settings());
            return userService.patchProfile(id, edit.profile());
        });
    }

	@GetMapping
	MeResponse me(@AuthenticationPrincipal CurrentUser principal) {
		return userService.getMe(principal.userId());
	}

	@PatchMapping("/profile")
	MeResponse patchProfile(@AuthenticationPrincipal CurrentUser principal,
            @RequestHeader(value="If-Match", required=false) String revision, @RequestBody JsonNode body) {
		return userService.change(principal.userId(), revision, () -> userService.patchProfile(principal.userId(), body));
	}

	@PatchMapping("/settings")
	MeResponse patchSettings(@AuthenticationPrincipal CurrentUser principal,
            @RequestHeader(value="If-Match", required=false) String revision, @RequestBody JsonNode body) {
		return userService.change(principal.userId(), revision, () -> userService.patchSettings(principal.userId(), body));
	}

	@PostMapping("/goals/preview")
	GoalPreviewResponse previewGoals(@AuthenticationPrincipal CurrentUser principal,
			@jakarta.validation.Valid @RequestBody GoalsUpdateRequest request) {
		return userService.previewGoals(principal.userId(), request);
	}

	@PutMapping("/goals")
	MeResponse putGoals(@AuthenticationPrincipal CurrentUser principal,
            @RequestHeader(value="If-Match", required=false) String revision,
			@jakarta.validation.Valid @RequestBody GoalsUpdateRequest request) {
		if (!Boolean.TRUE.equals(request.eligibilityConfirmed())) {
            throw new com.foodai.backend.common.error.ApiException.BadRequestException("Cần xác nhận điều kiện áp dụng trước khi lưu mục tiêu.");
        }
        return userService.change(principal.userId(), revision, () -> userService.putGoals(principal.userId(), request));
	}
}
