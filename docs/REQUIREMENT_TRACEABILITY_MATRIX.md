# Truy vết nghiệm thu

35 PASS, 0 NOT_VERIFIED, 1 BLOCKED. Trạng thái theo từng tình huống. Không coi kiểm tra HTTP là bằng chứng đã thao tác trên trình duyệt. PASS cho nhận diện nghĩa là model thật đã tạo vùng cho phép xác nhận. Chất lượng nhãn phải được đánh giá riêng.

W, B và L lần lượt dùng workspace.spec.ts, governance.spec.ts và location.spec.ts trong apps/web/e2e. Xem thêm [nhật ký Chromium](evidence/chromium.txt) và [bàn ăn](evidence/table.jpg). A và N là live.py và nutrition.py ở tests/integration. I là smoke.py. F là kiểm tra tệp bổ sung. V là visual.spec.ts. P là kiểm tra lưu bền. D đối chiếu thêm [tình trạng cài đặt](../reports/CLEAN_INSTALL_REPORT.md).

| Yêu cầu | Đầu vào và kỳ vọng | Quan sát | Kết quả | Dấu vết |
|---|---|---|---|---|
| AT-01 • Đăng ký, đăng nhập, đăng xuất. | Tài khoản mới, đăng nhập rồi đăng xuất | Vào được trang chủ. JWT cũ bị từ chối | PASS | [W](evidence/chromium.txt) [A](evidence/api-tests.txt) |
| AT-02 • Thiết lập hồ sơ và mục tiêu. | Nữ 28, 165 cm, 60 kg, LIGHT, thiếu rồi có xác nhận | 400 khi thiếu. Mục tiêu hiệu lực từ hôm nay | PASS | [W](evidence/chromium.txt) [A](evidence/api-tests.txt) |
| AT-03 • Nhận diện ảnh đơn món thực tế. | pho.png phải có vùng chỉnh được | Một vùng pho_bo 0,6140 | PASS | [W](evidence/chromium.txt) [I](evidence/ai-benchmark.jsonl) |
| AT-04 • Nhận diện ảnh nhiều món thực tế. | Ảnh thật food/8.jpg, xem nhiều vùng và bỏ một | Hai vùng chỉnh được. Không tự lưu. Chưa xác minh đúng nhãn | PASS | [B](evidence/chromium.txt) [I](evidence/ai-benchmark.jsonl) |
| AT-05 • Xác nhận biến thể và khẩu phần. | Chọn biến thể và suất, kiểm tra preview | Có kcal. 12 tổ hợp khớp phép tính | PASS | [W](evidence/chromium.txt) [N](evidence/nutrition.txt) |
| AT-06 • Món không nhận diện được và HITL. | blank.png không có vùng, cho thêm tay | 0 vùng. Hoàn thành luồng thủ công | PASS | [W](evidence/chromium.txt) [I](evidence/ai-benchmark.jsonl) |
| AT-07 • Lưu bữa ăn. | Ghi bữa khi xác nhận | Xuất hiện trong nhật ký, trả ID bữa | PASS | [W](evidence/chromium.txt) [A](evidence/api-tests.txt) |
| AT-08 • Thêm món thủ công ngay sau một phiên AI. | Sau chuỗi quét, thêm tay một mục | Tăng từ 6 lên 7 mục | PASS | [W](evidence/chromium.txt) |
| AT-09 • Chỉnh sửa khối lượng món đã lưu. | Sửa mục thành 123,45 g | Nhật ký hiển thị 123,45 | PASS | [W](evidence/chromium.txt) |
| AT-10 • Xóa bữa ăn. | Xóa một bữa sau xác nhận | Còn 6 mục, quay lại ngày vẫn có 6 | PASS | [W](evidence/chromium.txt) |
| AT-11 • Đồng bộ dinh dưỡng giữa tất cả phân hệ. | So sánh cùng ngày khi ghi, sửa và xóa | 18 trường × 6 API × 6 lần, gồm hôm qua, COMPLETE, PARTIAL, UNKNOWN, EMPTY. Đối chiếu thêm trợ lý | PASS | [Workspace](evidence/workspace.txt) |
| AT-12 • Ngày hiệu lực khác ngày hiện tại. | Mục tiêu hôm nay, xem hôm trước | Hôm trước chưa có mục tiêu. Ngày hôm nay khôi phục sau chuyển ngày | PASS | [A](evidence/api-tests.txt) [W](evidence/chromium.txt) |
| AT-13 • Partial/Unknown nutrition. | Chỉ có biến thể thiếu rồi thêm 100 g đã biết | UNKNOWN sang PARTIAL, hai món, 276 kcal phần đã biết | PASS | [A](evidence/api-tests.txt) [N](evidence/nutrition.txt) |
| AT-14 • Gợi ý bữa ăn cá nhân hóa. | Gợi ý theo hồ sơ và ngày có 276 kcal | Có ứng viên và context đúng. Chat trùng tập gợi ý ăn ngoài | PASS | [A](evidence/api-tests.txt) |
| AT-15 • Ăn ngoài và tìm quán trên bản đồ. | Tìm phở bò ở Hải Châu, chọn thẻ và ghim | HTTP 200, 15 thẻ, 15 ghim, có tile và link chỉ đường | PASS | [L](evidence/map-results.txt) |
| AT-16 • Cook-Home thay đổi serving. | Công thức 1, đổi từ 1 sang 2 rồi 4 người | Dòng đầu tăng từ 150 lên 300 và 600 | PASS | [A](evidence/api-tests.txt) [W](evidence/chromium.txt) |
| AT-17 • Pantry và chi phí mua thêm. | Tồn kho cùng đơn vị, trừ phần có sẵn | Cần 300, có 150, mua 150. Cận dưới chi phí giảm | PASS | [A](evidence/api-tests.txt) [W](evidence/chromium.txt) |
| AT-18 • Discovery và filter. | Lọc từ khóa Phở | Kết quả đầu khớp | PASS | [W](evidence/chromium.txt) |
| AT-19 • Food Gacha với ràng buộc dị ứng. | Chặn thành phần đã biết, loại món thiếu độ phủ và không lặp trong một chu kỳ | Trọn 4 vòng giáp xác, trứng, đậu nành và cả ba. Kết quả 28, 28, 28, 24 món | PASS | [Gacha](evidence/gacha.txt) [A](evidence/api-tests.txt) [W](evidence/chromium.txt) |
| AT-20 • Assistant sử dụng đúng dữ liệu nhật ký. | Hỏi tổng hôm nay và gợi ý | Trả 276 và FOODAI_LOCAL_DATA, món gợi ý khớp | PASS | [A](evidence/api-tests.txt) [W](evidence/chromium.txt) |
| AT-21 • Admin login và workspace isolation. | Đăng nhập Admin và User trên hai tab | Mỗi tab vào đúng vùng, cách ly khi đổi tài khoản | PASS | [B](evidence/chromium.txt) [A](evidence/api-tests.txt) |
| AT-22 • Admin quản lý danh mục. | Thêm, sửa, công bố, lưu trữ và gỡ bản mới | Món, biến thể, khẩu phần đồng bộ. Từ chối xóa hạt giống, bản đang dùng hay có liên kết. Lịch sử còn sau xóa | PASS | [API](evidence/workspace.txt) [UI](evidence/chromium.txt) |
| AT-23 • Admin/User synchronization. | Đổi thông số và hoàn nguyên trong tab quản trị | Tab User nhận thay đổi và tải lại được dữ liệu | PASS | [B](evidence/chromium.txt) [A](evidence/api-tests.txt) |
| AT-24 • Snapshot lịch sử không đổi. | Đổi món mẫu từ 276 lên 277 kcal | Preview mới 277. Mục đã lưu vẫn 276 | PASS | [A](evidence/api-tests.txt) |
| AT-25 • Idempotency replay. | Gửi đồng thời cùng khóa xác nhận và thử phát lại Admin | Một ID bữa, không cộng hai lần. Replay Admin đã kiểm tra | PASS | [A](evidence/api-tests.txt) |
| AT-26 • Concurrent mutation không lost update. | Ghi đồng thời trên một phiên bản | Một 200 và một 409 cho hồ sơ, mục tiêu, gram và Admin. Thiếu phiên bản User trả 428 | PASS | [API](evidence/api-tests.txt) [Tranh chấp](evidence/workspace.txt) |
| AT-27 • Stale version conflict. | Ghi bằng phiên bản cũ | 409 với danh mục và kế hoạch bếp | PASS | [A](evidence/api-tests.txt) |
| AT-28 • Suspension và token revocation. | Khóa rồi kích hoạt lại | Phiên cũ tiếp tục bị từ chối | PASS | [A](evidence/api-tests.txt) |
| AT-29 • Last-admin protection. | Thử làm mất Admin hoạt động cuối | 409 | PASS | [A](evidence/api-tests.txt) |
| AT-30 • USER gọi ADMIN API bị từ chối. | User đọc danh sách và sửa món qua API Admin | 403 | PASS | [A](evidence/api-tests.txt) |
| AT-31 • Cross-account data isolation. | Đổi tài khoản đọc bữa, ảnh và xóa kế hoạch | Đọc chéo bị chặn. Kế hoạch vẫn còn | PASS | [A](evidence/api-tests.txt) |
| AT-32 • Invalid upload. | PNG cắt ngắn, giả WebP và MIME sai | Từ chối. WebP hợp lệ trả 200 | PASS | [A](evidence/api-tests.txt) [F](evidence/webp.txt) |
| AT-33 • Oversized upload. | Ảnh vượt hạn mức 10 MiB | 413 | PASS | [A](evidence/api-tests.txt) |
| AT-34 • Kiểm tra toàn bộ viewport User/Admin. | 29 màn hình ở 7 kích thước | 203 ảnh chính và 42 ảnh trạng thái. Không tràn ngang, ảnh vỡ hoặc lỗi được bộ kiểm tra ghi nhận | PASS | [V](evidence/visual.json) |
| AT-35 • Persistence qua stop/start. | Dừng và bật lại bốn dịch vụ | Số hàng ở sáu nhóm và hash ảnh giữ nguyên | PASS | [P](evidence/persistence.txt) |
| AT-36 • Fresh installation từ release artifact. | Cài từ ZIP trên máy Docker sạch | Dung lượng dưới mức dự phòng build, không có máy Windows. Chưa chạy trọn vòng | BLOCKED | [D](evidence/operating-checks.txt) |

