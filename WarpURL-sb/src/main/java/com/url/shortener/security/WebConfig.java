package com.url.shortener.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Configuration
public class WebConfig implements WebMvcConfigurer {
    @Value("${frontend.url:http://localhost:5173}")
    private String frontendUrl;

    /**
     * Normalizes configured CORS origins (trimming whitespace and trailing slashes)
     * and preserves the production Vercel deployment patterns.
     */
    public static List<String> resolveAllowedOriginPatterns(String rawFrontendUrl) {
        Set<String> origins = new LinkedHashSet<>();
        if (rawFrontendUrl != null && !rawFrontendUrl.isBlank()) {
            Arrays.stream(rawFrontendUrl.split(","))
                    .map(String::trim)
                    .map(origin -> origin.replaceAll("/+$", ""))
                    .filter(s -> !s.isEmpty())
                    .forEach(origins::add);
        }
        origins.add("https://warp-url.vercel.app");
        origins.add("https://warp-url-*.vercel.app");
        return new ArrayList<>(origins);
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        String[] origins = resolveAllowedOriginPatterns(frontendUrl).toArray(String[]::new);
        registry.addMapping("/**")
                .allowedOriginPatterns(origins)
                .allowedMethods("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")
                .allowedHeaders("*")
                .exposedHeaders("X-RateLimit-Limit", "X-RateLimit-Remaining", "Retry-After", "X-RateLimit-Retry-After-Seconds")
                .allowCredentials(true);
    }
}
