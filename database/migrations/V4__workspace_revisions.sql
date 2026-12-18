-- Compare-and-swap aggregate revisions. Old rows and newly inserted items start at zero.
ALTER TABLE diary_meals ADD COLUMN revision BIGINT NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN profile_revision BIGINT NOT NULL DEFAULT 0;
