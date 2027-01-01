package com.deliverytech.config;

import com.deliverytech.model.Role;
import com.deliverytech.model.Usuario;
import com.deliverytech.repository.UsuarioRepository;
import org.springframework.beans.factory.SmartInitializingSingleton;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Cria o administrador definido em ADMIN_EMAIL e ADMIN_PASSWORD.
 * Roda antes de o servidor aceitar requisições, para ninguém registrar o e-mail primeiro.
 */
@Component
public class AdminInicial implements SmartInitializingSingleton {

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final String email;
    private final String senha;

    public AdminInicial(UsuarioRepository usuarioRepository, PasswordEncoder passwordEncoder,
                        @Value("${admin.email:}") String email, @Value("${admin.senha:}") String senha) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
        this.email = email.trim();
        this.senha = senha;
    }

    @Override
    public void afterSingletonsInstantiated() {
        if (email.isEmpty() && senha.isEmpty()) {
            return;
        }
        if (email.isEmpty() || senha.length() < 12) {
            throw new IllegalStateException("Defina ADMIN_EMAIL e ADMIN_PASSWORD (mínimo de 12 caracteres).");
        }
        Usuario existente = usuarioRepository.findByEmail(email).orElse(null);
        if (existente == null) {
            usuarioRepository.save(Usuario.builder()
                    .email(email)
                    .senha(passwordEncoder.encode(senha))
                    .nome("Administrador")
                    .role(Role.ADMIN)
                    .ativo(true)
                    .emailConfirmado(true)
                    .build());
        } else if (existente.getRole() != Role.ADMIN) {
            throw new IllegalStateException("ADMIN_EMAIL já pertence a uma conta sem perfil de administrador.");
        }
    }
}
