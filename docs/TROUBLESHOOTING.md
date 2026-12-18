# Xử lý sự cố

Trước tiên xem `bash status.sh` hoặc `.\status.ps1`. Kiểm tra `docker compose ps -a` và chỉ xem log cục bộ của dịch vụ lỗi bằng `docker compose logs --tail 80 backend`. Không gửi log nguyên bản khi có thông tin nhạy cảm.

| Triệu chứng | Kiểm tra và hành động |
|---|---|
| Không tìm thấy Docker hoặc Compose | Bật Docker Desktop ở chế độ Linux containers. Kiểm tra docker info, docker compose version và quyền daemon |
| Dung lượng thấp | Kiểm tra cả ổ giải nén và kho image. Dùng ổ đủ trống hoặc tăng hạn mức được cấp. Giữ tối thiểu 10 GiB trong quá trình chạy. Không xóa cache hoặc volume dự án khác |
| Cổng xung đột | Đổi FOODAI_HTTP_PORT trong .env vừa tạo sang cổng loopback trống khác, tránh 8088 và 8091, rồi dùng launcher |
| .env bị mất khi đã có DB | Lấy bản sao lưu tương ứng. Tạo mật khẩu mới trong file sẽ không đổi mật khẩu MySQL cũ |
| Sai SHA hoặc mô hình vài trăm byte | Tải lại ZIP đầy đủ. Đối chiếu SHA với MODEL_CARD.md. Không bỏ kiểm tra và không nạp file .pt không rõ nguồn |
| Docker build lỗi TLS hoặc tải gói | Kiểm tra kết nối registry, Maven, npm, PyPI và PyTorch CPU. Dùng CA được quản trị hạ tầng phê duyệt. Không tắt kiểm tra TLS |
| MySQL chưa khỏe hoặc Flyway báo sai checksum | Kiểm tra dung lượng và bản SQL đã chạy, dừng nâng cấp và khôi phục thử ở môi trường riêng. Không sửa history để ép khởi động |
| 502 sau khi thay backend | Đợi API khỏe rồi khởi động lại frontend để phân giải lại địa chỉ nội bộ |
| 401, 403 hoặc 404 khi đọc ảnh | Kiểm tra đúng tài khoản, phiên, quyền sở hữu, volume và quyền đọc của UID 10001. Không công khai thư mục upload |
| 409 | Nạp lại bản ghi và so sánh thay đổi. Không ghi đè âm thầm hoặc lặp cùng khóa với nội dung khác |
| 413, 429 hoặc 504 | Dùng ảnh tĩnh nhỏ hơn 10 MiB và dưới 20 MP. Đợi theo Retry-After. Với timeout, kiểm tra nhật ký trước khi lặp thao tác lưu |
| Bản đồ trắng hoặc thiếu quán | Kiểm tra kết nối HTTPS, hạn mức và ghi nguồn OSM. Thử nhập địa danh. Phân biệt dữ liệu tham khảo với kết quả trực tuyến |
| Không thấy tổng kcal | Kiểm tra ngày địa phương, trạng thái thiếu dữ liệu và mục tiêu hiệu lực. Không thay chỗ trống bằng 0 |
| Không tạo được Admin | Dùng email chưa đăng ký, mật khẩu đạt điều kiện và chạy trong terminal tương tác. Xem ADMIN_GUIDE.md |

Nếu phải chuyển máy, sao lưu DB, ảnh và .env cùng thời điểm. Thử phục hồi cách ly theo [hướng dẫn](DEPLOYMENT_GUIDE.md). Không chạy lệnh xóa volume để xử lý lỗi khởi động.
