# Từ điển dữ liệu MySQL

Kết xuất metadata từ MySQL đang chạy. 32 bảng, 40 khóa ngoại trên 42 cặp cột. Hai khóa ghép ở diary_items và food_portions tham chiếu food_variants qua (variant_id, food_id). Bảng hệ thống Flyway được tính riêng với 31 bảng nghiệp vụ. Kiểu DECIMAL hiển thị cả precision và scale. Xem CHECK, UNIQUE tổ hợp và hành vi ON DELETE trong database/migrations.

## Đối chiếu với bản phát hành v1

| Bảng v1 | Bảng v2 | Thay đổi |
|---|---|---|
| admin_catalog_metadata | admin_catalog_metadata | Giữ tên và mô hình khóa |
| admin_catalog_metadata_history | admin_catalog_metadata_history | Giữ tên và mô hình khóa |
| admin_request_receipts | admin_request_receipts | Giữ tên và mô hình khóa |
| audit_logs | audit_logs | Giữ tên và mô hình khóa |
| auth_codes | auth_codes | Giữ tên và mô hình khóa |
| — | catalog_reviews | Đề xuất, chênh lệch, phiên bản gốc và quyết định của Admin |
| diary_items | diary_items | Giữ tên và mô hình khóa |
| diary_meals | diary_meals | Bổ sung chỉ mục ix_history_record |
| discovery_poi_assessments | discovery_poi_assessments | Giữ tên và mô hình khóa |
| discovery_pois | discovery_pois | Giữ tên và mô hình khóa |
| — | flyway_schema_history | Phiên bản, checksum và lịch sử migration |
| food_aliases | food_aliases | Giữ tên và mô hình khóa |
| food_categories | food_categories | Giữ tên và mô hình khóa |
| food_portions | food_portions | Giữ tên và mô hình khóa |
| food_variants | food_variants | Giữ tên và mô hình khóa |
| foods | foods | Giữ tên và mô hình khóa |
| — | kitchen_plans | Kế hoạch bếp, phiên bản và checklist |
| — | meal_receipts | Khóa lặp và mã băm nội dung xác nhận |
| model_food_classes | model_food_classes | Giữ tên và mô hình khóa |
| — | owned_images | Quyền đọc ảnh theo chủ sở hữu |
| recognition_feedback | recognition_feedback | Giữ tên và mô hình khóa |
| recognition_items | recognition_items | Giữ tên và mô hình khóa |
| recognition_sessions | recognition_sessions | Giữ tên và mô hình khóa |
| recommendation_items | recommendation_items | Giữ tên và mô hình khóa |
| recommendation_runs | recommendation_runs | Giữ tên và mô hình khóa |
| user_allergies | user_allergies | Giữ tên và mô hình khóa |
| user_dietary_preferences | user_dietary_preferences | Giữ tên và mô hình khóa |
| user_goals | user_goals | Giữ tên và mô hình khóa |
| user_profiles | user_profiles | Giữ tên và mô hình khóa |
| user_settings | user_settings | Giữ tên và mô hình khóa |
| users | users | Giữ tên và mô hình khóa |
| weight_logs | weight_logs | Giữ tên và mô hình khóa |

## admin_catalog_metadata

| Trường | Kiểu | NULL | Khóa | Tham chiếu |
|---|---|---|---|---|
| resource_type | varchar(64)  | NO | PRI |  |
| resource_id | bigint  | NO | PRI |  |
| revision | int  | NO |  |  |
| metadata_json | json  | NO |  |  |
| updated_at | datetime(3)  | NO |  |  |

## admin_catalog_metadata_history

| Trường | Kiểu | NULL | Khóa | Tham chiếu |
|---|---|---|---|---|
| id | bigint auto_increment | NO | PRI |  |
| resource_type | varchar(64)  | NO | MUL |  |
| resource_id | bigint  | NO |  |  |
| revision | int  | NO |  |  |
| metadata_json | json  | NO |  |  |
| actor_id | bigint  | NO | MUL |  |
| created_at | datetime(3)  | NO |  |  |

## admin_request_receipts

