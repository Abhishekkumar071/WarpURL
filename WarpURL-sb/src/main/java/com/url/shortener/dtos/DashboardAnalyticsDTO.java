package com.url.shortener.dtos;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class DashboardAnalyticsDTO {
    private long totalLinks;
    private long activeLinks;
    private long totalAllTimeClicks;
    private long periodClicks;
    private List<ClickEventDTO> dailyClicks;
    private List<DimensionCountDTO> devices;
    private List<DimensionCountDTO> operatingSystems;
    private List<DimensionCountDTO> browsers;
    private List<DimensionCountDTO> topReferrers;
    private List<UrlMappingDTO> topPerformingLinks;
}
