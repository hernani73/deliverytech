import { useEffect } from 'react'
import { Link, Navigate, NavLink, Outlet, Route, Routes, useLocation } from 'react-router'
import { ProvedorComanda, useComanda } from './comanda'
import Cardapio from './paginas/Cardapio'
import Confirmar from './paginas/Confirmar'
import CriarConta from './paginas/CriarConta'
import Entrar from './paginas/Entrar'
import Finalizar from './paginas/Finalizar'
import Pedidos from './paginas/Pedidos'
import Restaurantes from './paginas/Restaurantes'
import AdminCardapio from './paginas/admin/AdminCardapio'
import AdminClientes from './paginas/admin/AdminClientes'
import AdminRestaurantes from './paginas/admin/AdminRestaurantes'
import { useSessao } from './sessao'
import { plural } from './util'

export default function App() {
  const { sessao } = useSessao()
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])

  if (!sessao) {
    return (
      <Routes>
        <Route path="/entrar" element={<Entrar />} />
        <Route path="/criar-conta" element={<CriarConta />} />
        <Route path="/confirmar" element={<Confirmar />} />
        <Route path="*" element={<Navigate to="/entrar" replace />} />
      </Routes>
    )
  }

  if (sessao.papel === 'CLIENTE') {
    return (
      <ProvedorComanda key={sessao.email} email={sessao.email}>
        <Routes>
          <Route element={<Moldura links={<LinksCliente />} />}>
            <Route index element={<Restaurantes />} />
            <Route path="/restaurantes/:id" element={<Cardapio />} />
            <Route path="/finalizar" element={<Finalizar />} />
            <Route path="/pedidos" element={<Pedidos />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </ProvedorComanda>
    )
  }

  if (sessao.papel === 'ADMIN') {
    return (
      <Routes>
        <Route element={<Moldura links={<LinksAdmin />} />}>
          <Route path="/admin/restaurantes" element={<AdminRestaurantes />} />
          <Route path="/admin/restaurantes/:id" element={<AdminCardapio />} />
          <Route path="/admin/clientes" element={<AdminClientes />} />
          <Route path="*" element={<Navigate to="/admin/restaurantes" replace />} />
        </Route>
      </Routes>
    )
  }

  return (
    <Routes>
      <Route element={<Moldura />}>
        <Route path="*" element={
          <div className="vazio">
            <h1>Seu perfil ainda não tem telas</h1>
            <p>Por enquanto, o DeliveryTech atende clientes e administradores. Saia e entre com outra conta.</p>
          </div>
        } />
      </Route>
    </Routes>
  )
}

function Moldura({ links }: { links?: React.ReactNode }) {
  const { sessao, sair } = useSessao()
  return (
    <>
      <a className="pular" href="#conteudo">Ir para o conteúdo</a>
      <header className="topo">
        <div className="topo-dentro">
          <Link to="/" className="marca">DeliveryTech</Link>
          <nav aria-label="Principal">{links}</nav>
          <button className="sair" onClick={sair} title={sessao?.email}>Sair</button>
        </div>
      </header>
      <main id="conteudo" tabIndex={-1}><Outlet /></main>
    </>
  )
}

function LinksCliente() {
  const { comanda } = useComanda()
  const total = comanda?.itens.reduce((t, i) => t + i.quantidade, 0) ?? 0
  return (
    <>
      <NavLink to="/" end>Restaurantes</NavLink>
      <NavLink to="/pedidos">Pedidos</NavLink>
      {total > 0 && (
        <NavLink to="/finalizar" aria-label={`Comanda, ${plural(total, 'item', 'itens')}`}>
          Comanda <span className="contador">{total}</span>
        </NavLink>
      )}
    </>
  )
}

function LinksAdmin() {
  return (
    <>
      <NavLink to="/admin/restaurantes">Restaurantes</NavLink>
      <NavLink to="/admin/clientes">Clientes</NavLink>
    </>
  )
}