| Trường | Kiểu | NULL | Khóa | Tham chiếu |
|---|---|---|---|---|
| id | bigint auto_increment | NO | PRI |  |
| actor_id | bigint  | NO | MUL |  |
| method | varchar(16)  | NO |  |  |
| canonical_path_hash | char(64)  | NO |  |  |
| idempotency_key | char(36)  | NO |  |  |
| payload_hash | char(64)  | NO |  |  |
| status | enum('PENDING','COMPLETED')  | NO |  |  |
| http_status | int  | YES |  |  |
| response_json | json  | YES |  |  |
| created_at | datetime(3)  | NO |  |  |
| expires_at | datetime(3)  | NO | MUL |  |

## audit_logs

| Trường | Kiểu | NULL | Khóa | Tham chiếu |
|---|---|---|---|---|
| id | bigint auto_increment | NO | PRI |  |
| actor_user_id | bigint  | YES | MUL | users.id |
| actor_email | varchar(190)  | YES |  |  |
| action_code | varchar(100)  | NO | MUL |  |
| object_type | varchar(80)  | YES |  |  |
| object_id | bigint  | YES |  |  |
| outcome | enum('SUCCESS','FAILURE')  | NO |  |  |
| details_json | json  | YES |  |  |
| created_at | datetime(3) DEFAULT_GENERATED | NO |  |  |

## auth_codes

| Trường | Kiểu | NULL | Khóa | Tham chiếu |
|---|---|---|---|---|
| id | bigint auto_increment | NO | PRI |  |
| user_id | bigint  | NO | MUL | users.id |
| code_hash | char(64)  | NO |  |  |
| purpose | enum('VERIFY_EMAIL','RESET_PASSWORD')  | NO |  |  |
| attempts | smallint unsigned  | NO |  |  |
| expires_at | datetime(3)  | NO |  |  |
| consumed_at | datetime(3)  | YES |  |  |
| created_at | datetime(3) DEFAULT_GENERATED | NO |  |  |

## catalog_reviews

| Trường | Kiểu | NULL | Khóa | Tham chiếu |
|---|---|---|---|---|
| id | bigint auto_increment | NO | PRI |  |
| kind | varchar(16)  | NO | MUL |  |
| target_id | bigint  | NO |  |  |
| item_key | varchar(190)  | NO |  |  |
| item_name | varchar(255)  | NO |  |  |
| base_version | char(64)  | NO |  |  |
| before_json | json  | NO |  |  |
| proposed_json | json  | NO |  |  |
| reason | varchar(500)  | NO |  |  |
| author_id | bigint  | NO | MUL | users.id |
| request_key | char(36)  | NO |  |  |
| request_hash | char(64)  | NO |  |  |
| created_at | timestamp(3) DEFAULT_GENERATED | NO |  |  |
| state | varchar(12)  | NO | MUL |  |
| reviewer_id | bigint  | YES | MUL | users.id |
| decision_key | char(36)  | YES |  |  |
| decision_hash | char(64)  | YES |  |  |
| decision_note | varchar(500)  | YES |  |  |
| decided_at | timestamp(3)  | YES |  |  |

## diary_items

| Trường | Kiểu | NULL | Khóa | Tham chiếu |
|---|---|---|---|---|
| id | bigint auto_increment | NO | PRI |  |
| meal_id | bigint  | NO | MUL | diary_meals.id |
| food_id | bigint  | YES | MUL | foods.id, food_variants.food_id |
| variant_id | bigint  | YES | MUL | food_variants.id |
| recognition_item_id | bigint  | YES | MUL | recognition_items.id |
| food_name_snapshot | varchar(200)  | NO |  |  |
| serving_label_snapshot | varchar(80)  | YES |  |  |
| portion_multiplier | decimal(9,3)  | YES |  |  |
| consumed_grams | decimal(9,2)  | YES |  |  |
| calories_kcal | decimal(10,2)  | YES |  |  |
| protein_g | decimal(10,2)  | YES |  |  |
| carbs_g | decimal(10,2)  | YES |  |  |
| fat_g | decimal(10,2)  | YES |  |  |
| nutrition_snapshot | json  | YES |  |  |
| created_at | datetime(3) DEFAULT_GENERATED | NO |  |  |

