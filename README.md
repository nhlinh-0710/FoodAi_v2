# FoodAI 2.0

**Tiếp quản dự án** · [Đọc hướng dẫn bàn giao, phần còn thiếu và nhật ký mới nhất](BAN_GIAO.md).

Nhận diện món Việt, xác nhận khẩu phần, ghi nhật ký dinh dưỡng và lập kế hoạch bữa ăn. Bản bàn giao kỹ thuật cho môi trường cục bộ. **FOODAI_V2_PARTIALLY_COMPLETE_WITH_BLOCKERS**. Đọc [báo cáo bàn giao](reports/FOODAI_V2_FINAL_MASTER_REPORT.md) và [các gate](reports/RELEASE_READINESS_CHECKLIST.md) trước khi sử dụng với dữ liệu thật.

![Tổng quan trên trình duyệt](docs/evidence/ui/home-1440.jpg)

## Tiến độ R3

Đã có luồng duyệt công thức, giá và nguồn dinh dưỡng với hai Admin. Xem [hướng dẫn](docs/ADMIN_GUIDE.md), [bằng chứng hồi quy](docs/evidence/regression-r3.txt) và [nhật ký tiếp quản](BAN_GIAO.md). **25/30 gate đạt trong phạm vi đã kiểm thử.** Bảng AT có bằng chứng cho 36/36 tình huống, gồm AT-36 từ ZIP trên Ubuntu. Kết quả tổng hợp từ R2 và R3. [CI Linux](https://github.com/nhlinh-0710/FoodAi_v2/actions/runs/50436330231) dùng mã [9cd3489](https://github.com/nhlinh-0710/FoodAi_v2/commit/9cd34899575d7f78213b24630e16aab25a7a04c0). Windows Docker Desktop chưa được thử. Trạng thái **FOODAI_V2_PARTIALLY_COMPLETE_WITH_BLOCKERS**.

## Mốc kiểm thử R2

Có 23/30 gate và 35/36 tình huống đạt trong phạm vi đã đo. Xem [bàn giao](reports/FOODAI_V2_FINAL_MASTER_REPORT.md), [bảng gate](reports/RELEASE_READINESS_CHECKLIST.md) và [cảnh báo bảo mật](reports/SECURITY_ACCEPTANCE_REPORT.md). V4 bổ sung kiểm soát phiên bản hồ sơ, mục tiêu và bữa ăn. Khi nâng cấp, sao lưu dữ liệu, triển khai đồng thời backend và web, cập nhật [header bắt buộc trên API](docs/API_REFERENCE.md). Chỉ dùng dữ liệu thử trong môi trường riêng.

## Khởi động

Cài Docker Desktop chạy Linux containers hoặc Docker Engine cùng Compose v2 mới. Tải trọn gói, giải nén vào thư mục cha trống hoặc thư mục cha chưa có `FoodAI-v2`. Trên Windows, có thể chọn `D:\DuyTan`. Không đặt trong cây v1. Bản đầu cần Internet để tải image, npm, Maven và PyTorch CPU. Dự trù ít nhất 18 GiB trống lúc bắt đầu, kiểm tra cả kho Docker và luôn giữ dự phòng 10 GiB. Với trình điều khiển lưu trữ VFS nên dùng máy có nhiều dung lượng hơn. Script từ chối khởi động build khi ổ mã nguồn dưới ngưỡng.

Trong PowerShell, tại thư mục chứa compose.yaml, chạy

```powershell
.\start.ps1
```

Trong Bash, chạy

```bash
bash start.sh
```

Mở địa chỉ do script in ra, mặc định http://127.0.0.1:8092. Đăng ký để tạo tài khoản User. Dùng ảnh ví dụ trong `tests/fixtures`. Chỉ lưu sau khi xác nhận. Mô hình có 20 lớp. Biến thể và khối lượng do người dùng chọn. Một số món chưa có dữ liệu dinh dưỡng. Kết quả phục vụ tham khảo.

## Vận hành

| Thao tác | PowerShell | Bash |
|---|---|---|
| Xem dịch vụ | `.\status.ps1` | `bash status.sh` |
| Tạo Admin mới | `.\scripts\create-admin.ps1` | `bash scripts/create-admin.sh` |
| Sao lưu DB | `.\scripts\backup-db.ps1` | `bash scripts/backup-db.sh` |
| Dừng và giữ volume | `.\stop.ps1` | `bash stop.sh` |

Không có mật khẩu mặc định. Mỗi lần cài mới tạo khóa ngẫu nhiên trong `.env`. Bảo vệ tệp này bằng quyền truy cập hệ điều hành. Đừng sao chép `.env.example` rỗng thành `.env`. Nếu mất tệp trong khi còn volume, hãy khôi phục đúng bản đã lưu. Không dùng mật khẩu v1. Bản sao lưu DB không gồm ảnh. Quy trình khôi phục trong [hướng dẫn triển khai](docs/DEPLOYMENT_GUIDE.md).

## Đọc tiếp

- [Người dùng](docs/USER_GUIDE.md) · [Quản trị](docs/ADMIN_GUIDE.md) · [Xử lý sự cố](docs/TROUBLESHOOTING.md)
- [Kiến trúc](docs/ARCHITECTURE.md) · [Phát triển](docs/DEVELOPMENT_GUIDE.md) · [API](docs/API_REFERENCE.md) · [Cơ sở dữ liệu](docs/DATABASE_DATA_DICTIONARY.md)
- [Quy tắc nghiệp vụ](docs/BUSINESS_RULES.md) · [An toàn](docs/SECURITY_MODEL.md) · [Mô hình](docs/MODEL_CARD.md) · [Dữ liệu](docs/DATASET_CARD.md)
- [Kịch bản demo](docs/DEMO_SCRIPT.md) · [Kế hoạch kiểm thử](docs/TEST_PLAN.md) · [Đối chiếu AT](docs/REQUIREMENT_TRACEABILITY_MATRIX.md) · [Giới hạn](docs/LIMITATIONS.md)

Mã kế thừa từ [FoodAI v1.0.0](https://github.com/MinhHwy/foodAI/tree/v1.0.0), giấy phép AGPL-3.0. Xem LICENSE, NOTICE, [ghi công ảnh](apps/web/public/credits.txt) và [nguồn dữ liệu](docs/DATA_SOURCE_REGISTRY.md). Khi cung cấp dịch vụ mạng cần thực hiện nghĩa vụ cung cấp mã nguồn tương ứng của phiên bản đang chạy. Chưa có triển khai công khai.
