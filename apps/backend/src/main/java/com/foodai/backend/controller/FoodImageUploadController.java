package com.foodai.backend.controller;

import com.foodai.backend.dto.response.ApiResponse;
import com.foodai.backend.dto.response.ImageUploadResponse;
import com.foodai.backend.service.CloudinaryService;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

/**
 * [BE-05] REST Controller cung cấp API tải ảnh thực phẩm lên Cloudinary
 */
@RestController
@RequestMapping("/api/v1/images")
public class FoodImageUploadController {

    private final CloudinaryService cloudinaryService;
    @org.springframework.beans.factory.annotation.Autowired
    private com.foodai.backend.recognition.ImageOwnership ownership;

    public FoodImageUploadController(CloudinaryService cloudinaryService) {
        this.cloudinaryService = cloudinaryService;
    }

    /**
     * API tải lên ảnh món ăn
     * Endpoint: POST /api/v1/images/upload
     * Content-Type: multipart/form-data
     *
     * @param file Tệp ảnh món ăn do người dùng gửi
     * @return Phản hồi chứa URL Cloudinary và thông tin ảnh
     */
    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<ImageUploadResponse>> uploadFoodImage(
            @RequestParam("file") MultipartFile file,
            @org.springframework.security.core.annotation.AuthenticationPrincipal com.foodai.backend.auth.CurrentUser actor) {
        ImageUploadResponse response = cloudinaryService.uploadFoodImage(file);
        ownership.register(actor.userId(),response.getSecureUrl());
        return ResponseEntity.ok(ApiResponse.success("Tải ảnh món ăn lên thành công.", response));
    }

    @GetMapping("/local/{filename:.+}")
    public ResponseEntity<byte[]> serveLocalFoodImage(@PathVariable("filename") String filename,
            @org.springframework.security.core.annotation.AuthenticationPrincipal com.foodai.backend.auth.CurrentUser actor) {
        ownership.require(actor.userId(), "/api/v1/images/local/"+filename);
        java.nio.file.Path resolved = cloudinaryService.resolveLocalImage(filename);
        if (resolved == null) {
            return ResponseEntity.notFound().build();
        }
        try {
            byte[] bytes = java.nio.file.Files.readAllBytes(resolved);
            String lower = filename.toLowerCase(java.util.Locale.ROOT);
            MediaType mediaType = lower.endsWith(".png") ? MediaType.IMAGE_PNG
                    : lower.endsWith(".webp") ? MediaType.parseMediaType("image/webp")
                    : MediaType.IMAGE_JPEG;
            return ResponseEntity.ok()
                    .contentType(mediaType)
                    .header("X-Content-Type-Options", "nosniff")
                    .header("Cache-Control", "private, no-store")
                    .body(bytes);
        } catch (java.io.IOException e) {
            return ResponseEntity.notFound().build();
        }
    }

    /**
     * Endpoint kiểm tra trạng thái hoạt động của Image Service
     * Endpoint: GET /api/v1/images/health
     */
    @GetMapping("/health")
    public ResponseEntity<ApiResponse<String>> checkHealth() {
        return ResponseEntity.ok(ApiResponse.success("Food Image Upload Service is running normally.", "READY"));
    }
}