## diary_meals

| Trường | Kiểu | NULL | Khóa | Tham chiếu |
|---|---|---|---|---|
| id | bigint auto_increment | NO | PRI |  |
| user_id | bigint  | NO | MUL | users.id |
| meal_type | enum('BREAKFAST','LUNCH','DINNER','SNACK')  | NO |  |  |
| eaten_at_utc | datetime(3)  | NO |  |  |
| local_meal_date | date  | NO |  |  |
| source_type | enum('MANUAL','RECOGNITION','RECOMMENDATION')  | NO |  |  |
| notes | varchar(500)  | YES |  |  |
| created_at | datetime(3) DEFAULT_GENERATED | NO |  |  |
| updated_at | datetime(3) DEFAULT_GENERATED on update CURRENT_TIMESTAMP(3) | NO |  |  |
| revision | bigint  | NO |  |  |

## discovery_poi_assessments

| Trường | Kiểu | NULL | Khóa | Tham chiếu |
|---|---|---|---|---|
| id | bigint auto_increment | NO | PRI |  |
| poi_id | bigint  | NO | MUL | discovery_pois.id |
| policy_version | varchar(20)  | NO |  |  |
| assessed_at | datetime(3)  | NO |  |  |
| tier | enum('SOURCE_BACKED','VERIFIED','REJECTED')  | YES |  |  |
| assessment_state | enum('PENDING','ASSESSED','HOLD')  | NO | MUL |  |
| reasons | json  | NO |  |  |
| soft_flags | json  | YES |  |  |
| hold_reasons | json  | YES |  |  |
| review_priority | tinyint  | YES |  |  |

## discovery_pois

| Trường | Kiểu | NULL | Khóa | Tham chiếu |
|---|---|---|---|---|
| id | bigint auto_increment | NO | PRI |  |
| overture_id | varchar(100)  | NO | UNI |  |
| provider_id | varchar(40)  | NO |  |  |
| name | varchar(255)  | NO |  |  |
| name_folded | varchar(255)  | NO | MUL |  |
| canonical_category | enum('RESTAURANT','CAFE','FAST_FOOD','FOOD_COURT','NOODLE_SHOP','RICE_SHOP','STREET_FOOD','GROCERY_MARKET')  | NO | MUL |  |
| raw_categories | json  | NO |  |  |
| address | varchar(500)  | YES |  |  |
| area_label | varchar(200)  | YES |  |  |
| latitude | decimal(10,7)  | NO | MUL |  |
| longitude | decimal(10,7)  | NO |  |  |
| source_confidence | decimal(5,4)  | YES |  |  |
| source_version | int  | YES |  |  |
| source_attribution | json  | NO |  |  |
| website_url | varchar(2048)  | YES |  |  |
| phone | varchar(50)  | YES |  |  |
| operational_status | enum('UNKNOWN','OPEN','TEMPORARILY_CLOSED','PERMANENTLY_CLOSED')  | NO |  |  |
| menu_evidence | enum('NONE')  | NO |  |  |
| source_raw | json  | YES |  |  |
| ingested_at | datetime(3) DEFAULT_GENERATED | NO |  |  |
| updated_at | datetime(3) DEFAULT_GENERATED on update CURRENT_TIMESTAMP(3) | NO |  |  |

## flyway_schema_history

| Trường | Kiểu | NULL | Khóa | Tham chiếu |
|---|---|---|---|---|
| installed_rank | int  | NO | PRI |  |
| version | varchar(50)  | YES |  |  |
| description | varchar(200)  | NO |  |  |
| type | varchar(20)  | NO |  |  |
| script | varchar(1000)  | NO |  |  |
| checksum | int  | YES |  |  |
| installed_by | varchar(100)  | NO |  |  |
| installed_on | timestamp DEFAULT_GENERATED | NO |  |  |
| execution_time | int  | NO |  |  |
| success | tinyint(1)  | NO | MUL |  |

