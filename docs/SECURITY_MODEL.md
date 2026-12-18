# Mô hình an toàn

Tài sản quan trọng gồm thông tin sức khỏe, ảnh, khẩu phần, vị trí truy vấn, danh mục, phiên xác thực, nhật ký quản trị và khóa vận hành. Người có quyền Docker hoặc quyền đọc .env có khả năng truy cập thông tin nhạy cảm. Cần giới hạn quyền trên máy chủ và mã hóa ổ lưu trữ.

| Đường tấn công | Kiểm soát hiện có | Rủi ro còn lại |
|---|---|---|
| Đoán mật khẩu, gửi dồn | BCrypt, chuẩn hóa email, Nginx giới hạn đăng nhập 12/phút với burst 18. Một số thao tác tốn tài nguyên dùng 30/phút với burst 12 | IP dùng chung và proxy có thể làm sai quota. Chưa có MFA |
| Đánh cắp phiên | JWT bearer có hạn 120 phút, kiểm tra token_version và trạng thái. Đăng xuất thu hồi các phiên cũ. Xóa cache khi đổi tài khoản | sessionStorage đọc được qua XSS. Cần HTTPS, CSP và bảo vệ thiết bị |
| Gọi API Admin và truy cập chéo | Phân quyền tại server, ràng buộc chủ bữa, kế hoạch và ảnh. Từ chối thay đổi làm mất Admin hoạt động cuối | Cần kiểm toán ngoài hệ thống với người có quyền DB |
| Sửa song song hoặc gửi lại | Giao dịch, khóa, If-Match và Idempotency-Key ở thao tác quản trị hỗ trợ. Receipt cho hai đường tạo bữa. If-Match cho hồ sơ, thiết lập, mục tiêu và nhật ký. revision cho bếp | Không có bảo đảm chống replay trên mọi thao tác chỉnh sửa |
| Tệp giả mạo, giải nén ảnh | Kiểm tra loại, kích thước, giải mã, tên lưu do server quản lý. Không công khai thư mục ảnh | Chưa có quét mã độc tổng quát, vòng đời xóa ảnh và kiểm chứng loại bỏ toàn bộ EXIF |
| Lạm dụng AI | Mạng nội bộ, khóa riêng, so sánh hằng thời gian, một worker và giới hạn suy luận | Timeout không dừng tiến trình tính đang chạy. Chưa kiểm tải dài |
| Sửa DB và mô hình | Runtime giới hạn DML. Flyway dùng migrator riêng. So khớp SHA-256 model | Backend vẫn cần thông tin migrator khi khởi động. JDBC local chưa có TLS |
| Rò rỉ qua dịch vụ ngoài | Trợ lý dựa trên dữ liệu nội bộ. Bản đồ có thao tác của người dùng và ghi nguồn | Tọa độ, vùng tìm kiếm và IP có thể được gửi đến bên cung cấp địa điểm hoặc tile |

## Vận hành

Dùng tên miền và origin cụ thể. Không nới CORS khi gặp lỗi. Bảo vệ .env, dump, volume, stack trace, log và ảnh chụp có thông tin cá nhân. Không chia sẻ đầu ra `docker compose config` có nội suy, dùng `config -q`. Khóa ngẫu nhiên được tạo cho cài mới. Không tái sử dụng khóa giữa QA và production. Không có tài khoản Admin mặc định.

Khi nghi lộ khóa, cô lập mạng, bảo toàn bằng chứng, thu hồi phiên, đổi khóa JWT và khóa AI đồng bộ với dịch vụ. Đổi mật khẩu DB trong MySQL trước khi đồng bộ cấu hình. Khởi động lại theo thứ tự, xác thực token cũ bị từ chối, kiểm tra audit và truy cập ảnh chéo. Theo quy định địa phương, đánh giá nghĩa vụ thông báo vi phạm và thời hạn lưu trữ. Đọc [kết quả kiểm thử](../reports/SECURITY_ACCEPTANCE_REPORT.md).
