import { Alerta, Campo } from '../../componentes'
import type { DadosProduto } from '../../tipos'
import { escreverValor, lerValor } from '../../util'
import { useFormulario } from './useFormulario'

interface Props {
  inicial?: DadosProduto
  acao: string
  salvar(dados: DadosProduto): Promise<unknown>
  aoCancelar(): void
}

export default function FormProduto({ inicial, acao, salvar, aoCancelar }: Props) {
  const { erros, erro, enviando, enviar } = useFormulario<DadosProduto>((f) => {
    const erros: Record<string, string> = {}
    const preco = lerValor(f('preco'))
    if (f('nome').length < 2) erros.nome = 'Informe um nome com pelo menos 2 letras.'
    if (!f('categoria')) erros.categoria = 'Informe a seção do cardápio.'
    // A coluna no banco tem 255 caracteres, embora a validação da API aceite até 500.
    if (!f('descricao')) erros.descricao = 'Descreva o produto.'
    if (preco === null || preco < 0.01 || preco > 10000) erros.preco = 'Informe um valor de 0,01 a 10.000,00.'
    return {
      erros,
      dados: { nome: f('nome'), categoria: f('categoria'), descricao: f('descricao'), preco: preco ?? 0 },
    }
  }, salvar)

  return (
    <form onSubmit={enviar} noValidate>
      {erro && <Alerta>{erro}</Alerta>}
      <Campo rotulo="Nome" name="nome" maxLength={100} defaultValue={inicial?.nome} erro={erros.nome} />
      <Campo rotulo="Descrição" name="descricao" maxLength={255} defaultValue={inicial?.descricao} erro={erros.descricao} />
      <div className="dupla">
        <Campo rotulo="Seção do cardápio" name="categoria" maxLength={255} placeholder="Pizzas, bebidas"
          defaultValue={inicial?.categoria} erro={erros.categoria} />
        <Campo rotulo="Preço (R$)" name="preco" inputMode="decimal"
          defaultValue={inicial && escreverValor(inicial.preco)} erro={erros.preco} />
      </div>
      <div className="acoes">
        <button className="botao" disabled={enviando}>{enviando ? 'Salvando…' : acao}</button>
        <button type="button" className="botao secundario" onClick={aoCancelar}>Cancelar</button>
      </div>
    </form>
  )
}
