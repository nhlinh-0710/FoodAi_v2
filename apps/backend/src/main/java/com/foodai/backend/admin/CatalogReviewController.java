package com.foodai.backend.admin;

import com.foodai.backend.auth.CurrentUser;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import tools.jackson.databind.JsonNode;

@RestController
@RequestMapping("/api/v1/admin/governance")
public record CatalogReviewController(CatalogReviewService reviews) {
    @GetMapping("/targets/{kind}/{id}")
    public Object target(@AuthenticationPrincipal CurrentUser actor, @PathVariable String kind, @PathVariable long id) {
        AdminAuthorization.require(actor);
        return reviews.target(kind, id);
    }

    @GetMapping("/reviews")
    public Object list(@AuthenticationPrincipal CurrentUser actor, @RequestParam(defaultValue="PENDING") String state,
                       @RequestParam(defaultValue="0") int page) {
        AdminAuthorization.require(actor);
        return reviews.list(state, page, actor.userId());
    }

    @PostMapping("/targets/{kind}/{id}/reviews")
    public Object propose(@AuthenticationPrincipal CurrentUser actor, @PathVariable String kind, @PathVariable long id,
                          @RequestHeader(value="If-Match",required=false) String match,
                          @RequestHeader(value="Idempotency-Key",required=false) String key,
                          @RequestBody JsonNode body) {
        return reviews.propose(actor, kind, id, match, key, body);
    }

    @PostMapping("/reviews/{id}/decision")
    public Object decide(@AuthenticationPrincipal CurrentUser actor, @PathVariable long id,
                         @RequestHeader(value="If-Match",required=false) String match,
                         @RequestHeader(value="Idempotency-Key",required=false) String key,
                         @RequestBody JsonNode body) {
        return reviews.decide(actor, id, match, key, body);
    }
}
