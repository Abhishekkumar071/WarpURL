package com.url.shortener.dtos;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * Stable server-side pagination response envelope including user-wide summary stats.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class UrlPageResponseDTO {
    private List<UrlMappingDTO> content;
    private int page;
    private int size;
    private long totalElements;
    private int totalPages;
    private boolean first;
    private boolean last;
    private long totalUserLinks;
    private long totalUserClicks;
}