## food_aliases

| Trường | Kiểu | NULL | Khóa | Tham chiếu |
|---|---|---|---|---|
| id | bigint auto_increment | NO | PRI |  |
| food_id | bigint  | NO | MUL | foods.id |
| alias_name | varchar(200)  | NO | MUL |  |
| language_tag | varchar(12)  | NO |  |  |

## food_categories

| Trường | Kiểu | NULL | Khóa | Tham chiếu |
|---|---|---|---|---|
| id | bigint auto_increment | NO | PRI |  |
| name_vi | varchar(100)  | NO | UNI |  |
| name_en | varchar(100)  | YES |  |  |

## food_portions

| Trường | Kiểu | NULL | Khóa | Tham chiếu |
|---|---|---|---|---|
| id | bigint auto_increment | NO | PRI |  |
| food_id | bigint  | NO | MUL | foods.id, food_variants.food_id |
| variant_id | bigint  | YES | MUL | food_variants.id |
| scope_variant_id | bigint STORED GENERATED | YES |  |  |
| portion_key | enum('SMALL','MEDIUM','LARGE')  | NO |  |  |
| label_vi | varchar(80)  | NO |  |  |
| serving_unit | varchar(40)  | NO |  |  |
| grams | decimal(9,2)  | NO |  |  |
| weight_basis | enum('ESTIMATED_SERVING','MEASURED_REFERENCE','MANUFACTURER_LABEL')  | NO |  |  |
| basis_note | varchar(500)  | YES |  |  |
| display_order | int  | NO |  |  |
| is_active | tinyint(1)  | NO |  |  |
| created_at | datetime(3) DEFAULT_GENERATED | NO |  |  |
| updated_at | datetime(3) DEFAULT_GENERATED on update CURRENT_TIMESTAMP(3) | NO |  |  |

## food_variants

| Trường | Kiểu | NULL | Khóa | Tham chiếu |
|---|---|---|---|---|
| id | bigint auto_increment | NO | PRI |  |
| food_id | bigint  | NO | MUL | foods.id |
| variant_key | varchar(80)  | NO |  |  |
| name_vi | varchar(200)  | NO |  |  |
| description | text  | YES |  |  |
| aliases_vi | json  | YES |  |  |
| ai_variant_keys | json  | YES |  |  |
| is_other | tinyint(1)  | NO |  |  |
| display_order | int  | NO |  |  |
| is_active | tinyint(1)  | NO |  |  |
| nutrition_status | enum('PENDING','AVAILABLE')  | NO |  |  |
| calories_per_100g_kcal | decimal(8,2)  | YES |  |  |
| protein_per_100g_g | decimal(8,2)  | YES |  |  |
| carbs_per_100g_g | decimal(8,2)  | YES |  |  |
| fat_per_100g_g | decimal(8,2)  | YES |  |  |
| data_quality | enum('DEMO_UNVERIFIED','ESTIMATED','VERIFIED')  | YES |  |  |
| estimation_method | enum('DIRECT_REFERENCE','RECIPE_CALCULATION','MANUFACTURER_LABEL','LABORATORY')  | YES |  |  |
| verification_status | enum('UNVERIFIED','SECONDARY_SOURCE_UNVERIFIED','PRIMARY_SOURCE_VERIFIED')  | NO |  |  |
| nutrition_source | varchar(1000)  | YES |  |  |
| nutrition_basis | json  | YES |  |  |
| created_at | datetime(3) DEFAULT_GENERATED | NO |  |  |
| updated_at | datetime(3) DEFAULT_GENERATED on update CURRENT_TIMESTAMP(3) | NO |  |  |

## foods

