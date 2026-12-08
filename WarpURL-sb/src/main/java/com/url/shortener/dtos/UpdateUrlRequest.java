package com.url.shortener.dtos;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class UpdateUrlRequest {
    private String originalUrl;
    private String title;
    private Boolean active;
    private LocalDateTime expiresAt;
    private boolean clearExpiration;
}
