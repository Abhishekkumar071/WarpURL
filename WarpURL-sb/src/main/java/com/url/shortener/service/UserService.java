package com.url.shortener.service;

import com.url.shortener.dtos.LoginRequest;
import com.url.shortener.models.ClickEvent;
import com.url.shortener.models.UrlMapping;
import com.url.shortener.models.User;
import com.url.shortener.repository.ClickEventRepository;
import com.url.shortener.repository.UrlMappingRepository;
import com.url.shortener.repository.UserRepository;
import com.url.shortener.security.jwt.JwtAuthenticationResponse;
import com.url.shortener.security.jwt.JwtUtils;
import lombok.AllArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;

@Slf4j
@Service
@AllArgsConstructor
public class UserService {
    private PasswordEncoder passwordEncoder;
    private UserRepository userRepository;
    private AuthenticationManager authenticationManager;
    private JwtUtils jwtUtils;
    private UrlMappingRepository urlMappingRepository;
    private ClickEventRepository clickEventRepository;

    public User registerUser(User user) {
        String username = user.getUsername() != null ? user.getUsername().trim() : "";
        String email = user.getEmail() != null ? user.getEmail().trim().toLowerCase() : "";
        String rawPassword = user.getPassword() != null ? user.getPassword() : "";

        if (username.length() < 3) {
            throw new IllegalArgumentException("Username must be at least 3 characters");
        }
        if (email.isEmpty() || !email.contains("@")) {
            throw new IllegalArgumentException("Valid email address is required");
        }
        if (rawPassword.length() < 6) {
            throw new IllegalArgumentException("Password must be at least 6 characters");
        }
        if (userRepository.existsByUsernameIgnoreCase(username)) {
            throw new IllegalArgumentException("Username '" + username + "' is already taken");
        }
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new IllegalArgumentException("Email '" + email + "' is already registered");
        }

        user.setUsername(username);
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(rawPassword));
        return userRepository.save(user);
    }

    public JwtAuthenticationResponse authenticateUser(LoginRequest loginRequest) {
        String identifier = loginRequest.getUsername() != null ? loginRequest.getUsername().trim() : "";
        String password = loginRequest.getPassword() != null ? loginRequest.getPassword() : "";

        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(identifier, password)
        );
        SecurityContextHolder.getContext().setAuthentication(authentication);
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        String jwt = jwtUtils.generateToken(userDetails);
        return new JwtAuthenticationResponse(jwt, userDetails.getUsername(), userDetails.getEmail());
    }

    public User findByUsername(String name) {
        return userRepository.findByUsername(name).orElseThrow(
                () -> new UsernameNotFoundException("User not found with username: " + name)
        );
    }

    public JwtAuthenticationResponse loginAsDemoUser() {
        final String demoUsername = "demo_user";
        final String demoEmail = "demo@warpurl.com";

        User demoUser = userRepository.findByUsername(demoUsername)
                .or(() -> userRepository.findByEmail(demoEmail))
                .orElseGet(() -> {
                    User newUser = new User();
                    newUser.setUsername(demoUsername);
                    newUser.setEmail(demoEmail);
                    newUser.setPassword(passwordEncoder.encode("DemoUserPass@123!"));
                    newUser.setRole("ROLE_USER");
                    try {
                        return userRepository.save(newUser);
                    } catch (DataIntegrityViolationException raceEx) {
                        return userRepository.findByUsername(demoUsername)
                                .or(() -> userRepository.findByEmail(demoEmail))
                                .orElseThrow(() -> raceEx);
                    }
                });

        if (demoUser.getRole() == null || demoUser.getRole().isBlank()) {
            demoUser.setRole("ROLE_USER");
            demoUser = userRepository.save(demoUser);
        }

        try {
            if (urlMappingRepository.countByUser(demoUser) == 0) {
                seedDemoData(demoUser);
            }
        } catch (Exception ex) {
            log.warn("Demo data seeding encountered non-fatal issue for user '{}': {}",
                    demoUser.getUsername(), ex.getMessage(), ex);
        }

        UserDetailsImpl userDetails = UserDetailsImpl.build(demoUser);
        String jwt = jwtUtils.generateToken(userDetails);
        return new JwtAuthenticationResponse(jwt, demoUser.getUsername(), demoUser.getEmail());
    }

    private void seedDemoData(User demoUser) {
        String[][] demoLinks = {
            {"https://github.com/Abhishekkumar071/WarpURL", "warp-gh", "WarpURL GitHub Repository"},
            {"https://spring.io/projects/spring-boot", "spring-boot", "Spring Boot Official Docs"},
            {"https://react.dev", "react-docs", "React Documentation"},
            {"https://hub.docker.com", "docker-hub", "Docker Hub Registry"}
        };

        String[][] clientProfiles = {
            {"Mobile", "iOS", "Safari"},
            {"Mobile", "Android", "Chrome"},
            {"Desktop", "Windows", "Edge"},
            {"Desktop", "macOS", "Chrome"},
            {"Desktop", "Linux", "Firefox"},
            {"Tablet", "iOS", "Safari"}
        };

        String[] referrers = {"Direct", "GitHub", "Twitter / X", "LinkedIn", "Google"};

        Random random = new Random();
        LocalDateTime now = LocalDateTime.now();
        List<UrlMapping> savedMappings = new ArrayList<>();
        List<ClickEvent> clickBatch = new ArrayList<>();

        for (String[] link : demoLinks) {
            String originalUrl = link[0];
            String shortCode = link[1];
            String title = link[2];

            while (urlMappingRepository.existsByShortUrl(shortCode)) {
                shortCode = link[1] + "-" + (random.nextInt(9000) + 1000);
            }

            UrlMapping mapping = new UrlMapping();
            mapping.setOriginalUrl(originalUrl);
            mapping.setShortUrl(shortCode);
            mapping.setTitle(title);
            mapping.setUser(demoUser);
            mapping.setCreatedDate(now.minusDays(7));
            mapping.setActive(true);
            mapping.setDeleted(false);

            UrlMapping savedMapping = urlMappingRepository.save(mapping);

            int totalClicks = 0;
            for (int dayOffset = 6; dayOffset >= 0; dayOffset--) {
                int dailyClicks = random.nextInt(4) + 2; // 2 to 5 clicks/day -> ~90 batch rows total
                for (int c = 0; c < dailyClicks; c++) {
                    String[] profile = clientProfiles[random.nextInt(clientProfiles.length)];
                    ClickEvent click = new ClickEvent();
                    click.setUrlMapping(savedMapping);
                    click.setClickDate(now.minusDays(dayOffset)
                            .withHour(random.nextInt(24))
                            .withMinute(random.nextInt(60))
                            .withSecond(random.nextInt(60)));
                    click.setDeviceType(profile[0]);
                    click.setOs(profile[1]);
                    click.setBrowser(profile[2]);
                    click.setReferer(referrers[random.nextInt(referrers.length)]);
                    click.setClientIp("203.0.113." + (random.nextInt(200) + 10));
                    clickBatch.add(click);
                    totalClicks++;
                }
            }

            savedMapping.setClickCount(totalClicks);
            savedMappings.add(savedMapping);
        }

        clickEventRepository.saveAll(clickBatch);
        urlMappingRepository.saveAll(savedMappings);
    }
}
