import { useState } from 'react'
import { Link, useSearchParams, useNavigate } from 'react-router-dom'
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

const resetSchema = z
  .object({
    password: z.string().min(8, 'A nova senha deve ter no mínimo 8 caracteres'),
    passwordConfirm: z.string().min(1, 'Confirme a nova senha'),
  })
  .refine((data) => data.password === data.passwordConfirm, {
    message: 'As senhas não coincidem',
    path: ['passwordConfirm'],
  })

type ResetFormValues = z.infer<typeof resetSchema>

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const token = searchParams.get('token') || ''
  const [showPassword, setShowPassword] = useState(false)

  const form = useForm<ResetFormValues>({
    resolver: zodResolver(resetSchema),
    mode: 'onTouched',
    defaultValues: {
      password: '',
      passwordConfirm: '',
    },
  })

  const { isSubmitting } = form.formState

  async function onSubmit(values: ResetFormValues) {
    if (!token) {
      toast.error('Token de redefinição não encontrado ou inválido.')
      return
    }

    try {
      await pb
        .collection('users')
        .confirmPasswordReset(token, values.password, values.passwordConfirm)
      toast.success('Senha atualizada com sucesso! Faça login com a nova senha.')
      navigate('/login', { replace: true })
    } catch (err) {
      const msg = getErrorMessage(err)
      toast.error(msg)
    }
  }

  if (!token) {
    return (
      <AuthLayout
        title="Link inválido"
        subtitle="Token de recuperação de senha ausente ou expirado"
      >
        <div className="space-y-4 text-center">
          <p className="text-sm text-muted-foreground">
            O link utilizado não possui um token válido. Por favor solicite uma nova redefinição.
          </p>
          <Button asChild className="w-full bg-primary text-primary-foreground">
            <Link to="/forgot-password">Solicitar novo link</Link>
          </Button>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title="Nova senha" subtitle="Defina sua nova senha de acesso">
      <Form {...form}>
        <form
          noValidate
          onSubmit={(e) => (isSubmitting ? e.preventDefault() : form.handleSubmit(onSubmit)(e))}
          className="space-y-4"
        >
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  Nova senha{' '}
                  <span aria-hidden="true" className="text-primary">
                    *
                  </span>
                </FormLabel>
                <div className="relative">
                  <FormControl>
                    <Input
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Mínimo de 8 caracteres"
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
                  Confirmar nova senha{' '}
                  <span aria-hidden="true" className="text-primary">
                    *
                  </span>
                </FormLabel>
                <FormControl>
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Repita a nova senha"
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
                Atualizando senha...
              </>
            ) : (
              'Salvar nova senha'
            )}
          </Button>
        </form>
      </Form>
    </AuthLayout>
  )
}
