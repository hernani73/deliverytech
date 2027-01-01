package com.deliverytech.controller;

import com.deliverytech.dto.request.ConfirmarEmailRequest;
import com.deliverytech.dto.request.LoginRequest;
import com.deliverytech.dto.request.ReenviarConfirmacaoRequest;
import com.deliverytech.dto.request.RegisterRequest;
import com.deliverytech.model.Usuario;
import com.deliverytech.repository.UsuarioRepository;
import com.deliverytech.security.JwtUtil;
import com.deliverytech.security.LimiteTentativas;
import com.deliverytech.service.ContaService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.userdetails.User;
import org.springframework.web.bind.annotation.*;

import java.util.Locale;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@CrossOrigin(origins = "*") // 🌟 Resolve o bloqueio de CORS com o React localmente
@Tag(name = "Autenticação", description = "Endpoints para registro e login de usuários")
public class AuthController {

    private static final int ERROS_POR_CONTA = 5;
    private static final int ERROS_POR_IP = 50;
    private static final int CADASTROS_POR_IP = 20;
    private static final int EMAILS_POR_CONTA = 3;

    private final UsuarioRepository usuarioRepository;
    private final AuthenticationManager authenticationManager;
    private final JwtUtil jwtUtil;
    private final ContaService contaService;
    private final LimiteTentativas limite;

    @Operation(summary = "Registra um novo usuário", description = "Cria uma conta de cliente. Retorna um token JWT ou, se a confirmação de e-mail estiver ativa, 202 com confirmacaoPendente. Este endpoint é público e não aceita a escolha de perfil.")
    @PostMapping("/register")
    public ResponseEntity<?> register(@Valid @RequestBody RegisterRequest request, HttpServletRequest http) {
        limite.consumir("cadastro:" + http.getRemoteAddr(), CADASTROS_POR_IP);
        limite.consumir(chaveEmail(request.getEmail()), EMAILS_POR_CONTA);

        Usuario usuario = contaService.registrar(request);
        if (contaService.aguardaConfirmacao(usuario)) {
            return ResponseEntity.accepted().body(Map.of(
                    "confirmacaoPendente", true,
                    "message", "Enviamos um link de confirmação para o seu e-mail."));
        }
        return ResponseEntity.ok(Map.of("token", gerarToken(usuario)));
    }

    @Operation(summary = "Autentica um usuário", description = "Autentica um usuário com email e senha e retorna um token JWT válido.")
    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest request, HttpServletRequest http) {
        String ip = "login:" + http.getRemoteAddr();
        // Conta + IP: errar a senha de alguém não bloqueia o dono da conta em outro lugar
        String conta = ip + ":" + request.getEmail().toLowerCase(Locale.ROOT);
        limite.consumir(ip, ERROS_POR_IP);
        limite.consumir(conta, ERROS_POR_CONTA);
        try {
            authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getEmail(), request.getSenha())
            );
            Usuario usuario = usuarioRepository.findByEmail(request.getEmail())
                    .orElseThrow(() -> new BadCredentialsException("Usuário não encontrado"));
            limite.devolver(ip);
            limite.limpar(conta);
            // Só quem acertou a senha fica sabendo que falta confirmar
            if (contaService.aguardaConfirmacao(usuario)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of(
                        "confirmacaoPendente", true,
                        "message", "Confirme seu e-mail pelo link que enviamos antes de entrar."));
            }
            return ResponseEntity.ok(Map.of("token", gerarToken(usuario)));
        } catch (AuthenticationException e) {
            // Mesma resposta para qualquer falha, sem revelar se o e-mail existe
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "E-mail ou senha inválidos."));
        }
    }

    @Operation(summary = "Confirma o e-mail", description = "Recebe o código enviado por e-mail e a senha da conta. Retorna um token JWT.")
    @PostMapping("/confirmar")
    public ResponseEntity<?> confirmar(@Valid @RequestBody ConfirmarEmailRequest request, HttpServletRequest http) {
        String ip = "login:" + http.getRemoteAddr();
        limite.consumir(ip, ERROS_POR_IP);
        Optional<Usuario> confirmado = contaService.confirmar(request.getToken(), request.getSenha());
        if (confirmado.isEmpty()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Senha incorreta, ou o link venceu ou já foi usado."));
        }
        limite.devolver(ip);
        return ResponseEntity.ok(Map.of("token", gerarToken(confirmado.get())));
    }

    @Operation(summary = "Reenvia o link de confirmação", description = "Responde da mesma forma exista ou não uma conta pendente.")
    @PostMapping("/reenviar-confirmacao")
    public ResponseEntity<Void> reenviar(@Valid @RequestBody ReenviarConfirmacaoRequest request, HttpServletRequest http) {
        limite.consumir("cadastro:" + http.getRemoteAddr(), CADASTROS_POR_IP);
        limite.consumir(chaveEmail(request.getEmail()), EMAILS_POR_CONTA);
        contaService.reenviar(request.getEmail());
        return ResponseEntity.noContent().build();
    }

    private static String chaveEmail(String email) {
        return "email:" + email.toLowerCase(Locale.ROOT);
    }

    private String gerarToken(Usuario usuario) {
        return jwtUtil.generateToken(
                User.withUsername(usuario.getEmail())
                        .password(usuario.getSenha())
                        .authorities("ROLE_" + usuario.getRole().name())
                        .build(),
                usuario);
    }
}
