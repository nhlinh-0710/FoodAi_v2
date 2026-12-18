# Kiểm tra toàn vẹn dữ liệu

MySQL 8.0.46. Flyway V1 tạo schema, V2 nạp danh mục, V3 thêm ba bảng và chỉ mục lịch sử. V4 thêm revision trên diary_meals và profile_revision trên users, giá trị đầu là 0. Cả bốn có success = 1. [Nâng cấp](../docs/evidence/upgrade.txt) và [kiểm tra SQL ở schema riêng](../docs/evidence/fresh-sql.txt). Hibernate xác thực schema khi backend khởi động. DB sạch ban đầu có 0 tài khoản và 0 bữa ăn. Không dùng dữ liệu cá nhân từ bản cũ.

| Chỉ tiêu | Kết quả |
|---|---|
| Số bảng | 27 bảng kế thừa, thêm owned_images, kitchen_plans, meal_receipts và flyway_schema_history |
| Khóa và ràng buộc | 31 PK, 15 UNIQUE, 68 CHECK, 38 FK. Hai FK ghép, tổng cộng 40 cặp cột |
| Danh mục | 20 món và 20 nhãn ánh xạ một đối một. 178 khóa biến thể riêng biệt và 444 khẩu phần |
| Chất lượng | 11 VERIFIED, 137 ESTIMATED, 30 PENDING. Giữ trạng thái thiếu |
| Truy vấn phát hiện lỗi | 0 bad_macros, invalid_portions, orphan_diary, bad_receipts và orphan_image ở lần đo |
| EXPLAIN ANALYZE | Lookup theo user_id và local_meal_date dùng covering index ix_history_record, 4 hàng, 1 vòng, 0,00943 đến 0,0115 ms trên mẫu nhỏ |

Hai khóa ghép bảo vệ quan hệ biến thể với món trong diary_items và food_portions. Dữ liệu snapshot trong bữa giúp giữ nguyên cơ sở tính sau khi danh mục thay đổi. Sau sửa đồng thời, đã quan sát một yêu cầu bị từ chối và số liệu bữa cũ không đổi. Kết quả giới hạn bởi phạm vi truy vấn và dữ liệu QA.

Hai file migration nháp không có tiền tố V, chỉ để đối chiếu offline. Không áp dụng thủ công. Không vẽ quan hệ giả cho các trường chỉ được kiểm soát ở tầng ứng dụng. Tài khoản runtime chỉ có SELECT, INSERT, UPDATE, DELETE trên foodai_v2. Tài khoản Flyway riêng. Cần thử thêm nâng cấp và khôi phục kèm volume ảnh trên máy sạch.

[DB mới](../docs/evidence/clean-db.tsv) • [Kiểm tra trực tiếp](../docs/evidence/integrity.tsv) • [Truy vấn](../database/tests/integrity.sql) • [Từ điển](../docs/DATABASE_DATA_DICTIONARY.md) • [ERD](../docs/diagrams/05-erd.mmd) • [Khôi phục](../docs/evidence/restore-check.txt)
