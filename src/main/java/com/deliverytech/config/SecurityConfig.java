package com.deliverytech.config;

import com.deliverytech.security.JwtAuthenticationFilter;
import jakarta.servlet.DispatcherType;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthFilter;
    private final UserDetailsService userDetailsService;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        // Definindo uma lista de endpoints públicos que não exigem autenticação
        final String[] PUBLIC_ENDPOINTS = {
                "/api/auth/**",
                "/swagger-ui.html",
                "/swagger-ui/**",
                "/api-docs/**",
                "/h2-console/**",
                "/actuator/health",
                "/actuator/info"
        };

        return http
                .csrf(csrf -> csrf.disable()) // Desabilita CSRF para APIs stateless
                .headers(headers -> headers.frameOptions(frameOptions -> frameOptions.sameOrigin())) // O H2 Console usa frames da própria origem
                .sessionManagement(sess -> sess.sessionCreationPolicy(SessionCreationPolicy.STATELESS)) // Garante sessões stateless
                // 401 = sem login válido; 403 = logado, mas sem permissão
                .exceptionHandling(ex -> ex.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
                .authorizeHttpRequests(auth -> auth
                        // Encaminhamento interno para a página de erro, para preservar o status original
                        .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()

                        // Libera o acesso aos endpoints públicos definidos acima
                        .requestMatchers(PUBLIC_ENDPOINTS).permitAll()

                        // Demais endpoints do Actuator (métricas) só para administradores
                        .requestMatchers("/actuator/**").hasAuthority("ROLE_ADMIN")

                        // Endpoints de Cliente
                        // O controlador ainda restringe cada cliente ao próprio cadastro
                        .requestMatchers(HttpMethod.POST, "/api/clientes").hasAnyAuthority("ROLE_ADMIN", "ROLE_CLIENTE")
                        .requestMatchers("/api/clientes", "/api/clientes/*/status").hasAuthority("ROLE_ADMIN")
                        .requestMatchers("/api/clientes/**").hasAnyAuthority("ROLE_ADMIN", "ROLE_CLIENTE")

                        // Endpoints de Pedido
                        .requestMatchers("/api/pedidos").hasAuthority("ROLE_CLIENTE")
                        .requestMatchers("/api/pedidos/**").hasAuthority("ROLE_ADMIN")

                        // Clientes podem consultar restaurantes e cardápios (somente leitura)
                        .requestMatchers(HttpMethod.GET, "/api/restaurantes/**", "/api/produtos/**")
                                .hasAnyAuthority("ROLE_ADMIN", "ROLE_CLIENTE")

                        // Demais operações de Restaurante e Produto só para administradores
                        .requestMatchers("/api/restaurantes").hasAuthority("ROLE_ADMIN")
                        .requestMatchers("/api/restaurantes/**").hasAuthority("ROLE_ADMIN")
                        .requestMatchers("/api/produtos").hasAuthority("ROLE_ADMIN")
                        .requestMatchers("/api/produtos/**").hasAuthority("ROLE_ADMIN")

                        // Garante que qualquer outra requisição não listada seja autenticada
                        .anyRequest().authenticated()
                )
                .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class) // Adiciona o filtro JWT
                .build();
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration configuration) throws Exception {
        return configuration.getAuthenticationManager();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public DaoAuthenticationProvider authenticationProvider() {
        DaoAuthenticationProvider authProvider = new DaoAuthenticationProvider();
        authProvider.setUserDetailsService(userDetailsService);
        authProvider.setPasswordEncoder(passwordEncoder());
        return authProvider;
    }
}