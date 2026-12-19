# Nghiệm thu bảo mật

**G20 chưa đạt.** Ở mốc 9cd3489, Trivy ghi nhận 357 kết quả HIGH và 3 CRITICAL trên bốn image. Đây là số cặp cảnh báo và gói theo image, có thể trùng mã CVE. Xem [báo cáo image](../docs/evidence/images-r3.txt) và [CI Linux](https://github.com/nhlinh-0710/FoodAi_v2/actions/runs/50436330231). Bước Trivy kiểm tra mã nguồn, cấu hình và bí mật độc lập với báo cáo lỗ hổng image. Image dùng cho phát hành phải được quét lại ngay trước khi dùng.

- Đã xử lý DS-0002. Nginx dùng tài khoản nginx, lắng nghe 8080 nội bộ. Máy chủ chỉ mở 127.0.0.1 trên cổng 8092 theo mặc định. CI kiểm tra UID khác 0.
- PyTorch 2.16.0+cpu, torchvision 0.29.1+cpu và Ultralytics headless 8.4.234 qua pip check, unit và [hồi quy 9 ảnh](../docs/evidence/ai-parity-r3.jsonl). npm audit trả 0. [OSV](../docs/evidence/osv-r3.json) không có mã khớp trong 96 gói Maven và 55 gói Python của môi trường thử R3. Kết quả này không bao phủ hệ điều hành.
- Gitleaks trên ZIP của [9cd3489](https://github.com/nhlinh-0710/FoodAi_v2/commit/9cd34899575d7f78213b24630e16aab25a7a04c0) báo [222 kết quả](../docs/evidence/secret-review-r3.json). Đã đối chiếu 220 tên trường vitamin và 2 chuỗi thử. Không còn mục chưa phân loại. Dữ liệu đăng nhập QA, SQL, .env và volume nằm ngoài ZIP.
- V5 kiểm tra Admin, phiên bản và khóa gửi lại. [Kịch bản kiểm thử](../docs/evidence/reviews-r3.txt) ghi nhận chỉ một quyết định thành công khi duyệt đồng thời. Chỉnh riêng trích dẫn nguồn qua PATCH bị chặn. Thay trọn bộ số liệu có quyền ghi riêng, cần tiếp tục đánh giá quyền nhập dữ liệu.

## Bằng chứng lịch sử R2

**G20 NOT_VERIFIED.** Đã kiểm tra các ranh giới quan trọng trên môi trường cục bộ. Chưa có kết quả quét CVE đầy đủ với image thực tế, đánh giá độc lập hoặc triển khai HTTPS công khai.

| Trường hợp | Hành vi ghi nhận |
|---|---|
| Thiếu token, sai chữ ký, đăng xuất | API từ chối. Sau đăng xuất JWT không còn dùng được. Hết hạn được kiểm ở tầng unit |
| Quyền | USER gọi Admin nhận 403. Thử chèn role và thuộc tính ngoài danh sách không cấp được quyền. Thử hạ Admin cuối trả 409 |
| Thu hồi phiên | Khóa rồi mở lại tài khoản vẫn từ chối token cũ. CLI từ chối email trùng |
| Tài nguyên riêng | Tài khoản khác không đọc được bữa hoặc ảnh, không xóa được kế hoạch. Ảnh hợp lệ vẫn đọc được khi đúng chủ |
| Ảnh | JPEG lỗi và WebP giả trả 400, WebP hợp lệ 200. PNG cụt bị chặn và ảnh quá lớn 413 |
| AI | Gọi nội bộ không có khóa bị chặn 401. Bốn yêu cầu đồng thời có ba 429 |
| Xung đột và toàn vẹn | Sửa bằng phiên bản cũ bị chặn. Món được model tham chiếu không thể lưu trữ tùy ý. Chuỗi tìm kiếm đặc biệt được xử lý như dữ liệu |

## Kiểm tra bí mật và thư viện

Gitleaks 8.30.1 quét cây tệp chuẩn bị đóng gói, phát hiện 222 kết quả generic-api-key. Đối chiếu nội dung theo đường dẫn và dòng bằng [bộ phân loại](../tests/security/classify.py). Có 112 trường vitamin D3, 108 trường vitamin D2 từ NIN, một chuỗi thử JWT và một chuỗi thử cấu hình cloud trong JUnit. Không có nhóm chưa phân loại trong lần quét. Đây là kết quả đã qua rà soát. Không diễn giải thành 0 cảnh báo gốc. Không gửi báo cáo chứa giá trị gốc hoặc khóa vận hành.

npm audit báo 0 trên cây phụ thuộc đã khóa. Đã kiểm tra tọa độ gói công khai qua OSV, chỉ gửi tên, hệ sinh thái và phiên bản. Đối chiếu [trước sửa](../docs/evidence/osv-before.json) và [sau sửa](../docs/evidence/osv.json). Lần sau bao phủ đủ 96 gói JAR trong backend và 55 gói Python đang cài. Đã tăng Apache HttpClient từ 4.4 lên 4.5.14, cập nhật FastAPI, Starlette, Pillow, pip, setuptools và OpenCV headless. Đã chạy lại kiểm thử và suy luận CPU sau thay đổi.

**G20 chưa đạt.** torch 2.9.1+cpu còn 5 mã khớp OSV gồm GHSA-63cw-57p8-fm3p, GHSA-qfhq-4f3w-5fph, GHSA-rrmf-rvhw-rf47, PYSEC-2026-139 và PYSEC-2026-2286. Mã có thể trùng lỗ hổng hoặc chỉ áp dụng cho cấu hình khác. Chưa xác định khả năng tác động trong môi trường này. Cần đánh giá, cập nhật cặp torch và torchvision tương thích, quét lại và hồi quy trước phát hành. [pip check](../docs/evidence/pip-check.txt) còn báo Ultralytics yêu cầu opencv-python trong khi dịch vụ dùng opencv-python-headless. Import cv2, 14 unit và suy luận thật chạy được. Chưa xác minh toàn bộ image, thư viện native, TLS và cấu hình hạ tầng đích. Chưa có xác thực email.

[Trạng thái khi ngắt AI](../docs/evidence/health.txt) ghi nhận AVAILABLE → DEGRADED → AVAILABLE. Thành phần AI là UNAVAILABLE khi dịch vụ dừng. Nguồn bản đồ ngoài là NOT_PROBED. Thử đăng xuất Admin thu hồi phiên ở tab kiểm tra cùng tài khoản, vì vậy bộ kiểm thử CI dùng một worker.

[Kiến trúc bảo vệ](../docs/SECURITY_MODEL.md) • [API](../docs/evidence/api-tests.txt) • [CLI](../docs/evidence/bootstrap.txt) • [WebP](../docs/evidence/webp.txt) • [Gitleaks](../docs/evidence/secret-review.json) • [npm](../docs/evidence/npm-audit.json)
