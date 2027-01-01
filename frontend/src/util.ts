import { useCallback, useEffect, useRef, useState } from 'react'

const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
export const reais = (valor: number) => moeda.format(valor)
export const taxa = (valor: number) => (valor === 0 ? 'Grátis' : reais(valor))

/** Soma em centavos para não acumular erro de ponto flutuante. */
export const somar = (itens: { preco: number; quantidade: number }[]) =>
  itens.reduce((t, i) => t + Math.round(i.preco * 100) * i.quantidade, 0) / 100

/** Lê "12,50", "1.250,00" ou "12.50". Devolve null se não for um valor válido. */
export function lerValor(texto: string): number | null {
  const t = texto.replace(/R\$|\s/g, '')
  if (/^(\d+|\d{1,3}(\.\d{3})+)(,\d{1,2})?$/.test(t)) {
    return Number(t.replaceAll('.', '').replace(',', '.'))
  }
  return /^\d+\.\d{1,2}$/.test(t) ? Number(t) : null
}

export const escreverValor = (valor: number) => valor.toFixed(2).replace('.', ',')

export const semAcento = (t: string) =>
  t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

export const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`

export function ler<T>(chave: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(chave) ?? 'null') as T | null
  } catch {
    return null
  }
}

export function gravar(chave: string, valor: unknown) {
  try {
    if (valor === null) localStorage.removeItem(chave)
    else localStorage.setItem(chave, JSON.stringify(valor))
  } catch {
    // Armazenamento cheio ou bloqueado: segue só em memória.
  }
}

export const mensagem = (e: unknown) =>
  e instanceof Error ? e.message : 'Algo deu errado. Tente de novo.'

/** Busca dados ao abrir a tela e quando a chave muda; ignora respostas atrasadas. */
export function useBusca<T>(buscar: () => Promise<T>, chave: string) {
  const [dados, setDados] = useState<T | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [tentativa, setTentativa] = useState(0)
  const atual = useRef(buscar)
  atual.current = buscar

  useEffect(() => {
    let valido = true
    setDados(null)
    setErro(null)
    atual.current().then(
      (d) => valido && setDados(d),
      (e) => valido && setErro(mensagem(e)),
    )
    return () => { valido = false }
  }, [chave, tentativa])

  const recarregar = useCallback(() => setTentativa((t) => t + 1), [])
  return { dados, erro, setDados, recarregar }
}

export function useTitulo(titulo: string) {
  useEffect(() => { document.title = `${titulo} | DeliveryTech` }, [titulo])
}
