import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { api } from '../../api'
import { Alerta, Espera, Janela } from '../../componentes'
import type { Produto } from '../../tipos'
import { mensagem, reais, taxa, useBusca, useTitulo } from '../../util'
import FormProduto from './FormProduto'
import FormRestaurante from './FormRestaurante'
import PedidosRestaurante from './PedidosRestaurante'

type Aberta = { tipo: 'restaurante' } | { tipo: 'novo' } | { tipo: 'produto'; produto: Produto } | null

export default function AdminCardapio() {
  const id = Number(useParams().id)
  const { dados, erro, setDados, recarregar } = useBusca(
    async () => {
      const [restaurante, produtos] = await Promise.all([api.restaurante(id), api.produtos(id)])
      return { restaurante, produtos }
    },
    `admin-${id}`,
  )
  const [aberta, setAberta] = useState<Aberta>(null)
  const [falha, setFalha] = useState<string | null>(null)
  const [mudando, setMudando] = useState<number | null>(null)
  useTitulo(dados?.restaurante.nome ?? 'Restaurante')
  const fechar = () => setAberta(null)
  const voltar = <Link to="/admin/restaurantes" className="voltar">Todos os restaurantes</Link>

  if (!dados) return <>{voltar}<Espera erro={erro} recarregar={recarregar} /></>
  const { restaurante, produtos } = dados

  const trocarProduto = (p: Produto) =>
    setDados((d) => d && { ...d, produtos: d.produtos.map((x) => (x.id === p.id ? p : x)) })

  async function alternar(p: Produto) {
    setFalha(null)
    setMudando(p.id)
    try {
      await api.definirDisponibilidade(p.id, !p.disponivel)
      trocarProduto({ ...p, disponivel: !p.disponivel })
    } catch (e) {
      setFalha(mensagem(e))
    } finally {
      setMudando(null)
    }
  }

  return (
    <>
      {voltar}
      <div className="cabeca">
        <h1>{restaurante.nome}</h1>
        <button className="botao secundario" onClick={() => setAberta({ tipo: 'restaurante' })}>Editar restaurante</button>
      </div>
      <dl className="fatos">
        <div><dt>Tipo</dt><dd>{restaurante.categoria}</dd></div>
        <div><dt>Entrega em</dt><dd>{restaurante.tempoEntregaMinutos} min</dd></div>
        <div><dt>Taxa</dt><dd>{taxa(restaurante.taxaEntrega)}</dd></div>
        <div><dt>Telefone</dt><dd>{restaurante.telefone}</dd></div>
      </dl>

      <section className="secao">
        <div className="cabeca">
          <h2>Cardápio</h2>
          <button className="botao" onClick={() => setAberta({ tipo: 'novo' })}>Cadastrar produto</button>
        </div>
        {falha && <Alerta>{falha}</Alerta>}
        {produtos.length === 0 ? (
          <div className="vazio"><p>Cadastre o primeiro produto para os clientes poderem pedir.</p></div>
        ) : (
          <ul className="cardapio cardapio-admin">
            {produtos.map((p) => (
              <li key={p.id} className={p.disponivel ? undefined : 'esgotado'}>
                <div>
                  <h3>{p.nome}</h3>
                  <p>{p.categoria}. {p.descricao}</p>
                </div>
                <span className="preco">{reais(p.preco)}</span>
                <span className="acao">
                  <label className="chave">
                    <input type="checkbox" role="switch" checked={p.disponivel} disabled={mudando === p.id}
                      aria-label={`${p.nome} disponível`} onChange={() => alternar(p)} />
                    {p.disponivel ? 'Disponível' : 'Esgotado'}
                  </label>
                  <button className="botao secundario" aria-label={`Editar ${p.nome}`}
                    onClick={() => setAberta({ tipo: 'produto', produto: p })}>Editar</button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <PedidosRestaurante restauranteId={id} />

      {aberta?.tipo === 'restaurante' && (
        <Janela titulo="Editar restaurante" aoFechar={fechar}>
          <FormRestaurante inicial={restaurante} acao="Salvar alterações" aoCancelar={fechar} salvar={async (d) => {
            const salvo = await api.atualizarRestaurante(id, d)
            setDados((x) => x && { ...x, restaurante: salvo })
            fechar()
          }} />
        </Janela>
      )}
      {aberta?.tipo === 'novo' && (
        <Janela titulo="Cadastrar produto" aoFechar={fechar}>
          <FormProduto acao="Cadastrar produto" aoCancelar={fechar} salvar={async (d) => {
            const salvo = await api.cadastrarProduto(id, d)
            setDados((x) => x && { ...x, produtos: [...x.produtos, salvo] })
            fechar()
          }} />
        </Janela>
      )}
      {aberta?.tipo === 'produto' && (
        <Janela titulo="Editar produto" aoFechar={fechar}>
          <FormProduto inicial={aberta.produto} acao="Salvar alterações" aoCancelar={fechar} salvar={async (d) => {
            trocarProduto(await api.atualizarProduto(aberta.produto.id, id, d))
            fechar()
          }} />
        </Janela>
      )}
    </>
  )
}
