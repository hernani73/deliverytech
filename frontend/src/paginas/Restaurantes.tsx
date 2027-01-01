import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { api } from '../api'
import { Espera } from '../componentes'
import { semAcento, taxa, useBusca, useTitulo } from '../util'

export default function Restaurantes() {
  useTitulo('Restaurantes')
  const { dados, erro, recarregar } = useBusca(api.restaurantes, 'restaurantes')
  const [texto, setTexto] = useState('')
  const [categoria, setCategoria] = useState('')

  const ativos = useMemo(() => dados?.filter((r) => r.ativo) ?? [], [dados])
  const categorias = useMemo(
    () => [...new Set(ativos.map((r) => r.categoria))].sort((a, b) => a.localeCompare(b, 'pt-BR')),
    [ativos],
  )
  const busca = semAcento(texto.trim())
  const visiveis = ativos.filter(
    (r) => (!categoria || r.categoria === categoria) && semAcento(`${r.nome} ${r.categoria}`).includes(busca),
  )

  return (
    <>
      <h1>Onde você quer pedir?</h1>
      {!dados ? <Espera erro={erro} recarregar={recarregar} /> : ativos.length === 0 ? (
        <div className="vazio"><p>Nenhum restaurante está atendendo por aqui ainda. Volte mais tarde.</p></div>
      ) : (
        <>
          <div className="filtros">
            <input type="search" aria-label="Buscar restaurante" placeholder="Buscar por nome ou tipo de comida"
              value={texto} onChange={(e) => setTexto(e.target.value)} />
            <select aria-label="Tipo de comida" value={categoria} onChange={(e) => setCategoria(e.target.value)}>
              <option value="">Todos os tipos</option>
              {categorias.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          {visiveis.length === 0 ? (
            <div className="vazio">
              <p>Nenhum restaurante combina com essa busca.</p>
              <button className="botao secundario" onClick={() => { setTexto(''); setCategoria('') }}>Limpar busca</button>
            </div>
          ) : (
            <ul className="letreiro">
              {visiveis.map((r) => (
                <li key={r.id}>
                  <Link to={`/restaurantes/${r.id}`}>
                    <span className="letreiro-nome">{r.nome}</span>
                    <span className="letreiro-tipo">{r.categoria}</span>
                    <span className="letreiro-tempo">{r.tempoEntregaMinutos} min</span>
                    <span className="letreiro-taxa">{r.taxaEntrega === 0 ? 'Entrega grátis' : `Entrega ${taxa(r.taxaEntrega)}`}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </>
  )
}
