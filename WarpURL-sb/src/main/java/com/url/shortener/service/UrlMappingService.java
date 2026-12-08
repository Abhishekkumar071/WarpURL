package com.url.shortener.service;

import com.url.shortener.config.CacheConfig;
import com.url.shortener.dtos.*;
import com.url.shortener.event.UrlClickedEvent;
import com.url.shortener.exception.ForbiddenOperationException;
import com.url.shortener.exception.ResourceNotFoundException;
import com.url.shortener.models.ClickEvent;
import com.url.shortener.models.UrlMapping;
import com.url.shortener.models.User;
import com.url.shortener.repository.ClickEventRepository;
import com.url.shortener.repository.ClickEventRepository.DimensionAggregation;
import com.url.shortener.repository.UrlMappingRepository;
import com.url.shortener.util.MurmurHash3;
import lombok.AllArgsConstructor;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@AllArgsConstructor
@Service
public class UrlMappingService {

    private UrlMappingRepository urlMappingRepository;
    private ClickEventRepository clickEventRepository;
    private CacheManager cacheManager;
    private ApplicationEventPublisher eventPublisher;

    private static final String BASE62 = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
    private static final Pattern SLUG_PATTERN = Pattern.compile("^[a-zA-Z0-9_-]{3,30}$");
    private static final Set<String> RESERVED_KEYWORDS = Set.of(
            "api", "auth", "admin", "login", "register", "dashboard",
            "health", "metrics", "actuator", "swagger-ui", "v3", "error",
            "public", "static", "assets", "favicon", "robots"
    );

    public UrlMappingDTO createShortUrl(String originalUrl, User user) {
        return createShortUrl(originalUrl, null, user);
    }

    public UrlMappingDTO createShortUrl(String originalUrl, String customAlias, User user) {
        CreateUrlRequest req = new CreateUrlRequest();
        req.setOriginalUrl(originalUrl);
        req.setCustomAlias(customAlias);
        return createShortUrl(req, user);
    }

    @Transactional
    public UrlMappingDTO createShortUrl(CreateUrlRequest request, User user) {
        String normalizedUrl = validateOriginalUrl(request.getOriginalUrl());
        String sanitizedTitle = sanitizeTitle(request.getTitle());
        LocalDateTime expiresAt = validateExpiration(request.getExpiresAt());

        String shortCode;
        String customAlias = request.getCustomAlias();
        if (customAlias != null && !customAlias.trim().isEmpty()) {
            String sanitizedAlias = customAlias.trim();
            validateCustomAlias(sanitizedAlias);
            if (urlMappingRepository.existsByShortUrl(sanitizedAlias)) {
                throw new IllegalArgumentException("Custom alias '" + sanitizedAlias + "' is already in use. Please choose another.");
            }
            shortCode = sanitizedAlias;
        } else {
            shortCode = generateUniqueShortCode(normalizedUrl);
        }

        UrlMapping urlMapping = new UrlMapping();
        urlMapping.setOriginalUrl(normalizedUrl);
        urlMapping.setShortUrl(shortCode);
        urlMapping.setTitle(sanitizedTitle);
        urlMapping.setUser(user);
        urlMapping.setCreatedDate(LocalDateTime.now());
        urlMapping.setExpiresAt(expiresAt);
        urlMapping.setActive(true);
        urlMapping.setDeleted(false);
        urlMapping.setClickCount(0);

        UrlMapping saved = urlMappingRepository.save(urlMapping);
        putInCache(shortCode, toCachedTarget(saved));
        return convertToDto(saved);
    }

    @Transactional
    public UrlMappingDTO updateShortUrl(String shortUrl, UpdateUrlRequest request, User user) {
        UrlMapping mapping = requireOwnedActiveMapping(shortUrl, user);

        if (request.getOriginalUrl() != null && !request.getOriginalUrl().isBlank()) {
            mapping.setOriginalUrl(validateOriginalUrl(request.getOriginalUrl()));
        }
        if (request.getTitle() != null) {
            mapping.setTitle(sanitizeTitle(request.getTitle()));
        }
        if (request.getActive() != null) {
            mapping.setActive(request.getActive());
        }
        if (request.isClearExpiration()) {
            mapping.setExpiresAt(null);
        } else if (request.getExpiresAt() != null) {
            mapping.setExpiresAt(validateExpiration(request.getExpiresAt()));
        }

        UrlMapping updated = urlMappingRepository.save(mapping);
        putInCache(shortUrl, toCachedTarget(updated));
        return convertToDto(updated);
    }

    @Transactional
    public void softDeleteShortUrl(String shortUrl, User user) {
        UrlMapping mapping = requireOwnedActiveMapping(shortUrl, user);
        mapping.setDeleted(true);
        mapping.setActive(false);
        urlMappingRepository.save(mapping);
        evictFromCache(shortUrl);
    }

