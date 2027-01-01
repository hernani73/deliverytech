import { Link, useLocation } from 'react-router'
import { api } from '../api'
import { Espera, ViaPedido } from '../componentes'
import { useBusca, useTitulo } from '../util'

export default function Pedidos() {
  useTitulo('Pedidos')
  const novo = (useLocation().state as { novo?: number } | null)?.novo
  const { dados, erro, recarregar } = useBusca(api.pedidos, 'pedidos')

  if (dados?.length === 0) {
    return (
      <div className="vazio">
        <h1>Você ainda não fez pedidos</h1>
        <p>Quando fizer, acompanhe o andamento por aqui.</p>
        <Link className="botao" to="/">Ver restaurantes</Link>
      </div>
    )
  }

  return (
    <>
      <div className="cabeca">
        <h1>{novo ? 'Pedido enviado' : 'Seus pedidos'}</h1>
        {dados && <button className="botao secundario" onClick={recarregar}>Atualizar andamento</button>}
      </div>
      {!dados ? <Espera erro={erro} recarregar={recarregar} /> : (
        <ul className="vias">
          {dados.map((p) => <ViaPedido key={p.id} pedido={p} pessoa={p.restauranteNome} novo={p.id === novo} />)}
        </ul>
      )}
    </>
  )
}
