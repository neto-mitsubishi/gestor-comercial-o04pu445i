import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from '@/components/ui/toaster'
import { Toaster as Sonner } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { ThemeProvider } from 'next-themes'
import { AuthProvider } from '@/context/AuthContext'
import {
  RequireAuth,
  RedirectIfAuth,
  RequireLicense,
  RequireAdmin,
} from '@/components/auth/AuthGuards'
import Layout from '@/components/Layout'

// Public Auth Pages
import LoginPage from '@/pages/auth/LoginPage'
import RegisterPage from '@/pages/auth/RegisterPage'
import ForgotPasswordPage from '@/pages/auth/ForgotPasswordPage'
import ResetPasswordPage from '@/pages/auth/ResetPasswordPage'
import VerifyEmailPage from '@/pages/auth/VerifyEmailPage'
import ConfirmEmailChangePage from '@/pages/auth/ConfirmEmailChangePage'

// Protected App Pages
import Index from '@/pages/Index'
import DashboardPage from '@/pages/DashboardPage'
import CustomersPage from '@/pages/CustomersPage'
import ItemsPage from '@/pages/ItemsPage'
import MovementsPage from '@/pages/MovementsPage'
import AdminPage from '@/pages/AdminPage'
import NotFound from '@/pages/NotFound'

const App = () => (
  <ThemeProvider attribute="class" forcedTheme="dark" defaultTheme="dark">
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner position="top-right" richColors />
        <BrowserRouter>
          <Routes>
            {/* Smart redirect route / */}
            <Route path="/" element={<Index />} />

            {/* Public Auth Routes */}
            <Route element={<RedirectIfAuth />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/verify-email" element={<VerifyEmailPage />} />
              <Route path="/confirm-email-change" element={<ConfirmEmailChangePage />} />
            </Route>

            {/* Protected Routes wrapped in Authenticated Layout */}
            <Route element={<RequireAuth />}>
              {/* Conta sem licença válida vê a tela de ativação */}
              <Route element={<RequireLicense />}>
                <Route element={<Layout />}>
                  <Route path="/dashboard" element={<DashboardPage />} />
                  <Route path="/clientes" element={<CustomersPage />} />
                  <Route path="/itens" element={<ItemsPage />} />
                  <Route path="/movimentacoes" element={<MovementsPage />} />
                  <Route element={<RequireAdmin />}>
                    <Route path="/admin" element={<AdminPage />} />
                  </Route>
                </Route>
              </Route>
            </Route>

            {/* Fallback & NotFound */}
            <Route path="/404" element={<NotFound />} />
            <Route path="*" element={<Navigate to="/404" replace />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </ThemeProvider>
)

export default App
