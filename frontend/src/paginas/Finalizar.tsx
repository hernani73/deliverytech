import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { api, ErroApi } from '../api'
import { conferir, useComanda } from '../comanda'
import { Alerta, Campo, ComandaAberta } from '../componentes'
import { useSessao } from '../sessao'
import type { Endereco } from '../tipos'
import { gravar, ler, mensagem, useTitulo } from '../util'

const UFS = 'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ')
const VAZIO: Endereco = { cep: '', rua: '', numero: '', bairro: '', cidade: '', estado: '' }

const formatarCep = (t: string) => {
  const n = t.replace(/\D/g, '').slice(0, 8)
  return n.length > 5 ? `${n.slice(0, 5)}-${n.slice(5)}` : n
}

export default function Finalizar() {
  useTitulo('Finalizar pedido')
  const { sessao, completarCadastro } = useSessao()
  const { comanda, substituir } = useComanda()
  const navegar = useNavigate()
  const chave = `deliverytech.endereco.${sessao!.email}`
  const [endereco, setEndereco] = useState<Endereco>(() => ler<Endereco>(chave) ?? VAZIO)
  const [nome, setNome] = useState('')
  const [erros, setErros] = useState<Record<string, string>>({})
  const [avisos, setAvisos] = useState<string[]>([])
  const [enviando, setEnviando] = useState(false)

  if (!comanda) {
    return (
      <div className="vazio">
        <h1>Sua comanda está vazia</h1>
        {avisos.map((a) => <p key={a}>{a}</p>)}
        <p>Escolha um restaurante e adicione o que quiser pedir.</p>
        <Link className="botao" to="/">Ver restaurantes</Link>
      </div>
    )
  }

  const mudar = (k: keyof Endereco, valor: string) => {
    setEndereco({ ...endereco, [k]: valor })
    setErros({ ...erros, [k]: '' })
  }
  const campo = (k: keyof Endereco) => ({
    value: endereco[k],
    erro: erros[k],
    onChange: (e: { target: { value: string } }) =>
      mudar(k, k === 'cep' ? formatarCep(e.target.value) : e.target.value),
  })

  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (!comanda) return
    const limpo = Object.fromEntries(Object.entries(endereco).map(([k, v]) => [k, v.trim()])) as unknown as Endereco
    const novos: Record<string, string> = {}
    if (!/^\d{5}-\d{3}$/.test(limpo.cep)) novos.cep = 'Informe os 8 números do CEP.'
    if (!limpo.rua) novos.rua = 'Informe a rua.'
    if (!limpo.numero) novos.numero = 'Informe o número ou S/N.'
    if (!limpo.bairro) novos.bairro = 'Informe o bairro.'
    if (!limpo.cidade) novos.cidade = 'Informe a cidade.'
    if (!limpo.estado) novos.estado = 'Escolha o estado.'
    if (!sessao!.cliente && nome.trim().length < 2) novos.nome = 'Informe seu nome com pelo menos 2 letras.'
    setErros(novos)
    setAvisos([])
    if (Object.keys(novos).length) return

    setEnviando(true)
    try {
      // A API cobra o preço atual, então conferimos antes de enviar para mostrar o que mudou.
      const id = comanda.restaurante.id
      const [restaurante, produtos] = await Promise.all([api.restaurante(id), api.produtos(id)])
      if (!restaurante.ativo) throw new Error(`${restaurante.nome} não está atendendo agora.`)
      const conferida = conferir(comanda, produtos, restaurante)
      if (conferida.avisos.length) {
        substituir(conferida.comanda)
        setAvisos(conferida.avisos)
        return
      }
      const clienteId = sessao!.cliente?.id ?? (await completarCadastro(nome.trim()))
      const pedido = await api.criarPedido({
        clienteId,
        restauranteId: id,
        enderecoEntrega: limpo,
        itens: comanda.itens.map(({ produtoId, quantidade }) => ({ produtoId, quantidade })),
      })
      gravar(chave, limpo)
      navegar('/pedidos', { replace: true, state: { novo: pedido.id } })
      substituir(null)
    } catch (x) {
      if (x instanceof ErroApi && x.status === 0) {
        setAvisos(['A conexão caiu. Se isso aconteceu durante o envio, o pedido pode ter sido registrado: confira a página Pedidos antes de enviar de novo.'])
      } else setAvisos([mensagem(x)])
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="com-comanda finalizar">
      <form onSubmit={enviar} noValidate>
        <Link to={`/restaurantes/${comanda.restaurante.id}`} className="voltar">Voltar ao cardápio</Link>
        <h1>Para onde vai?</h1>
        <div className="grade-endereco">
          {!sessao!.cliente && (
            <Campo className="inteira" rotulo="Seu nome" autoComplete="name" maxLength={100} value={nome}
              erro={erros.nome} onChange={(e) => { setNome(e.target.value); setErros({ ...erros, nome: '' }) }} />
          )}
          <Campo className="inteira curta" rotulo="CEP" inputMode="numeric" autoComplete="postal-code" {...campo('cep')} />
          <Campo className="rua" rotulo="Rua" autoComplete="address-line1" maxLength={255} {...campo('rua')} />
          <Campo className="numero" rotulo="Número" maxLength={20} {...campo('numero')} />
          <Campo className="inteira" rotulo="Bairro" autoComplete="address-level3" maxLength={255} {...campo('bairro')} />
          <Campo className="rua" rotulo="Cidade" autoComplete="address-level2" maxLength={255} {...campo('cidade')} />
          <div className="campo numero">
            <label htmlFor="uf">Estado</label>
            <select id="uf" autoComplete="address-level1" aria-invalid={!!erros.estado} value={endereco.estado}
              aria-describedby={erros.estado ? 'uf-nota' : undefined}
              onChange={(e) => mudar('estado', e.target.value)}>
              <option value="">UF</option>
              {UFS.map((u) => <option key={u}>{u}</option>)}
            </select>
            {erros.estado && <p id="uf-nota" className="campo-erro">{erros.estado}</p>}
          </div>
        </div>
        {avisos.length > 0 && <Alerta>{avisos.map((a) => <p key={a}>{a}</p>)}</Alerta>}
        <button className="botao grande" disabled={enviando}>{enviando ? 'Enviando pedido…' : 'Enviar pedido'}</button>
      </form>
      <aside className="lateral"><ComandaAberta comanda={comanda} /></aside>
    </div>
  )
}