    public UrlMapping requireOwnedActiveMapping(String shortUrl, User user) {
        UrlMapping mapping = urlMappingRepository.findByShortUrl(shortUrl);
        if (mapping == null || mapping.isDeletedLink()) {
            throw new ResourceNotFoundException("Short URL '" + shortUrl + "' not found");
        }
        if (!Objects.equals(mapping.getUser().getId(), user.getId())) {
            throw new ForbiddenOperationException("You do not have permission to access short URL '" + shortUrl + "'");
        }
        return mapping;
    }

    private String validateOriginalUrl(String originalUrl) {
        if (originalUrl == null || originalUrl.trim().isEmpty()) {
            throw new IllegalArgumentException("Original URL is required.");
        }
        String trimmed = originalUrl.trim();
        if (trimmed.length() > 2048) {
            throw new IllegalArgumentException("Original URL must not exceed 2048 characters.");
        }
        try {
            URI uri = URI.create(trimmed);
            String scheme = uri.getScheme();
            if (scheme == null || (!scheme.equalsIgnoreCase("http") && !scheme.equalsIgnoreCase("https"))) {
                throw new IllegalArgumentException("URL must start with http:// or https://");
            }
            if (uri.getHost() == null || uri.getHost().isBlank()) {
                throw new IllegalArgumentException("Original URL must contain a valid hostname.");
            }
            return trimmed;
        } catch (IllegalArgumentException e) {
            if (e.getMessage() != null && (e.getMessage().startsWith("URL must") || e.getMessage().startsWith("Original URL"))) {
                throw e;
            }
            throw new IllegalArgumentException("Invalid destination URL format.");
        }
    }

    private String sanitizeTitle(String title) {
        if (title == null) {
            return null;
        }
        String trimmed = title.trim();
        if (trimmed.isEmpty()) {
            return null;
        }
        return trimmed.length() > 120 ? trimmed.substring(0, 120) : trimmed;
    }

    private LocalDateTime validateExpiration(LocalDateTime expiresAt) {
        if (expiresAt != null && expiresAt.isBefore(LocalDateTime.now())) {
            throw new IllegalArgumentException("Expiration timestamp must be in the future.");
        }
        return expiresAt;
    }

    private void validateCustomAlias(String alias) {
        if (!SLUG_PATTERN.matcher(alias).matches()) {
            throw new IllegalArgumentException("Custom alias must be 3-30 characters long and contain only letters, numbers, hyphens, or underscores.");
        }
        if (RESERVED_KEYWORDS.contains(alias.toLowerCase(Locale.ROOT))) {
            throw new IllegalArgumentException("The alias '" + alias + "' is a reserved keyword and cannot be used.");
        }
    }

    private String generateUniqueShortCode(String originalUrl) {
        int collisionAttempt = 0;
        while (collisionAttempt < 10) {
            String input = (collisionAttempt == 0) ? originalUrl : originalUrl + ":" + collisionAttempt + ":" + System.nanoTime();
            int hash = MurmurHash3.hash32(input, collisionAttempt);
            long unsignedHash = hash & 0xFFFFFFFFL;
            String candidate = toBase62(unsignedHash);

            if (!urlMappingRepository.existsByShortUrl(candidate) && !RESERVED_KEYWORDS.contains(candidate.toLowerCase(Locale.ROOT))) {
                return candidate;
            }
            collisionAttempt++;
        }
        return UUID.randomUUID().toString().replace("-", "").substring(0, 7);
    }

    private String toBase62(long value) {
        if (value == 0) return "000000";
        StringBuilder sb = new StringBuilder();
        long current = value;
        while (current > 0) {
            int rem = (int) (current % 62);
            sb.append(BASE62.charAt(rem));
            current /= 62;
        }
        while (sb.length() < 6) {
            sb.append('0');
        }
        return sb.reverse().toString();
    }

    public UrlMappingDTO convertToDto(UrlMapping urlMapping) {
        UrlMappingDTO dto = new UrlMappingDTO();
        dto.setId(urlMapping.getId());
        dto.setUsername(urlMapping.getUser().getUsername());
        dto.setCreatedDate(urlMapping.getCreatedDate());
        dto.setOriginalUrl(urlMapping.getOriginalUrl());
        dto.setShortUrl(urlMapping.getShortUrl());
        dto.setTitle(urlMapping.getTitle());
        dto.setClickCount(urlMapping.getClickCount());
        dto.setExpiresAt(urlMapping.getExpiresAt());
        dto.setActive(urlMapping.isActiveLink());
        dto.setExpired(urlMapping.isExpiredLink());
        return dto;
    }

    public List<UrlMappingDTO> getUrlsByUser(User user) {
        return urlMappingRepository.findByUserOrderByCreatedDateDesc(user).stream()
                .filter(m -> !m.isDeletedLink())
                .map(this::convertToDto)
                .toList();
    }

