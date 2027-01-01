import { useState } from 'react'
import { api } from '../../api'
import { Alerta, Campo, Espera, Janela } from '../../componentes'
import type { Cliente } from '../../tipos'
import { mensagem, plural, semAcento, useBusca, useTitulo } from '../../util'
import { useFormulario } from './useFormulario'

export default function AdminClientes() {
  useTitulo('Clientes')
  const { dados, erro, setDados, recarregar } = useBusca(api.clientes, 'clientes')
  const [texto, setTexto] = useState('')
  const [editar, setEditar] = useState<Cliente | null>(null)
  const [falha, setFalha] = useState<string | null>(null)
  const [mudando, setMudando] = useState<number | null>(null)
  const visiveis = dados?.filter((c) => semAcento(`${c.nome} ${c.email}`).includes(semAcento(texto.trim()))) ?? []

  async function alternar(c: Cliente) {
    setFalha(null)
    setMudando(c.id)
    try {
      await api.alternarCliente(c.id)
      // A API só lista ativos; o desativado fica na tela para poder ser reativado.
      setDados((d) => d && d.map((x) => (x.id === c.id ? { ...x, ativo: !x.ativo } : x)))
    } catch (e) {
      setFalha(mensagem(e))
    } finally {
      setMudando(null)
    }
  }

  return (
    <>
      <h1>Clientes</h1>
      {!dados ? <Espera erro={erro} recarregar={recarregar} /> : dados.length === 0 ? (
        <div className="vazio"><p>Os clientes aparecem aqui quando criam uma conta.</p></div>
      ) : (
        <>
          <p className="apoio">
            {plural(dados.filter((c) => c.ativo).length, 'cliente ativo', 'clientes ativos')}. Quem você desativar
            some desta lista quando a página for recarregada.
          </p>
          <div className="filtros">
            <input type="search" aria-label="Buscar cliente" placeholder="Buscar por nome ou e-mail"
              value={texto} onChange={(e) => setTexto(e.target.value)} />
          </div>
          {falha && <Alerta>{falha}</Alerta>}
          {visiveis.length === 0 ? <div className="vazio"><p>Nenhum cliente combina com essa busca.</p></div> : (
            <ul className="cardapio pessoas">
              {visiveis.map((c) => (
                <li key={c.id} className={c.ativo ? undefined : 'esgotado'}>
                  <div><h3>{c.nome}</h3><p>{c.email}{!c.ativo && ', desativado'}</p></div>
                  <span className="acao">
                    <button className="botao secundario" aria-label={`Editar ${c.nome}`} onClick={() => setEditar(c)}>Editar</button>
                    <button className="botao secundario" disabled={mudando === c.id}
                      aria-label={`${c.ativo ? 'Desativar' : 'Reativar'} ${c.nome}`}
                      onClick={() => alternar(c)}>{c.ativo ? 'Desativar' : 'Reativar'}</button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      {editar && (
        <Janela titulo="Editar cliente" aoFechar={() => setEditar(null)}>
          <FormCliente cliente={editar} aoCancelar={() => setEditar(null)} aoSalvar={(salvo) => {
            setDados((d) => d && d.map((x) => (x.id === salvo.id ? salvo : x)))
            setEditar(null)
          }} />
        </Janela>
      )}
    </>
  )
}

function FormCliente({ cliente, aoSalvar, aoCancelar }: {
  cliente: Cliente; aoSalvar(c: Cliente): void; aoCancelar(): void
}) {
  const { erros, erro, enviando, enviar } = useFormulario<string>(
    (f) => ({
      dados: f('nome'),
      erros: f('nome').length < 2 ? { nome: 'Informe um nome com pelo menos 2 letras.' } : ({} as Record<string, string>),
    }),
    async (nome) => aoSalvar(await api.atualizarCliente(cliente.id, nome, cliente.email)),
  )
  return (
    <form onSubmit={enviar} noValidate>
      {erro && <Alerta>{erro}</Alerta>}
      <Campo rotulo="Nome" name="nome" maxLength={100} defaultValue={cliente.nome} erro={erros.nome} />
      <Campo rotulo="E-mail" value={cliente.email} readOnly dica="O e-mail identifica a conta e não pode ser alterado." />
      <div className="acoes">
        <button className="botao" disabled={enviando}>{enviando ? 'Salvando…' : 'Salvar alterações'}</button>
        <button type="button" className="botao secundario" onClick={aoCancelar}>Cancelar</button>
      </div>
    </form>
  )
}