## Các tình huống bổ sung

- Tạo Admin bằng CLI, đăng ký trùng, hạ quyền và thử phiên cũ. [Kết quả](evidence/bootstrap.txt) ghi nhận từ chối trùng và mất hiệu lực token.
- Gửi sai đơn vị kho, sai revision, thử xóa chéo và xóa đúng chủ. [Kết quả API](evidence/api-tests.txt) có kiểm tra từng bước.
- Yêu cầu AI khi không có khóa, ảnh hỏng, mờ, che và bốn yêu cầu đồng thời. [Kết quả](evidence/ai-stress.jsonl) lần lượt có 401, 400, không có vùng, giảm điểm và ba 429.
- Thử khôi phục sang schema riêng và từ chối ghi đè khi xác nhận sai. [Số bản ghi](evidence/restore-check.txt) theo thứ tự migration, biến thể, bữa và chủ ảnh.

## Bằng chứng bổ sung R2

AT-14 và AT-15 có [lọc và xếp hạng](evidence/recommendations.txt), [mất lớp bản đồ](evidence/map-fallback.jpg) và [kiểm tra trình duyệt](evidence/chromium.txt). AT-34 bổ sung 42 ảnh trạng thái và 8 ảnh điều hướng. AT-35 có [khôi phục dữ liệu](evidence/restore-check.txt). Các lần khôi phục trong môi trường QA không thay thế AT-36.
