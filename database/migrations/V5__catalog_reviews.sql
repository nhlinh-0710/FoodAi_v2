-- Each suggestion has at most one decision. Keep historical values after approval.
CREATE TABLE catalog_reviews (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    kind VARCHAR(16) NOT NULL,
    target_id BIGINT NOT NULL,
    item_key VARCHAR(190) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
    item_name VARCHAR(255) NOT NULL,
    base_version CHAR(64) NOT NULL,
    before_json JSON NOT NULL,
    proposed_json JSON NOT NULL,
    reason VARCHAR(500) NOT NULL,
    author_id BIGINT NOT NULL,
    request_key CHAR(36) NOT NULL,
    request_hash CHAR(64) NOT NULL,
    created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    state VARCHAR(12) NOT NULL DEFAULT 'PENDING',
    reviewer_id BIGINT NULL,
    decision_key CHAR(36) NULL,
    decision_hash CHAR(64) NULL,
    decision_note VARCHAR(500) NULL,
    decided_at TIMESTAMP(3) NULL,
    CONSTRAINT chk_review_kind CHECK (kind IN ('recipes','prices','sources') AND target_id > 0),
    CONSTRAINT chk_review_decision CHECK (
        (state='PENDING' AND reviewer_id IS NULL AND decision_key IS NULL AND decision_hash IS NULL
             AND decision_note IS NULL AND decided_at IS NULL)
        OR (state IN ('APPROVED','REJECTED','WITHDRAWN') AND reviewer_id IS NOT NULL AND decision_key IS NOT NULL
             AND decision_hash IS NOT NULL AND decision_note IS NOT NULL AND decided_at IS NOT NULL
             AND ((state='WITHDRAWN' AND author_id=reviewer_id) OR (state<>'WITHDRAWN' AND author_id<>reviewer_id)))
    ),
    UNIQUE KEY uq_review_request(author_id, request_key),
    UNIQUE KEY uq_review_decision(reviewer_id, decision_key),
    INDEX ix_review_pending(state, id),
    INDEX ix_review_publication(kind, state, item_key, id),
    FOREIGN KEY (author_id) REFERENCES users(id),
    FOREIGN KEY (reviewer_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
