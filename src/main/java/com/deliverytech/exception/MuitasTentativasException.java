package com.deliverytech.exception;

/**
 * Exceção para indicar que o limite de tentativas foi atingido.
 */
public class MuitasTentativasException extends BusinessException {

    public MuitasTentativasException() {
        super("Muitas tentativas. Aguarde 15 minutos e tente de novo.");
    }
}
