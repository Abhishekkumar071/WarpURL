package com.url.shortener.security.jwt;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class JwtAuthenticationResponse {
    private String token;
    private String username;
    private String email;

    public JwtAuthenticationResponse(String token) {
        this.token = token;
    }
}
