import { Alerta, Campo } from '../../componentes'
import type { DadosRestaurante } from '../../tipos'
import { escreverValor, lerValor } from '../../util'
import { useFormulario } from './useFormulario'

interface Props {
  inicial?: DadosRestaurante
  acao: string
  salvar(dados: DadosRestaurante): Promise<unknown>
  aoCancelar(): void
}

export default function FormRestaurante({ inicial, acao, salvar, aoCancelar }: Props) {
  const { erros, erro, enviando, enviar } = useFormulario<DadosRestaurante>((f) => {
    const erros: Record<string, string> = {}
    const taxaEntrega = lerValor(f('taxaEntrega'))
    const tempo = Number(f('tempoEntregaMinutos'))
    if (f('nome').length < 2) erros.nome = 'Informe um nome com pelo menos 2 letras.'
    if (!f('categoria')) erros.categoria = 'Informe o tipo de comida.'
    if (!f('telefone')) erros.telefone = 'Informe o telefone.'
    if (taxaEntrega === null) erros.taxaEntrega = 'Informe um valor como 5,00, ou 0 para entrega grátis.'
    if (!Number.isInteger(tempo) || tempo < 10 || tempo > 120) erros.tempoEntregaMinutos = 'Informe de 10 a 120 minutos.'
    return {
      erros,
      dados: {
        nome: f('nome'), categoria: f('categoria'), telefone: f('telefone'),
        taxaEntrega: taxaEntrega ?? 0, tempoEntregaMinutos: tempo,
      },
    }
  }, salvar)

  return (
    <form onSubmit={enviar} noValidate>
      {erro && <Alerta>{erro}</Alerta>}
      <Campo rotulo="Nome" name="nome" maxLength={100} defaultValue={inicial?.nome} erro={erros.nome} />
      <Campo rotulo="Tipo de comida" name="categoria" maxLength={255} placeholder="Pizza, japonesa, lanches"
        defaultValue={inicial?.categoria} erro={erros.categoria} />
      <Campo rotulo="Telefone" name="telefone" type="tel" maxLength={30} defaultValue={inicial?.telefone} erro={erros.telefone} />
      <div className="dupla">
        <Campo rotulo="Taxa de entrega (R$)" name="taxaEntrega" inputMode="decimal"
          defaultValue={inicial && escreverValor(inicial.taxaEntrega)} erro={erros.taxaEntrega} />
        <Campo rotulo="Tempo de entrega (min)" name="tempoEntregaMinutos" inputMode="numeric"
          defaultValue={inicial?.tempoEntregaMinutos} erro={erros.tempoEntregaMinutos} />
      </div>
      <div className="acoes">
        <button className="botao" disabled={enviando}>{enviando ? 'Salvando…' : acao}</button>
        <button type="button" className="botao secundario" onClick={aoCancelar}>Cancelar</button>
      </div>
    </form>
  )
}
