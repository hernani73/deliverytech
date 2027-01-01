package com.deliverytech.controller;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {"spring.mail.host=smtp.teste", "app.mail.remetente=nao-responda@teste.com"})
@AutoConfigureMockMvc
class ConfirmacaoEmailTest {

    @Autowired
    MockMvc mockMvc;
    @MockitoBean
    JavaMailSender mailSender;

    @Test
    void soEntraDepoisDeConfirmar() throws Exception {
        registrar("gil@teste.com", "Senha@123").andExpect(status().isAccepted())
                .andExpect(jsonPath("$.token").doesNotExist());
        entrar("gil@teste.com", "Senha@123").andExpect(status().isForbidden());

        String codigo = ultimoCodigo();
        confirmar(codigo, "errada").andExpect(status().isBadRequest());
        confirmar(codigo, "Senha@123").andExpect(status().isOk()).andExpect(jsonPath("$.token").exists());
        confirmar(codigo, "Senha@123").andExpect(status().isBadRequest());
        entrar("gil@teste.com", "Senha@123").andExpect(status().isOk());
        registrar("gil@teste.com", "Outra@123").andExpect(status().isConflict());
    }

    @Test
    void donoDoEmailRecuperaCadastroFeitoPorOutraPessoa() throws Exception {
        registrar("hugo@teste.com", "Invasor@123").andExpect(status().isAccepted());
        String codigoInvasor = ultimoCodigo();
        registrar("hugo@teste.com", "Dono@1234").andExpect(status().isAccepted());

        confirmar(codigoInvasor, "Invasor@123").andExpect(status().isBadRequest());
        confirmar(ultimoCodigo(), "Dono@1234").andExpect(status().isOk());
        entrar("hugo@teste.com", "Invasor@123").andExpect(status().isUnauthorized());
    }

    private String ultimoCodigo() {
        ArgumentCaptor<SimpleMailMessage> captor = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(mailSender, atLeastOnce()).send(captor.capture());
        String texto = captor.getValue().getText();
        return texto.substring(texto.indexOf('#') + 1).split("\\s")[0];
    }

    private ResultActions registrar(String email, String senha) throws Exception {
        return enviar("register", "{\"nome\":\"Teste\",\"email\":\"" + email + "\",\"senha\":\"" + senha + "\"}");
    }

    private ResultActions entrar(String email, String senha) throws Exception {
        return enviar("login", "{\"email\":\"" + email + "\",\"senha\":\"" + senha + "\"}");
    }

    private ResultActions confirmar(String codigo, String senha) throws Exception {
        return enviar("confirmar", "{\"token\":\"" + codigo + "\",\"senha\":\"" + senha + "\"}");
    }

    private ResultActions enviar(String rota, String corpo) throws Exception {
        return mockMvc.perform(post("/api/auth/" + rota).contentType(MediaType.APPLICATION_JSON).content(corpo));
    }
}
