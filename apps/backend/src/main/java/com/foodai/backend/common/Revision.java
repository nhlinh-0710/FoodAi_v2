package com.foodai.backend.common;

import com.foodai.backend.exception.FoodApiException;
import org.springframework.http.HttpStatus;

/** A single strong, quoted precondition for the aggregate read by this editor. */
public final class Revision {
    private Revision() {}

    public static long require(String header) {
        if (header == null || header.isBlank()) {
            throw new FoodApiException(HttpStatus.PRECONDITION_REQUIRED,
                    "Thiếu phiên bản dữ liệu. Hãy tải lại trước khi lưu.");
        }
        if (header.matches("\"(0|[1-9][0-9]{0,18})\"")) {
            try {
                return Long.parseLong(header.substring(1, header.length() - 1));
            } catch (NumberFormatException overflow) {
                throw malformed();
            }
        }
        throw malformed();
    }

    private static FoodApiException malformed() {
        return new FoodApiException(HttpStatus.BAD_REQUEST, "Phiên bản dữ liệu không hợp lệ.");
    }

    public static FoodApiException stale() {
        return new FoodApiException(HttpStatus.CONFLICT,
                "Dữ liệu đã thay đổi. Hãy tải lại rồi kiểm tra nội dung trước khi sửa tiếp.");
    }
}
