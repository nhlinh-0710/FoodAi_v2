# FoodAI 2.0 • SESSION HANDOFF

- **A** Mốc gốc afbb7338. Xem docs/legacy-inventory.csv.

- **B** API_REFERENCE.md là hợp đồng tích hợp.

- **C** Web chia route người dùng và quản trị.

- **D** Xem docs/evidence/clean-db.tsv.

- **E** Xem auth, recognition, infrastructure/nginx.

- **F** Chạy evaluation/smoke.py trong container AI với /fixtures.

- **G** DailyNutritionService và MealConfirmation là điểm vào.

- **H** Kho bếp giữ revision trong MySQL.

- **I** Trợ lý truy vấn tổng ngày và gợi ý có ràng buộc.

- **J** Mutation dùng If-Match và mã idempotency.

- **K** Build bằng npm ci và npm run build.

- **L** Cloud dùng override kiểm thử, không đóng gói override hay secret.

- **M** Đọc docs/evidence, TEST_PLAN và REQUIREMENT_TRACEABILITY_MATRIX trước khi chạy lại.

- **N** Bắt đầu ở reports/FOODAI_V2_FINAL_MASTER_REPORT.md. Dùng trạng thái N cho kết quả cuối. Cụm Cloud dùng override QA riêng.

- **R2** Cụm QA V4 ở 127.0.0.1 cổng 8092. Dùng cặp web và backend mới cùng lúc. Còn G02, G16, G20, G25, G26, G29, G30. Xem báo cáo R2 thay cho kết luận các phase trước.

- **R3** Đọc BAN_GIAO.md. Xem GitHub Actions event push ở HEAD. Cập nhật đồng bộ image và cấu hình Nginx.

- **R3.1** Đọc BAN_GIAO.md. Kiểm tra CI tại SHA đẩy lên. R2 là mốc lịch sử.

- **R3.2** Đọc BAN_GIAO.md, đối chiếu quy trình quét image sau bản vá và ranh giới nghiệm thu Linux.
