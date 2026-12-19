# Cài mới và lưu dữ liệu

**G25, G26 và AT-36 đạt trên Ubuntu 24.04.** Kiểm tra từ mã [9cd3489](https://github.com/nhlinh-0710/FoodAi_v2/commit/9cd34899575d7f78213b24630e16aab25a7a04c0) trong [CI Linux](https://github.com/nhlinh-0710/FoodAi_v2/actions/runs/50436330231). [Bằng chứng đã lọc](../docs/evidence/install-r3.txt). Chưa kiểm thử trên Windows Docker Desktop hoặc máy Capstone.

1. Tạo ZIP bằng `git archive`, kiểm tra SHA-256, giải nén và kiểm tra quyền chạy của script seed. Trước khi cài không có volume v2 trên runner. Chạy `bash start.sh` trong bản giải nén. Cả 4 dịch vụ khỏe, đủ V1–V5 và chưa có tài khoản. Trình chạy CI dùng Node và Python cho kiểm thử. Sản phẩm khởi động bằng Docker Compose.
2. Xác minh UID frontend khác 0, pip check, danh mục, suy luận thật, tạo tài khoản, HTTP và Chromium. Chỉ sau bước kiểm tra bộ cài mới gắn dữ liệu kiểm thử AI chỉ đọc. Ứng dụng dùng đúng mã trong image.
3. Thực hiện stop/start, restart backend rồi `up --build --force-recreate` có cache build. Kiểm tra API và so sánh hash 7 bảng cùng các tệp upload sau từng lần. Mã băm bao gồm đường dẫn tệp. Dữ liệu được giữ trong volume.
4. Trên QA riêng, [kiểm tra lại](../docs/evidence/regression-r3.txt) với 83 ảnh có cùng tên tệp trong bảng chủ sở hữu, [khôi phục thử V5](../docs/evidence/restore-r3.txt) khớp SHA-256 dữ liệu cả 32 bảng. Đã phân tích cú pháp 7 tệp PowerShell và chạy status.ps1 với PowerShell trên Linux. Thử di chuyển giữa hai máy và kiểm tra quyền truy cập trên Windows vẫn là việc cần làm.

## Bằng chứng lịch sử R2

**G25 và AT-36 BLOCKED.** Máy đang dùng là Linux Cloud, Docker rootless dùng VFS. Không truy cập ổ D của Windows hoặc máy Docker sạch thứ hai. Không ghi lên thư mục Capstone.

## Phần đã làm

- MySQL 8.0.46 mới trong project foodai-v2, volume lưu riêng. Không người dùng, không bữa ăn khi mới khởi tạo. Flyway chạy thành công ba phiên bản.
- Đã dựng phụ thuộc AI và chạy đủ bốn dịch vụ. Trong phiên Cloud dùng tệp Compose bổ sung tạm để gắn mã AI, model, JAR đã build và web dist vào container. Cấu hình proxy và CA riêng của phiên dùng cho kết nối cần thiết. Các tệp tạm không phải phụ thuộc của mã nguồn được giao.
- Đã gọi API, kiểm tra UI qua Nginx, thực hiện inference thật và xem health. Đã thay backend sau khi build lại và giữ dữ liệu trên volume. Chưa build lại toàn bộ image cuối từ ZIP.
- PowerShell 7.4.19 trên Linux phân tích cú pháp bảy script. Đã chạy status và backup trong PowerShell, tạo Admin bằng Bash, từ chối email trùng và xác nhận thu hồi phiên. Không kết luận tương thích Windows PowerShell từ kết quả Linux.

## Sự cố dung lượng

Trong lúc tạo lớp image AI, VFS sao chép lớp lớn làm dung lượng trống có lúc xuống khoảng 9,05 GB, thấp hơn mức tối thiểu 10 GB. Đã dừng thao tác build, thu hồi container thử và ba lớp tạm chỉ thuộc lần thử v2. Không dọn cache chung, xóa volume hay thay đổi tài sản v1. Khi chuẩn bị đóng gói còn khoảng 11,2 GB trống, thấp hơn mức 18 GiB launcher yêu cầu trước build. Để tránh lặp lại, cần dự trù riêng cho Docker image store và giữ tối thiểu 10 GiB ngay cả tại đỉnh. VFS có thể cần nhiều hơn đáng kể.

## Dữ liệu bền và phục hồi

R2 ghi nhận 43 tài khoản QA, 55 bữa, 71 mục, 66 bản ghi chủ ảnh, 8 kế hoạch và 178 biến thể tại lúc so sánh. Dừng rồi bật bốn dịch vụ mất 30 giây tới khi tất cả khỏe. Sau đó khởi động lại backend và frontend. [Số hàng và mã băm ảnh](../docs/evidence/persistence.txt) giống trước khi dừng.

[Khôi phục riêng](../docs/evidence/restore-check.txt) từ bản sao V4 vào cơ sở dữ liệu mới, khớp số lượng và không có ảnh mồ côi. Giải nén bản sao thư mục ảnh vào thư mục mới, kiểm đủ 66 mã SHA-256 và tên tệp khớp một-một với chủ sở hữu. Chưa thay thế volume đang hoạt động. [Diễn tập SQL](../docs/evidence/fresh-sql.txt) chỉ đổi tên đích trong ba điều kiện bảo vệ của bản sao câu lệnh V1/V2 để trỏ chính xác vào schema kiểm tra trống. Bản gốc từ chối schema khác bằng mã 1242. Migrations phát hành giữ nguyên ba điều kiện đó.

Cụm QA dùng JAR và web đã build tại máy, mã AI và model qua bind mount. Bản vá Python được cài từ wheel vào container QA đang có, đã cập nhật cấu hình build nguồn tương ứng. Cần xác minh cài phụ thuộc từ đầu. Chưa có bằng chứng rebuild toàn bộ, chạy trên Windows hoặc cài sạch từ R2. [Gate](RELEASE_READINESS_CHECKLIST.md).

## Điều kiện đóng gate

Trên máy không có volume v2, kiểm tra hash ZIP, giải nén nguyên thư mục, chạy lệnh trong README với Docker là phụ thuộc cài ngoài duy nhất cho việc khởi động. Ghi thời gian build, dung lượng thấp nhất, phiên bản, health và log đã che khóa. Tạo Admin thử, chạy bộ nghiệm thu rồi lặp stop/start, build lại toàn bộ và khôi phục sang máy khác. Chạy ít nhất một vòng trên Windows Docker Desktop. Không dùng override của phiên Cloud.

[Bằng chứng máy chạy](../docs/evidence/runtime.txt) • [Điều hành](../docs/evidence/operating-checks.txt) • [Dữ liệu bền](../docs/evidence/persistence.txt) • [DB sạch](../docs/evidence/clean-db.tsv)
