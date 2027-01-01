import type {
  Cliente, DadosProduto, DadosRestaurante, NovoPedido, Pagina, Pedido, Produto, Restaurante, StatusPedido,
} from './tipos'

export class ErroApi extends Error {
  constructor(
    mensagem: string,
    readonly status: number,
    /** Mensagens por campo, quando a API recusa a validação. */
    readonly campos: Record<string, string> = {},
  ) {
    super(mensagem)
  }
}

let token: string | null = null
let aoPerderAcesso: () => void = () => {}

export function definirToken(novo: string | null) {
  token = novo
}

export function quandoPerderAcesso(acao: () => void) {
  aoPerderAcesso = acao
}

async function chamar<T>(metodo: string, caminho: string, corpo?: unknown): Promise<T> {
  const tokenUsado = token
  let resposta: Response
  try {
    resposta = await fetch(`/api${caminho}`, {
      method: metodo,
      headers: {
        ...(corpo !== undefined && { 'Content-Type': 'application/json' }),
        ...(tokenUsado && { Authorization: `Bearer ${tokenUsado}` }),
      },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    })
  } catch {
    throw new ErroApi('Sem conexão com o servidor. Verifique sua internet e tente de novo.', 0)
  }

  const texto = await resposta.text()
  let dados: any = null
  try {
    dados = texto ? JSON.parse(texto) : null
  } catch {
    // Corpo que não é JSON: a mensagem padrão abaixo resolve.
  }

  if (resposta.ok) return dados as T

  // 401: o token venceu ou deixou de valer. 403 é falta de permissão e mantém a sessão.
  if (tokenUsado && resposta.status === 401) {
    if (tokenUsado === token) aoPerderAcesso()
    throw new ErroApi('Seu acesso expirou. Entre de novo.', resposta.status)
  }
  // O proxy responde 502/504 quando a API está fora do ar.
  const padrao = dados
    ? 'O servidor não conseguiu concluir a operação. Tente de novo em instantes.'
    : 'O servidor não respondeu. Confira se a API está no ar e tente de novo.'
  throw new ErroApi(dados?.message ?? padrao, resposta.status, dados?.details ?? {})
}

async function todasAsPaginas<T>(caminho: string): Promise<T[]> {
  const itens: T[] = []
  for (let pagina = 0; ; pagina++) {
    const r = await chamar<Pagina<T>>('GET', `${caminho}?page=${pagina}&size=200&sort=nome&sort=id`)
    itens.push(...r.content)
    if (pagina + 1 >= r.totalPages) return itens
  }
}

export const api = {
  entrar: (email: string, senha: string) =>
    chamar<{ token: string }>('POST', '/auth/login', { email, senha }),
  // Sem "role": a API cria a conta como CLIENTE.
  criarConta: (nome: string, email: string, senha: string) =>
    chamar<{ token?: string }>('POST', '/auth/register', { nome, email, senha }),
  confirmarEmail: (token: string, senha: string) =>
    chamar<{ token: string }>('POST', '/auth/confirmar', { token, senha }),
  reenviarConfirmacao: (email: string) =>
    chamar<void>('POST', '/auth/reenviar-confirmacao', { email }),

  clientes: () => todasAsPaginas<Cliente>('/clientes'),
  meuCadastro: () => chamar<Cliente>('GET', '/clientes/eu'),
  cadastrarCliente: (nome: string, email: string) =>
    chamar<Cliente>('POST', '/clientes', { nome, email }),
  atualizarCliente: (id: number, nome: string, email: string) =>
    chamar<Cliente>('PUT', `/clientes/${id}`, { nome, email }),
  alternarCliente: (id: number) => chamar<void>('PATCH', `/clientes/${id}/status`),

  restaurantes: () => todasAsPaginas<Restaurante>('/restaurantes'),
  restaurante: (id: number) => chamar<Restaurante>('GET', `/restaurantes/${id}`),
  cadastrarRestaurante: (dados: DadosRestaurante) =>
    chamar<Restaurante>('POST', '/restaurantes', dados),
  atualizarRestaurante: (id: number, dados: DadosRestaurante) =>
    chamar<Restaurante>('PUT', `/restaurantes/${id}`, dados),

  produtos: (restauranteId: number) =>
    chamar<Produto[]>('GET', `/produtos/restaurante/${restauranteId}`),
  cadastrarProduto: (restauranteId: number, dados: DadosProduto) =>
    chamar<Produto>('POST', '/produtos', { ...dados, restauranteId }),
  atualizarProduto: (id: number, restauranteId: number, dados: DadosProduto) =>
    chamar<Produto>('PUT', `/produtos/${id}`, { ...dados, restauranteId }),
  definirDisponibilidade: (id: number, disponivel: boolean) =>
    chamar<void>('PATCH', `/produtos/${id}/disponibilidade?disponivel=${disponivel}`),

  pedidos: () => chamar<Pedido[]>('GET', '/pedidos'),
  pedidosDoRestaurante: (id: number) => chamar<Pedido[]>('GET', `/pedidos/restaurante/${id}`),
  mudarStatus: (id: number, status: StatusPedido) =>
    chamar<Pedido>('PATCH', `/pedidos/${id}/status?status=${status}`),
  criarPedido: (pedido: NovoPedido) => chamar<Pedido>('POST', '/pedidos', pedido),
}
