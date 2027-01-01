import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, definirToken, ErroApi, quandoPerderAcesso } from './api'
import type { Cliente, Papel } from './tipos'
import { gravar, ler } from './util'

export interface Sessao {
  token: string
  email: string
  papel: Papel
  expiraEm: number
  /** Cadastro em /api/clientes, separado do usuário de login. Necessário para pedir. */
  cliente: Pick<Cliente, 'id' | 'nome'> | null
}

interface Contexto {
  sessao: Sessao | null
  aviso: string | null
  entrar(email: string, senha: string): Promise<void>
  /** Devolve true quando falta confirmar o e-mail. */
  criarConta(nome: string, email: string, senha: string): Promise<boolean>
  confirmarEmail(codigo: string, senha: string): Promise<void>
  completarCadastro(nome: string): Promise<number>
  sair(): void
}

const CHAVE = 'deliverytech.sessao'
const ContextoSessao = createContext<Contexto | null>(null)

function lerToken(token: string) {
  const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
  const dados = JSON.parse(new TextDecoder().decode(bytes))
  const base: Omit<Sessao, 'cliente'> = {
    token, email: dados.sub, papel: dados.role, expiraEm: dados.exp * 1000,
  }
  return { base, nome: String(dados.nome ?? '') }
}

function sessaoSalva(): Sessao | null {
  const s = ler<Sessao>(CHAVE)
  const valida = s && s.expiraEm > Date.now() ? s : null
  definirToken(valida?.token ?? null)
  return valida
}

async function obterCliente(nome: string, email: string) {
  let cliente: Cliente
  try {
    cliente = await api.meuCadastro()
  } catch (e) {
    if (!(e instanceof ErroApi && e.status === 404)) throw e
    cliente = await api.cadastrarCliente(nome, email)
  }
  return { id: cliente.id, nome: cliente.nome }
}

export function ProvedorSessao({ children }: { children: ReactNode }) {
  const [sessao, setSessao] = useState<Sessao | null>(sessaoSalva)
  const [aviso, setAviso] = useState<string | null>(null)

  const definir = useCallback((nova: Sessao | null) => {
    definirToken(nova?.token ?? null)
    gravar(CHAVE, nova)
    setSessao(nova)
  }, [])

  useEffect(() => {
    quandoPerderAcesso(() => {
      definir(null)
      setAviso('Seu acesso expirou. Entre de novo para continuar.')
    })
  }, [definir])

  const valor = useMemo<Contexto>(() => {
    async function iniciar(token: string) {
      const { base, nome } = lerToken(token)
      definirToken(token)
      let cliente: Sessao['cliente'] = null
      if (base.papel === 'CLIENTE') {
        // Se falhar, o nome é pedido ao finalizar o pedido.
        cliente = await obterCliente(nome, base.email).catch(() => null)
      }
      setAviso(null)
      definir({ ...base, cliente })
    }
    return {
      sessao,
      aviso,
      entrar: async (email, senha) => iniciar((await api.entrar(email, senha)).token),
      criarConta: async (nome, email, senha) => {
        const { token } = await api.criarConta(nome, email, senha)
        if (token) await iniciar(token)
        return !token
      },
      confirmarEmail: async (codigo, senha) => iniciar((await api.confirmarEmail(codigo, senha)).token),
      completarCadastro: async (nome) => {
        if (!sessao) throw new Error('Entre na sua conta para continuar.')
        const cliente = await obterCliente(nome, sessao.email)
        definir({ ...sessao, cliente })
        return cliente.id
      },
      sair: () => { setAviso(null); definir(null) },
    }
  }, [sessao, aviso, definir])

  return <ContextoSessao.Provider value={valor}>{children}</ContextoSessao.Provider>
}

export function useSessao() {
  const c = useContext(ContextoSessao)
  if (!c) throw new Error('useSessao fora do ProvedorSessao')
  return c
}
