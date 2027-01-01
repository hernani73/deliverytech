import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import { api } from '../api'
import { useComanda } from '../comanda'
import { ComandaAberta, Espera, Janela } from '../componentes'
import type { Produto } from '../tipos'
import { plural, reais, somar, taxa, useBusca, useTitulo } from '../util'

export default function Cardapio() {
  const id = Number(useParams().id)
  const { dados, erro, recarregar } = useBusca(
    async () => {
      const [restaurante, produtos] = await Promise.all([api.restaurante(id), api.produtos(id)])
      return { restaurante, produtos }
    },
    `cardapio-${id}`,
  )
  const { comanda, adicionar, mudarQuantidade } = useComanda()
  const [trocar, setTrocar] = useState<Produto | null>(null)
  useTitulo(dados?.restaurante.nome ?? 'Cardápio')

  const secoes = useMemo(() => {
    const mapa = new Map<string, Produto[]>()
    for (const p of dados?.produtos ?? []) mapa.set(p.categoria, [...(mapa.get(p.categoria) ?? []), p])
    return [...mapa]
  }, [dados])

  if (!dados) return <><Link to="/" className="voltar">Todos os restaurantes</Link><Espera erro={erro} recarregar={recarregar} /></>

  const { restaurante } = dados
  const daqui = comanda?.restaurante.id === id ? comanda : null
  const quantos = daqui?.itens.reduce((t, i) => t + i.quantidade, 0) ?? 0

  const pedir = (p: Produto) => (comanda && !daqui ? setTrocar(p) : adicionar(restaurante, p))

  return (
    <div className="com-comanda">
      <div>
        <Link to="/" className="voltar">Todos os restaurantes</Link>
        <h1>{restaurante.nome}</h1>
        <dl className="fatos">
          <div><dt>Tipo</dt><dd>{restaurante.categoria}</dd></div>
          <div><dt>Entrega em</dt><dd>{restaurante.tempoEntregaMinutos} min</dd></div>
          <div><dt>Taxa</dt><dd>{taxa(restaurante.taxaEntrega)}</dd></div>
          <div><dt>Telefone</dt><dd>{restaurante.telefone}</dd></div>
        </dl>

        {!restaurante.ativo && <div className="vazio"><p>Este restaurante não está atendendo agora.</p></div>}
        {secoes.length === 0 && <div className="vazio"><p>Este restaurante ainda não publicou o cardápio.</p></div>}
        {secoes.map(([nome, produtos]) => (
          <section key={nome} className="secao">
            <h2>{nome}</h2>
            <ul className="cardapio">
              {produtos.map((p) => {
                const item = daqui?.itens.find((i) => i.produtoId === p.id)
                return (
                  <li key={p.id} className={p.disponivel ? undefined : 'esgotado'}>
                    <div>
                      <h3>{p.nome}</h3>
                      <p>{p.descricao}</p>
                    </div>
                    <span className="preco">{reais(p.preco)}</span>
                    {!p.disponivel ? <span className="acao">Esgotado</span> : item ? (
                      <span className="quantidade acao">
                        <button aria-label={`Tirar um ${p.nome}`} onClick={() => mudarQuantidade(p.id, item.quantidade - 1)}>−</button>
                        <output aria-label={`Quantidade de ${p.nome}`}>{item.quantidade}</output>
                        <button aria-label={`Mais um ${p.nome}`} onClick={() => pedir(p)}>+</button>
                      </span>
                    ) : (
                      <button className="botao secundario acao" disabled={!restaurante.ativo}
                        aria-label={`Adicionar ${p.nome}`} onClick={() => pedir(p)}>Adicionar</button>
                    )}
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </div>

      <aside className="lateral">
        {daqui ? <ComandaAberta comanda={daqui} finalizar /> : (
          <div className="papel"><h2>Sua comanda</h2><p>Adicione um item do cardápio para começar.</p></div>
        )}
      </aside>

      {daqui && (
        <Link to="/finalizar" className="barra-comanda">
          <span>Ver comanda, {plural(quantos, 'item', 'itens')}</span>
          <strong>{reais(somar(daqui.itens))}</strong>
        </Link>
      )}

      {trocar && comanda && (
        <Janela titulo="Começar uma nova comanda?" aoFechar={() => setTrocar(null)}>
          <p>Sua comanda atual é de {comanda.restaurante.nome}. Cada pedido sai de um restaurante só, então ela será apagada.</p>
          <div className="acoes">
            <button className="botao" onClick={() => { adicionar(restaurante, trocar); setTrocar(null) }}>Começar nova comanda</button>
            <button className="botao secundario" onClick={() => setTrocar(null)}>Manter a atual</button>
          </div>
        </Janela>
      )}
    </div>
  )
}
