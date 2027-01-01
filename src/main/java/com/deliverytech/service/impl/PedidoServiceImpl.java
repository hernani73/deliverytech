package com.deliverytech.service.impl;

import com.deliverytech.exception.ConflictException;
import com.deliverytech.exception.EntityNotFoundException;
import com.deliverytech.model.Pedido;
import com.deliverytech.model.StatusPedido;
import com.deliverytech.repository.PedidoRepository;
import com.deliverytech.service.PedidoService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class PedidoServiceImpl implements PedidoService {

    private final PedidoRepository pedidoRepository;

    @Override
    public Pedido criar(Pedido pedido) {
        pedido.setStatus(StatusPedido.CRIADO);
        return pedidoRepository.save(pedido);
    }

    @Override
    public Optional<Pedido> buscarPorId(Long id) {
        return pedidoRepository.findById(id);
    }

    @Override
    public List<Pedido> listarPorCliente(Long clienteId) {
        return pedidoRepository.findByClienteIdOrderByIdDesc(clienteId);
    }

    @Override
    public List<Pedido> listarPorRestaurante(Long restauranteId) {
        return pedidoRepository.findByRestauranteIdOrderByIdDesc(restauranteId);
    }

    @Override
    public Pedido atualizarStatus(Long id, StatusPedido status) {
        return pedidoRepository.findById(id)
            .map(p -> {
                if (!p.getStatus().podeMudarPara(status)) {
                    throw new ConflictException("Um pedido " + p.getStatus() + " não pode passar para " + status);
                }
                p.setStatus(status);
                return pedidoRepository.save(p);
            }).orElseThrow(() -> new EntityNotFoundException("Pedido", id));
    }

    @Override
    public void cancelar(Long id) {
        pedidoRepository.findById(id).ifPresent(p -> {
            p.setStatus(StatusPedido.CANCELADO);
            pedidoRepository.save(p);
        });
    }
}
