# API FoodAI
Giữ /api/v1. Bearer JWT, JSON UTF-8 trừ POST /images/upload (multipart file). GET /me trực tiếp, /diary/daily?date=YYYY-MM-DD và /diary/daily-summary?date=… trả data. Mã nhận diện chỉ tạo phiên. POST /nutrition/preview không ghi. POST /diary/confirm là giao dịch mới, có Idempotency-Key UUID và danh sách xác nhận từng món. PATCH /admin/{resource}/{id} dùng If-Match cùng Idempotency-Key. Mã 401 cần đăng nhập lại, 403 thiếu quyền, 409/412 đọc phiên bản mới, 413 giới hạn kích thước, 429 chờ trước khi thử lại. /session/logout thu hồi tất cả token của tài khoản.

## Phạm vi và xác thực

[Chỉ mục OpenAPI 3](openapi.json) mô tả 62 đường dẫn, 69 thao tác khai báo, tham số đường dẫn, bearer và một số request. Chưa phải schema đầy đủ cho sinh client. Spring DTO và kiểm thử hợp đồng là nguồn đối chiếu. Các route nội bộ hoặc bị cấm không được mở qua gateway. Một số API kế thừa phục vụ catalog tùy chọn, không phải mọi thao tác đều có dữ liệu runtime.

| API sau /api/v1 | Hợp đồng |
|---|---|
| POST auth/register, auth/login | fullName khi đăng ký, email, password. Đăng ký trả 201. Login trả accessToken. Không nhận role từ client |
| GET me, PATCH me/profile, PATCH me/settings | Session hiện hành. Đặt timezoneName theo IANA, ví dụ Asia/Ho_Chi_Minh |
| POST me/goals/preview, PUT me/goals | goalType LOSE, MAINTAIN hoặc GAIN. PUT cần eligibilityConfirmed true |
| POST images/upload | multipart file. GET images/local/{filename} yêu cầu bearer của chủ sở hữu |
| POST recognitions/sessions, GET recognitions/{sessionId} | imageUrl do upload trả, mimeType, fileSizeBytes. Kiểm tra trạng thái trước khi sử dụng items |
| GET foods/{foodId}/variants | variants và foodPortions có đơn vị, gram và nguồn |
| POST nutrition/preview | mảng items. Trả nutrition theo lựa chọn, không tạo bữa |
| POST diary/confirm | Header Idempotency-Key UUID mới cho ý định lưu mới. Body bên dưới. Khi retry sau mất kết nối giữ nguyên UUID và nội dung |
| GET diary/daily, diary/daily-summary | Tham số date theo ISO địa phương. Không truyền date để lấy hôm nay ở múi giờ hồ sơ |
| PUT diary/meals/{mealId}/items/{itemId}, DELETE diary/meals/{mealId} | Sửa gram hoặc xóa theo chủ sở hữu |
| POST recommendations/eat-out và next-meal | date, mealType, limit và tùy chọn theo DTO. Đọc context và thông báo |
| GET recommendations/cook-home/catalog, POST recommendations/cook-home/dish | recipeId, people, pantry gồm ingredientKey, quantity và unit |
| GET, PUT kitchen, DELETE kitchen/{id}?revision=… | Bản mới có revision 0, lần sau dùng phiên bản vừa đọc |
| GET discovery/feed, POST discovery/gacha | Tập ứng viên lọc phía máy chủ. Không diễn giải một lần quay là bảo đảm an toàn |
| POST locations/search | query, dishQuery và area hoặc vị trí có consent. Tên và vị trí có thể được chuyển cho nhà cung cấp |
| POST chat/food-assistant | message, contextDate. Nội dung tự do ngoài phạm vi trả thông báo giới hạn |
| GET admin/{resource}, GET admin/{resource}/{id} | Vai trò ADMIN. Trang đánh số từ 0. ETag có dấu nháy khi có version |
| PATCH admin/{resource}/{id} | Chỉ users, foods, variants, portions trong UI. Cần If-Match và Idempotency-Key. Không gửi toàn bộ object đọc được |
| GET admin/governance/sources, history | Danh mục nguồn, lịch sử phiên bản |
| POST session/logout | Tăng token_version, thu hồi phiên trên các thiết bị |

Ví dụ cấu trúc ghi tay với dữ liệu QA, cần thay thời gian theo ngày của người dùng.

```json
{"meal":{"mealType":"LUNCH","eatenAt":"2026-12-17T04:45:00Z","items":[{"foodId":1,"variantId":1,"consumedGrams":100}]},"reviews":[]}
```

