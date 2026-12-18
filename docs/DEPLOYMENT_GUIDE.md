# Triển khai và phục hồi

## Mặc định cục bộ

Cài theo README. Từ thư mục mới, script dùng tên project cố định, kiểm tra daemon, Compose, dung lượng host, cổng và SHA-256, bảo vệ .env, sau đó chạy `docker compose up --build --wait`. Port 8088 và 8091 bị từ chối. Kiểm tra dung lượng Docker Desktop riêng trước khi chạy, đặc biệt nếu kho image ở ổ khác. Không dùng chức năng dọn dẹp chung. Kiểm tra /api/health và trang trạng thái Admin. Chỉ frontend được công bố trên loopback. Mạng storage và inference được đặt internal. Không cần khóa LLM hay khóa bản đồ trả phí.

Sửa FOODAI_HTTP_PORT trong .env khi cổng bận. Dùng launcher để thiết lập CORS tương ứng. Nếu project v2 đã tồn tại, khôi phục đúng secret và volume của nó. Không chạy hai bản cài có cùng tên project song song trên cùng daemon. Nâng cấp bằng một bản sao đã thử rollback và khởi chạy lại. Đợi health xanh rồi mới cho sử dụng. Nếu thay riêng container backend, khởi động lại frontend để cập nhật phân giải tên của Nginx.

## Sao lưu và khôi phục

Sao lưu trước nâng cấp. Dừng ghi khi cần ảnh và database đồng nhất. Dùng lệnh backup trong README, kiểm tra tệp .sql trong backups, mã hóa trước khi chuyển ra kho lưu an toàn, cấp quyền tối thiểu. Cần sao lưu riêng `.env`, manifest phiên bản và volume `foodai-v2_uploads`. Khi có khoảng ngừng ghi, có thể dùng `docker compose cp backend:/app/data/uploads/. backups/uploads` với đích mới. Không đưa backups vào Git. Có thể chạy backup mỗi ngày kèm diễn tập phục hồi hằng tháng. Lịch chưa được cài tự động.

Thử dump đã xác minh trên máy cô lập trước. Chỉ phục hồi từ tệp SQL tin cậy đúng phiên bản. Các lệnh dưới đây có thể thay thế dữ liệu v2. Người vận hành phải gõ chính xác `RESTORE foodai_v2`. Script dừng frontend/backend, tự tạo bản dự phòng, chạy mysql với tài khoản migrator giới hạn schema rồi khởi động lại dịch vụ. DDL MySQL không rollback nguyên khối. Nếu lỗi, giữ máy chủ ứng dụng dừng, kiểm tra logs và dùng bản dự phòng đã kiểm chứng. Đối chiếu volume ảnh cùng thời điểm và quyền UID 10001 trước khi cho ghi. Bảng dư của phiên bản mới hơn có thể còn sau nạp dump. Dùng máy phục hồi sạch cho việc hạ phiên bản.

```powershell
.\scripts\restore-db.ps1 -Dump .\backups\ten-ban-sao.sql
```

```bash
bash scripts/restore-db.sh backups/ten-ban-sao.sql
```

Đối chiếu số lượng bản ghi, kiểm tra database/tests/integrity.sql, đăng nhập thử, đọc lại bữa ăn và ảnh. Khôi phục DB cũng khôi phục token_version. Đổi khóa JWT sau sự cố trước khi mở lại. Bản chạy thử đã nạp dump sang schema trống riêng, chưa thay thế DB đang chạy.

## Demo và triển khai được phê duyệt

Chưa triển khai Internet. Chỉ demo bằng dữ liệu tự tạo. Quick Tunnel có thể dùng cho một buổi trình diễn có phê duyệt và cổng xác thực độc lập, URL có thể công khai và máy cục bộ phải tiếp tục chạy. Không có tunnel nào được mở.

Tệp compose.prod.yaml kết hợp compose.yaml dùng Caddy, bỏ port frontend local bằng !reset, có profile approved, cần Compose mới, DNS thật và SITE_HOST chỉ gồm hostname. Lệnh sau chỉ kiểm tra cấu hình, không triển khai.

```bash
SITE_HOST=foodai.example.test docker compose -f compose.yaml -f compose.prod.yaml --profile approved config -q
```

Trước vận hành thật, cần chủ dự án duyệt hạ tầng, quyền dữ liệu, kế hoạch sao lưu, giới hạn tải và ngân sách. Kiểm tra TLS, xác thực đầu vào, địa chỉ IP qua reverse proxy, quota riêng cho từng client, cập nhật proxy tin cậy và CORS, giới hạn upstream, quét image và khắc phục CVE. Triển khai bằng công cụ quản lý secrets, firewall chỉ cho phép 80/443 và đường quản trị hạn chế. Kích hoạt cgroups. Tài nguyên dự kiến trong Compose gồm MySQL 1 GiB, Spring 1200 MiB, AI 2500 MiB và 2 CPU, Nginx 128 MiB. Cộng thêm bộ nhớ hệ điều hành và cache. Không suy từ máy QA rootless sang SLA thật. Sau phê duyệt, vận hành với cùng các tệp và profile đã kiểm tra, thay hostname mẫu bằng hostname đã cấp và dùng `up -d --build --wait`. Kiểm tra HTTPS, backup, hồi phục, log, luân chuyển khóa và kiểm soát truy cập trước khi chuyển lưu lượng.

Gói miễn phí thường thiếu RAM, volume bền hoặc thời gian chạy liên tục cho MySQL và PyTorch. Chưa có bằng chứng đáp ứng miễn phí 24/7.
