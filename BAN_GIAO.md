# Bàn giao FoodAI 2.0 cho người phát triển tiếp

**Đọc phần này trước khi sửa code.** Nhánh làm việc là `main` tại [nhlinh-0710/FoodAi_v2](https://github.com/nhlinh-0710/FoodAi_v2). Mốc [ca14338](https://github.com/nhlinh-0710/FoodAi_v2/commit/ca14338819c4a23932d2a0e2ccffa8814954ff19) có đủ 911 tệp khớp manifest bản R2. Xem các thay đổi sau đó bằng `git log --oneline ca14338..HEAD`. Trạng thái phát hành là **FOODAI_V2_PARTIALLY_COMPLETE_WITH_BLOCKERS**.

## Hiện trạng R3

**25/30 gate đạt trong phạm vi đã kiểm thử.** Bảng AT có bằng chứng cho 36/36 tình huống, gồm AT-36 từ ZIP trên Ubuntu. Kết quả tổng hợp từ R2 và R3. [CI Linux](https://github.com/nhlinh-0710/FoodAi_v2/actions/runs/50436330231) dùng mã [9cd3489](https://github.com/nhlinh-0710/FoodAi_v2/commit/9cd34899575d7f78213b24630e16aab25a7a04c0). Windows Docker Desktop chưa được thử.

- **Mở trước** [bảng gate](reports/RELEASE_READINESS_CHECKLIST.md), [kiểm thử](reports/FULL_TEST_EVIDENCE_REPORT.md) và [cài từ ZIP](reports/CLEAN_INSTALL_REPORT.md). Phần dưới ghi lịch sử theo thứ tự, kể cả các lỗi đã được sửa.
- **Đã kiểm tra** 598 JUnit, 16 test dữ liệu, 13 Vitest, 14 unit AI, 6 tập API, 10 ca Chromium cục bộ. CI chạy riêng 8 ca Chromium không cần dịch vụ bản đồ bên ngoài. Kiểm tra hash 7 bảng và ảnh qua dựng lại, khôi phục 32 bảng sang schema mới. Dùng V6 cho lần đổi schema tiếp theo.
- **Ưu tiên đầu** G20. Ở mốc 9cd3489, Trivy ghi nhận 357 kết quả HIGH và 3 CRITICAL trên bốn image. Đây là số cặp cảnh báo và gói theo image, có thể trùng mã CVE. Xem [danh sách theo image](docs/evidence/images-r3.txt) và `tests/security/images.py`. Trước khi thay phiên bản MySQL, kiểm tra lộ trình nâng cấp trên bản sao, đối chiếu backup và migration.
- **Tính năng tiếp theo** G16. Mở `apps/web/src/reviews.tsx` và `CatalogReviewService.java`. Bổ sung quản lý nguyên liệu, định lượng và tạo công thức. Kiểm tra lại giới hạn dị ứng, đơn vị, chi phí, chính sách nhập cả bộ dinh dưỡng và lịch sử khi đổi bộ JSON. Mở rộng `tests/integration/reviews.py` và `apps/web/e2e/reviews.spec.ts` cùng lúc.
- **Cần môi trường gốc** G02, G29. Đối chiếu 11 phân hệ Admin và hồ sơ nghiệm thu trên máy Capstone chỉ đọc, chạy lại pilot khi có dữ liệu gốc. Còn thiếu lượt cài trên Windows Docker Desktop. G30 chưa đạt, chưa mở hệ thống ra Internet.

## Tiếp quản trong lần đầu

1. Clone vào thư mục mới. Chạy `git status -sb` và `git log -5 --oneline` để xác định phiên bản. Nếu tiếp quản bản đang hoạt động, bảo toàn `.env`, sao lưu MySQL và ảnh theo [hướng dẫn vận hành](docs/DEPLOYMENT_GUIDE.md) trước khi nâng cấp. Không chỉnh sửa dữ liệu, volume hoặc cổng 8088, 8091 của v1.
2. Cần Docker Compose v2 với Linux containers và Internet cho lần build đầu. Kiểm tra dung lượng cả ổ nguồn lẫn kho Docker. Launcher cần ít nhất 18 GiB trống, giữ 10 GiB dự phòng khi chạy. Thực hiện `bash start.sh` hoặc `.\start.ps1` ở thư mục gốc. Chạy `bash status.sh` hoặc `.\status.ps1`. Bốn dịch vụ cần báo khỏe và `GET /api/health` phải trả `OK`.
3. Mở http://127.0.0.1:8092 trên máy chạy Docker. Đăng ký User mới. Để tạo Admin, chạy `bash scripts/create-admin.sh` hoặc `.\scripts\create-admin.ps1` với email khác. Không có mật khẩu mẫu trong Git.
4. Thử quét `tests/fixtures/pho.png`, sửa khẩu phần, xác nhận và kiểm tra tổng ngày trong nhật ký. Dùng cửa sổ riêng để đối chiếu Admin. Đăng xuất thu hồi tất cả phiên của cùng tài khoản.
5. Xem [kế hoạch kiểm thử](docs/TEST_PLAN.md) trước khi chạy tích hợp. Chỉ dùng DB kiểm thử riêng. Các kịch bản cấp quyền, khóa tài khoản, sửa danh mục và tạo bữa có tác động thật. Dừng bằng `bash stop.sh` hoặc `.\stop.ps1` để giữ volume.

## Tìm đúng phần cần sửa

| Mục đích | Bắt đầu từ đâu | Điều phải giữ |
|---|---|---|
| Giao diện User và Admin | [web](apps/web/src), [Playwright](apps/web/e2e) | Hai vùng điều hướng tách nhau, kiểm cả màn hình hẹp và bàn phím |
| Ghi bữa và hồ sơ | [backend](apps/backend/src/main/java/com/foodai/backend), [API](docs/API_REFERENCE.md) | If-Match theo phiên bản lúc mở form, UUID cho một ý định tạo bữa, giữ snapshot lịch sử |
| Quản trị và truy vết | [admin](apps/backend/src/main/java/com/foodai/backend/admin), [admin.tsx](apps/web/src/admin.tsx) | Kiểm quyền tại server, chống gửi trùng, xác nhận thao tác nguy hiểm, giữ Admin cuối |
| Công thức, giá, gợi ý | [recommendation](apps/backend/src/main/java/com/foodai/backend/recommendation), [JSON đóng gói](apps/backend/src/main/resources/data) | Kiểm tra giá, đơn vị, dị ứng trước khi xếp hạng. Thông tin thiếu không được hiểu là an toàn |
| Dữ liệu | [Flyway](database/migrations), [kiểm tra toàn vẹn](database/tests) | R3 dùng V1–V5. Thêm migration mới cho thay đổi schema, không sửa migration đã chạy |
| Nhận diện | [AI Service](apps/ai-service), [đánh giá](machine-learning/evaluation) | 20 lớp, kiểm hash checkpoint, xác nhận từng vùng trước khi lưu. Cần nhãn độc lập để đánh giá độ chính xác |

## Mốc đối chiếu R2

Tại `ca14338` có 23/30 gate và 35/36 tình huống đạt. R3 bổ sung bằng chứng G25, G26 và AT-36 trên Linux. Kiểm tra nhánh bằng `git log --oneline ca14338..HEAD` để phân biệt cập nhật ứng dụng với cập nhật tài liệu.

## Quy tắc lưu tiến độ

- Trước khi bắt đầu, kiểm tra `git status -sb` và `git fetch origin`. Khi nhánh đang sạch, dùng `git pull --ff-only`. Nếu có thay đổi của người khác, giữ nguyên và xử lý xung đột trước khi đẩy.
- Sau từng phần có thể kiểm tra, ghi tệp đã sửa, lệnh đã chạy, kết quả, giới hạn và việc tiếp theo vào nhật ký bên dưới. Chỉ stage các tệp liên quan. Rà `git diff --cached`, commit rồi push. Đối chiếu `git rev-parse HEAD` với `git ls-remote origin refs/heads/main`. Không force push.
- Không đưa khóa, `.env`, dump SQL, volume, ảnh riêng tư, dữ liệu đăng nhập QA hoặc thư mục build vào Git. Lưu bản sao dữ liệu vận hành ở nơi riêng được phân quyền.

## Nhật ký sau R2

### Mốc khởi đầu

Đối chiếu SHA-256 của 911 tệp R2 với checkout tại `ca14338` và xác nhận HEAD trên GitHub trùng khớp. Thêm tài liệu này và liên kết từ README. Việc tiếp theo là G16, bắt đầu từ quy trình rà soát dữ liệu có lưu lịch sử.

### G16 · API duyệt thay đổi danh mục

- Đã thêm `database/migrations/V5__catalog_reviews.sql`, `CatalogReviewService`, `CatalogReviewController` và `PublishedCatalog`. Flyway nâng từ V4 lên V5 trên DB thử đã sao lưu. Rerun các migration đã áp dụng bằng tay sẽ gây lỗi.
- Dùng `GET admin/governance/targets/{kind}/{id}` với `kind` là `recipes`, `prices` hoặc `sources` để nhận values và version. POST tới cùng đường dẫn thêm `/reviews` với `changes` và `reason`. Xem `GET admin/governance/reviews?state=PENDING&page=0`. POST `admin/governance/reviews/{id}/decision` với `state` và `note`. Hai lệnh POST cần If-Match có nháy kép và Idempotency-Key UUID v4. Có thể phê duyệt, từ chối hoặc tự rút. Người tạo không thể tự duyệt.
- Đã kiểm 594 JUnit, migration đến V5 và `python tests/integration/reviews.py` trên DB QA. Thử hai Admin, hai quyết định đồng thời, thay đổi gốc khi chờ duyệt, ghi lại cùng khóa, giá ăn ngoài, giá nguyên liệu, nguồn, công thức và lịch sử. Test tạm cấp quyền cho tài khoản QA mới rồi hạ về User. Xem [kết quả](docs/evidence/reviews-api.txt).
- Công thức chỉ cho sửa tên và các bước. Giá chỉ cho hiệu chỉnh số tiền, giữ đơn vị và vùng. Bản đã duyệt vẫn là ước tính. Lưu ý khi đổi JSON gốc, cần đối chiếu khóa nghiệp vụ với các bản đã duyệt trong MySQL. Phần tiếp theo là giao diện gửi, đọc và xử lý đề xuất.

### G16 · Màn hình xét duyệt

- Nối [API ở 931f001](https://github.com/nhlinh-0710/FoodAi_v2/commit/931f0013fbde90773f488d61ac89855f593c03d5) vào `apps/web/src/reviews.tsx`. Mở **Đề xuất** ở Công thức, Giá tham khảo hoặc Nguồn dinh dưỡng, xem chênh lệch rồi gửi. **Xét duyệt thay đổi** có lọc trạng thái, phân trang, lý do, ghi chú và lịch sử. Xem [hướng dẫn hai Admin](docs/ADMIN_GUIDE.md).
- Đã chạy lint, TypeScript, 13 Vitest, build và `reviews.spec.ts` trên Chromium với hai phiên độc lập. Kiểm tra tác giả không tự duyệt, sửa lại giữ dữ liệu, từ chối ở 360 px, không áp dụng thay đổi bị từ chối và đọc lại ghi chú. [Bằng chứng giao diện](docs/evidence/reviews-ui.txt).
- Chưa coi G16 hoàn tất. Luồng này chưa quản lý cấu trúc nguyên liệu, định lượng và tạo công thức mới. Cần kiểm tra tương thích khi thay bộ JSON gốc và đối chiếu các luồng chỉnh nguồn trực tiếp.

### G20, G25, G26 · Thư viện và kiểm thử CI

- Các ca G16 nằm tại [3dfcf21](https://github.com/nhlinh-0710/FoodAi_v2/commit/3dfcf216c7539bfcd319e3bcc3c5a1cc7373868c). Bộ QA cục bộ đã chạy 7 ca Playwright, gồm 210 lần chụp màn hình chính, 6 trạng thái bổ sung và 3 hộp thoại xét duyệt.
- Đã nâng PyTorch CPU 2.16.0 và torchvision CPU 0.29.1, chuyển sang gói Ultralytics headless 8.4.234. Môi trường thử Python 3.11 tách riêng qua `pip check`, 14 unit test và [9 ảnh so với R2](docs/evidence/ai-parity-r3.jsonl). Từ `apps/ai-service`, chạy `python - < ../../machine-learning/evaluation/parity.py` sau khi cài đúng phụ thuộc theo Dockerfile. Đây là so sánh đầu ra cùng checkpoint, không đo độ chính xác. [OSV](docs/evidence/osv-r3.json) không trả mã nào cho 96 gói Maven và 55 gói Python ở lần đo này. Vẫn cần quét image cuối cùng.
- Đọc log [CI 931f001](https://github.com/nhlinh-0710/FoodAi_v2/actions/runs/50434308200). Linux dựng được bốn dịch vụ, nhưng Trivy báo DS-0002 cho Nginx và Playwright dừng cài trên Ubuntu 26.04. Chuyển runner sang Ubuntu 24.04. Nginx chạy bằng tài khoản nginx, cổng nội bộ 8080, URL máy chủ giữ nguyên. Khi nâng cấp, cập nhật đồng bộ image, Compose, cấu hình Nginx và Caddy. Dùng `bash start.sh` để build lại sau khi sao lưu.
- `tests/integration/persistence.sh` chỉ chạy trong GitHub Actions trên DB thử có dữ liệu. So sánh số hàng và SHA-256 dữ liệu 7 bảng, số ảnh và băm nội dung ảnh theo đường dẫn qua hai lần stop/start và build lại có thay container. Đã kiểm tra bước đọc snapshot cục bộ. Xem kết quả CI theo **event push** của đúng SHA rồi mới kết luận.

### G16 · Chặn sửa trích dẫn đơn lẻ và giữ đúng trạng thái dữ liệu

- Sửa lỗi nhận đề xuất giá y hệt vì khác kiểu số. Khi hoàn nguyên nội dung, phục hồi thông tin xác minh gốc của công thức và nhãn nguồn giá. Tên nguyên liệu ưu tiên tiếng Việt. Nguồn địa điểm chưa kiểm tra hiện `NOT_PROBED`, liên kết bản đồ hiện `LINK_ONLY`.
- `AdminMutationService` chặn sửa riêng trích dẫn bằng PATCH. Trong **Biến thể** dùng **Đề xuất nguồn**. Trường hợp thay cả bộ dinh dưỡng có quy tắc riêng trong [API](docs/API_REFERENCE.md). Cập nhật [từ điển](docs/DATABASE_DATA_DICTIONARY.md) và [ERD](docs/diagrams/05-erd.mmd) sau V5.
- Kiểm tra cục bộ đạt 598 JUnit, 16 kiểm thử dữ liệu, 13 Vitest, lint, typecheck, build, 6 kịch bản Python tích hợp và 2 ca trình duyệt xét duyệt. Xem [báo cáo xét duyệt](docs/evidence/reviews-r3.txt). Máy QA dùng AI R2. Bản AI mới chạy trong môi trường Python độc lập và CI. Xem tiếp kết quả kiểm thử cài đặt và mạng trước nghiệm thu.

### R3 · Hồi quy và đóng gói bản cài

- Kết quả cục bộ [7ae9ed3](https://github.com/nhlinh-0710/FoodAi_v2/commit/7ae9ed37e9849114ed36e551a68e130945e1d60a) gồm 10 ca Chromium, 210 ảnh chính, 15 địa điểm thực, stop/start và restart backend. Số hàng và mã băm 7 bảng cùng 83 ảnh trùng khớp. [Nhật ký đã lọc](docs/evidence/regression-r3.txt).
- Khi cả tìm theo vị trí lẫn theo tên khu vực lỗi 502, kiểm tra mạng đi ra từ backend, cấu hình DNS và địa chỉ proxy của môi trường. Lần này địa chỉ proxy QA đã đổi. Không ghi địa chỉ hoặc bí mật môi trường vào source.
- Trên Linux, dùng `mkdir -p ../goi-r3` rồi `bash scripts/release-archive.sh ../goi-r3` từ thư mục gốc. Chỉ nội dung đã commit ở HEAD vào ZIP. Giữ riêng SHA-256 và commit. Dùng thư mục mới cho lần đóng gói tiếp theo. CI tự đóng gói, kiểm tra hash, giải nén và chạy bộ cài trên volume trống. Theo dõi [lượt chạy theo nhánh](https://github.com/nhlinh-0710/FoodAi_v2/actions/workflows/ci.yml?query=branch%3Amain).
- [CI của 024da88](https://github.com/nhlinh-0710/FoodAi_v2/actions/runs/50435311158) qua Trivy, dựng 4 dịch vụ, API và Chromium nhưng `compose start` không hiểu `--wait`. Đã thay bằng đọc trạng thái 4 dịch vụ và thử lại tại máy. [CI của 7ae9ed3](https://github.com/nhlinh-0710/FoodAi_v2/actions/runs/50435890111) bị Maven Central trả 429 khi tải POM. Dockerfile chỉ thử lại khi phát hiện giới hạn này.
- Xem bảng kết quả quét image của CI. Bộ quét báo lỗi khi không kiểm kê được và ghi cảnh báo kèm trạng thái G20 BLOCKED nếu có mã mức HIGH hoặc CRITICAL, kể cả mã chưa có bản vá. Không dùng màu xanh của workflow để suy ra G20 đã đạt. Kiểm tra tách biệt bốn image và rà soát cảnh báo trước khi phát hành.

### R3 · Kết quả kiểm tra bộ cài

- [CI Linux](https://github.com/nhlinh-0710/FoodAi_v2/actions/runs/50436330231) đã chạy bộ cài từ ZIP của [9cd3489](https://github.com/nhlinh-0710/FoodAi_v2/commit/9cd34899575d7f78213b24630e16aab25a7a04c0), sau đó so sánh dữ liệu qua stop/start, restart và tạo lại 4 container. [Kết quả CI](docs/evidence/install-r3.txt). [Biên bản phục hồi QA](docs/evidence/restore-r3.txt).
- Đợt tiếp theo vá các image. Phải kiểm tra bằng chứng từ đúng commit trước khi dùng bản mới. Khi tiếp quản, xác nhận HEAD bằng `git ls-remote origin refs/heads/main`. Xem [lịch sử Actions](https://github.com/nhlinh-0710/FoodAi_v2/actions) theo từng commit. Đối chiếu riêng G20 kể cả khi CI kết thúc thành công.

### G20 · Cập nhật image sau khi quét

- Nâng gói hệ điều hành trong các image Alpine và Debian. MySQL giữ phiên bản 8.0.46, tạo image riêng từ `infrastructure/mysql/Dockerfile`, cập nhật các gói Oracle Linux, chạy bằng mysql và bỏ hai công cụ không dùng là mysqlsh và gosu. CLI mysql, mysqldump và lệnh bootstrap được giữ nguyên. CI kiểm tra UID của cả bốn tiến trình.
- Trước khi nâng một bản cài đang dùng cần sao lưu, xác nhận tài khoản mysql có quyền ghi vào volume và thử trên bản sao. Không chuyển phiên bản dữ liệu hoặc tự sửa quyền trên volume cũ. Nếu hệ điều hành chưa có bản vá, giữ G20 mở và kiểm tra lại trước khi phát hành.
