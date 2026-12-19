# Kiến trúc triển khai được

Bốn dịch vụ trong dự án Compose `foodai-v2`. Ứng dụng web tiếng Việt có hai vùng điều hướng theo vai trò. Nginx phục vụ tệp đã build và chuyển /api tới Spring. Một backend Java 21 sở hữu giao dịch và schema. FastAPI tách môi trường Python, PyTorch CPU và bộ nhớ mô hình khỏi JVM.

| Ranh giới | Nơi xử lý | Dữ liệu |
|---|---|---|
| Giao diện | apps/web/src, React Router, Query | Session theo tab, truy vấn theo tài nguyên, ngày và body |
| Xác thực | auth, security, profile | User, token_version, hồ sơ, thiết lập, mục tiêu |
| Nhận diện | controller, service, recognition, apps/ai-service/app | Tệp lưu cục bộ, quyền sở hữu, phiên và vùng, phản hồi |
| Ghi bữa | diary, FoodDiaryService, CatalogSelectionResolver | Snapshot và receipt trong transaction |
| Tổng ngày | nutrition, DailyNutritionService | Tính lại từ các mục của đúng ngày địa phương |
| Tư vấn | recommendation, discovery, chat, places | Gợi ý theo quy tắc, công thức, POI có nguồn |
| Bếp | cooking/KitchenController | Một bản kế hoạch theo User và recipe, có revision |
| Quản trị | admin | ETag, kiểm toán, nguồn, lịch sử, thay đổi quyền |
| Cơ sở dữ liệu | database/migrations, database/seeds | Flyway DDL, tài khoản runtime DML, MySQL 8.0 |

Không có đồng bộ hai chiều với bản cũ. Kênh BroadcastChannel chỉ phát tín hiệu nạp lại trong cùng trình duyệt, không phát dữ liệu bữa ăn. Khi đổi tài khoản, cache bị xóa và phản hồi thuộc phiên trước bị loại. Máy khác cần nạp lại hoặc lấy dữ liệu khi tab lấy lại focus. Không có bảo đảm đồng bộ tức thời liên thiết bị.

Ranh giới chưa tách hoàn toàn. Một số service dùng chung DTO và repository. 184 lớp Java giữ nguyên byte, 36 lớp đã chỉnh, 9 lớp mới. Danh sách theo lớp trong [JAVA_INVENTORY](JAVA_INVENTORY.md). Công thức và giá có bản gốc từ JSON trong JAR. `PublishedCatalog` ghép bản duyệt mới nhất theo khóa nghiệp vụ, không lấy đề xuất chờ xử lý. Với trích dẫn nguồn, `CatalogReviewService` cập nhật biến thể trong cùng giao dịch ghi quyết định. Đề xuất lưu phiên bản gốc và danh tính Admin. Khi thay bộ JSON đóng gói phải rà lại khóa, đơn vị và định lượng gốc trước khi cho phép áp dụng giá đã duyệt. Một số module cũ chỉ phục vụ đối chiếu hoặc tác vụ offline.

## Mã sơ đồ

Mở tệp .mmd bằng công cụ hỗ trợ Mermaid. Sơ đồ CI mô tả workflow đã viết, chưa có lần chạy GitHub Actions. Sơ đồ triển khai mô tả localhost.

- [01-context](diagrams/01-context.mmd)

- [02-use-cases](diagrams/02-use-cases.mmd)

- [03-components](diagrams/03-components.mmd)

- [04-deployment](diagrams/04-deployment.mmd)

- [05-erd](diagrams/05-erd.mmd)

- [06-auth](diagrams/06-auth.mmd)

- [07-recognition](diagrams/07-recognition.mmd)

- [08-hitl](diagrams/08-hitl.mmd)

- [09-nutrition](diagrams/09-nutrition.mmd)

- [10-daily-sync](diagrams/10-daily-sync.mmd)

- [11-recommendation](diagrams/11-recommendation.mmd)

- [12-admin-concurrency](diagrams/12-admin-concurrency.mmd)

- [13-audit](diagrams/13-audit.mmd)

- [14-ci](diagrams/14-ci.mmd)
