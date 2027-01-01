package com.deliverytech.controller;

import com.deliverytech.dto.request.PedidoRequest;
import com.deliverytech.dto.response.ItemPedidoResponse;
import com.deliverytech.dto.response.PedidoResponse;
import com.deliverytech.exception.ConflictException;
import com.deliverytech.exception.EntityNotFoundException;
import com.deliverytech.model.*;
import com.deliverytech.service.ClienteService;
import com.deliverytech.service.PedidoService;
import com.deliverytech.service.ProdutoService;
import com.deliverytech.service.RestauranteService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.math.BigDecimal;
import java.net.URI;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/pedidos")
@RequiredArgsConstructor
@Tag(name = "Pedidos", description = "Endpoints para gerenciamento de pedidos")
public class PedidoController {

    private final PedidoService pedidoService;
    private final ClienteService clienteService;
    private final RestauranteService restauranteService;
    private final ProdutoService produtoService;

    @Operation(summary = "Cria um novo pedido", description = "Cria um novo pedido para um cliente em um restaurante específico.")
    @PostMapping
    public ResponseEntity<PedidoResponse> criar(@Valid @RequestBody PedidoRequest request, Authentication autenticacao) {
        Cliente cliente = clienteService.buscarPorId(request.getClienteId())
                .filter(c -> autenticacao.getName().equals(c.getEmail()))
                .orElseThrow(() -> new AccessDeniedException("Você só pode fazer pedidos com o seu próprio cadastro."));
        if (Boolean.FALSE.equals(cliente.getAtivo())) {
            throw new AccessDeniedException("Seu cadastro está desativado. Fale com o suporte.");
        }

        Restaurante restaurante = restauranteService.buscarPorId(request.getRestauranteId())
                .orElseThrow(() -> new EntityNotFoundException("Restaurante", request.getRestauranteId()));
        if (Boolean.FALSE.equals(restaurante.getAtivo())) {
            throw new ConflictException(restaurante.getNome() + " não está atendendo agora.");
        }

        List<ItemPedido> itens = request.getItens().stream().map(itemRequest -> {
            Produto produto = produtoService.buscarPorId(itemRequest.getProdutoId())
                    .orElseThrow(() -> new EntityNotFoundException("Produto", itemRequest.getProdutoId()));
            if (produto.getRestaurante() == null || !restaurante.getId().equals(produto.getRestaurante().getId())) {
                throw new ConflictException(produto.getNome() + " não é deste restaurante.");
            }
            if (Boolean.FALSE.equals(produto.getDisponivel())) {
                throw new ConflictException(produto.getNome() + " está esgotado.");
            }
            return ItemPedido.builder()
                    .produto(produto)
                    .quantidade(itemRequest.getQuantidade())
                    .precoUnitario(produto.getPreco())
                    .build();
        }).collect(Collectors.toList());

        BigDecimal taxaEntrega = restaurante.getTaxaEntrega() != null ? restaurante.getTaxaEntrega() : BigDecimal.ZERO;
        BigDecimal total = itens.stream()
                .map(i -> i.getPrecoUnitario().multiply(BigDecimal.valueOf(i.getQuantidade())))
                .reduce(taxaEntrega, BigDecimal::add);

        Pedido pedido = Pedido.builder()
                .cliente(cliente)
                .restaurante(restaurante)
                .status(StatusPedido.CRIADO)
                .taxaEntrega(taxaEntrega)
                .total(total)
                .dataPedido(LocalDateTime.now())
                .enderecoEntrega(request.getEnderecoEntrega())
                .itens(itens)
                .build();

        itens.forEach(i -> i.setPedido(pedido));

        Pedido salvo = pedidoService.criar(pedido);

        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(salvo.getId())
                .toUri();
        return ResponseEntity.created(location).body(paraResposta(salvo));
    }

    @Operation(summary = "Lista os próprios pedidos", description = "Retorna os pedidos do cliente logado, do mais novo para o mais antigo.")
    @GetMapping
    public List<PedidoResponse> listarProprios(Authentication autenticacao) {
        return clienteService.buscarPorEmail(autenticacao.getName())
                .map(c -> paraRespostas(pedidoService.listarPorCliente(c.getId())))
                .orElseGet(List::of);
    }

    @Operation(summary = "Lista os pedidos de um restaurante", description = "Exige perfil ADMIN.")
    @GetMapping("/restaurante/{restauranteId}")
    public List<PedidoResponse> listarPorRestaurante(@PathVariable Long restauranteId) {
        return paraRespostas(pedidoService.listarPorRestaurante(restauranteId));
    }

    @Operation(summary = "Atualiza o status de um pedido", description = "Exige perfil ADMIN. O pedido avança uma etapa por vez.")
    @PatchMapping("/{id}/status")
    public PedidoResponse atualizarStatus(@PathVariable Long id, @RequestParam StatusPedido status) {
        return paraResposta(pedidoService.atualizarStatus(id, status));
    }

    private static List<PedidoResponse> paraRespostas(List<Pedido> pedidos) {
        return pedidos.stream().map(PedidoController::paraResposta).collect(Collectors.toList());
    }

    private static PedidoResponse paraResposta(Pedido p) {
        List<ItemPedidoResponse> itens = p.getItens().stream()
                .map(i -> new ItemPedidoResponse(i.getProduto().getId(), i.getProduto().getNome(), i.getQuantidade(), i.getPrecoUnitario()))
                .collect(Collectors.toList());
        return new PedidoResponse(
                p.getId(),
                p.getCliente().getId(),
                p.getCliente().getNome(),
                p.getRestaurante().getId(),
                p.getRestaurante().getNome(),
                p.getEnderecoEntrega(),
                p.getTaxaEntrega(),
                p.getTotal(),
                p.getStatus(),
                p.getDataPedido(),
                itens
        );
    }
}
