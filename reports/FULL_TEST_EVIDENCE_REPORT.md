# Kiểm thử và số đo

Mốc ứng dụng [9cd3489](https://github.com/nhlinh-0710/FoodAi_v2/commit/9cd34899575d7f78213b24630e16aab25a7a04c0). [GitHub Actions – 9cd3489](https://github.com/nhlinh-0710/FoodAi_v2/actions/runs/50436330231) ghi lại từng bước cài từ ZIP và chạy trên Linux. Xem [bảng nghiệm thu hiện hành](RELEASE_READINESS_CHECKLIST.md).

| Phạm vi R3 | Kết quả | Nguồn |
|---|---|---|
| Backend, web, dữ liệu | 598 JUnit trong bộ chọn, 13 Vitest, 16 kiểm thử Python dữ liệu. Qua lint, TypeScript và build | [kiểm thử R3](../docs/evidence/regression-r3.txt) |
| Admin | Hai phiên độc lập, so sánh trước khi gửi, chặn tự duyệt, xử lý hai quyết định đồng thời, chặn phiên bản cũ, kiểm tra giá và rút đề xuất | [API và trình duyệt](../docs/evidence/reviews-r3.txt) |
| Hệ thống QA | Qua 6 tập HTTP và 10 ca Chromium. Có 30 màn hình ở 7 kích thước, 6 trạng thái bổ sung và 3 hộp thoại duyệt. Hai ca bản đồ cần dịch vụ ngoài, chạy riêng sau khi sửa proxy của máy QA | [kiểm thử R3](../docs/evidence/regression-r3.txt) |
| AI | Bản Python 3.11 độc lập dùng gói CPU mới, đủ 20 lớp, 14 unit, 9 ảnh cùng kết quả phát hiện so với R2 trong sai số điểm 0,001. Dữ liệu này chưa có nhãn độc lập | [Unit](../docs/evidence/ai-unit-r3.txt) · [So sánh](../docs/evidence/ai-parity-r3.jsonl) |
| Tính bền | So sánh số hàng và SHA-256 của 7 bảng cùng 83 ảnh qua stop/start và restart backend trên QA. Đối chiếu dữ liệu 32 bảng sau phục hồi V5 | [Phục hồi](../docs/evidence/restore-r3.txt) |
| Ngoài phạm vi | Chưa có Windows Docker Desktop, môi trường Capstone đang chạy, dữ liệu pilot Overture và đánh giá chính xác AI độc lập | [Tồn đọng](REMAINING_LIMITATIONS.md) |

Bộ HTTP và Chromium cục bộ dùng MySQL V5, backend đã build, giao diện thật và container AI từ R2. Kiểm tra Linux CI dùng các image mới. Không dùng mẫu hiệu năng R2 để khẳng định tốc độ của image R3.

## Bằng chứng lịch sử R2

Chạy riêng từng nhóm, sau đó đối chiếu kết quả nhiều lớp. QA dùng dữ liệu tổng hợp và ảnh có nguồn. Các tệp bằng chứng chứa đầu ra đã lược phần nhạy cảm, không chứa toàn bộ log của máy. Xem [cách chạy lại](../docs/TEST_PLAN.md) và [ma trận AT](../docs/REQUIREMENT_TRACEABILITY_MATRIX.md).

| Nhóm | Thực tế | Bằng chứng |
|---|---|---|
| Backend | 594 JUnit trong tập chọn, 0 lỗi, 0 bỏ qua, 54,064 giây | [Maven](../docs/evidence/junit.txt) · [bộ chọn](../tests/integration/junit.args) |
| Pilot ngoài repo | 1 ca bị lỗi đọc nguồn, đã tách và giữ nguyên | [Lỗi](../docs/evidence/pilot-blocker.txt) · [bộ chọn](../tests/integration/pilot.args) |
| Dữ liệu | 16 ca Python đạt, 4 migration thành công | [Catalog](../docs/evidence/catalog-tests.txt) · [SQL](../docs/evidence/integrity.tsv) |
| AI | 14 unit đạt, hai lượt suy luận thật, ảnh thật nhiều vùng, kiểm tra tải ngắn | [Unit](../docs/evidence/ai-unit.txt) · [Kết quả](AI_EVALUATION_REPORT.md) |
| Frontend | ESLint, TypeScript, 13 Vitest và build Vite đạt | [Build](../docs/evidence/web.txt) |
| Tích hợp | Quyền, tệp, tính toán, bếp, danh mục và tranh chấp dùng HTTP thật | [API](../docs/evidence/api-tests.txt) · [Dinh dưỡng](../docs/evidence/nutrition.txt) |
| Chromium | 8 ca đạt trong 7 lượt theo tệp. Bao gồm hai ca governance | [Playwright](../docs/evidence/chromium.txt) · [Visual](UI_UX_ACCEPTANCE_REPORT.md) |
| Dữ liệu bền | Stop/start, restart, nạp bản sao SQL riêng, so sánh 66 ảnh và chủ sở hữu | [So sánh](../docs/evidence/persistence.txt) · [Khôi phục](../docs/evidence/restore-check.txt) |

Các kiểm thử cũ dựa vào staging và tài nguyên ngoài repo không thuộc bộ lựa chọn cục bộ. Ca PoiRemediationTest cần source-id-duplicates.json, duplicate-candidates.json và targeted-outliers.json của OVERTURE-POI-PILOT. Không có đủ nguồn để xác nhận ca này. Các test được chuyển sang hợp đồng mới gồm điều kiện hoạt động và hồ sơ, CORS, đường dẫn Flyway và React, ảnh hợp lệ và ảnh cụt, quyền sở hữu trước nhận diện. [Đường cơ sở v1](../docs/evidence/v1-baseline.txt) được giữ riêng.

## Thời gian phản hồi

Máy Cloud Linux trên AMD EPYC 9V74. Hạn mức ngoài 4 vCPU, 16 GiB RAM. Chromium 156.0.8078.79. API gọi qua loopback với tài khoản thử, bỏ lượt đầu, 20 lần tuần tự mỗi đường. P95 dùng quan sát thứ 19 sau sắp xếp. Các số liệu phục vụ đối chiếu cùng điều kiện.

| API | Trung vị ms | P95 ms |
|---|---:|---:|
| diary/daily-summary | 19,45 | 153,85 |
| foods/1/variants | 17,50 | 24,22 |
| recommendations/eat-out | 116,06 | 340,15 |
| discovery/feed | 16,06 | 22,06 |

Trang đăng nhập FCP 320 ms và sẵn sàng 367 ms. Một lần chuyển đến nhật ký 109,2 ms, khám phá 64,9 ms, bếp 234,1 ms và trợ lý 56,6 ms. Gói JS chính 389,16 kB, gzip 123,20 kB. P95 của tổng ngày và Eat-Out có dao động đáng kể trên máy QA dùng chung. Cần đo tải kéo dài trước khi cam kết thời gian phản hồi.

AI có trung vị 319,7 ms ở lượt lặp và đỉnh RSS 608.124 KiB. EXPLAIN ANALYZE ghi nhận chỉ mục lịch sử trên bốn hàng. Khởi động lại cụm có sẵn mất 30 giây đến khi tất cả báo khỏe. Thời gian này không bao gồm build. Docker rootless cảnh báo không có cgroups riêng cho từng container.

[Nguồn số liệu](../docs/evidence/performance.jsonl) • [Script đo](../tests/performance/measure.py) • [CPU và bộ nhớ AI](../docs/evidence/ai-resources.json) • [MySQL](DATABASE_INTEGRITY_REPORT.md)

## Lỗi và kiểm tra sau sửa

| Phát hiện | Nguyên nhân | Xử lý và đối chứng |
|---|---|---|
| Đọc ảnh chéo gây 500 khi từ chối | Nhánh xử lý ngoại lệ chung làm mất loại lỗi HTTP | Giữ mã từ chối thay vì lỗi nội bộ, kiểm tra cả chủ và người khác trong live.py |
| Sai đơn vị bếp | Thiếu kiểm tra ở biên ghi kế hoạch | Kiểm theo nguyên liệu, unit và revision. API trả 400 khi sai |
| Ảnh chỉ có chữ ký qua được bước đầu | Kiểm tra loại tệp chưa đủ sâu | Bổ sung giải mã ảnh và plugin WebP, hồi quy cả tệp hỏng và hợp lệ |
| Ngày quá khứ có thể dùng mục tiêu mới | Đọc mục tiêu không theo ngày hiệu lực | Truy vấn theo khoảng hiệu lực. Ca hôm qua chưa có mục tiêu đạt |
| Ghim chưa phản hồi đúng với bàn phím | Xử lý kích hoạt ghim chưa bao quát Enter và Space | Kiểm tra chọn hai chiều, phím và link trong location.spec.ts |
| Ca trình duyệt đôi khi bấm nhầm checkbox | Chưa chờ chuyển sang trang mục tiêu và selector chung | Đợi đúng URL và tên checkbox. Chạy lại toàn luồng đạt |
| Lọc nhầm cà tím khi dị ứng trứng | Đối chiếu chuỗi con egg khớp cả eggplant trong mã nguyên liệu | Tách trường hợp từ eggplant, giữ chặn eggwhite và trứng thật. Thêm ca JUnit và [bốn vòng quay](../docs/evidence/gacha.txt) qua API |
| Sai số khóa ngoại trong tài liệu | Đếm cột trong hai FK ghép và đọc tên bảng thiếu dấu nháy | Nhóm theo constraint, xác thực 27 tên v1 trong 31 tên hiện tại, ERD có 38 quan hệ |

Các lỗi nhận diện sai, thiếu dữ liệu đánh giá và cài mới vẫn đang mở. Xem [giới hạn](REMAINING_LIMITATIONS.md).

## Kiểm thử bổ sung R2

| Phát hiện | Nguyên nhân | Hành động và bằng chứng |
|---|---|---|
| Cập nhật từ biểu mẫu cũ có thể ghi đè | Chưa buộc so sánh phiên bản thao tác User | V4, If-Match, giao dịch gộp và biên nhận tạo bữa. [Một 200 và một 409](../docs/evidence/workspace.txt) |
| Bản ghi Admin vừa tạo chưa hiện | Danh sách cũ nằm trong bộ nhớ đệm | Đọc lại danh mục đang công bố. [Công bố và lưu trữ qua API](../tests/integration/workspace.py) |
| Hộp thoại và menu chưa giữ focus | Lớp CSS hiển thị form ẩn và thiếu giới hạn vòng Tab | Tôn trọng hidden, đặt lại focus khi đóng và chặn tương tác nền. [Kiểm thử 7 kích thước](../docs/evidence/chromium.txt) |
| Tìm khu vực trả 504 | Proxy tạm của môi trường Cloud đã đổi | Cập nhật riêng cấu hình QA, kiểm lại 15 địa điểm. Có thử mất tile và lỗi mạng |
| Một lượt chụp dừng sau trang giá | Ca khác đăng xuất cùng tài khoản Admin trong lúc chạy song song | Tách lượt, đặt timeout chờ trang và dùng một worker. [203 lượt kiểm tra lại](../docs/evidence/visual.json) |
| Thư viện cũ khớp cảnh báo | HttpClient gián tiếp và gói Python | Vá và tái chạy 14 unit, hai đợt suy luận, API và trình duyệt. [Rủi ro còn lại](SECURITY_ACCEPTANCE_REPORT.md) |
| Lần nâng cấp đầu không đọc được V4 | Quyền tệp không đủ trong container chạy UID 10001 | Phân quyền đọc cho SQL phát hành và xác minh [cả bốn migration](../docs/evidence/upgrade.txt) |

Đối chiếu [ứng viên theo ngân sách, loại trừ và dị ứng](../docs/evidence/recommendations.txt), [dữ liệu theo ngày và mức đầy đủ](../docs/evidence/workspace.txt), [gián đoạn AI](../docs/evidence/health.txt), [thử SQL ở cơ sở riêng](../docs/evidence/fresh-sql.txt).

## Đối chiếu trình biên dịch và ca ngoài kho

Lượt build JAR trên Cloud dùng Java 21 với source và target 21. Máy chỉ có gói JRE, thiếu bảng ký hiệu ct.sym cho --release 21. Sau khi bổ sung đúng tệp này từ openjdk-21-jdk-headless Debian cùng phiên bản vào thư mục tạm, Maven 3.9.11 biên dịch lại với thiết lập mặc định của POM. [594 ca JUnit đạt trong 49,598 giây](../docs/evidence/junit-default.txt). Hai lượt kiểm tra cùng bộ 594 ca. Ca độc lập [PoiRemediationTest](../docs/evidence/pilot-blocker.txt) vẫn thất bại vì không có tệp nguồn bên ngoài kho. Không dùng dữ liệu thay thế.
