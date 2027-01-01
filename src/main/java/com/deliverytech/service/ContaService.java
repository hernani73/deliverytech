package com.deliverytech.service;

import com.deliverytech.dto.request.RegisterRequest;
import com.deliverytech.exception.ConflictException;
import com.deliverytech.model.Role;
import com.deliverytech.model.Usuario;
import com.deliverytech.repository.UsuarioRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Optional;
import java.util.concurrent.CompletableFuture;

/**
 * Cadastro de contas e confirmação de e-mail.
 * A confirmação é exigida quando há um servidor de e-mail configurado (MAIL_HOST).
 */
@Service
public class ContaService {

    private static final Logger logger = LoggerFactory.getLogger(ContaService.class);
    private static final int HORAS_VALIDADE = 24;

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final JavaMailSender mailSender;
    private final boolean confirmacaoAtiva;
    private final String remetente;
    private final String urlApp;
    private final SecureRandom aleatorio = new SecureRandom();

    public ContaService(UsuarioRepository usuarioRepository, PasswordEncoder passwordEncoder,
                        JavaMailSender mailSender,
                        @Value("${spring.mail.host:}") String servidorEmail,
                        @Value("${app.mail.remetente:}") String remetente,
                        @Value("${app.url}") String urlApp) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
        this.mailSender = mailSender;
        this.confirmacaoAtiva = !servidorEmail.isBlank();
        this.remetente = remetente;
        this.urlApp = urlApp;
        if (!confirmacaoAtiva) {
            logger.warn("MAIL_HOST não definido: contas novas não precisam confirmar o e-mail.");
        } else if (remetente.isBlank()) {
            throw new IllegalStateException("Defina MAIL_FROM com o endereço que envia os e-mails.");
        }
    }

    public Usuario registrar(RegisterRequest request) {
        Usuario usuario = usuarioRepository.findByEmail(request.getEmail()).orElseGet(Usuario::new);
        // Uma conta ainda não confirmada pode ser refeita: assim ninguém reserva o e-mail de outra pessoa
        if (usuario.getId() != null && !Boolean.FALSE.equals(usuario.getEmailConfirmado())) {
            throw new ConflictException("Email já cadastrado");
        }
        usuario.setEmail(request.getEmail());
        usuario.setNome(request.getNome());
        usuario.setSenha(passwordEncoder.encode(request.getSenha()));
        // Nunca usar um perfil vindo da requisição: qualquer pessoa pode chamar este endpoint
        usuario.setRole(Role.CLIENTE);
        if (!confirmacaoAtiva) {
            usuario.setEmailConfirmado(null);
            return usuarioRepository.save(usuario);
        }
        usuario.setEmailConfirmado(false);
        enviarConfirmacao(usuario);
        return usuario;
    }

    public boolean aguardaConfirmacao(Usuario usuario) {
        return confirmacaoAtiva && Boolean.FALSE.equals(usuario.getEmailConfirmado());
    }

    /**
     * Exige a senha além do código: se alguém cadastrar o e-mail de outra pessoa,
     * o clique dela no link não ativa uma conta cuja senha o invasor conhece.
     */
    public Optional<Usuario> confirmar(String token, String senha) {
        return usuarioRepository.findByTokenConfirmacao(resumo(token))
                .filter(u -> u.getTokenExpiraEm() != null && u.getTokenExpiraEm().isAfter(LocalDateTime.now()))
                .filter(u -> !Boolean.FALSE.equals(u.getAtivo()))
                .filter(u -> passwordEncoder.matches(senha, u.getSenha()))
                .map(u -> {
                    u.setEmailConfirmado(true);
                    u.setTokenConfirmacao(null);
                    u.setTokenExpiraEm(null);
                    return usuarioRepository.save(u);
                });
    }

    /** Roda em segundo plano para que o tempo de resposta não revele se a conta existe. */
    public void reenviar(String email) {
        CompletableFuture.runAsync(() -> {
            try {
                usuarioRepository.findByEmail(email).filter(this::aguardaConfirmacao).ifPresent(this::enviarConfirmacao);
            } catch (MailException e) {
                logger.error("Falha ao reenviar o e-mail de confirmação", e);
            }
        });
    }

    private void enviarConfirmacao(Usuario usuario) {
        byte[] bytes = new byte[32];
        aleatorio.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        usuario.setTokenConfirmacao(resumo(token));
        usuario.setTokenExpiraEm(LocalDateTime.now().plusHours(HORAS_VALIDADE));
        usuarioRepository.save(usuario);

        SimpleMailMessage mensagem = new SimpleMailMessage();
        mensagem.setFrom(remetente);
        mensagem.setTo(usuario.getEmail());
        mensagem.setSubject("Confirme seu e-mail no DeliveryTech");
        // O código vai depois do # para não aparecer em logs de servidor
        mensagem.setText("Para ativar sua conta, abra o link abaixo e digite a senha que você criou:\n\n"
                + urlApp + "/confirmar#" + token
                + "\n\nO link vale por " + HORAS_VALIDADE + " horas. Se você não criou esta conta, ignore este e-mail.");
        mailSender.send(mensagem);
    }

    private static String resumo(String token) {
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