    public UrlPageResponseDTO getUrlsByUserPaginated(
            User user, int page, int size, String search, String sortBy) {

        int safePage = Math.max(0, page);
        int safeSize = Math.min(50, Math.max(1, size));
        Sort sortSpec = resolveSort(sortBy);
        Pageable pageable = PageRequest.of(safePage, safeSize, sortSpec);

        String trimmedSearch = (search == null) ? "" : search.trim();
        Page<UrlMapping> resultPage = trimmedSearch.isEmpty()
                ? urlMappingRepository.findByUser(user, pageable)
                : urlMappingRepository.searchByUser(user, trimmedSearch, pageable);

        List<UrlMappingDTO> content = resultPage.getContent().stream()
                .map(this::convertToDto)
                .toList();

        long totalUserLinks = urlMappingRepository.countByUser(user);
        Long clicksSum = urlMappingRepository.sumClicksByUser(user);
        long totalUserClicks = clicksSum != null ? clicksSum : 0L;

        return new UrlPageResponseDTO(
                content,
                resultPage.getNumber(),
                resultPage.getSize(),
                resultPage.getTotalElements(),
                resultPage.getTotalPages(),
                resultPage.isFirst(),
                resultPage.isLast(),
                totalUserLinks,
                totalUserClicks
        );
    }

    private Sort resolveSort(String sortBy) {
        if (sortBy == null) {
            return Sort.by(Sort.Direction.DESC, "createdDate");
        }
        return switch (sortBy.toLowerCase(Locale.ROOT)) {
            case "oldest" -> Sort.by(Sort.Direction.ASC, "createdDate");
            case "clicks" -> Sort.by(Sort.Direction.DESC, "clickCount")
                    .and(Sort.by(Sort.Direction.DESC, "createdDate"));
            default -> Sort.by(Sort.Direction.DESC, "createdDate");
        };
    }

    public List<ClickEventDTO> getClickEventsByDate(String shortUrl, LocalDateTime start, LocalDateTime end) {
        UrlMapping urlMapping = urlMappingRepository.findByShortUrl(shortUrl);
        if (urlMapping == null || urlMapping.isDeletedLink()) {
            return Collections.emptyList();
        }
        return aggregateDailyClicks(clickEventRepository.findByUrlMappingAndClickDateBetween(urlMapping, start, end));
    }

    public List<ClickEventDTO> getClickEventsByDate(String shortUrl, LocalDateTime start, LocalDateTime end, User user) {
        UrlMapping urlMapping = requireOwnedActiveMapping(shortUrl, user);
        return aggregateDailyClicks(clickEventRepository.findByUrlMappingAndClickDateBetween(urlMapping, start, end));
    }

    public LinkAnalyticsSummaryDTO getLinkAnalyticsSummary(
            String shortUrl, LocalDateTime start, LocalDateTime end, User user) {

        UrlMapping mapping = requireOwnedActiveMapping(shortUrl, user);
        List<ClickEvent> clicksInRange = clickEventRepository.findByUrlMappingAndClickDateBetween(mapping, start, end);
        long periodClicks = clicksInRange.size();

        return new LinkAnalyticsSummaryDTO(
                mapping.getShortUrl(),
                mapping.getOriginalUrl(),
                mapping.getTitle(),
                mapping.getClickCount(),
                periodClicks,
                mapping.isActiveLink(),
                mapping.getExpiresAt(),
                aggregateDailyClicks(clicksInRange),
                toDimensionList(clickEventRepository.aggregateDeviceByUrlMapping(mapping, start, end), periodClicks),
                toDimensionList(clickEventRepository.aggregateOsByUrlMapping(mapping, start, end), periodClicks),
                toDimensionList(clickEventRepository.aggregateBrowserByUrlMapping(mapping, start, end), periodClicks),
                toDimensionList(clickEventRepository.aggregateRefererByUrlMapping(mapping, start, end), periodClicks)
        );
    }

