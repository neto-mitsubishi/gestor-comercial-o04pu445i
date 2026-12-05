import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { CheckCircle2, Loader2 } from 'lucide-react'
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

const forgotSchema = z.object({
  email: z.string().email('Informe um e-mail válido no formato nome@exemplo.com'),
})

type ForgotFormValues = z.infer<typeof forgotSchema>

export default function ForgotPasswordPage() {
  const [isSuccess, setIsSuccess] = useState(false)
  const [sentEmail, setSentEmail] = useState('')

  const form = useForm<ForgotFormValues>({
    resolver: zodResolver(forgotSchema),
    mode: 'onTouched',
    defaultValues: { email: '' },
  })

  const { isSubmitting } = form.formState

  async function onSubmit(values: ForgotFormValues) {
    try {
      await pb.collection('users').requestPasswordReset(values.email)
      setSentEmail(values.email)
      setIsSuccess(true)
      toast.success('Instruções enviadas para seu e-mail!')
    } catch (err) {
      const msg = getErrorMessage(err)
      toast.error(msg)
    }
  }

  if (isSuccess) {
    return (
      <AuthLayout title="Verifique seu e-mail" subtitle="Link de redefinição enviado com sucesso">
        <div className="flex flex-col items-center text-center space-y-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
            <CheckCircle2 className="h-10 w-10" aria-hidden="true" />
          </div>
          <p className="text-sm text-foreground">
            Enviamos um link para redefinir sua senha para{' '}
            <strong className="text-primary">{sentEmail}</strong>.
          </p>
          <p className="text-xs text-muted-foreground">
            Verifique também a pasta de spam ou lixo eletrônico.
          </p>
          <Button asChild className="w-full bg-primary text-primary-foreground">
            <Link to="/login">Voltar ao login</Link>
          </Button>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      title="Recuperar senha"
      subtitle="Informe seu e-mail para receber o link de redefinição"
    >
      <Form {...form}>
        <form
          noValidate
          onSubmit={(e) => (isSubmitting ? e.preventDefault() : form.handleSubmit(onSubmit)(e))}
          className="space-y-4"
        >
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  E-mail cadastrado{' '}
                  <span aria-hidden="true" className="text-primary">
                    *
                  </span>
                </FormLabel>
                <FormControl>
                  <Input
                    type="email"
                    autoComplete="email"
                    placeholder="seu.email@empresa.com"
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
                Enviando link...
              </>
            ) : (
              'Enviar link de redefinição'
            )}
          </Button>

          <div className="text-center text-sm">
            <Link to="/login" className="text-primary hover:underline">
              Lembrei minha senha, voltar ao login
            </Link>
          </div>
        </form>
      </Form>
    </AuthLayout>
  )
}
