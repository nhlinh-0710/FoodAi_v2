package com.foodai.backend.recognition;

import com.foodai.backend.exception.FoodApiException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

@Service
public record ImageOwnership(JdbcTemplate jdbc) {
    public void register(long owner,String url) {
        jdbc.update("INSERT INTO owned_images(image_url,user_id) VALUES (?,?)", url, owner);
    }
    public void require(long owner,String url) {
        if (!Boolean.TRUE.equals(jdbc.queryForObject("SELECT EXISTS(SELECT 1 FROM owned_images WHERE image_url=? AND user_id=?)",Boolean.class,url,owner)))
            throw new FoodApiException(HttpStatus.NOT_FOUND,"Ảnh không tồn tại.");
    }
}
