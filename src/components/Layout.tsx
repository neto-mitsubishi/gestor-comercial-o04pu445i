import { useEffect, useRef, useState } from 'react'
import { Outlet, useLocation, NavLink, useNavigate, Link } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  Package,
  ArrowLeftRight,
  LogOut,
  Menu,
  ShieldCheck,
  Search,
  Plus,
  X,
  Download,
  UserCog,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { useInstallPrompt } from '@/hooks/use-install-prompt'

interface NavItemConfig {
  title: string
  href: string
  icon: typeof LayoutDashboard
  shortcut?: string
}

const navItems: NavItemConfig[] = [
  { title: 'Painel', href: '/dashboard', icon: LayoutDashboard },
  { title: 'Clientes', href: '/clientes', icon: Users },
  { title: 'Itens', href: '/itens', icon: Package },
  { title: 'Movimentações', href: '/movimentacoes', icon: ArrowLeftRight },
]

export default function Layout() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const menu = user?.isAdmin
    ? [...navItems, { title: 'Administrador', href: '/admin', icon: UserCog }]
    : navItems
  const mainRef = useRef<HTMLElement>(null)
  const lastPath = useRef(pathname)

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const { canInstall, install } = useInstallPrompt()
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  // Route change focus management & scroll reset
  useEffect(() => {
    if (lastPath.current === pathname) return
    lastPath.current = pathname
    window.scrollTo({ top: 0, behavior: 'instant' })
    mainRef.current?.focus({ preventScroll: true })
    setMobileMenuOpen(false)
  }, [pathname])

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  // Get current page title
  const currentTitle = (() => {
    if (pathname.startsWith('/dashboard')) return 'Painel Geral'
    if (pathname.startsWith('/clientes')) return 'Clientes'
    if (pathname.startsWith('/itens')) return 'Itens e Produtos'
    if (pathname.startsWith('/movimentacoes')) return 'Movimentações'
    if (pathname.startsWith('/admin')) return 'Administrador'
    return 'Gestor de Garantias'
  })()

  // Contextual "Novo" button target
  const newAction = (() => {
    if (pathname.startsWith('/clientes')) {
      return { label: 'Novo Cliente', href: '/clientes?novo=true' }
    }
    if (pathname.startsWith('/itens')) {
      return { label: 'Novo Item', href: '/itens?novo=true' }
    }
    if (pathname.startsWith('/movimentacoes')) {
      return { label: 'Nova Movimentação', href: '/movimentacoes?nova=true' }
    }
    return { label: 'Nova Movimentação', href: '/movimentacoes?nova=true' }
  })()

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (!searchQuery.trim()) return
    navigate(`/itens?q=${encodeURIComponent(searchQuery.trim())}`)
    setGlobalSearchOpen(false)
    setSearchQuery('')
  }

  const userInitials = (user?.name || user?.email || 'U')
    .split(' ')
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join('')

  return (
    <div className="flex min-h-dvh bg-background text-foreground">
      {/* Skip link for accessibility */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground focus:ring-2 focus:ring-ring"
      >
        Pular para o conteúdo principal
      </a>

      {/* Desktop Fixed Sidebar */}
      <aside
        className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 lg:z-30 border-r border-border/80 bg-sidebar-background shadow-xl"
        aria-label="Navegação Lateral"
      >
        {/* Brand header */}
        <div className="flex h-16 items-center gap-3 px-6 border-b border-border/60">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-cyan-600 to-primary text-primary-foreground shadow-md shadow-cyan-500/20">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="flex flex-col">
            <span className="font-bold tracking-tight text-foreground text-sm">
              Gestor de Garantias
            </span>
            <span className="text-[11px] text-muted-foreground uppercase tracking-wider font-mono">
              Comercial
            </span>
          </div>
        </div>

        {/* Navigation list */}
        <nav className="flex-1 px-4 py-6 space-y-1.5" aria-label="Menu Principal">
          {menu.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.href}
                to={item.href}
                className={({ isActive }) =>
                  cn(
                    'group relative flex items-center gap-3.5 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all duration-150',
                    isActive
                      ? 'bg-primary/15 text-primary font-semibold shadow-sm'
                      : 'text-muted-foreground hover:bg-secondary/70 hover:text-foreground',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span
                        className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r bg-primary shadow-sm shadow-primary"
                        aria-hidden="true"
                      />
                    )}
                    <Icon
                      className={cn(
                        'h-5 w-5 transition-transform group-hover:scale-110',
                        isActive
                          ? 'text-primary'
                          : 'text-muted-foreground group-hover:text-foreground',
                      )}
                      aria-hidden="true"
                    />
                    <span>{item.title}</span>
                  </>
                )}
              </NavLink>
            )
          })}
        </nav>

        {/* User profile & logout bar */}
        <div className="p-4 border-t border-border/60 bg-sidebar-accent/30">
          {canInstall && (
            <Button
              variant="outline"
              size="sm"
              onClick={install}
              className="mb-3 w-full justify-start text-xs"
            >
              <Download className="mr-2 h-4 w-4 text-primary" aria-hidden="true" />
              Instalar app
            </Button>
          )}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 overflow-hidden">
              <Avatar className="h-9 w-9 border border-primary/30 bg-primary/20 text-primary font-bold">
                <AvatarFallback>{userInitials}</AvatarFallback>
              </Avatar>
              <div className="flex flex-col overflow-hidden text-left">
                <span className="truncate text-sm font-medium text-foreground">
                  {user?.name || 'Proprietário'}
                </span>
                <span className="truncate text-xs text-muted-foreground">{user?.email}</span>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleLogout}
              className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
              aria-label="Sair da conta"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        {/* Sticky Header Topbar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-border/70 bg-background/85 px-4 sm:px-6 backdrop-blur-md">
          <div className="flex items-center gap-3">
            {/* Mobile Hamburger Button */}
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden text-foreground"
              aria-label="Abrir menu de navegação"
              onClick={() => setMobileMenuOpen(true)}
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </Button>

            <h1 className="text-lg sm:text-xl font-bold tracking-tight text-foreground">
              {currentTitle}
            </h1>
          </div>

          {/* Topbar actions: Search & Contextual New Button */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Desktop global search input */}
            <form
              onSubmit={handleGlobalSearch}
              className="relative hidden sm:block w-48 md:w-64"
              role="search"
            >
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                placeholder="Buscar produtos ou clientes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-9 pl-9 pr-3 text-xs bg-secondary/50 border-border/80 focus-visible:ring-primary"
              />
            </form>

            {/* Mobile search icon trigger */}
            <Button
              variant="ghost"
              size="icon"
              className="sm:hidden text-muted-foreground"
              aria-label="Buscar"
              onClick={() => setGlobalSearchOpen(true)}
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </Button>

            {/* Contextual New action button */}
            <Button
              asChild
              size="sm"
              className="bg-primary text-primary-foreground font-medium hover:bg-primary/90 shadow-sm shadow-primary/20"
            >
              <Link to={newAction.href}>
                <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
                <span className="hidden xs:inline">{newAction.label}</span>
                <span className="xs:hidden">Novo</span>
              </Link>
            </Button>
          </div>
        </header>

        {/* Global Search Dialog for mobile */}
        <Dialog open={globalSearchOpen} onOpenChange={setGlobalSearchOpen}>
          <DialogContent className="sm:max-w-md bg-card border-border">
            <DialogHeader>
              <DialogTitle>Buscar no Gestor de Garantias</DialogTitle>
              <DialogDescription>
                Digite o nome de um produto, categoria ou cliente.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleGlobalSearch} className="flex gap-2 mt-2">
              <Input
                type="search"
                placeholder="Digite para pesquisar..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                autoFocus
              />
              <Button type="submit" className="bg-primary text-primary-foreground">
                Buscar
              </Button>
            </form>
          </DialogContent>
        </Dialog>

        {/* Main Content View with route transition */}
        <main
          id="main-content"
          ref={mainRef}
          tabIndex={-1}
          className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8 focus:outline-none motion-safe:animate-fade-in"
        >
          <Outlet />
        </main>
      </div>

      {/* Mobile Drawer (Left Slide-in) */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />

          {/* Drawer panel */}
          <div className="relative flex w-72 max-w-xs flex-1 flex-col bg-sidebar-background p-5 shadow-2xl border-r border-border">
            <div className="flex items-center justify-between pb-4 border-b border-border/70">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-cyan-600 to-primary text-primary-foreground">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                </div>
                <span className="font-bold text-sm text-foreground">Gestor de Garantias</span>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Fechar menu"
                className="text-muted-foreground"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </Button>
            </div>

            <nav className="flex-1 space-y-1 py-6" aria-label="Menu Mobile">
              {menu.map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.href}
                    to={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-primary/15 text-primary font-semibold'
                          : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
                      )
                    }
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                    <span>{item.title}</span>
                  </NavLink>
                )
              })}
            </nav>

            <div className="border-t border-border/70 pt-4">
              {canInstall && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={install}
                  className="mb-3 w-full justify-start text-xs"
                >
                  <Download className="mr-2 h-4 w-4 text-primary" aria-hidden="true" />
                  Instalar app
                </Button>
              )}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5 overflow-hidden">
                  <Avatar className="h-8 w-8 bg-primary/20 text-primary">
                    <AvatarFallback>{userInitials}</AvatarFallback>
                  </Avatar>
                  <div className="truncate text-xs">
                    <p className="font-medium text-foreground">{user?.name || 'Proprietário'}</p>
                    <p className="text-muted-foreground truncate">{user?.email}</p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleLogout}
                  className="text-muted-foreground hover:text-destructive"
                  aria-label="Sair"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Persistent Mobile Bottom Navigation Bar (≤ 1023px) */}
      <nav
        className="fixed bottom-0 inset-x-0 z-30 lg:hidden flex h-16 items-center justify-around border-t border-border/80 bg-background/95 backdrop-blur-md px-2"
        aria-label="Navegação inferior mobile"
      >
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = pathname.startsWith(item.href)
          return (
            <NavLink
              key={item.href}
              to={item.href}
              className={cn(
                'flex flex-col items-center justify-center w-full py-1 text-[11px] font-medium transition-colors relative',
                isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {isActive && (
                <span
                  className="absolute -top-1 w-8 h-1 rounded-full bg-primary"
                  aria-hidden="true"
                />
              )}
              <Icon className="h-5 w-5 mb-0.5" aria-hidden="true" />
              <span>{item.title}</span>
            </NavLink>
          )
        })}
      </nav>
    </div>
  )
}
