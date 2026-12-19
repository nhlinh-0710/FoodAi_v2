# FoodAI 2.0 • Bàn giao kỹ thuật R3

**FOODAI_V2_PARTIALLY_COMPLETE_WITH_BLOCKERS**

**25/30 gate đạt trong phạm vi đã kiểm thử.** Bảng AT có bằng chứng cho 36/36 tình huống, gồm AT-36 từ ZIP trên Ubuntu. Kết quả tổng hợp từ R2 và R3. [CI Linux](https://github.com/nhlinh-0710/FoodAi_v2/actions/runs/50436330231) dùng mã [9cd3489](https://github.com/nhlinh-0710/FoodAi_v2/commit/9cd34899575d7f78213b24630e16aab25a7a04c0). Windows Docker Desktop chưa được thử.

- [Hướng dẫn tiếp quản](../BAN_GIAO.md) có cách chạy, tạo Admin, ghi tiến độ Git, liên kết tới mã và thứ tự các việc tiếp theo.
- V5 và màn xét duyệt có thay đổi công thức, giá và trích dẫn. Đã nâng các gói CPU của AI, sửa quyền chạy Nginx và kiểm tra khôi phục sau nâng cấp. Checkpoint và 20 lớp giữ nguyên. Bộ đo R3 chưa có dữ liệu gốc độc lập để khẳng định độ chính xác.
- [Bảng 30 gate](RELEASE_READINESS_CHECKLIST.md), [36 tình huống](../docs/REQUIREMENT_TRACEABILITY_MATRIX.md), [bộ kiểm thử](FULL_TEST_EVIDENCE_REPORT.md), [bảo mật](SECURITY_ACCEPTANCE_REPORT.md), [cài sạch](CLEAN_INSTALL_REPORT.md). Mục lịch sử R2 dưới đây ghi kết quả tại mốc trước, bao gồm cả các hạn chế lúc đó.
- Còn mở G02, G16, G20, G29, G30. Ở mốc 9cd3489, Trivy ghi nhận 357 kết quả HIGH và 3 CRITICAL trên bốn image. Đây là số cặp cảnh báo và gói theo image, có thể trùng mã CVE. Không triển khai công khai.

## Bằng chứng lịch sử R2

**FOODAI_V2_PARTIALLY_COMPLETE_WITH_BLOCKERS**

Bản v2 đã vận hành với bốn dịch vụ thật trên Cloud Linux. Có thể đánh giá bằng dữ liệu thử. Chưa đủ bằng chứng để phát hành cho khách hàng. **23/30 gate đạt, 5 chưa xác minh đầy đủ và 2 bị chặn.** Cài mới từ gói phát hành và quyết định phát hành còn bị chặn. Production công khai có gate riêng, chưa được phê duyệt hoặc triển khai.

[Chi tiết từng gate G01–G30](RELEASE_READINESS_CHECKLIST.md) · [36 tình huống và bằng chứng](../docs/REQUIREMENT_TRACEABILITY_MATRIX.md) · [Giới hạn cần giải quyết](REMAINING_LIMITATIONS.md)

![Màn hình tổng quan](../docs/evidence/ui/home-1440.jpg)

## Tài sản bàn giao

Mã nguồn làm việc ở `/workspace/FoodAI-v2` trong máy Cloud. Gói `FoodAI-v2-R2.zip` chứa thư mục `FoodAI-v2`, mã nguồn, khóa phiên bản phụ thuộc, model thật, dữ liệu danh mục, test, tài liệu và ảnh kiểm chứng. Không mang theo .env, DB đang chạy, volume, bản sao lưu, cache hoặc phụ thuộc cài trên máy. Tham chiếu v1.0.0 tại commit `afbb7338fc6d2817730a5ec12d12007ea28ef205` có 689 tệp, cây Git sạch. Máy Cloud không truy cập được `D:\DuyTan\FoodAI` nên chưa kiểm tra trực tiếp dịch vụ Windows. Không chỉnh sửa v1, tài liệu Capstone, lịch sử Git hoặc dữ liệu người dùng gốc. Không push, không mở tunnel, không triển khai trả phí.

| Vị trí trong gói | Nội dung |
|---|---|
| apps/web | Giao diện React và TypeScript, tài nguyên, ghi công, unit và Playwright trong e2e |
| apps/backend | Java 21 và Spring Boot, bảo mật, nghiệp vụ, tích hợp, 226 lớp sản xuất và bộ test |
| apps/ai-service | FastAPI, model YOLOv8 segmentation 20 lớp và kiểm thử hợp đồng |
| database | Flyway, phân quyền lúc cài mới, danh mục và truy vấn kiểm tra toàn vẹn |
| machine-learning | Registry, cấu hình, phạm vi huấn luyện và đánh giá thực nghiệm |
| infrastructure | Nginx local, Caddy cho cấu hình công khai chờ phê duyệt |
| tests | Ảnh fixture, API, dinh dưỡng, Gacha, hiệu năng và kiểm tra bí mật |
| scripts, compose*.yaml | Khởi động, trạng thái, dừng, tạo Admin, backup và restore có xác nhận |
| docs, reports | Hướng dẫn, OpenAPI, 14 sơ đồ Mermaid, bằng chứng và 13 báo cáo |
| .github/workflows | Quy trình kiểm thử CI đã soạn, chưa chạy trên GitHub |

Sáu nhật ký ở gốc gồm PROJECT_PROGRESS, SESSION_HANDOFF, DECISION_LOG, ISSUE_REGISTRY, TEST_RESULTS và NEXT_ACTIONS. Các dòng sớm hơn mô tả trạng thái tại từng phase, có thể đã được xử lý ở phase sau.

## Chạy tại máy mới

Cần Docker với Linux containers, Compose v2 mới, Internet cho lần build đầu và ít nhất 18 GiB trống trước build. Đảm bảo cả ổ nguồn và kho Docker còn dự phòng trong quá trình tạo image. Dùng thư mục cha chưa có v2. Có thể giải nén vào `D:\DuyTan` để được `D:\DuyTan\FoodAI-v2`. Không giải nén trong cây v1.

| Mục đích | Windows PowerShell | Linux hoặc macOS với Bash |
|---|---|---|
| Khởi động từ gốc v2 | `.\start.ps1` | `bash start.sh` |
| Tạo Admin mới sau khi cụm khỏe | `.\scripts\create-admin.ps1` | `bash scripts/create-admin.sh` |
| Xem trạng thái | `.\status.ps1` | `bash status.sh` |
| Dừng và giữ dữ liệu | `.\stop.ps1` | `bash stop.sh` |

Dùng URL launcher báo, mặc định http://127.0.0.1:8092. Tạo tài khoản thử mới. Admin cần email chưa đăng ký và mật khẩu riêng. Không có mật khẩu mặc định. Đọc [README](../README.md), [hướng dẫn người dùng](../docs/USER_GUIDE.md), [hướng dẫn quản trị](../docs/ADMIN_GUIDE.md) và [kịch bản demo](../docs/DEMO_SCRIPT.md).

## Thay đổi và quyết định

Đã thay mới giao diện, giữ 185 lớp Java nguyên byte, sửa 35 và thêm 6. Dùng backend làm nguồn tính dinh dưỡng, tách suy luận CPU, chỉ ghi bữa sau xác nhận. Thêm kiểm tra chủ ảnh, từ chối tệp hỏng, thu hồi phiên, quản lý ngày hiệu lực, biên nhận ghi bữa và kế hoạch bếp có phiên bản. Chọn trợ lý dựa trên dữ liệu ứng dụng để không cần khóa LLM. Truy vấn quán theo yêu cầu và hiển thị bản đồ nội bộ. Giữ công thức và giá tham chiếu trong nguồn đóng gói.

[Quyết định và đánh đổi](ARCHITECTURE_DECISION_RECORDS.md) · [Chênh lệch so với v1](LEGACY_FEATURE_PARITY_REPORT.md) · [Kiến trúc](../docs/ARCHITECTURE.md) · [API](../docs/API_REFERENCE.md)

## Kiểm chứng

**35/36 tình huống đạt.** AT-11 đã đối chiếu sáu API theo ngày, AT-22 xác minh tạo, sửa, công bố, lưu trữ và xóa có kiểm soát, AT-26 kiểm chứng các tình huống tranh chấp ghi. AT-36 cần máy đủ dung lượng để cài sạch từ gói phát hành.

**Sáu gate mới có bằng chứng đạt** gồm G10 đồng bộ dinh dưỡng, G11 gợi ý, G12 địa điểm, G19 ghi đồng thời và gửi lại, G21 giao diện, G22 đáp ứng và khả năng truy cập. Phạm vi và điều kiện thử ghi trong [bảng nghiệm thu](RELEASE_READINESS_CHECKLIST.md). G02, G16, G20, G26 và G29 vẫn cần xác minh. G25 và G30 bị chặn.

**Tương thích khi nâng cấp.** Nên sao lưu DB, ảnh và cấu hình trước khi chạy V4. Cập nhật web cùng backend. Client riêng cần gửi If-Match cho các lần đổi hồ sơ, mục tiêu, thiết lập, sửa hoặc xóa nhật ký. POST diary/meals cần Idempotency-Key UUID. Xem [hợp đồng R2](../docs/API_REFERENCE.md).

- 594 JUnit thuộc bộ chọn cục bộ đạt, 16 kiểm tra danh mục, 14 unit AI, 13 Vitest và 8 ca Playwright đạt. Một ca pilot lịch sử riêng thiếu tệp Overture. Không tính ca đó vào nhóm đạt. Chạy theo [TEST_PLAN](../docs/TEST_PLAN.md), xem [kết quả, thời gian và nguyên nhân lỗi](FULL_TEST_EVIDENCE_REPORT.md).
- 203 ảnh màn hình chính, 42 ảnh trạng thái và 8 ảnh menu. 72 lượt axe không phát hiện vi phạm theo nhóm quy tắc đã chọn. Đã thử 175 lượt liên kết bằng bàn phím và quyền định vị giả lập. Chưa thử phần cứng GPS và trình đọc màn hình chuyên dụng. [Báo cáo UI](UI_UX_ACCEPTANCE_REPORT.md).
- 178 biến thể có 11 VERIFIED, 137 ESTIMATED, 30 PENDING. Đã đối chiếu 444 khẩu phần trong dữ liệu và tính mẫu, trạng thái thiếu, tổng theo ngày và bữa cũ khi đổi catalog. Đã sửa nhầm egg với eggplant rồi duyệt trọn bốn vòng Gacha qua API. Không dùng để xác nhận thực phẩm an toàn với dị ứng. [Nghiệp vụ](BUSINESS_LOGIC_ACCEPTANCE.md) · [MySQL](DATABASE_INTEGRITY_REPORT.md).
- Model thật trả phở bò 0,6140. Ảnh bàn ăn có hai vùng chỉnh sửa. Có ảnh không phát hiện và ảnh ghép nhầm bánh xèo thành cá chiên. Trung vị suy luận nội bộ lần lặp 319,7 ms cho chín ảnh. Mask mAP50 0,45015 thuộc metadata cũ, chưa tái đo được do thiếu bộ nhãn gốc. [Báo cáo AI](AI_EVALUATION_REPORT.md).
- Đã kiểm tra phân quyền, thu hồi token, ảnh chéo tài khoản, thay đổi song song và replay. npm audit trả 0 lỗ hổng. Đã phân loại 222 phát hiện của Gitleaks, gồm 220 trường vitamin và hai chuỗi thử. OSV còn năm mã cảnh báo cho torch trong 151 gói runtime. pip check vẫn báo sai khác tên gói OpenCV. Chưa quét đầy đủ image. [Báo cáo bảo mật](SECURITY_ACCEPTANCE_REPORT.md).

## Cài mới, vận hành và phê duyệt

Trong lúc tạo lớp Docker VFS, ổ đĩa từng giảm xuống khoảng 9,05 GB trống, dưới ngưỡng 10 GB. Đã dừng build, chỉ thu hồi tài nguyên tạm của v2 và chuyển sang mount các thành phần đã build. Đã xác nhận stop/start, restart, khôi phục SQL riêng và 66 ảnh có mã băm đúng, khớp chủ sở hữu. Chưa dựng lại toàn bộ image từ ZIP hoặc thử trên Windows. Đọc [điều kiện cài mới](CLEAN_INSTALL_REPORT.md).

Cấu hình vận hành và lệnh triển khai nằm trong [hướng dẫn](../docs/DEPLOYMENT_GUIDE.md). [Trạng thái](DEPLOYMENT_REPORT.md) phân biệt cụm QA với hạ tầng phát hành. Trước khi mở cho người khác cần chủ dự án phê duyệt quyền dữ liệu, giấy phép, xử lý dữ liệu cá nhân, hạ tầng, ngân sách, DNS và phạm vi công bố. Để xác nhận tương đương v1 cần hồ sơ nghiệm thu đầy đủ, dữ liệu kiểm thử còn thiếu và quyền truy cập môi trường tương ứng. Không có thay đổi nào được đẩy lên GitHub.
