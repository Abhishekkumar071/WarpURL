package com.url.shortener.dtos;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class LinkAnalyticsSummaryDTO {
    private String shortUrl;
    private String originalUrl;
    private String title;
    private long totalAllTimeClicks;
    private long periodClicks;
    private boolean active;
    private LocalDateTime expiresAt;
    private List<ClickEventDTO> dailyClicks;
    private List<DimensionCountDTO> devices;
    private List<DimensionCountDTO> operatingSystems;
    private List<DimensionCountDTO> browsers;
    private List<DimensionCountDTO> topReferrers;
}
