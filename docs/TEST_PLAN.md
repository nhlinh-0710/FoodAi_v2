# Kế hoạch kiểm thử có thể lặp lại

Tách ba mức bằng chứng. Unit và contract kiểm tra logic đã cô lập. HTTP, SQL và Playwright kiểm tra luồng thật trên DB riêng. Nghiệm thu cài mới dùng bản ZIP trên máy sạch. Chưa đạt mức cuối. Chỉ dùng tài khoản tổng hợp, không dùng profile hay Docker của Capstone để chạy QA.

## Bước 1 • Trước khi chạy dịch vụ

Từ gốc dự án dùng Bash, Java 21, Node 24 và Python 3.11 trở lên. Chạy từng lệnh, dừng khi có lỗi. Đọc [hướng dẫn phát triển](DEVELOPMENT_GUIDE.md) và [.github/workflows/ci.yml](../.github/workflows/ci.yml).

```bash
(cd apps/backend && ./mvnw -B package "$(cat ../../tests/integration/junit.args)")
(cd apps/web && npm ci && npm run lint && npm run typecheck && npm test && npm run build && npm audit --audit-level=moderate && npx playwright install chromium)
python3 -B -m unittest discover -s database/tests -v
```

`junit.args` chọn các ca phù hợp ứng dụng v2. Kiểm thử phụ thuộc file phân tích Overture ở ngoài repo được giữ riêng trong `pilot.args`. Chỉ chạy thay tên file đối số khi có đủ dữ liệu thật đúng nguồn. Không tạo mảng rỗng để thay thế. Các kiểm thử staging cũ cần môi trường riêng đã được cấp quyền.

## Bước 2 • Máy QA trống với cổng 8092

Cần đủ dung lượng, mạng và Docker Compose v2. Làm theo README rồi xác nhận database/seeds và migrations tự chạy. Đọc `database/tests/integrity.sql` trước khi dùng với runtime. Dự kiến không có tài khoản trước khi tạo mới, 20 ánh xạ, 178 biến thể, 444 khẩu phần và không có bản ghi mồ côi theo truy vấn. Không chạy nếu có volume v2 cũ trên daemon này.

```bash
bash start.sh
bash status.sh
docker compose exec -T mysql sh -c 'MYSQL_PWD=$APP_PASSWORD mysql -h127.0.0.1 -ufoodai_runtime -B foodai_v2' < database/tests/integrity.sql
docker compose -f compose.yaml -f compose.test.yaml up -d --no-build --wait ai-service
docker compose exec -T ai-service env -u FOODAI_AI_API_KEY python -m unittest discover -s tests -v
docker compose exec -T ai-service python - < machine-learning/evaluation/smoke.py
docker compose exec -T ai-service python - < machine-learning/evaluation/stress.py
docker compose exec -T ai-service sh -c 'cat >/tmp/foodai-bench.py' < machine-learning/evaluation/smoke.py
docker compose exec -T ai-service python - < machine-learning/evaluation/resources.py
```

Lệnh env -u chỉ áp dụng cho tiến trình unit test tách biệt. Máy chủ đang phục vụ vẫn yêu cầu khóa. Kiểm tra phở, ảnh ghép, trùng lớp, nền trống, ảnh hỏng, ảnh mờ, che khuất và 429. Kết quả nhận sai phải được ghi nguyên trạng.

## Bước 3 • Hành trình thật

Dùng môi trường Python QA có httpx 0.28.1. Trên CI có DB trống, `CI=true` và `FOODAI_QA=private-v2-test`, gọi `python3 tests/integration/acceptance.py` để tạo danh tính tạm và chạy API cùng ba tệp Playwright. Không dùng cách tự cấp tài khoản này trên hệ thống dùng chung.

Để chạy từng phần độc lập trên môi trường QA riêng, tạo duy nhất một Admin bằng script, đăng ký thêm một User. Đặt bí mật tạm thời qua môi trường QA_USER, QA_PASSWORD, QA_ADMIN, QA_ADMIN_PASSWORD. Không lưu chúng trong Git. Đặt biến FOODAI_QA như dưới. Bộ gacha tạo một User riêng và đối chiếu ID của công thức có nguyên liệu bị loại ở cả bốn lần khai báo. Bộ live tạo thêm dữ liệu, sửa và hoàn nguyên danh mục. Dùng DB mới cho lần kiểm tra độc lập tiếp theo.

```bash
export FOODAI_QA=private-v2-test
python3 tests/integration/live.py
python3 tests/integration/nutrition.py
python3 tests/integration/gacha.py
python3 tests/integration/workspace.py
python3 tests/integration/recommendations.py
python3 tests/integration/reviews.py
(cd apps/web && npx playwright test workspace.spec.ts governance.spec.ts visual.spec.ts states.spec.ts keyboard.spec.ts reviews.spec.ts --reporter=list)
(cd apps/web && npx playwright test location.spec.ts resilience.spec.ts --reporter=list)
```