| Trường | Kiểu | NULL | Khóa | Tham chiếu |
|---|---|---|---|---|
| id | bigint auto_increment | NO | PRI |  |
| category_id | bigint  | YES | MUL | food_categories.id |
| name_vi | varchar(200)  | NO | MUL |  |
| name_en | varchar(200)  | YES |  |  |
| region_vi | varchar(120)  | YES |  |  |
| description | text  | YES |  |  |
| ingredients_summary | text  | YES |  |  |
| image_url | varchar(1024)  | YES |  |  |
| standard_serving_label | varchar(80)  | NO |  |  |
| nutrition_status | enum('PENDING','AVAILABLE')  | NO |  |  |
| catalog_key | varchar(100)  | YES | UNI |  |
| standard_serving_grams | decimal(9,2)  | YES |  |  |
| calories_per_100g_kcal | decimal(8,2)  | YES |  |  |
| protein_per_100g_g | decimal(8,2)  | YES |  |  |
| carbs_per_100g_g | decimal(8,2)  | YES |  |  |
| fat_per_100g_g | decimal(8,2)  | YES |  |  |
| data_quality | enum('DEMO_UNVERIFIED','ESTIMATED','VERIFIED')  | YES |  |  |
| catalog_status | enum('DRAFT','PUBLISHED','ARCHIVED')  | NO |  |  |
| nutrition_source | varchar(500)  | YES |  |  |
| created_by | bigint  | YES | MUL | users.id |
| updated_by | bigint  | YES | MUL | users.id |
| created_at | datetime(3) DEFAULT_GENERATED | NO |  |  |
| updated_at | datetime(3) DEFAULT_GENERATED on update CURRENT_TIMESTAMP(3) | NO |  |  |

## kitchen_plans

| Trường | Kiểu | NULL | Khóa | Tham chiếu |
|---|---|---|---|---|
| user_id | bigint  | NO | PRI | users.id |
| recipe_id | bigint  | NO | PRI |  |
| people | tinyint  | NO |  |  |
| pantry | json  | NO |  |  |
| checked_items | json  | NO |  |  |
| revision | bigint  | NO |  |  |

## meal_receipts

| Trường | Kiểu | NULL | Khóa | Tham chiếu |
|---|---|---|---|---|
| user_id | bigint  | NO | PRI | users.id |
| request_id | char(36)  | NO | PRI |  |
| payload_hash | binary(32)  | NO |  |  |
| meal_id | bigint  | YES | MUL | diary_meals.id |
| created_at | timestamp DEFAULT_GENERATED | YES |  |  |

## model_food_classes

| Trường | Kiểu | NULL | Khóa | Tham chiếu |
|---|---|---|---|---|
| id | bigint auto_increment | NO | PRI |  |
| model_version | varchar(100)  | NO | MUL |  |
| class_label | varchar(200)  | NO |  |  |
| food_id | bigint  | NO | MUL | foods.id |

## owned_images

| Trường | Kiểu | NULL | Khóa | Tham chiếu |
|---|---|---|---|---|
| image_url | varchar(768)  | NO | PRI |  |
| user_id | bigint  | NO | MUL | users.id |
| created_at | timestamp DEFAULT_GENERATED | YES |  |  |

## recognition_feedback

| Trường | Kiểu | NULL | Khóa | Tham chiếu |
|---|---|---|---|---|
| id | bigint auto_increment | NO | PRI |  |
| recognition_item_id | bigint  | NO | MUL | recognition_items.id |
| user_id | bigint  | NO | MUL | users.id |
| previous_food_id | bigint  | YES | MUL | foods.id |
| corrected_food_id | bigint  | YES | MUL | foods.id |
| previous_portion_multiplier | decimal(9,3)  | YES |  |  |
| corrected_portion_multiplier | decimal(9,3)  | YES |  |  |
| correction_note | varchar(500)  | YES |  |  |
| created_at | datetime(3) DEFAULT_GENERATED | NO |  |  |

## recognition_items

