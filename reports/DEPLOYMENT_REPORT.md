# Trạng thái triển khai

| Môi trường | Trạng thái | Kiểm chứng |
|---|---|---|
| Linux Cloud cục bộ | Hoạt động với cấu hình QA bổ sung | Nginx, Spring Boot, MySQL và FastAPI khỏe. HTTP 127.0.0.1 cổng 8092, /api/health trả OK với database AVAILABLE |
| Docker cài sạch từ gói | BLOCKED | Dung lượng không đủ để chạy lại toàn bộ build. Đọc [báo cáo cài mới](CLEAN_INSTALL_REPORT.md) |
| Windows | NOT_VERIFIED | Chưa truy cập ổ D hoặc Docker Desktop của chủ dự án |
| GitHub Actions | NOT_VERIFIED | Đã soạn workflow kiểm tra và cài mới. Không push và chưa chạy trên GitHub |
| Demo công khai và production | BLOCKED | Chưa có ủy quyền, máy đích, DNS, TLS và hạn mức dịch vụ đã duyệt. Không có tunnel hay dịch vụ công cộng đang mở |

Mặc định chỉ công bố cổng loopback. Kho DB và ảnh nằm trên hai volume độc lập. Khóa trong .env được tạo khi cài mới, không đi cùng gói. Thiết lập cục bộ, cách kiểm tra cấu hình production với Caddy, sao lưu và vận hành sau khi được phê duyệt ở [DEPLOYMENT_GUIDE](../docs/DEPLOYMENT_GUIDE.md). [Workflow](../.github/workflows/ci.yml) hiện chỉ kiểm tra, chưa phát hành tự động.

Đánh giá chi phí cần tính cả CPU suy luận, RAM, MySQL, dung lượng image, volume, backup, truy vấn địa điểm, tile map và lưu lượng ra. Đỉnh tiến trình AI từng đạt khoảng 618 MiB, không bao gồm toàn bộ cụm hay chi phí build. Gói có giới hạn ngủ, mất volume hoặc thiếu RAM không phù hợp để đảm bảo vận hành liên tục. Chưa có cơ sở khẳng định miễn phí 24/7.
