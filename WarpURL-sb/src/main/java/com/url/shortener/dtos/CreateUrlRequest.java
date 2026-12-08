package com.url.shortener.dtos;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class CreateUrlRequest {
    private String originalUrl;
    private String customAlias;
    private String title;
    private LocalDateTime expiresAt;
}
