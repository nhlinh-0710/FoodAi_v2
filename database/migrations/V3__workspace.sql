CREATE TABLE owned_images (
  image_url VARCHAR(768) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  user_id BIGINT NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id), INDEX ix_image_owner(user_id,created_at)
);
CREATE TABLE meal_receipts (
  user_id BIGINT NOT NULL, request_id CHAR(36) CHARACTER SET ascii NOT NULL,
  payload_hash BINARY(32) NOT NULL, meal_id BIGINT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY(user_id,request_id), FOREIGN KEY(user_id) REFERENCES users(id),
  FOREIGN KEY(meal_id) REFERENCES diary_meals(id) ON DELETE SET NULL
);
CREATE TABLE kitchen_plans (
  user_id BIGINT NOT NULL, recipe_id BIGINT NOT NULL, people TINYINT NOT NULL,
  pantry JSON NOT NULL, checked_items JSON NOT NULL, revision BIGINT NOT NULL,
  PRIMARY KEY(user_id, recipe_id), FOREIGN KEY(user_id) REFERENCES users(id),
  CHECK (people BETWEEN 1 AND 20), CHECK (recipe_id > 0), CHECK (revision>0)
);
CREATE INDEX ix_history_record ON diary_meals (user_id, local_meal_date, eaten_at_utc);
