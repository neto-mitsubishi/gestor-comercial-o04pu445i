import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { CheckCircle2, Eye, EyeOff, Loader2 } from 'lucide-react'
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
  FormDescription,
} from '@/components/ui/form'
import { toast } from 'sonner'
import { getErrorMessage } from '@/lib/pocketbase/errors'
import { formatCPF, formatPhone, isValidCPF, onlyDigits } from '@/lib/license'

const registerSchema = z
  .object({
    name: z.string().min(2, 'Informe seu nome completo'),
    email: z.string().email('Informe um e-mail válido'),
    telefone: z
      .string()
      .refine((v) => /^\d{10,11}$/.test(onlyDigits(v)), 'Informe o celular com DDD'),
    cpf: z.string().refine(isValidCPF, 'Informe um CPF válido'),
    password: z.string().min(8, 'A senha deve ter no mínimo 8 caracteres'),
    passwordConfirm: z.string().min(1, 'Confirme sua senha'),
  })
  .refine((data) => data.password === data.passwordConfirm, {
    message: 'As senhas não coincidem',
    path: ['passwordConfirm'],
  })

type RegisterFormValues = z.infer<typeof registerSchema>

export default function RegisterPage() {
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
  const [registeredEmail, setRegisteredEmail] = useState('')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    mode: 'onTouched',
    defaultValues: {
      name: '',
      email: '',
      telefone: '',
      cpf: '',
      password: '',
      passwordConfirm: '',
    },
  })

  const { isSubmitting } = form.formState

  async function onSubmit(values: RegisterFormValues) {
    setErrorMessage(null)
    try {
      await pb.collection('users').create({
        name: values.name,
        email: values.email,
        telefone: onlyDigits(values.telefone),
        cpf: onlyDigits(values.cpf),
        password: values.password,
        passwordConfirm: values.passwordConfirm,
      })

      try {
        await pb.collection('users').requestVerification(values.email)
      } catch (_) {
        // Verification email sending might be skipped on local preview
      }

      toast.success('Conta criada com sucesso!')
      try {
        // Entra direto: a conta abre na tela de ativação com o código do cliente.
        await pb.collection('users').authWithPassword(values.email, values.password)
        navigate('/dashboard', { replace: true })
      } catch (_) {
        setRegisteredEmail(values.email)
        setIsSuccess(true)
      }
    } catch (err) {
      const msg = getErrorMessage(err)
      setErrorMessage(msg)
      toast.error(msg)
    }
  }

  if (isSuccess) {
    return (
      <AuthLayout title="Conta criada!" subtitle="Verifique sua caixa de entrada para ativar">
        <div className="flex flex-col items-center text-center space-y-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
            <CheckCircle2 className="h-10 w-10" aria-hidden="true" />
          </div>
          <p className="text-sm text-foreground">
            Enviamos uma mensagem de ativação para{' '}
            <strong className="text-primary">{registeredEmail}</strong>.
          </p>
          <p className="text-xs text-muted-foreground">
            Você já pode fazer login no Gestor de Garantias com sua nova senha.
          </p>
          <Button asChild className="w-full bg-primary text-primary-foreground">
            <Link to="/login">Ir para o login</Link>
          </Button>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      title="Crie sua conta"
      subtitle="Comece a organizar suas garantias e clientes em minutos"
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
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  Nome completo{' '}
                  <span aria-hidden="true" className="text-primary">
                    *
                  </span>
                </FormLabel>
                <FormControl>
                  <Input
                    type="text"
                    autoComplete="name"
                    placeholder="Ex: Carlos Eduardo"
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
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  E-mail comercial{' '}
                  <span aria-hidden="true" className="text-primary">
                    *
                  </span>
                </FormLabel>
                <FormControl>
                  <Input
                    type="email"
                    autoComplete="username"
                    spellCheck={false}
                    placeholder="seu.email@empresa.com"
                    required
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="telefone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Celular{' '}
                    <span aria-hidden="true" className="text-primary">
                      *
                    </span>
                  </FormLabel>
                  <FormControl>
                    <Input
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      placeholder="(81) 99999-0000"
                      required
                      {...field}
                      onChange={(e) => field.onChange(formatPhone(e.target.value))}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="cpf"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    CPF{' '}
                    <span aria-hidden="true" className="text-primary">
                      *
                    </span>
                  </FormLabel>
                  <FormControl>
                    <Input
                      inputMode="numeric"
                      placeholder="000.000.000-00"
                      required
                      {...field}
                      onChange={(e) => field.onChange(formatCPF(e.target.value))}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <p className="-mt-2 text-xs text-muted-foreground">
            Você poderá entrar com o e-mail, o celular ou o CPF.
          </p>

          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  Senha{' '}
                  <span aria-hidden="true" className="text-primary">
                    *
                  </span>
                </FormLabel>
                <FormDescription>Mínimo de 8 caracteres.</FormDescription>
                <div className="relative">
                  <FormControl>
                    <Input
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Crie uma senha segura"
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

          <FormField
            control={form.control}
            name="passwordConfirm"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  Confirmar senha{' '}
                  <span aria-hidden="true" className="text-primary">
                    *
                  </span>
                </FormLabel>
                <FormControl>
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Repita a senha digitada"
                    required
                    {...field}
                  />
                </FormControl>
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
                Criando conta...
              </>
            ) : (
              'Criar minha conta'
            )}
          </Button>

          <div className="mt-4 text-center text-sm text-muted-foreground">
            Já tem uma conta?{' '}
            <Link to="/login" className="font-semibold text-primary hover:underline">
              Fazer login
            </Link>
          </div>
        </form>
      </Form>
    </AuthLayout>
  )
}
