# Browser QA fixtures

These are existing Phase 4 QA images copied byte-for-byte; no training dataset was changed. See `manifest.json` for attribution, source URLs, modifications and current SHA256 hashes. `pho.png` is derived from avlxyz's *Beef_pho.jpg*, CC BY-SA 2.0; the bánh xèo source is credited to DuyTran16 as public domain in the historical audit. The composites retain CC BY-SA attribution. Background images were generated for QA.

License: https://creativecommons.org/licenses/by-sa/2.0/

The old manifest contained stale encoded-PNG hashes for two images. Both current images were verified pixel-for-pixel against a BICUBIC resize of the stored source JPEG, whose SHA1 matched the recorded source. The new manifest retains those historical hashes and records the current hashes. Originals and the historical manifest were not modified.

Composites are synthetic scenes, not an independent multi-food benchmark. No ground truth or model accuracy claim is implied. Use these images for integration regression only.

FoodAI v2 bổ sung com-tam.png và family-table.png từ tài nguyên ảnh minh họa trong bản phát hành v1 để ghi nhận kết quả không phát hiện. Hai ảnh này nằm ngoài manifest QA cũ. Xem NOTICE và apps/web/public/credits.txt. Ảnh bàn ăn bún chả dùng trong governance.spec.ts là apps/web/public/food/8.jpg. Các ảnh thử này không có nhãn segmentation chuẩn hóa độc lập.
