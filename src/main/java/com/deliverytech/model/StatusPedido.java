package com.deliverytech.model;

public enum StatusPedido {
    CRIADO,
    CONFIRMADO,
    EM_PREPARACAO,
    ENVIADO,
    ENTREGUE,
    CANCELADO;

    /** O pedido avança uma etapa por vez e só pode ser cancelado antes de sair para entrega. */
    public boolean podeMudarPara(StatusPedido novo) {
        return switch (this) {
            case CRIADO -> novo == CONFIRMADO || novo == CANCELADO;
            case CONFIRMADO -> novo == EM_PREPARACAO || novo == CANCELADO;
            case EM_PREPARACAO -> novo == ENVIADO || novo == CANCELADO;
            case ENVIADO -> novo == ENTREGUE;
            case ENTREGUE, CANCELADO -> false;
        };
    }
}
