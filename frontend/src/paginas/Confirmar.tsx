import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { Alerta, Campo } from '../componentes'
import { useSessao } from '../sessao'
import { mensagem, useTitulo } from '../util'

export default function Confirmar() {
  useTitulo('Confirmar e-mail')
  const { confirmarEmail } = useSessao()
  const [codigo] = useState(() => window.location.hash.slice(1))
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const senha = String(new FormData(e.currentTarget).get('senha'))
    setEnviando(true)
    setErro(null)
    try {
      await confirmarEmail(codigo, senha)
    } catch (x) {
      setErro(mensagem(x))
      setEnviando(false)
    }
  }

  return (
    <main className="acesso">
      <p className="marca">DeliveryTech</p>
      {codigo ? (
        <form className="papel" onSubmit={enviar}>
          <h1>Confirmar e-mail</h1>
          <p>Digite a senha que você criou para ativar sua conta.</p>
          {erro && <Alerta>{erro}</Alerta>}
          <Campo rotulo="Senha" name="senha" type="password" autoComplete="current-password" required />
          <button className="botao largo" disabled={enviando}>{enviando ? 'Confirmando…' : 'Confirmar e entrar'}</button>
          <p>O link venceu? <Link to="/entrar">Entre com sua senha</Link> para pedir outro.</p>
        </form>
      ) : (
        <div className="papel">
          <h1>Link incompleto</h1>
          <p>Abra de novo o link que enviamos por e-mail, ou <Link to="/entrar">entre com sua senha</Link> para pedir outro.</p>
        </div>
      )}
    </main>
  )
}
