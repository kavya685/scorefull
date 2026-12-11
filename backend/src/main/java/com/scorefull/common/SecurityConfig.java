package com.scorefull.common;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
import org.springframework.security.oauth2.server.resource.web.authentication.BearerTokenAuthenticationFilter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

@Configuration
public class SecurityConfig {

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public JwtAuthenticationConverter jwtAuthenticationConverter() {
        JwtGrantedAuthoritiesConverter authorities = new JwtGrantedAuthoritiesConverter();
        authorities.setAuthoritiesClaimName("role");
        authorities.setAuthorityPrefix("ROLE_");

        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(authorities);
        return converter;
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource(
            @Value("${scorefull.cors.allowed-origins}") List<String> allowedOrigins) {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(allowedOrigins);
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));
        config.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http, UserStatusFilter userStatusFilter) throws Exception {
        http
                .cors(Customizer.withDefaults())
                .csrf(csrf -> csrf.disable())
                .sessionManagement(session ->
                        session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/error", "/api/auth/**").permitAll()
                        .requestMatchers("/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/universities", "/api/universities/**").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/universities/register").permitAll()
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")
                        .requestMatchers("/api/university-admin/**").hasRole("UNIVERSITY_ADMIN")
                        .requestMatchers(HttpMethod.GET, "/api/reports/me").authenticated()
                        .requestMatchers("/api/reports/**").hasAnyRole("UNIVERSITY_ADMIN", "ADMIN")
                        .requestMatchers(HttpMethod.POST, "/api/papers/*/ratings").hasRole("STUDENT")
                        .requestMatchers(HttpMethod.DELETE, "/api/papers/*/ratings/me").hasRole("STUDENT")
                        .requestMatchers(HttpMethod.POST, "/api/papers/*/reports").authenticated()
                        .requestMatchers(HttpMethod.POST,
                                "/api/papers/**",
                                "/api/courses/**",
                                "/api/subjects/**").hasAnyRole("TEACHER", "UNIVERSITY_ADMIN", "ADMIN")
                        .requestMatchers(HttpMethod.PUT,
                                "/api/papers/**",
                                "/api/courses/**",
                                "/api/subjects/**").hasAnyRole("TEACHER", "UNIVERSITY_ADMIN", "ADMIN")
                        .requestMatchers(HttpMethod.PATCH,
                                "/api/papers/**",
                                "/api/courses/**",
                                "/api/subjects/**").hasAnyRole("TEACHER", "UNIVERSITY_ADMIN", "ADMIN")
                        .requestMatchers(HttpMethod.DELETE,
                                "/api/papers/**",
                                "/api/courses/**",
                                "/api/subjects/**").hasAnyRole("TEACHER", "UNIVERSITY_ADMIN", "ADMIN")
                        .anyRequest().authenticated())
                .oauth2ResourceServer(oauth -> oauth
                        .jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter())))
                .addFilterAfter(userStatusFilter, BearerTokenAuthenticationFilter.class);
        return http.build();
    }
}