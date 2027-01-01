export type Papel = 'CLIENTE' | 'RESTAURANTE' | 'ADMIN' | 'ENTREGADOR'

export type StatusPedido =
  | 'CRIADO' | 'CONFIRMADO' | 'EM_PREPARACAO' | 'ENVIADO' | 'ENTREGUE' | 'CANCELADO'

export interface Cliente {
  id: number
  nome: string
  email: string
  ativo: boolean
}

export interface DadosRestaurante {
  nome: string
  categoria: string
  telefone: string
  taxaEntrega: number
  tempoEntregaMinutos: number
}

export interface Restaurante extends DadosRestaurante {
  id: number
  ativo: boolean
}

export interface DadosProduto {
  nome: string
  categoria: string
  descricao: string
  preco: number
}

export interface Produto extends DadosProduto {
  id: number
  disponivel: boolean
}

export interface Endereco {
  rua: string
  numero: string
  bairro: string
  cidade: string
  estado: string
  cep: string
}

export interface NovoPedido {
  clienteId: number
  restauranteId: number
  enderecoEntrega: Endereco
  itens: { produtoId: number; quantidade: number }[]
}

export interface Pedido {
  id: number
  clienteId: number
  clienteNome: string
  restauranteId: number
  restauranteNome: string
  enderecoEntrega: Endereco
  taxaEntrega: number | null
  /** Inclui a taxa de entrega. */
  total: number
  status: StatusPedido
  dataPedido: string | null
  itens: { produtoId: number; nomeProduto: string; quantidade: number; precoUnitario: number }[]
}

export interface Pagina<T> {
  content: T[]
  totalPages: number
}
