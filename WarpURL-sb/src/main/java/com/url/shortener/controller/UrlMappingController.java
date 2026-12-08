package com.url.shortener.controller;

import com.url.shortener.dtos.*;
import com.url.shortener.models.User;
import com.url.shortener.service.QrCodeService;
import com.url.shortener.service.UrlMappingService;
import com.url.shortener.service.UserService;
import lombok.AllArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.security.Principal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.TimeUnit;

@AllArgsConstructor
@RestController
@RequestMapping("/api/urls")
public class UrlMappingController {

    private UserService userService;
    private UrlMappingService urlMappingService;
    private QrCodeService qrCodeService;

    @PostMapping("/shorten")
    @PreAuthorize("hasRole('USER')")
    public ResponseEntity<UrlMappingDTO> createShortUrl(
            @RequestBody CreateUrlRequest request,
            Principal principal) {
        User user = userService.findByUsername(principal.getName());
        UrlMappingDTO urlMappingDTO = urlMappingService.createShortUrl(request, user);
        return ResponseEntity.ok(urlMappingDTO);
    }

    @GetMapping("/myurls")
    @PreAuthorize("hasRole('USER')")
    public ResponseEntity<UrlPageResponseDTO> getUserUrls(
            Principal principal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "") String search,
            @RequestParam(defaultValue = "newest") String sort) {
        User user = userService.findByUsername(principal.getName());
        UrlPageResponseDTO urlsPage = urlMappingService.getUrlsByUserPaginated(user, page, size, search, sort);
        return ResponseEntity.ok(urlsPage);
    }

    @PatchMapping("/{shortUrl}")
    @PreAuthorize("hasRole('USER')")
    public ResponseEntity<UrlMappingDTO> updateShortUrl(
            @PathVariable String shortUrl,
            @RequestBody UpdateUrlRequest request,
            Principal principal) {
        User user = userService.findByUsername(principal.getName());
        return ResponseEntity.ok(urlMappingService.updateShortUrl(shortUrl, request, user));
    }

    @DeleteMapping("/{shortUrl}")
    @PreAuthorize("hasRole('USER')")
    public ResponseEntity<Map<String, String>> deleteShortUrl(
            @PathVariable String shortUrl,
            Principal principal) {
        User user = userService.findByUsername(principal.getName());
        urlMappingService.softDeleteShortUrl(shortUrl, user);
        return ResponseEntity.ok(Map.of("message", "Short URL deleted successfully"));
    }

    @GetMapping("/{shortUrl}/qr")
    @PreAuthorize("hasRole('USER')")
    public ResponseEntity<?> getQrCode(
            @PathVariable String shortUrl,
            @RequestParam(defaultValue = "svg") String format,
            @RequestParam(defaultValue = "300") int size,
            Principal principal) {
        User user = userService.findByUsername(principal.getName());
        urlMappingService.requireOwnedActiveMapping(shortUrl, user);

        String targetUrl = ServletUriComponentsBuilder.fromCurrentContextPath()
                .path("/{shortUrl}")
                .buildAndExpand(shortUrl)
                .toUriString();

        CacheControl cacheControl = CacheControl.maxAge(1, TimeUnit.DAYS).cachePublic();

        if ("png".equalsIgnoreCase(format.trim())) {
            byte[] png = qrCodeService.generateQrPng(targetUrl, size);
            return ResponseEntity.ok()
                    .cacheControl(cacheControl)
                    .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + shortUrl + "-qr.png\"")
                    .contentType(MediaType.IMAGE_PNG)
                    .body(png);
        }

        String svg = qrCodeService.generateQrSvg(targetUrl, size);
        return ResponseEntity.ok()
                .cacheControl(cacheControl)
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + shortUrl + "-qr.svg\"")
                .contentType(MediaType.valueOf("image/svg+xml"))
                .body(svg);
    }

    @GetMapping("/analytics/overview")
    @PreAuthorize("hasRole('USER')")
    public ResponseEntity<DashboardAnalyticsDTO> getDashboardOverview(
            Principal principal,
            @RequestParam(defaultValue = "30") int days) {
        User user = userService.findByUsername(principal.getName());
        return ResponseEntity.ok(urlMappingService.getDashboardAnalytics(user, days));
    }

    @GetMapping("/analytics/{shortUrl}")
    @PreAuthorize("hasRole('USER')")
    public ResponseEntity<List<ClickEventDTO>> getUrlAnalytics(
            @PathVariable String shortUrl,
            @RequestParam String startDate,
            @RequestParam String endDate,
            Principal principal) {
        User user = userService.findByUsername(principal.getName());
        DateTimeFormatter formatter = DateTimeFormatter.ISO_LOCAL_DATE_TIME;
        LocalDateTime start = LocalDateTime.parse(startDate, formatter);
        LocalDateTime end = LocalDateTime.parse(endDate, formatter);
        return ResponseEntity.ok(urlMappingService.getClickEventsByDate(shortUrl, start, end, user));
    }

    @GetMapping("/analytics/{shortUrl}/summary")
    @PreAuthorize("hasRole('USER')")
    public ResponseEntity<LinkAnalyticsSummaryDTO> getUrlAnalyticsSummary(
            @PathVariable String shortUrl,
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate,
            @RequestParam(defaultValue = "7") int days,
            Principal principal) {
        User user = userService.findByUsername(principal.getName());
        LocalDateTime end = (endDate != null && !endDate.isBlank())
                ? LocalDateTime.parse(endDate, DateTimeFormatter.ISO_LOCAL_DATE_TIME)
                : LocalDateTime.now();
        int safeDays = Math.min(365, Math.max(1, days));
        LocalDateTime start = (startDate != null && !startDate.isBlank())
                ? LocalDateTime.parse(startDate, DateTimeFormatter.ISO_LOCAL_DATE_TIME)
                : LocalDate.now().minusDays(safeDays - 1L).atStartOfDay();

        return ResponseEntity.ok(urlMappingService.getLinkAnalyticsSummary(shortUrl, start, end, user));
    }

    @GetMapping("/totalClicks")
    @PreAuthorize("hasRole('USER')")
    public ResponseEntity<Map<LocalDate, Long>> getTotalClicksByUser(
            Principal principal,
            @RequestParam String startDate,
            @RequestParam String endDate) {
        DateTimeFormatter formatter = DateTimeFormatter.ISO_LOCAL_DATE;
        User user = userService.findByUsername(principal.getName());
        LocalDate start = LocalDate.parse(startDate, formatter);
        LocalDate end = LocalDate.parse(endDate, formatter);
        return ResponseEntity.ok(urlMappingService.getTotalClicksByUserAndDate(user, start, end));
    }
}
