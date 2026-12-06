import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
import pb from '@/lib/pocketbase/client'
import { AuthLayout } from '@/components/auth/AuthLayout'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { toast } from 'sonner'
import { getErrorMessage } from '@/lib/pocketbase/errors'

const loginSchema = z.object({
  email: z.string().min(3, 'Informe seu e-mail, celular ou CPF'),
  password: z.string().min(1, 'Informe sua senha de acesso'),
})

type LoginFormValues = z.infer<typeof loginSchema>

export default function LoginPage() {
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    mode: 'onTouched',
    defaultValues: {
      email: '',
      password: '',
    },
  })

  const { isSubmitting } = form.formState

  async function onSubmit(values: LoginFormValues) {
    setErrorMessage(null)
    try {
      // E-mail vai como está; celular e CPF vão só com os números.
      const identity = values.email.includes('@')
        ? values.email.trim()
        : values.email.replace(/\D/g, '')
      await pb.collection('users').authWithPassword(identity, values.password)
      toast.success('Login realizado com sucesso! Bem-vindo.')
      navigate('/dashboard', { replace: true })
    } catch (err) {
      const msg = getErrorMessage(err)
      const userFriendlyMsg =
        msg.includes('Failed to authenticate') || msg.includes('400')
          ? 'Login ou senha incorretos. Verifique seus dados.'
          : msg
      setErrorMessage(userFriendlyMsg)
      toast.error(userFriendlyMsg)
    }
  }

  return (
    <AuthLayout
      title="Acesse sua conta"
      subtitle="Gerencie suas garantias, clientes e estoque com tranquilidade"
    >
      <Form {...form}>
        <form
          noValidate
          onSubmit={(e) => (isSubmitting ? e.preventDefault() : form.handleSubmit(onSubmit)(e))}
          className="space-y-4"
        >
          {errorMessage && (
            <div
              role="alert"
              className="rounded-lg border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive"
            >
              {errorMessage}
            </div>
          )}

          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  E-mail, celular ou CPF{' '}
                  <span aria-hidden="true" className="text-primary">
                    *
                  </span>
                </FormLabel>
                <FormControl>
                  <Input
                    type="text"
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    enterKeyHint="next"
                    placeholder="E-mail, (81) 99999-0000 ou CPF"
                    required
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <div className="flex items-center justify-between">
                  <FormLabel>
                    Senha{' '}
                    <span aria-hidden="true" className="text-primary">
                      *
                    </span>
                  </FormLabel>
                  <Link
                    to="/forgot-password"
                    className="text-xs text-primary hover:underline"
                    tabIndex={0}
                  >
                    Esqueci minha senha
                  </Link>
                </div>
                <div className="relative">
                  <FormControl>
                    <Input
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="Sua senha secreta"
                      className="pr-10"
                      required
                      {...field}
                    />
                  </FormControl>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-full w-10 text-muted-foreground hover:text-foreground"
                    aria-label="Mostrar senha"
                    aria-pressed={showPassword}
                    onClick={() => setShowPassword((prev) => !prev)}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          <Button
            type="submit"
            aria-disabled={isSubmitting}
            className="w-full bg-primary font-medium text-primary-foreground hover:bg-primary/90"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                Entrando...
              </>
            ) : (
              'Entrar no sistema'
            )}
          </Button>

          <div className="mt-4 text-center text-sm text-muted-foreground">
            Ainda não tem conta?{' '}
            <Link to="/register" className="font-semibold text-primary hover:underline">
              Criar conta
            </Link>
          </div>
        </form>
      </Form>
    </AuthLayout>
  )
}
