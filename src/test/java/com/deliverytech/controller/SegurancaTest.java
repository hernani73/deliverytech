package com.deliverytech.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {"admin.email=admin.seguranca@teste.com", "admin.senha=SenhaDeTeste@123"})
@AutoConfigureMockMvc
class SegurancaTest {

    private static final String RESTAURANTE = "{\"nome\":\"Cantina\",\"categoria\":\"Massas\","
            + "\"telefone\":\"11999999999\",\"taxaEntrega\":5,\"tempoEntregaMinutos\":30}";

    @Autowired
    MockMvc mockMvc;
    @Autowired
    ObjectMapper json;

    @Test
    void cadastroPublicoNaoCriaAdministrador() throws Exception {
        String token = registrar("invasor@teste.com", ",\"role\":\"ADMIN\"");

        enviar(post("/api/restaurantes"), token, RESTAURANTE).andExpect(status().isForbidden());
        enviar(get("/api/clientes"), token, null).andExpect(status().isForbidden());
        enviar(get("/api/restaurantes"), token, null).andExpect(status().isOk());
    }

    @Test
    void clienteNaoAcessaCadastroDeOutro() throws Exception {
        String ana = registrar("ana@teste.com", "");
        String bia = registrar("bia@teste.com", "");
        long idAna = cadastrarCliente(ana, "ana@teste.com");

        enviar(get("/api/clientes/" + idAna), bia, null).andExpect(status().isForbidden());
        enviar(put("/api/clientes/" + idAna), bia, cliente("ana@teste.com")).andExpect(status().isForbidden());
        enviar(patch("/api/clientes/" + idAna + "/status"), bia, null).andExpect(status().isForbidden());
        enviar(post("/api/clientes"), bia, cliente("outra@teste.com")).andExpect(status().isForbidden());

        enviar(get("/api/clientes/eu"), bia, null).andExpect(status().isNotFound());
        enviar(get("/api/clientes/eu"), ana, null).andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("ana@teste.com"));
        enviar(put("/api/clientes/" + idAna), ana, cliente("ana@teste.com")).andExpect(status().isOk());
    }

    @Test
    void pedidoExigeCadastroProprioEAtivo() throws Exception {
        String admin = entrarComoAdmin();
        String caio = registrar("caio@teste.com", "");
        String davi = registrar("davi@teste.com", "");
        long idCaio = cadastrarCliente(caio, "caio@teste.com");
        long restaurante = id(enviar(post("/api/restaurantes"), admin, RESTAURANTE).andExpect(status().isCreated()));
        long produto = id(enviar(post("/api/produtos"), admin, "{\"nome\":\"Nhoque\",\"categoria\":\"Massas\","
                + "\"descricao\":\"Ao sugo\",\"preco\":30,\"restauranteId\":" + restaurante + "}")
                .andExpect(status().isCreated()));
        String pedido = "{\"clienteId\":" + idCaio + ",\"restauranteId\":" + restaurante
                + ",\"enderecoEntrega\":{\"rua\":\"A\"},\"itens\":[{\"produtoId\":" + produto + ",\"quantidade\":1}]}";

        enviar(post("/api/pedidos"), davi, pedido).andExpect(status().isForbidden());
        long idPedido = id(enviar(post("/api/pedidos"), caio, pedido).andExpect(status().isCreated())
                .andExpect(jsonPath("$.total").value(35.0)));

        // Cada um vê só os próprios pedidos, com os itens
        enviar(get("/api/pedidos"), caio, null).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].itens[0].nomeProduto").value("Nhoque"));
        enviar(get("/api/pedidos"), davi, null).andExpect(jsonPath("$.length()").value(0));

        String mudarStatus = "/api/pedidos/" + idPedido + "/status?status=";
        enviar(patch(mudarStatus + "CONFIRMADO"), caio, null).andExpect(status().isForbidden());
        enviar(patch(mudarStatus + "ENTREGUE"), admin, null).andExpect(status().isConflict());
        enviar(patch(mudarStatus + "CONFIRMADO"), admin, null).andExpect(status().isOk());

        // A consulta anterior não pode impedir a desativação (regressão do cache)
        enviar(get("/api/clientes/" + idCaio), admin, null).andExpect(status().isOk());
        enviar(patch("/api/clientes/" + idCaio + "/status"), admin, null).andExpect(status().isNoContent());
        enviar(post("/api/pedidos"), caio, pedido).andExpect(status().isForbidden());
    }

    @Test
    void semTokenOuComTokenInvalidoRecebe401() throws Exception {
        mockMvc.perform(get("/api/restaurantes")).andExpect(status().isUnauthorized());
        enviar(get("/api/restaurantes"), "nao.e.token", null).andExpect(status().isUnauthorized());
        String token = registrar("eva@teste.com", "");
        String adulterado = token.substring(0, token.lastIndexOf('.') + 1) + "A".repeat(43);
        enviar(get("/api/restaurantes"), adulterado, null).andExpect(status().isUnauthorized());
    }

    @Test
    void bloqueiaDepoisDeCincoSenhasErradas() throws Exception {
        registrar("fabi@teste.com", "");
        for (int i = 0; i < 5; i++) {
            entrar("fabi@teste.com", "errada").andExpect(status().isUnauthorized());
        }
        entrar("fabi@teste.com", "Senha@123").andExpect(status().isTooManyRequests());
    }

    private ResultActions entrar(String email, String senha) throws Exception {
        return enviar(post("/api/auth/login"), null, "{\"email\":\"" + email + "\",\"senha\":\"" + senha + "\"}");
    }

    private String registrar(String email, String extra) throws Exception {
        return token(enviar(post("/api/auth/register"), null,
                "{\"nome\":\"Teste\",\"email\":\"" + email + "\",\"senha\":\"Senha@123\"" + extra + "}"));
    }

    private String entrarComoAdmin() throws Exception {
        return token(enviar(post("/api/auth/login"), null,
                "{\"email\":\"admin.seguranca@teste.com\",\"senha\":\"SenhaDeTeste@123\"}"));
    }

    private long cadastrarCliente(String token, String email) throws Exception {
        return id(enviar(post("/api/clientes"), token, cliente(email)).andExpect(status().isCreated()));
    }

    private static String cliente(String email) {
        return "{\"nome\":\"Teste\",\"email\":\"" + email + "\"}";
    }

    private ResultActions enviar(MockHttpServletRequestBuilder requisicao, String token, String corpo) throws Exception {
        if (token != null) {
            requisicao.header("Authorization", "Bearer " + token);
        }
        if (corpo != null) {
            requisicao.contentType(MediaType.APPLICATION_JSON).content(corpo);
        }
        return mockMvc.perform(requisicao);
    }

    private String token(ResultActions resposta) throws Exception {
        return json.readTree(resposta.andExpect(status().isOk()).andReturn().getResponse().getContentAsString())
                .get("token").asText();
    }

    private long id(ResultActions resposta) throws Exception {
        return json.readTree(resposta.andReturn().getResponse().getContentAsString()).get("id").asLong();
    }
}
