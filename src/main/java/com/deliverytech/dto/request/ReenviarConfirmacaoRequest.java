package com.deliverytech.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ReenviarConfirmacaoRequest {

    @Email(message = "O formato do email é inválido")
    @NotBlank(message = "O email não pode ficar vazio")
    private String email;
}