    public DashboardAnalyticsDTO getDashboardAnalytics(User user, int days) {
        int safeDays = Math.min(365, Math.max(1, days));
        LocalDateTime end = LocalDateTime.now();
        LocalDateTime start = LocalDate.now().minusDays(safeDays - 1L).atStartOfDay();

        long totalLinks = urlMappingRepository.countByUser(user);
        long activeLinks = urlMappingRepository.countEnabledByUser(user);
        Long clicksSum = urlMappingRepository.sumClicksByUser(user);
        long totalAllTimeClicks = clicksSum != null ? clicksSum : 0L;

        List<ClickEvent> clicksInRange = clickEventRepository.findByUserAndClickDateBetween(user, start, end);
        long periodClicks = clicksInRange.size();

        List<UrlMappingDTO> topPerformingLinks = urlMappingRepository
                .findTopLinksByUser(user, PageRequest.of(0, 5))
                .stream()
                .map(this::convertToDto)
                .toList();

        return new DashboardAnalyticsDTO(
                totalLinks,
                activeLinks,
                totalAllTimeClicks,
                periodClicks,
                aggregateDailyClicks(clicksInRange),
                toDimensionList(clickEventRepository.aggregateDeviceByUser(user, start, end), periodClicks),
                toDimensionList(clickEventRepository.aggregateOsByUser(user, start, end), periodClicks),
                toDimensionList(clickEventRepository.aggregateBrowserByUser(user, start, end), periodClicks),
                toDimensionList(clickEventRepository.aggregateRefererByUser(user, start, end), periodClicks),
                topPerformingLinks
        );
    }

    public Map<LocalDate, Long> getTotalClicksByUserAndDate(User user, LocalDate startDate, LocalDate endDate) {
        List<ClickEvent> clickEvents = clickEventRepository.findByUserAndClickDateBetween(
                user, startDate.atStartOfDay(), endDate.plusDays(1).atStartOfDay()
        );
        return clickEvents.stream().collect(Collectors.groupingBy(
                click -> click.getClickDate().toLocalDate(), Collectors.counting()
        ));
    }

    /**
     * Resolves lifecycle-aware URL target directly from Caffeine Cache in <0.5ms.
     */
    @Cacheable(value = CacheConfig.URL_CACHE, key = "#shortUrl", unless = "#result == null")
    public CachedUrlTarget resolveUrlTarget(String shortUrl) {
        UrlMapping urlMapping = urlMappingRepository.findByShortUrl(shortUrl);
        return urlMapping != null ? toCachedTarget(urlMapping) : null;
    }

    public String resolveDestinationUrl(String shortUrl) {
        CachedUrlTarget target = resolveUrlTarget(shortUrl);
        if (target == null || target.deleted() || !target.active() || target.isExpired()) {
            return null;
        }
        return target.originalUrl();
    }

    /**
     * Dispatches click telemetry asynchronously without blocking the HTTP redirect response.
     */
    public void publishClickTelemetry(String shortUrl, String userAgent, String referer, String clientIp) {
        eventPublisher.publishEvent(new UrlClickedEvent(
                shortUrl,
                LocalDateTime.now(),
                userAgent,
                referer,
                clientIp
        ));
    }

    public void recordClick(String shortUrl) {
        publishClickTelemetry(shortUrl, null, null, null);
    }

    public void evictFromCache(String shortUrl) {
        if (cacheManager != null) {
            Cache cache = cacheManager.getCache(CacheConfig.URL_CACHE);
            if (cache != null) {
                cache.evict(shortUrl);
            }
        }
    }

    @Deprecated
    public UrlMapping getOriginalUrl(String shortUrl) {
        String destination = resolveDestinationUrl(shortUrl);
        if (destination != null) {
            recordClick(shortUrl);
            return urlMappingRepository.findByShortUrl(shortUrl);
        }
        return null;
    }

    private CachedUrlTarget toCachedTarget(UrlMapping mapping) {
        return new CachedUrlTarget(
                mapping.getOriginalUrl(),
                mapping.isActiveLink(),
                mapping.isDeletedLink(),
                mapping.getExpiresAt()
        );
    }

    private void putInCache(String shortCode, CachedUrlTarget target) {
        if (cacheManager != null) {
            Cache cache = cacheManager.getCache(CacheConfig.URL_CACHE);
            if (cache != null) {
                cache.put(shortCode, target);
            }
        }
    }

    private List<ClickEventDTO> aggregateDailyClicks(List<ClickEvent> clickEvents) {
        return clickEvents.stream()
                .collect(Collectors.groupingBy(
                        click -> click.getClickDate().toLocalDate(),
                        TreeMap::new,
                        Collectors.counting()
                ))
                .entrySet().stream()
                .map(entry -> {
                    ClickEventDTO dto = new ClickEventDTO();
                    dto.setClickDate(entry.getKey());
                    dto.setCount(entry.getValue());
                    return dto;
                })
                .toList();
    }

    private List<DimensionCountDTO> toDimensionList(List<DimensionAggregation> rows, long total) {
        if (rows == null || rows.isEmpty()) {
            return Collections.emptyList();
        }
        return rows.stream()
                .map(row -> {
                    long count = row.getTotalCount() != null ? row.getTotalCount() : 0L;
                    double pct = total > 0 ? Math.round((count * 1000.0) / total) / 10.0 : 0.0;
                    String label = (row.getDimensionName() == null || row.getDimensionName().isBlank())
                            ? "Unknown"
                            : row.getDimensionName();
                    return new DimensionCountDTO(label, count, pct);
                })
                .toList();
    }
}
