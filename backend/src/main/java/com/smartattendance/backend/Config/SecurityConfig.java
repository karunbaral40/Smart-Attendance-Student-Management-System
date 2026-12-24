 
package com.smartattendance.backend.Config;
 
import java.util.Arrays;
 
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
 
import com.smartattendance.backend.mapper.JwtAuthenticationFilter;
 
import jakarta.servlet.http.HttpServletResponse;
 
@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {
 
    @Value("${app.cors.allowed-origins:${CORS_ORIGINS:http://localhost:5500,http://127.0.0.1:5500}}")
    private String allowedOrigins;
 
    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            JwtAuthenticationFilter jwtAuthenticationFilter) throws Exception {
 
        http
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .csrf(AbstractHttpConfigurer::disable)
                .sessionManagement(session ->
                        session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .addFilterBefore(
                        jwtAuthenticationFilter,
                        UsernamePasswordAuthenticationFilter.class)
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/api/auth/**").permitAll()
 
                        .requestMatchers(HttpMethod.GET, "/api/courses/**")
                        .hasAnyRole("ADMIN", "TEACHER", "STUDENT")
 
                        .requestMatchers(HttpMethod.POST, "/api/courses/**")
                        .hasAnyRole("ADMIN", "TEACHER")
 
                        .requestMatchers(HttpMethod.PUT, "/api/courses/**")
                        .hasAnyRole("ADMIN", "TEACHER")
 
                        .requestMatchers(HttpMethod.DELETE, "/api/courses/**")
                        .hasRole("ADMIN")
 
                        .requestMatchers("/api/students/**")
                        .hasAnyRole("ADMIN", "TEACHER", "STUDENT")
 
                        .requestMatchers("/api/departments/**")
                        .hasRole("ADMIN")
 
                        .requestMatchers("/api/enrollments/**")
                        .hasAnyRole("ADMIN", "TEACHER")
 
                        .requestMatchers("/api/attendance/**")
                        .hasAnyRole("ADMIN", "TEACHER", "STUDENT")
 
                        .requestMatchers("/api/users/**")
                        .hasRole("ADMIN")
 
                        .anyRequest().authenticated()
                )
                .exceptionHandling(exception -> exception
                        .authenticationEntryPoint((request, response, authException) -> {
                            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                            response.setContentType("application/json");
                            response.setCharacterEncoding("UTF-8");
                            response.getWriter().write(
                                    "{\"timestamp\":\"\", \"status\":401, \"error\":\"Unauthorized\", \"message\":\"Authentication required\", \"path\":\""
                                            + request.getRequestURI() + "\"}");
                        })
                        .accessDeniedHandler((request, response, accessDeniedException) -> {
                            response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                            response.setContentType("application/json");
                            response.setCharacterEncoding("UTF-8");
                            response.getWriter().write(
                                    "{\"timestamp\":\"\", \"status\":403, \"error\":\"Forbidden\", \"message\":\"You do not have permission to perform this action\", \"path\":\""
                                            + request.getRequestURI() + "\"}");
                        }));
 
        return http.build();
    }
 
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
 
        configuration.setAllowedOrigins(Arrays.stream(allowedOrigins.split(","))
                .map(String::trim)
                .filter(origin -> !origin.isEmpty())
                .toList());
        configuration.setAllowedMethods(Arrays.asList(
                "GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"
        ));
 
        configuration.setAllowedHeaders(Arrays.asList(
                "Authorization", "Content-Type", "X-Requested-With"
        ));
 
        configuration.setAllowCredentials(true);
 
        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();
 
        source.registerCorsConfiguration("/**", configuration);
 
        return source;
    }
 
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
 
    @Bean
    public AuthenticationManager authenticationManager(
            AuthenticationConfiguration configuration) throws Exception {
        return configuration.getAuthenticationManager();
    }
}
