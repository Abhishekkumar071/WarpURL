package com.url.shortener.dtos;

import java.time.LocalDateTime;

/**
 * Lightweight immutable target cached in Caffeine for sub-millisecond lifecycle-aware redirects.
 */
public record CachedUrlTarget(
        String originalUrl,
        boolean active,
        boolean deleted,
        LocalDateTime expiresAt
) {
    public boolean isExpired() {
        return expiresAt != null && expiresAt.isBefore(LocalDateTime.now());
    }
}
