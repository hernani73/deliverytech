package com.deliverytech.security;

import com.deliverytech.exception.MuitasTentativasException;
import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Limita tentativas por chave em janelas de 15 minutos.
 * A contagem fica na memória desta instância; com várias instâncias, cada uma conta a sua.
 */
@Component
public class LimiteTentativas {

    public static final Duration JANELA = Duration.ofMinutes(15);

    private final Cache<String, AtomicInteger> contadores = Caffeine.newBuilder()
            .expireAfterWrite(JANELA)
            .maximumSize(100_000)
            .build();

    /** Conta antes de conferir a senha, para que tentativas simultâneas também sejam barradas. */
    public void consumir(String chave, int maximo) {
        if (contadores.get(chave, c -> new AtomicInteger()).incrementAndGet() > maximo) {
            throw new MuitasTentativasException();
        }
    }

    /** Desfaz uma contagem quando a tentativa deu certo. */
    public void devolver(String chave) {
        AtomicInteger contador = contadores.getIfPresent(chave);
        if (contador != null) {
            contador.decrementAndGet();
        }
    }

    public void limpar(String chave) {
        contadores.invalidate(chave);
    }
}
