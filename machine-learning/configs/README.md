# Cấu hình đã truy xuất

Trường train_args trong checkpoint cho biết task segment, imgsz 640, epochs cấu hình 100, patience 20, batch 4, workers 0. Các giá trị này không đủ để tái lập huấn luyện. Cấu hình suy luận được đặt trong compose.yaml và nhãn được khóa trong apps/ai-service/app/model_loader.py. Xem machine-learning/model-registry/production.json.
