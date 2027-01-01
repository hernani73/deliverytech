import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import type { Produto, Restaurante } from './tipos'
import { gravar, ler } from './util'

export interface ItemComanda {
  produtoId: number
  nome: string
  preco: number
  quantidade: number
}

export interface Comanda {
  restaurante: Pick<Restaurante, 'id' | 'nome' | 'taxaEntrega' | 'tempoEntregaMinutos'>
  itens: ItemComanda[]
}

interface Contexto {
  comanda: Comanda | null
  /** Anota um item. Se a comanda for de outro restaurante, começa uma nova. */
  adicionar(restaurante: Restaurante, produto: Produto): void
  mudarQuantidade(produtoId: number, quantidade: number): void
  substituir(comanda: Comanda | null): void
}

const ContextoComanda = createContext<Contexto | null>(null)

export function ProvedorComanda({ email, children }: { email: string; children: ReactNode }) {
  const chave = `deliverytech.comanda.${email}`
  const [comanda, setComanda] = useState<Comanda | null>(() => ler<Comanda>(chave))

  const valor = useMemo<Contexto>(() => {
    const substituir = (nova: Comanda | null) => {
      const final = nova?.itens.length ? nova : null
      gravar(chave, final)
      setComanda(final)
    }
    return {
      comanda,
      substituir,
      adicionar(r, p) {
        const itens = comanda?.restaurante.id === r.id ? comanda.itens : []
        const existe = itens.some((i) => i.produtoId === p.id)
        substituir({
          restaurante: {
            id: r.id, nome: r.nome, taxaEntrega: r.taxaEntrega, tempoEntregaMinutos: r.tempoEntregaMinutos,
          },
          itens: existe
            ? itens.map((i) => (i.produtoId === p.id ? { ...i, quantidade: i.quantidade + 1 } : i))
            : [...itens, { produtoId: p.id, nome: p.nome, preco: p.preco, quantidade: 1 }],
        })
      },
      mudarQuantidade(id, quantidade) {
        if (!comanda) return
        substituir({
          ...comanda,
          itens: comanda.itens
            .map((i) => (i.produtoId === id ? { ...i, quantidade } : i))
            .filter((i) => i.quantidade > 0),
        })
      },
    }
  }, [comanda, chave])

  return <ContextoComanda.Provider value={valor}>{children}</ContextoComanda.Provider>
}

export function useComanda() {
  const c = useContext(ContextoComanda)
  if (!c) throw new Error('useComanda fora do ProvedorComanda')
  return c
}

/** Compara a comanda com o cardápio atual: tira o que saiu e corrige preços. */
export function conferir(comanda: Comanda, produtos: Produto[], restaurante: Restaurante) {
  const avisos: string[] = []
  const itens = comanda.itens.flatMap((item) => {
    const p = produtos.find((x) => x.id === item.produtoId)
    if (!p?.disponivel || p.nome !== item.nome) {
      avisos.push(`${item.nome} não está mais disponível e saiu da comanda.`)
      return []
    }
    if (p.preco !== item.preco) avisos.push(`O preço de ${item.nome} mudou.`)
    return [{ ...item, preco: p.preco }]
  })
  if (restaurante.taxaEntrega !== comanda.restaurante.taxaEntrega) {
    avisos.push('A taxa de entrega mudou.')
  }
  const { id, nome, taxaEntrega, tempoEntregaMinutos } = restaurante
  return { avisos, comanda: { restaurante: { id, nome, taxaEntrega, tempoEntregaMinutos }, itens } }
}