| Trường | Kiểu | NULL | Khóa | Tham chiếu |
|---|---|---|---|---|
| id | bigint auto_increment | NO | PRI |  |
| session_id | bigint  | NO | MUL | recognition_sessions.id |
| predicted_food_id | bigint  | YES | MUL | foods.id |
| predicted_label | varchar(200)  | YES |  |  |
| selected_food_id | bigint  | YES | MUL | foods.id |
| confidence_score | decimal(6,5)  | YES |  |  |
| bbox_x | decimal(7,6)  | YES |  |  |
| bbox_y | decimal(7,6)  | YES |  |  |
| bbox_width | decimal(7,6)  | YES |  |  |
| bbox_height | decimal(7,6)  | YES |  |  |
| detection_metadata | json  | YES |  |  |
| estimated_grams | decimal(9,2)  | YES |  |  |
| portion_multiplier | decimal(9,3)  | YES |  |  |
| portion_method | enum('AI_ESTIMATE','REFERENCE_OBJECT','MANUAL','UNKNOWN')  | NO |  |  |
| portion_confidence | decimal(6,5)  | YES |  |  |
| explanation | varchar(1000)  | YES |  |  |
| item_status | enum('PREDICTED','CONFIRMED','REJECTED')  | NO |  |  |
| created_at | datetime(3) DEFAULT_GENERATED | NO |  |  |
| updated_at | datetime(3) DEFAULT_GENERATED on update CURRENT_TIMESTAMP(3) | NO |  |  |

## recognition_sessions

| Trường | Kiểu | NULL | Khóa | Tham chiếu |
|---|---|---|---|---|
| id | bigint auto_increment | NO | PRI |  |
| user_id | bigint  | NO | MUL | users.id |
| image_url | varchar(1024)  | NO |  |  |
| cloudinary_public_id | varchar(255)  | YES |  |  |
| mime_type | varchar(100)  | YES |  |  |
| file_size_bytes | bigint  | YES |  |  |
| status | enum('UPLOADED','PROCESSING','COMPLETED','REJECTED','FAILED')  | NO | MUL |  |
| rejection_reason | varchar(500)  | YES |  |  |
| model_version | varchar(100)  | YES |  |  |
| error_code | varchar(100)  | YES |  |  |
| created_at | datetime(3) DEFAULT_GENERATED | NO |  |  |
| finished_at | datetime(3)  | YES |  |  |

## recommendation_items

| Trường | Kiểu | NULL | Khóa | Tham chiếu |
|---|---|---|---|---|
| id | bigint auto_increment | NO | PRI |  |
| run_id | bigint  | NO | MUL | recommendation_runs.id |
| food_id | bigint  | YES | MUL | foods.id |
| rank_position | smallint unsigned  | NO |  |  |
| relevance_score | decimal(7,5)  | YES |  |  |
| reason_text | varchar(1000)  | YES |  |  |
| created_at | datetime(3) DEFAULT_GENERATED | NO |  |  |

## recommendation_runs

| Trường | Kiểu | NULL | Khóa | Tham chiếu |
|---|---|---|---|---|
| id | bigint auto_increment | NO | PRI |  |
| user_id | bigint  | NO | MUL | users.id |
| goal_id | bigint  | YES | MUL | user_goals.id |
| target_date | date  | NO |  |  |
| target_meal_type | enum('BREAKFAST','LUNCH','DINNER','SNACK')  | YES |  |  |
| remaining_calories_kcal | decimal(10,2)  | YES |  |  |
| algorithm_version | varchar(80)  | YES |  |  |
| created_at | datetime(3) DEFAULT_GENERATED | NO |  |  |

## user_allergies

| Trường | Kiểu | NULL | Khóa | Tham chiếu |
|---|---|---|---|---|
| id | bigint auto_increment | NO | PRI |  |
| user_id | bigint  | NO | MUL | users.id |
| allergen_key | varchar(64)  | NO |  |  |
| allergen_label | varchar(120)  | NO |  |  |
| created_at | datetime(3) DEFAULT_GENERATED | NO |  |  |

## user_dietary_preferences

| Trường | Kiểu | NULL | Khóa | Tham chiếu |
|---|---|---|---|---|
| id | bigint auto_increment | NO | PRI |  |
| user_id | bigint  | NO | MUL | users.id |
| preference_key | varchar(64)  | NO |  |  |
| preference_label | varchar(120)  | NO |  |  |
| created_at | datetime(3) DEFAULT_GENERATED | NO |  |  |

## user_goals