Khi xác nhận vùng, item của bữa có recognitionItemId. Mỗi review gửi sessionId, itemId và decision gồm status CONFIRMED cùng lựa chọn, hoặc REJECTED. Đọc cách tạo payload trong apps/web/src/scan.tsx. Chỉ một lần ghi trong transaction. Cùng khóa khác nội dung bị từ chối. Một số API cũ không có receipt. Không tự retry thao tác ghi.

## Ví dụ kiểm tra

```bash
curl --fail http://127.0.0.1:8092/api/health
```

Không đưa token vào tệp test chia sẻ. Xem tests/integration/live.py để biết trình tự API với dữ liệu tạm. FastAPI chỉ dùng qua mạng riêng, multipart có X-API-Key. Không cấp khóa AI cho trình duyệt.

## Thay đổi hợp đồng ở R2

Cập nhật cả web và backend cùng lần. Client cũ có thể gặp 428, 400 hoặc 409.

- Đọc `revision` từ `GET /api/v1/me`. Gửi header `If-Match: "0"` nếu bản đọc có phiên bản 0 khi PATCH me/profile, me/settings, me/workspace hoặc PUT me/goals. PATCH me/workspace nhận `{"profile":{…},"settings":{"timezoneName":"Asia/Ho_Chi_Minh"}}` và ghi cả hai trong một giao dịch. Nếu xác thực một phần thất bại, toàn bộ giao dịch bị hủy.
- Với sửa hoặc xóa bữa và từng mục, dùng revision của **bữa** nhận từ API đọc nhật ký. Giữ nguyên phiên bản trong suốt lúc chỉnh biểu mẫu. Thiếu header trả 428, sai dạng trả 400, phiên bản cũ trả 409. Đọc lại và cho người dùng so sánh trước khi ghi lại.
- Cả POST diary/meals và POST diary/confirm yêu cầu Idempotency-Key UUID cho từng ý định lưu. Chỉ dùng lại khóa cho đúng lần gửi lại cùng nội dung.
- Admin tạo món, biến thể và khẩu phần bằng POST admin/{resource}. Thay đổi hoặc xóa qua PATCH và DELETE admin/{resource}/{id}. Cả ba cần Idempotency-Key. PATCH và DELETE dùng If-Match theo `version` của đối tượng quản trị, có nháy kép. Đọc lại bản con khi bản cha vừa thay đổi. Tên tài nguyên là foods, variants và portions. Dữ liệu hạt giống và liên kết nghiệp vụ có ràng buộc riêng.
- [Ca gọi API có thể chạy lại](../tests/integration/workspace.py) bao gồm kiểm tra cập nhật lỗi, gửi trùng và xung đột.

## Quản trị thay đổi danh mục từ V5

| Phương thức và đường dẫn sau `/api/v1/admin/governance/` | Hợp đồng |
|---|---|
| GET `targets/{kind}/{id}` | `recipes` nhận ID công thức, `prices` nhận ID giá trong trang Admin, `sources` nhận ID biến thể. Trả version, name và values |
| POST `targets/{kind}/{id}/reviews` | Gửi `changes` có đúng các trường của values và `reason` từ 1 đến 500 ký tự. Dùng phiên bản của target |
| GET `reviews?state=PENDING&page=0` | Từng trang 10 mục. Lọc PENDING, APPROVED, REJECTED, WITHDRAWN hoặc ALL. So sánh oldValues với changes |
| POST `reviews/{id}/decision` | Gửi `state` và `note` từ 1 đến 500 ký tự với phiên bản của đề xuất. Chỉ tác giả được rút, chỉ Admin khác được duyệt hoặc từ chối |

Hai lệnh ghi dùng `If-Match` với phiên bản trong nháy kép và `Idempotency-Key` UUID v4. Khi gặp 409 do dữ liệu gốc đã đổi, đối chiếu lại, rút hoặc từ chối phiếu cũ rồi lập phiếu mới. Không chuyển bản chờ duyệt thành dữ liệu hiển thị cho User. Đề xuất gửi lại đúng giá hiện tại bị chặn với HTTP 400, kể cả khi khác cách biểu diễn số.

Sửa riêng `nutritionSource` qua PATCH biến thể trả 409 `SOURCE_REVIEW_REQUIRED`. Dùng đề xuất loại `sources` cho mọi chỉnh sửa trích dẫn riêng lẻ. Hợp đồng thay toàn bộ số liệu dinh dưỡng vẫn nhận nguồn mới kèm đủ bốn số `caloriesKcal`, `proteinG`, `carbsG`, `fatG` khi ít nhất một số thay đổi và trạng thái là AVAILABLE. Lệnh thay cả bộ với trích dẫn mới không được gửi dataQuality hay verificationStatus. Hệ thống hạ mức xác minh. Thay thế cả bộ là quyền Admin riêng, chưa có bước duyệt độc lập.
