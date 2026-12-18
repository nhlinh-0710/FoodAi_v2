# Đối chiếu
| Nhóm | Hành động | Đường kiểm chứng |
|---|---|---|
| Xác thực, hồ sơ, bảo vệ y tế | REFACTOR | /auth, /me |
| AI, xác nhận, nhật ký | REFACTOR | /recognitions, /diary |
| Gợi ý, bếp, khám phá, bản đồ, trợ lý | REUSE_WITH_VALIDATION | /recommendations, /discovery, /locations, /chat |
| RBAC, quản trị | REFACTOR | /admin |
| HTML, JS toàn cục | REPLACE | React Router |
| Launcher staging, migration nháp | DEPRECATE | Cấu hình cũ gắn môi trường |
| Ghi công | KEEP | LICENSE và NOTICE |
