import { useEffect, useId, useRef, type InputHTMLAttributes, type ReactNode } from 'react'
import { Link } from 'react-router'
import { useComanda, type Comanda } from './comanda'
import type { Pedido, StatusPedido } from './tipos'
import { reais, somar, taxa } from './util'

interface CampoProps extends InputHTMLAttributes<HTMLInputElement> {
  rotulo: string
  erro?: string
  dica?: string
}

export function Campo({ rotulo, erro, dica, className = '', ...resto }: CampoProps) {
  const id = useId()
  return (
    <div className={`campo ${className}`}>
      <label htmlFor={id}>{rotulo}</label>
      <input id={id} aria-invalid={!!erro} aria-describedby={erro || dica ? `${id}-nota` : undefined} {...resto} />
      {(erro || dica) && <p id={`${id}-nota`} className={erro ? 'campo-erro' : 'campo-dica'}>{erro ?? dica}</p>}
    </div>
  )
}

export function Alerta({ children }: { children: ReactNode }) {
  return <div className="alerta" role="alert">{children}</div>
}

/** Mostra carregamento ou falha enquanto não há dados. */
export function Espera({ erro, recarregar }: { erro: string | null; recarregar(): void }) {
  if (!erro) return <p className="espera" role="status">Carregando…</p>
  return (
    <div className="vazio" role="alert">
      <p>{erro}</p>
      <button className="botao secundario" onClick={recarregar}>Tentar de novo</button>
    </div>
  )
}

export function Janela({ titulo, aoFechar, children }: { titulo: string; aoFechar(): void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => { ref.current?.showModal() }, [])
  return (
    <dialog ref={ref} className="janela" aria-labelledby={id} onCancel={(e) => { e.preventDefault(); aoFechar() }}>
      <h2 id={id}>{titulo}</h2>
      {children}
    </dialog>
  )
}

export function Totais({ itens, taxaEntrega }: { itens: number; taxaEntrega: number }) {
  return (
    <dl className="totais">
      <div><dt>Itens</dt><dd>{reais(itens)}</dd></div>
      <div><dt>Entrega</dt><dd>{taxa(taxaEntrega)}</dd></div>
      <div className="total"><dt>Total</dt><dd>{reais((Math.round(itens * 100) + Math.round(taxaEntrega * 100)) / 100)}</dd></div>
    </dl>
  )
}

export const STATUS: Record<StatusPedido, string> = {
  CRIADO: 'Enviado ao restaurante',
  CONFIRMADO: 'Confirmado',
  EM_PREPARACAO: 'Em preparação',
  ENVIADO: 'Saiu para entrega',
  ENTREGUE: 'Entregue',
  CANCELADO: 'Cancelado',
}

const data = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long', timeStyle: 'short' })

/** A via rosa, de um pedido já enviado. */
export function ViaPedido({ pedido: p, pessoa, novo, children }: {
  pedido: Pedido; pessoa: string; novo?: boolean; children?: ReactNode
}) {
  return (
    <li className={`papel via ${novo ? 'via-nova' : ''}`}>
      <h2>Pedido {p.id}</h2>
      <p className="papel-restaurante">{pessoa}</p>
      <p className="via-status">{STATUS[p.status]}</p>
      {p.dataPedido && <p>{data.format(new Date(p.dataPedido))}</p>}
      <ul className="papel-itens">
        {p.itens.map((i) => (
          <li key={i.produtoId}>
            <span className="papel-nome">{i.quantidade} × {i.nomeProduto}</span>
            <span className="papel-valor">{reais(somar([{ preco: i.precoUnitario, quantidade: i.quantidade }]))}</span>
          </li>
        ))}
      </ul>
      <Totais itens={somar(p.itens.map((i) => ({ preco: i.precoUnitario, quantidade: i.quantidade })))}
        taxaEntrega={p.taxaEntrega ?? 0} />
      <p className="via-endereco">
        {p.enderecoEntrega.rua}, {p.enderecoEntrega.numero}, {p.enderecoEntrega.bairro}.{' '}
        {p.enderecoEntrega.cidade}/{p.enderecoEntrega.estado}, CEP {p.enderecoEntrega.cep}
      </p>
      {children}
    </li>
  )
}

/** A comanda amarela, ainda aberta para mudanças. */
export function ComandaAberta({ comanda, finalizar }: { comanda: Comanda; finalizar?: boolean }) {
  const { mudarQuantidade } = useComanda()
  return (
    <section className="papel" aria-label="Sua comanda">
      <h2>Sua comanda</h2>
      <p className="papel-restaurante">{comanda.restaurante.nome}</p>
      <ul className="papel-itens">
        {comanda.itens.map((i) => (
          <li key={i.produtoId}>
            <span className="papel-nome">{i.nome}</span>
            <span className="papel-valor">{reais(somar([i]))}</span>
            <span className="quantidade">
              <button type="button" aria-label={i.quantidade === 1 ? `Remover ${i.nome}` : `Diminuir ${i.nome}`}
                onClick={() => mudarQuantidade(i.produtoId, i.quantidade - 1)}>−</button>
              <output aria-label={`Quantidade de ${i.nome}`}>{i.quantidade}</output>
              <button type="button" aria-label={`Aumentar ${i.nome}`}
                onClick={() => mudarQuantidade(i.produtoId, i.quantidade + 1)}>+</button>
            </span>
          </li>
        ))}
      </ul>
      <Totais itens={somar(comanda.itens)} taxaEntrega={comanda.restaurante.taxaEntrega} />
      {finalizar && <Link className="botao largo" to="/finalizar">Informar endereço</Link>}
    </section>
  )
}