| Trường | Kiểu | NULL | Khóa | Tham chiếu |
|---|---|---|---|---|
| id | bigint auto_increment | NO | PRI |  |
| user_id | bigint  | NO | MUL | users.id |
| goal_type | enum('LOSE','MAINTAIN','GAIN')  | NO |  |  |
| target_weight_kg | decimal(7,2)  | YES |  |  |
| daily_calories_kcal | decimal(9,2)  | NO |  |  |
| protein_target_g | decimal(9,2)  | NO |  |  |
| carbs_target_g | decimal(9,2)  | NO |  |  |
| fat_target_g | decimal(9,2)  | NO |  |  |
| estimated_bmr_kcal | decimal(9,2)  | YES |  |  |
| estimated_tdee_kcal | decimal(9,2)  | YES |  |  |
| calculation_method | varchar(80)  | YES |  |  |
| effective_from | date  | NO |  |  |
| effective_to | date  | YES |  |  |
| created_at | datetime(3) DEFAULT_GENERATED | NO |  |  |

## user_profiles

| Trường | Kiểu | NULL | Khóa | Tham chiếu |
|---|---|---|---|---|
| user_id | bigint  | NO | PRI | users.id |
| age_years | smallint unsigned  | YES |  |  |
| biological_sex | enum('MALE','FEMALE','UNSPECIFIED')  | NO |  |  |
| height_cm | decimal(6,2)  | YES |  |  |
| current_weight_kg | decimal(7,2)  | YES |  |  |
| activity_level | enum('SEDENTARY','LIGHT','MODERATE','ACTIVE','VERY_ACTIVE')  | YES |  |  |
| avatar_url | varchar(1024)  | YES |  |  |
| onboarding_status | enum('NOT_STARTED','SKIPPED','COMPLETED')  | NO |  |  |
| onboarding_completed_at | datetime(3)  | YES |  |  |
| age_group | enum('UNSPECIFIED','CHILD','TEEN','ADULT','SENIOR')  | NO |  |  |
| allergy_declaration_status | enum('UNDECLARED','NONE_DECLARED','HAS_ALLERGIES')  | NO |  |  |
| updated_at | datetime(3) DEFAULT_GENERATED on update CURRENT_TIMESTAMP(3) | NO |  |  |

## user_settings

| Trường | Kiểu | NULL | Khóa | Tham chiếu |
|---|---|---|---|---|
| user_id | bigint  | NO | PRI | users.id |
| timezone_name | varchar(64)  | NO |  |  |
| energy_unit | enum('KCAL','KJ')  | NO |  |  |
| weight_unit | enum('KG','LB')  | NO |  |  |
| daily_reminders_enabled | tinyint(1)  | NO |  |  |
| dietary_notes | varchar(1000)  | YES |  |  |
| updated_at | datetime(3) DEFAULT_GENERATED on update CURRENT_TIMESTAMP(3) | NO |  |  |

## users

| Trường | Kiểu | NULL | Khóa | Tham chiếu |
|---|---|---|---|---|
| id | bigint auto_increment | NO | PRI |  |
| full_name | varchar(150)  | NO |  |  |
| email | varchar(190)  | NO | UNI |  |
| password_hash | varchar(255)  | NO |  |  |
| role | enum('USER','ADMIN')  | NO |  |  |
| account_status | enum('ACTIVE','SUSPENDED','DELETED')  | NO |  |  |
| email_verified_at | datetime(3)  | YES |  |  |
| token_version | int  | NO |  |  |
| created_at | datetime(3) DEFAULT_GENERATED | NO |  |  |
| updated_at | datetime(3) DEFAULT_GENERATED on update CURRENT_TIMESTAMP(3) | NO |  |  |
| profile_revision | bigint  | NO |  |  |

## weight_logs

| Trường | Kiểu | NULL | Khóa | Tham chiếu |
|---|---|---|---|---|
| id | bigint auto_increment | NO | PRI |  |
| user_id | bigint  | NO | MUL | users.id |
| weight_kg | decimal(7,2)  | NO |  |  |
| measured_at_utc | datetime(3)  | NO |  |  |
| created_at | datetime(3) DEFAULT_GENERATED | NO |  |  |
