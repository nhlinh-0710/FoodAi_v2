# Phát triển và tái lập

Thao tác từ thư mục gốc v2. Hệ thống chạy thường ngày chỉ cần Docker. Để sửa và kiểm thử ngoài container có thể dùng Node 24, Java 21, Maven 3.9.11, Python 3.11+, httpx và Playwright. Không nhập .env của hệ khác.

```bash
(cd apps/web && npm ci && npm run lint && npm run typecheck && npm test && npm run build)
(cd apps/backend && ./mvnw -B package "$(cat ../../tests/integration/junit.args)")
python3 -B -m unittest discover -s database/tests -v
docker compose config -q
```

Frontend nhanh dùng `npm run dev` trong apps/web sau khi cụm đã hoạt động. Vite lắng nghe loopback 5173, chuyển /api sang 8092. Nếu dùng cổng khác, sửa target trong vite.config.ts và thêm chính xác origin phát triển vào allowlist backend trong môi trường dev. Không mở MySQL ra host. Khởi động lại bằng launcher sau khi sửa Java hoặc AI.

## Thay đổi có thể kiểm chứng

1. Đã có V1 đến V5. Thêm migration tiếp theo từ V6, không sửa tệp đã áp dụng. Luôn thử trên DB v2 trống và bản nâng cấp riêng. Tài khoản runtime không có DDL.
2. Cập nhật DTO và service, test quyền sở hữu, rollback, replay và xung đột. Chỉ dùng field nằm trong allowlist. Hợp đồng giao diện nằm trong api.ts và kiểu của từng module. Cập nhật docs/openapi.json khi đổi route.
3. Không suy luận calo từ nhãn AI. Mọi phép tính dinh dưỡng theo gram đi qua backend. Thêm ca kiểm thử dữ liệu thiếu và làm tròn.
4. Chạy [TEST_PLAN](TEST_PLAN.md). Bộ kiểm thử DB, ảnh và Admin tạo tài khoản và dữ liệu thật trong DB QA riêng. Đừng trỏ vào máy sản xuất. Bộ lịch sử có ca tích hợp staging không thuộc cấu hình v2. Không chạy chúng trên Capstone.
5. Ghi bằng chứng không chứa token, mật khẩu hoặc ảnh cá nhân. Khi thay đổi model, cập nhật hash trong loader, Dockerfile, Compose, hai launcher và registry sau khi đánh giá cùng điều kiện.

`database/catalog/variants/build_variant_catalog.py` là công cụ nguồn đã kế thừa. Unit test gọi các hàm tính. Không chạy phần sinh SQL nháp trực tiếp trên database hoạt động. Dữ liệu trong database/data có cả ứng viên đang chờ, không tự đưa vào runtime.

Khi chạy Maven ngoài Docker, cần bộ JDK 21 đầy đủ, gồm `javac` và `lib/ct.sym`. Chỉ có `java -version` đúng phiên bản vẫn có thể thiếu các thành phần biên dịch. Bản build Docker dùng JDK trong giai đoạn Maven và JRE ở giai đoạn chạy.
