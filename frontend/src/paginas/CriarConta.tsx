import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { ErroApi } from '../api'
import { Alerta, Campo } from '../componentes'
import Reenviar from './Reenviar'
import { useSessao } from '../sessao'
import { mensagem, useTitulo } from '../util'

export default function CriarConta() {
  useTitulo('Criar conta')
  const { criarConta } = useSessao()
  const [erro, setErro] = useState<string | null>(null)
  const [campos, setCampos] = useState<Record<string, string>>({})
  const [enviando, setEnviando] = useState(false)
  const [pendente, setPendente] = useState<string | null>(null)

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const nome = String(f.get('nome')).trim()
    const senha = String(f.get('senha'))
    const novos: Record<string, string> = {}
    if (nome.length < 2) novos.nome = 'Informe seu nome com pelo menos 2 letras.'
    if (senha.length < 6 || !/[!@#$%&*()]/.test(senha)) {
      novos.senha = 'Use pelo menos 6 caracteres e um destes símbolos: ! @ # $ % & * ( )'
    }
    setCampos(novos)
    setErro(null)
    if (Object.keys(novos).length) return
    setEnviando(true)
    try {
      const email = String(f.get('email')).trim()
      if (await criarConta(nome, email, senha)) setPendente(email)
    } catch (x) {
      const detalhes = x instanceof ErroApi ? x.campos : {}
      setCampos(detalhes)
      if (!Object.keys(detalhes).length) setErro(mensagem(x))
      setEnviando(false)
    }
  }

  if (pendente) {
    return (
      <main className="acesso">
        <p className="marca">DeliveryTech</p>
        <div className="papel">
          <h1>Confirme seu e-mail</h1>
          <p>Enviamos um link para <strong>{pendente}</strong>. Abra-o em até 24 horas para ativar sua conta.</p>
          <Reenviar email={pendente} />
          <p><Link to="/entrar">Ir para a tela de entrar</Link></p>
        </div>
      </main>
    )
  }

  return (
    <main className="acesso">
      <p className="marca">DeliveryTech</p>
      <form className="papel" onSubmit={enviar}>
        <h1>Criar conta</h1>
        {erro && <Alerta>{erro}</Alerta>}
        <Campo rotulo="Nome" name="nome" autoComplete="name" maxLength={100} required erro={campos.nome} />
        <Campo rotulo="E-mail" name="email" type="email" autoComplete="email" required erro={campos.email} />
        <Campo rotulo="Senha" name="senha" type="password" autoComplete="new-password" required erro={campos.senha}
          dica="Pelo menos 6 caracteres, com um símbolo como ! @ # ou $" />
        <button className="botao largo" disabled={enviando}>{enviando ? 'Criando conta…' : 'Criar conta'}</button>
        <p>Já tem conta? <Link to="/entrar">Entrar</Link></p>
      </form>
    </main>
  )
}
