package com.deliverytech.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ConfirmarEmailRequest {

    @NotBlank(message = "O código de confirmação é obrigatório")
    private String token;

    @NotBlank(message = "A senha não pode estar em branco")
    private String senha;
}
