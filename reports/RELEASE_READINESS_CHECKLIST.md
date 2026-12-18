# Nghiệm thu phát hành

**FOODAI_V2_PARTIALLY_COMPLETE_WITH_BLOCKERS**

23 PASS, 5 NOT_VERIFIED, 2 BLOCKED trong 30 gate. PASS được giới hạn bởi ca đã chạy trong cột bằng chứng. NOT_VERIFIED cần bổ sung kiểm thử hoặc chức năng. BLOCKED có trở ngại ngăn nghiệm thu tiếp. [Đối chiếu AT-01 đến AT-36](../docs/REQUIREMENT_TRACEABILITY_MATRIX.md).

| Gate | Nội dung | Kết quả | Bằng chứng và phần còn thiếu |
|---|---|---|---|
| G01 | SOURCE_ARCHITECTURE | PASS | Cây nguồn độc lập, bốn dịch vụ có kiểm tra health và sơ đồ kiến trúc. [Đối chiếu](ARCHITECTURE_DECISION_RECORDS.md) |
| G02 | LEGACY_FEATURE_PARITY | NOT_VERIFIED | Chưa có toàn bộ nghiệm thu Capstone, parity UI, Admin và tình huống staging. [Đối chiếu](LEGACY_FEATURE_PARITY_REPORT.md) |
| G03 | DATABASE_SCHEMA_AND_MIGRATION | PASS | Nâng Flyway V3 lên V4 trên dữ liệu cũ. Hibernate kiểm schema. Đã thử SQL V1–V4 trên schema rỗng, đổi đúng tên đích trong ba điều kiện bảo vệ. [Đối chiếu](DATABASE_INTEGRITY_REPORT.md) |
| G04 | CATALOG_DATA_INTEGRITY | PASS | 20 nhãn riêng, 178 biến thể riêng, 444 khẩu phần. Không có lỗi trong các kiểm tra danh mục. Giữ rõ trạng thái thiếu. [Đối chiếu](DATABASE_INTEGRITY_REPORT.md) |
| G05 | AUTHENTICATION | PASS | Đăng ký, đăng nhập, từ chối JWT lỗi, thu hồi khi đăng xuất, khóa và kích hoạt lại. [Đối chiếu](SECURITY_ACCEPTANCE_REPORT.md) |
| G06 | AUTHORIZATION | PASS | Ngăn User gọi API Admin, truy cập chéo bữa, ảnh, bếp và hạ quyền Admin cuối trong ca thử. [Đối chiếu](SECURITY_ACCEPTANCE_REPORT.md) |
| G07 | AI_REAL_INFERENCE | PASS | Đã nạp checkpoint thật và chạy suy luận HTTP. Chưa có đánh giá độc lập về độ chính xác. [Đối chiếu](AI_EVALUATION_REPORT.md) |
| G08 | MULTI_FOOD_HITL | PASS | Ảnh bàn ăn thật có hai vùng. Có bỏ, sửa, nhập tay, nhiều vùng trùng lớp và không tự ghi. [Đối chiếu](AI_EVALUATION_REPORT.md) |
| G09 | NUTRITION_CALCULATION | PASS | Đối chiếu 12 cấu hình khẩu phần, 3 giá trị gram, 7 đầu vào sai và dữ liệu thiếu. [Đối chiếu](BUSINESS_LOGIC_ACCEPTANCE.md) |
| G10 | DAILY_NUTRITION_SYNC | PASS | AT-11 khớp 18 trường giữa tổng ngày và 6 API tại 6 lần đối chiếu. Trợ lý trả đúng tổng các ngày đủ dữ liệu. [Đối chiếu](BUSINESS_LOGIC_ACCEPTANCE.md) |
| G11 | RECOMMENDATION_ENGINE | PASS | Đã kiểm bốn loại bữa, giá tối đa, danh sách loại trừ, hai nhóm dị ứng, ăn chay, giải thích và khôi phục xếp hạng. Phạm vi dị ứng dựa vào dữ liệu khai báo. [Đối chiếu](BUSINESS_LOGIC_ACCEPTANCE.md) |
| G12 | LOCATION_SEARCH | PASS | Hải Châu có 15 thẻ và ghim, chọn hai chiều. Đã kiểm quyền GPS giả lập, xóa vị trí, lỗi mạng và mất lớp bản đồ. Chưa đo GPS phần cứng. [Đối chiếu](UI_UX_ACCEPTANCE_REPORT.md) |
| G13 | COOK_HOME | PASS | Luồng đổi số người, tồn kho đúng đơn vị, giảm chi phí mua, lưu, truy cập và xóa kế hoạch đúng chủ. [Đối chiếu](BUSINESS_LOGIC_ACCEPTANCE.md) |
| G14 | DISCOVERY_AND_GACHA | PASS | Đã kiểm tìm theo tên, lọc ứng viên và duyệt từng vòng Gacha với ba nhóm dị ứng riêng và phối hợp. [Đối chiếu](BUSINESS_LOGIC_ACCEPTANCE.md) |
| G15 | ASSISTANT_DATA_GROUNDING | PASS | Câu hỏi tổng và gợi ý trả theo dữ liệu cùng ngày và cùng tài khoản trong ca thử. [Đối chiếu](BUSINESS_LOGIC_ACCEPTANCE.md) |
| G16 | ADMIN_WORKSPACE | NOT_VERIFIED | Đã kiểm tra 14 màn hình, vòng đời món, biến thể, khẩu phần, audit và trạng thái khi AI dừng. Quản trị nguồn, công thức, giá và quy trình duyệt chưa đầy đủ. [Đối chiếu](LEGACY_FEATURE_PARITY_REPORT.md) |
| G17 | USER_ADMIN_SYNC | PASS | Tab User thấy sửa và hoàn nguyên của Admin. Đối chiếu API món, biến thể và khẩu phần. [Đối chiếu](BUSINESS_LOGIC_ACCEPTANCE.md) |
| G18 | SNAPSHOT_INTEGRITY | PASS | Sửa catalog thay đổi preview mới, giữ nguyên dinh dưỡng bữa lịch sử và tổng ngày. [Đối chiếu](DATABASE_INTEGRITY_REPORT.md) |
| G19 | CONCURRENCY_AND_IDEMPOTENCY | PASS | AT-25–27 kiểm tra tranh chấp Admin, hồ sơ, mục tiêu, sửa mục, xóa cũ, hai đường tạo bữa, bếp, giao dịch thất bại và gửi lại. [Đối chiếu](BUSINESS_LOGIC_ACCEPTANCE.md) |
| G20 | SECURITY | NOT_VERIFIED | npm audit 0. OSV khớp 5 mã cảnh báo PyTorch trong 151 gói. pip check báo thiếu gói OpenCV giao diện dù bản headless hoạt động. Chưa quét toàn bộ image. [Đối chiếu](SECURITY_ACCEPTANCE_REPORT.md) |
| G21 | UI_VISUAL | PASS | Đã duyệt bảng ảnh của 29 màn hình, 6 trạng thái phụ và mẫu chi tiết. Đã sửa form ẩn ở bước xem trước, kiểm tra lại trên 7 kích thước. [Đối chiếu](UI_UX_ACCEPTANCE_REPORT.md) |
| G22 | RESPONSIVE_AND_ACCESSIBILITY | PASS | 7 viewport, 72 lượt axe trong nhóm WCAG đã chọn. Kiểm tra tên, focus, cỡ đích và truy cập 11 liên kết User, 14 Admin bằng bàn phím. Chưa thử trình đọc màn hình thật. [Đối chiếu](UI_UX_ACCEPTANCE_REPORT.md) |
| G23 | LIVE_BROWSER_E2E | PASS | 8 ca Playwright trên cụm thật, gồm luồng User, Admin, ảnh, bản đồ, lỗi mạng, điều hướng bàn phím và giao diện. [Đối chiếu](FULL_TEST_EVIDENCE_REPORT.md) |
| G24 | PERFORMANCE_EVIDENCE | PASS | Có số đo CPU, RAM, frontend, API, SQL, AI, bundle và khởi động lại theo cấu hình máy cụ thể. [Đối chiếu](FULL_TEST_EVIDENCE_REPORT.md) |
| G25 | CLEAN_DOCKER_INSTALL | BLOCKED | Dưới ngưỡng build sạch của launcher. Có dùng bind mount tạm khi QA. [Đối chiếu](CLEAN_INSTALL_REPORT.md) |
| G26 | PERSISTENCE | NOT_VERIFIED | Đã thử stop/start, restart, thay backend, khôi phục SQL và so SHA-256 của 66 ảnh với đối chiếu quyền sở hữu. Chưa rebuild trọn bộ từ ZIP. [Đối chiếu](CLEAN_INSTALL_REPORT.md) |
| G27 | REPOSITORY_HYGIENE | PASS | Tách mã nguồn, không đưa môi trường chạy, dữ liệu QA, backup và cache build vào gói. Đã rà soát phát hiện Gitleaks. [Đối chiếu](SECURITY_ACCEPTANCE_REPORT.md) |
| G28 | DOCUMENTATION | PASS | README, 16 tài liệu chức năng, 14 sơ đồ chỉnh sửa được, 13 báo cáo, sáu nhật ký. OpenAPI mới ở mức chỉ mục. [Đối chiếu](FOODAI_V2_FINAL_MASTER_REPORT.md) |
| G29 | V1_ENVIRONMENT_PRESERVED | NOT_VERIFIED | Bản tham chiếu đúng commit và git status sạch. Không thấy ổ D hay dịch vụ Capstone của máy đích. [Đối chiếu](LEGACY_FEATURE_PARITY_REPORT.md) |
| G30 | RELEASE_READINESS | BLOCKED | Chưa đạt đầy đủ các gate bắt buộc, chưa có lượt CI và cài đặt sạch. [Đối chiếu](REMAINING_LIMITATIONS.md) |

## Gate riêng cho production công khai

**BLOCKED.** Chưa được phê duyệt hạ tầng, tên miền, ngân sách, quyền dữ liệu và mở mạng. Chưa triển khai hoặc xác minh production. Xem [trạng thái triển khai](DEPLOYMENT_REPORT.md).
