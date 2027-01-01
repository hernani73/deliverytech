import { useState, type FormEvent } from 'react'
import { ErroApi } from '../../api'
import { mensagem } from '../../util'

/** Estado comum dos formulários: valida, envia e distribui os erros pelos campos. */
export function useFormulario<T>(
  validar: (f: (nome: string) => string) => { dados: T; erros: Record<string, string> },
  salvar: (dados: T) => Promise<unknown>,
) {
  const [erros, setErros] = useState<Record<string, string>>({})
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const r = validar((nome) => String(f.get(nome) ?? '').trim())
    setErros(r.erros)
    setErro(null)
    if (Object.keys(r.erros).length) return
    setEnviando(true)
    try {
      await salvar(r.dados)
    } catch (x) {
      const campos = x instanceof ErroApi ? x.campos : {}
      setErros(campos)
      if (!Object.keys(campos).length) setErro(mensagem(x))
      setEnviando(false)
    }
  }
  return { erros, erro, enviando, enviar }
}
