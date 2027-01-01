import { useState } from 'react'
import { api } from '../api'
import { mensagem } from '../util'

export default function Reenviar({ email }: { email: string }) {
  const [aviso, setAviso] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function reenviar() {
    setEnviando(true)
    try {
      await api.reenviarConfirmacao(email)
      setAviso('Link reenviado. Confira também a caixa de spam.')
    } catch (e) {
      setAviso(mensagem(e))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <>
      <button type="button" className="botao secundario largo" disabled={enviando} onClick={reenviar}>Reenviar link</button>
      <p role="status">{aviso}</p>
    </>
  )
}
