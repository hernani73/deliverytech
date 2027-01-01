import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { api } from '../../api'
import { Espera, Janela } from '../../componentes'
import { semAcento, taxa, useBusca, useTitulo } from '../../util'
import FormRestaurante from './FormRestaurante'

export default function AdminRestaurantes() {
  useTitulo('Restaurantes')
  const { dados, erro, recarregar } = useBusca(api.restaurantes, 'restaurantes')
  const [texto, setTexto] = useState('')
  const [novo, setNovo] = useState(false)
  const navegar = useNavigate()
  const visiveis = dados?.filter((r) => semAcento(`${r.nome} ${r.categoria}`).includes(semAcento(texto.trim()))) ?? []

  return (
    <>
      <div className="cabeca">
        <h1>Restaurantes</h1>
        <button className="botao" onClick={() => setNovo(true)}>Cadastrar restaurante</button>
      </div>
      {!dados ? <Espera erro={erro} recarregar={recarregar} /> : dados.length === 0 ? (
        <div className="vazio"><p>Cadastre o primeiro restaurante para montar o cardápio dele.</p></div>
      ) : (
        <>
          <div className="filtros">
            <input type="search" aria-label="Buscar restaurante" placeholder="Buscar por nome ou tipo de comida"
              value={texto} onChange={(e) => setTexto(e.target.value)} />
          </div>
          {visiveis.length === 0 ? <div className="vazio"><p>Nenhum restaurante combina com essa busca.</p></div> : (
            <ul className="letreiro">
              {visiveis.map((r) => (
                <li key={r.id}>
                  <Link to={`/admin/restaurantes/${r.id}`}>
                    <span className="letreiro-nome">{r.nome}</span>
                    <span className="letreiro-tipo">{r.categoria}{!r.ativo && ', inativo'}</span>
                    <span className="letreiro-tempo">{r.tempoEntregaMinutos} min</span>
                    <span className="letreiro-taxa">{r.taxaEntrega === 0 ? 'Entrega grátis' : `Entrega ${taxa(r.taxaEntrega)}`}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      {novo && (
        <Janela titulo="Cadastrar restaurante" aoFechar={() => setNovo(false)}>
          <FormRestaurante acao="Cadastrar restaurante" aoCancelar={() => setNovo(false)}
            salvar={async (d) => { const r = await api.cadastrarRestaurante(d); navegar(`/admin/restaurantes/${r.id}`) }} />
        </Janela>
      )}
    </>
  )
}
