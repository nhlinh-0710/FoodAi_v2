# FoodAI 2.0 • TEST RESULTS

- **A** Frontend v1 253 + 76, kiểm tra danh mục 16 đạt.

- **B** Docker engine và Compose đã phản hồi.

- **C** npm install hoàn tất.

- **D** 20/20/178/444, 11/137/30. Không user hay bữa ăn.

- **E** Chờ regression HTTP.

- **F** 14 unittest. Chín ảnh qua HTTP tại docs/evidence/ai.jsonl.

- **G** Có kiểm thử JUnit và Chromium, cần xác minh với MySQL.

- **H** Bếp đã lưu kế hoạch qua trình duyệt.

- **I** Kiểm thử điều hướng, câu hỏi nhật ký trong Chromium.

- **J** Đã tải các màn quản trị ở bảy viewport.

- **K** 10 Vitest, lint, typecheck, build. npm audit 0.

- **L** Compose hợp lệ. Bốn container khỏe, stop/start 29 giây. Nạp dump vào schema riêng. PowerShell 7 Linux đã parse.

- **M** 592 JUnit chọn lọc, 16 catalog, 14 AI, 13 web, 5 Playwright trong các lượt riêng. 203 ảnh, 58 axe.

- **N** 593 JUnit, 13 Vitest, 14 AI, 16 catalog, 5 ca Playwright đạt. Kiểm chứng 4 vòng Gacha qua HTTP. 32/36 AT và 17/30 gate đạt.

- **R2** 594 JUnit chọn lọc đạt cả hai lượt. Ca pilot riêng lỗi tệp ngoài kho. Đạt 13 Vitest, 14 AI, 16 catalog, 8 Playwright. Kiểm tra 72 lượt axe, 175 lượt liên kết bàn phím. SQL và 66 ảnh khôi phục riêng khớp.

- **R3** 594 JUnit, 13 Vitest, 7 ca Chromium, 14 unit AI, 9 ảnh khớp R2 và OSV 151 gói. Xem docs/evidence.

- **R3.1** 598 JUnit, 16 test dữ liệu, 13 Vitest, 10 ca Chromium, 6 tập API, 83 ảnh và 7 bảng khớp sau khởi động lại.

- **R3.2** Cài mới từ ZIP, suy luận thật, 8 ca Chromium trong CI, stop/start, restart, tạo lại container đều đạt ở 9cd3489. Đã thử khôi phục riêng V5.
