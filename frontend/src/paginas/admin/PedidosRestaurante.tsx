import { useState } from 'react'
import { api } from '../../api'
import { Alerta, Espera, Janela, ViaPedido } from '../../componentes'
import type { Pedido, StatusPedido } from '../../tipos'
import { mensagem, useBusca } from '../../util'

// A API aceita só a próxima etapa de cada status.
const PROXIMO: Partial<Record<StatusPedido, { status: StatusPedido; acao: string }>> = {
  CRIADO: { status: 'CONFIRMADO', acao: 'Confirmar pedido' },
  CONFIRMADO: { status: 'EM_PREPARACAO', acao: 'Começar preparo' },
  EM_PREPARACAO: { status: 'ENVIADO', acao: 'Saiu para entrega' },
  ENVIADO: { status: 'ENTREGUE', acao: 'Marcar como entregue' },
}

export default function PedidosRestaurante({ restauranteId }: { restauranteId: number }) {
  const { dados, erro, setDados, recarregar } = useBusca(
    () => api.pedidosDoRestaurante(restauranteId), `pedidos-${restauranteId}`)
  const [falha, setFalha] = useState<string | null>(null)
  const [mudando, setMudando] = useState<number | null>(null)
  const [cancelar, setCancelar] = useState<Pedido | null>(null)

  async function mudar(p: Pedido, status: StatusPedido) {
    setFalha(null)
    setMudando(p.id)
    try {
      const salvo = await api.mudarStatus(p.id, status)
      setDados((d) => d && d.map((x) => (x.id === salvo.id ? salvo : x)))
    } catch (e) {
      setFalha(mensagem(e))
    } finally {
      setMudando(null)
    }
  }

  return (
    <section className="secao">
      <div className="cabeca">
        <h2>Pedidos</h2>
        {dados && <button className="botao secundario" onClick={recarregar}>Atualizar pedidos</button>}
      </div>
      {falha && <Alerta>{falha}</Alerta>}
      {!dados ? <Espera erro={erro} recarregar={recarregar} /> : dados.length === 0 ? (
        <div className="vazio"><p>Nenhum pedido recebido ainda.</p></div>
      ) : (
        <ul className="vias">
          {dados.map((p) => {
            const proximo = PROXIMO[p.status]
            return (
              <ViaPedido key={p.id} pedido={p} pessoa={p.clienteNome}>
                {proximo && (
                  <div className="acoes">
                    <button className="botao" disabled={mudando === p.id} onClick={() => mudar(p, proximo.status)}>{proximo.acao}</button>
                    {p.status !== 'ENVIADO' && (
                      <button className="botao secundario" disabled={mudando === p.id} onClick={() => setCancelar(p)}>Cancelar pedido</button>
                    )}
                  </div>
                )}
              </ViaPedido>
            )
          })}
        </ul>
      )}
      {cancelar && (
        <Janela titulo={`Cancelar o pedido ${cancelar.id}?`} aoFechar={() => setCancelar(null)}>
          <p>{cancelar.clienteNome} verá o pedido como cancelado. Não dá para desfazer.</p>
          <div className="acoes">
            <button className="botao" onClick={() => { mudar(cancelar, 'CANCELADO'); setCancelar(null) }}>Cancelar pedido</button>
            <button className="botao secundario" onClick={() => setCancelar(null)}>Manter pedido</button>
          </div>
        </Janela>
      )}
    </section>
  )
}