Ca location gọi nhà cung cấp thật, cần mạng và quyền truy cập dịch vụ. Tách riêng để kiểm soát hạn mức. Đặt EVIDENCE là thư mục tuyệt đối mới khi cần lưu ảnh. `tests/performance/measure.py` cần Playwright Python, Chromium tương ứng và Linux cgroup v2. Không dùng số đo nội bộ cho cam kết dịch vụ.

## Bước 4 • Phục hồi và phát hành

So số hàng, nội dung mẫu và SHA-256 volume ảnh trước và sau stop/start, restart, rồi dựng lại toàn bộ image trên máy có đủ chỗ. Sao lưu, thử dừng quy trình khi người nhập từ chối xác nhận và thử phục hồi trong máy cô lập theo [DEPLOYMENT_GUIDE](DEPLOYMENT_GUIDE.md). Kiểm tra tài khoản, bữa, ảnh và quyền sau khôi phục. Chụp lại kết quả gateway và bốn health check. Không xóa volume nguồn.

Quét bản đóng gói bằng Gitleaks ở thư mục giải nén. Ghi JSON đã che giá trị ra ngoài cây dự án rồi chạy `python3 tests/security/classify.py <đường-dẫn-JSON>` ở gốc. Xem lại từng nhóm và điều tra mọi phát hiện mới. Chạy thêm kiểm tra dependency, image và cấu hình trên runner sạch. Trước ký phát hành, đối chiếu [36 ca](REQUIREMENT_TRACEABILITY_MATRIX.md) và [30 gate](../reports/RELEASE_READINESS_CHECKLIST.md).

## Bổ sung kiểm tra R2

Ca bản đồ dùng dịch vụ trực tuyến, có thể bị gián đoạn. Ca resilience giả lập quyền trình duyệt và tọa độ công cộng ở Đà Nẵng, chủ động ngắt tải tile và kết nối tìm kiếm. Kết quả thành công lấy từ API thực. Hai ca này chạy riêng ngoài CI thông thường. Bộ states tạo rồi gỡ bản thử ở môi trường riêng. Ca keyboard thử điều hướng ở bảy kích thước với giảm chuyển động.

Quét OSV yêu cầu Python 3.11+, curl, mạng và danh sách gói công khai. Không gửi tên gói nội bộ. Cung cấp đúng JAR và kho Maven của lần đóng gói. Lệnh cuối trả mã khác 0 nếu có cảnh báo hoặc không định danh được gói.

```bash
docker compose exec -T ai-service python -m pip list --format=json --disable-pip-version-check > /tmp/foodai-v2-pip.json
python3 tests/security/dependencies.py apps/backend/target/*.jar "$HOME/.m2/repository" /tmp/foodai-v2-pip.json
```

Xem thêm [kết quả](../reports/FULL_TEST_EVIDENCE_REPORT.md), [kiểm tra bản sao](evidence/restore-check.txt) và [mức độ sẵn sàng](../reports/RELEASE_READINESS_CHECKLIST.md).

## R3 và quy trình tiếp quản

1. Xem `BAN_GIAO.md`, chọn đúng SHA và xem workflow sự kiện push theo SHA đó. Thử Admin với hai tài khoản riêng trong DB kiểm thử. Không chạy trên tài khoản thật.
2. Tạo ZIP từ HEAD bằng `bash scripts/release-archive.sh ../goi-r3` sau khi tạo thư mục trống đó. Chạy `sha256sum -c FoodAI-v2.zip.sha256` trong thư mục chứa ZIP. Giữ commit cùng SHA-256 trong biên bản. Giải nén sang thư mục riêng rồi dùng lệnh trong README. Đóng gói cần Git, unzip và sha256sum trên Linux. Chạy sản phẩm từ gói đã giải nén chỉ cần Docker và launcher tương ứng.
3. Lần đầu cần không có tài khoản, Flyway thành công đủ 5 migration và 4 dịch vụ healthy. UID trong frontend phải khác 0. Chạy `docker compose exec -T ai-service python -m pip check`, rồi thực hiện các bước API, trình duyệt và AI ở trên. Nginx giới hạn đăng nhập theo địa chỉ, `acceptance.py` chủ động giãn các nhóm kiểm thử.
4. `tests/integration/persistence.sh` dùng riêng cho runner CI có dữ liệu QA. Phải khớp số hàng và mã băm sau stop/start, restart backend và rebuild có tạo lại container. Việc chạy thủ công ở máy khác cần sao lưu trước và thực hiện trên môi trường QA tách biệt.
5. Tại gốc bản cài đã build, dùng Trivy và `python3 tests/security/images.py` để xem các cảnh báo HIGH, CRITICAL theo gói và phiên bản. Đối chiếu cả kết quả quét mã nguồn, thư viện và cấu hình triển khai. Duy trì trạng thái chưa đủ điều kiện phát hành nếu còn phát hiện cần xử lý.
