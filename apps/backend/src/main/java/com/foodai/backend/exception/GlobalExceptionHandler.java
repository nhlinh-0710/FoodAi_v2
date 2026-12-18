package com.foodai.backend.exception;

import com.foodai.backend.controller.FoodImageUploadController;
import com.foodai.backend.dto.response.ApiResponse;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

/**
 * [BE-05] Xử lý ngoại lệ tập trung cho API upload ảnh
 */
@Order(Ordered.HIGHEST_PRECEDENCE)
@RestControllerAdvice(assignableTypes = FoodImageUploadController.class)
public class GlobalExceptionHandler {
    @ExceptionHandler(FoodApiException.class)
    public ResponseEntity<ApiResponse<Void>> handleOwnershipFailure(FoodApiException ex) {
        return ResponseEntity.status(ex.getStatus()).header("Cache-Control", "no-store").body(ApiResponse.error(ex.getMessage()));
    }

    @ExceptionHandler(InvalidImageException.class)
    public ResponseEntity<ApiResponse<Void>> handleInvalidImageException(InvalidImageException ex) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(ApiResponse.error(ex.getMessage()));
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<ApiResponse<Void>> handleMaxUploadSizeExceededException(MaxUploadSizeExceededException ex) {
        return ResponseEntity.status(HttpStatus.PAYLOAD_TOO_LARGE)
                .body(ApiResponse.error("Kích thước tệp vượt quá giới hạn tối đa cho phép (10MB)."));
    }
}
