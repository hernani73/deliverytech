package com.deliverytech.repository;

import com.deliverytech.model.Pedido;
import com.deliverytech.model.StatusPedido;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

public interface PedidoRepository extends JpaRepository<Pedido, Long> {
    List<Pedido> findByClienteIdOrderByIdDesc(Long clienteId);
    List<Pedido> findByRestauranteIdOrderByIdDesc(Long restauranteId);
    List<Pedido> findByStatus(StatusPedido status);
    List<Pedido> findByDataPedidoBetween(LocalDateTime inicio, LocalDateTime fim);
}
