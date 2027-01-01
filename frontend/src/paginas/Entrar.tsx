import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { Alerta, Campo } from '../componentes'
import Reenviar from './Reenviar'
import { useSessao } from '../sessao'
import { mensagem, useTitulo } from '../util'
import { ErroApi } from '../api'

export default function Entrar() {
  useTitulo('Entrar')
  const { entrar, aviso } = useSessao()
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [pendente, setPendente] = useState<string | null>(null)

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setEnviando(true)
    setErro(null)
    setPendente(null)
    const email = String(f.get('email')).trim()
    try {
      await entrar(email, String(f.get('senha')))
    } catch (x) {
      setErro(x instanceof ErroApi && x.status === 401 ? 'E-mail ou senha incorretos.' : mensagem(x))
      // 403 no login: senha certa, falta confirmar o e-mail.
      if (x instanceof ErroApi && x.status === 403) setPendente(email)
      setEnviando(false)
    }
  }

  return (
    <main className="acesso">
      <p className="marca">DeliveryTech</p>
      <form className="papel" onSubmit={enviar}>
        <h1>Entrar</h1>
        {(erro ?? aviso) && <Alerta>{erro ?? aviso}</Alerta>}
        <Campo rotulo="E-mail" name="email" type="email" autoComplete="email" required />
        <Campo rotulo="Senha" name="senha" type="password" autoComplete="current-password" required />
        <button className="botao largo" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
        {pendente && <Reenviar key={pendente} email={pendente} />}
        <p>Ainda não tem conta? <Link to="/criar-conta">Criar conta</Link></p>
      </form>
    </main>
  )
}
