import { useEffect, useState, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Users,
  Search,
  Plus,
  Edit2,
  Trash2,
  Eye,
  Loader2,
  AlertTriangle,
  FileText,
  Phone,
} from 'lucide-react'
import { customersService } from '@/services/customers'
import { useRealtime } from '@/hooks/use-realtime'
import type { Customer, Movement } from '@/types/business'
import { formatDateBR, formatBRL } from '@/types/business'
import pb from '@/lib/pocketbase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { getErrorMessage } from '@/lib/pocketbase/errors'
import { APP_SHORT_NAME } from '@/config/app'

const customerSchema = z.object({
  nome: z.string().min(2, 'Informe o nome do cliente'),
  contato: z.string().optional(),
  observacoes: z.string().optional(),
})

type CustomerFormValues = z.infer<typeof customerSchema>

export default function CustomersPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  // Modal / Drawer states
  const [modalOpen, setModalOpen] = useState(false)
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null)
  const [viewingCustomer, setViewingCustomer] = useState<Customer | null>(null)
  const [customerMovements, setCustomerMovements] = useState<Movement[]>([])
  const [customerMovementsLoading, setCustomerMovementsLoading] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => {
    document.title = `Clientes | ${APP_SHORT_NAME}`
  }, [])

  const form = useForm<CustomerFormValues>({
    resolver: zodResolver(customerSchema),
    mode: 'onTouched',
    defaultValues: {
      nome: '',
      contato: '',
      observacoes: '',
    },
  })

  const loadCustomers = async () => {
    try {
      const list = await customersService.getAll()
      setCustomers(list)
    } catch (err) {
      toast.error('Erro ao buscar lista de clientes')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCustomers()
  }, [])

  useRealtime<Customer>('customers', () => loadCustomers())

  // Check URL query param ?novo=true
  useEffect(() => {
    if (searchParams.get('novo') === 'true') {
      handleOpenCreate()
      const newParams = new URLSearchParams(searchParams)
      newParams.delete('novo')
      setSearchParams(newParams, { replace: true })
    }
  }, [searchParams])

  const filteredCustomers = useMemo(() => {
    const q = search.toLowerCase().trim()
    if (!q) return customers
    return customers.filter(
      (c) =>
        c.nome.toLowerCase().includes(q) ||
        (c.contato && c.contato.toLowerCase().includes(q)) ||
        (c.observacoes && c.observacoes.toLowerCase().includes(q)),
    )
  }, [customers, search])

  const handleOpenCreate = () => {
    setEditingCustomer(null)
    form.reset({
      nome: '',
      contato: '',
      observacoes: '',
    })
    setModalOpen(true)
  }

  const handleOpenEdit = (c: Customer) => {
    setEditingCustomer(c)
    form.reset({
      nome: c.nome,
      contato: c.contato || '',
      observacoes: c.observacoes || '',
    })
    setModalOpen(true)
  }

  const handleOpenView = async (c: Customer) => {
    setViewingCustomer(c)
    setCustomerMovementsLoading(true)
    try {
      const res = await pb.collection('movements').getFullList<Movement>({
        filter: `cliente = '${c.id}'`,
        sort: '-data',
        expand: 'item',
      })
      setCustomerMovements(res)
    } catch (err) {
      console.error(err)
    } finally {
      setCustomerMovementsLoading(false)
    }
  }

  const onSubmit = async (values: CustomerFormValues) => {
    try {
      if (editingCustomer) {
        await customersService.update(editingCustomer.id, values)
        toast.success(`Cliente "${values.nome}" atualizado com sucesso!`)
      } else {
        await customersService.create(values)
        toast.success(`Cliente "${values.nome}" cadastrado com sucesso!`)
      }
      setModalOpen(false)
      loadCustomers()
    } catch (err) {
      toast.error(getErrorMessage(err))
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setIsDeleting(true)
    try {
      await customersService.delete(deleteTarget.id)
      toast.success(`Cliente "${deleteTarget.nome}" excluído.`)
      setDeleteTarget(null)
      loadCustomers()
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Header & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Cadastro de Clientes
          </h2>
          <p className="text-xs text-muted-foreground">
            Gerencie os clientes, contatos e histórico de atendimentos e compras
          </p>
        </div>
        <Button
          onClick={handleOpenCreate}
          className="bg-primary text-primary-foreground font-medium self-start sm:self-auto"
        >
          <Plus className="mr-1.5 h-4 w-4" />
          Novo Cliente
        </Button>
      </div>

      {/* Filter and live search input */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Buscar por nome, telefone ou e-mail..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-card border-border/80"
          />
        </div>
        <span className="text-xs text-muted-foreground hidden sm:inline">
          {filteredCustomers.length} cliente(s)
        </span>
      </div>

      {/* Customers List: Table on desktop, stacked cards on mobile */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 w-full rounded-xl bg-card animate-pulse" />
          ))}
        </div>
      ) : filteredCustomers.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 text-center rounded-2xl border border-dashed border-border bg-card/40 space-y-3">
          <Users className="h-10 w-10 text-muted-foreground" />
          <div className="space-y-1">
            <p className="text-base font-semibold text-foreground">
              {search ? 'Nenhum cliente encontrado' : 'Nenhum cliente cadastrado'}
            </p>
            <p className="text-xs text-muted-foreground max-w-xs">
              {search
                ? 'Tente ajustar os termos da sua busca'
                : 'Cadastre seus clientes para vincular movimentações e acompanhar garantias'}
            </p>
          </div>
          {!search && (
            <Button
              onClick={handleOpenCreate}
              size="sm"
              className="bg-primary text-primary-foreground"
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Cadastrar Primeiro Cliente
            </Button>
          )}
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block rounded-xl border border-border/80 bg-card overflow-hidden shadow-sm">
            <Table>
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="w-12"></TableHead>
                  <TableHead>Nome</TableHead>
                  <TableHead>Contato</TableHead>
                  <TableHead>Observações</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCustomers.map((c) => {
                  const initials = c.nome
                    .split(' ')
                    .slice(0, 2)
                    .map((n) => n[0]?.toUpperCase())
                    .join('')
                  return (
                    <TableRow key={c.id} className="border-border/60 hover:bg-secondary/30">
                      <TableCell>
                        <Avatar className="h-8 w-8 bg-cyan-500/20 text-cyan-400 font-semibold text-xs border border-cyan-500/30">
                          <AvatarFallback>{initials}</AvatarFallback>
                        </Avatar>
                      </TableCell>
                      <TableCell className="font-semibold text-foreground">{c.nome}</TableCell>
                      <TableCell className="text-muted-foreground text-xs">
                        {c.contato || '—'}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground max-w-xs truncate">
                        {c.observacoes || '—'}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleOpenView(c)}
                            aria-label={`Ver detalhes de ${c.nome}`}
                            className="h-8 w-8 text-muted-foreground hover:text-foreground"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleOpenEdit(c)}
                            aria-label={`Editar ${c.nome}`}
                            className="h-8 w-8 text-muted-foreground hover:text-primary"
                          >
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setDeleteTarget(c)}
                            aria-label={`Excluir ${c.nome}`}
                            className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {filteredCustomers.map((c) => {
              const initials = c.nome
                .split(' ')
                .slice(0, 2)
                .map((n) => n[0]?.toUpperCase())
                .join('')
              return (
                <div
                  key={c.id}
                  className="rounded-xl border border-border/80 bg-card p-4 space-y-3 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <Avatar className="h-9 w-9 bg-cyan-500/20 text-cyan-400 font-semibold text-xs border border-cyan-500/30">
                        <AvatarFallback>{initials}</AvatarFallback>
                      </Avatar>
                      <div>
                        <h4 className="font-semibold text-foreground text-sm">{c.nome}</h4>
                        {c.contato && (
                          <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                            <Phone className="h-3 w-3" />
                            {c.contato}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {c.observacoes && (
                    <p className="text-xs text-muted-foreground bg-secondary/40 p-2 rounded-lg">
                      {c.observacoes}
                    </p>
                  )}

                  <div className="flex items-center justify-end gap-2 border-t border-border/60 pt-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenView(c)}
                      className="text-xs h-8"
                    >
                      <Eye className="mr-1 h-3.5 w-3.5" />
                      Histórico
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenEdit(c)}
                      className="text-xs h-8"
                    >
                      <Edit2 className="mr-1 h-3.5 w-3.5" />
                      Editar
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteTarget(c)}
                      className="text-xs h-8 text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        </>
      )}

      {/* Modal: Create / Edit Customer */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-md bg-card border-border">
          <DialogHeader>
            <DialogTitle>{editingCustomer ? 'Editar Cliente' : 'Novo Cliente'}</DialogTitle>
            <DialogDescription>
              Preencha os dados do cliente para registro comercial
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="nome"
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
                        placeholder="Ex: Carlos Eduardo Silva"
                        autoComplete="off"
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
                name="contato"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Contato (Telefone / WhatsApp / E-mail)</FormLabel>
                    <FormControl>
                      <Input
                        type="text"
                        placeholder="(11) 99999-9999 ou email@exemplo.com"
                        autoComplete="off"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="observacoes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Observações adicionais</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Preferências, endereço de entrega, histórico ou detalhes"
                        rows={3}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter className="gap-2 sm:gap-0 pt-2">
                <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  aria-disabled={form.formState.isSubmitting}
                  className="bg-primary text-primary-foreground font-medium"
                >
                  {form.formState.isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Salvando...
                    </>
                  ) : editingCustomer ? (
                    'Salvar Alterações'
                  ) : (
                    'Cadastrar Cliente'
                  )}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Drawer: Customer Details & Movements History */}
      <Sheet open={!!viewingCustomer} onOpenChange={(open) => !open && setViewingCustomer(null)}>
        <SheetContent className="w-full sm:max-w-md overflow-y-auto bg-card border-border">
          <SheetHeader className="text-left pb-4 border-b border-border/70">
            <SheetTitle className="text-lg font-bold text-foreground">
              {viewingCustomer?.nome}
            </SheetTitle>
            <SheetDescription className="text-xs">
              Histórico de compras e atendimentos vinculados
            </SheetDescription>
          </SheetHeader>

          {viewingCustomer && (
            <div className="py-4 space-y-6">
              {/* Customer summary */}
              <div className="space-y-2 rounded-lg bg-secondary/30 p-3 text-xs">
                <div>
                  <span className="text-muted-foreground">Contato:</span>{' '}
                  <span className="font-medium text-foreground">
                    {viewingCustomer.contato || 'Não informado'}
                  </span>
                </div>
                {viewingCustomer.observacoes && (
                  <div>
                    <span className="text-muted-foreground">Observações:</span>{' '}
                    <p className="font-normal text-foreground mt-0.5">
                      {viewingCustomer.observacoes}
                    </p>
                  </div>
                )}
                <div>
                  <span className="text-muted-foreground">Cadastrado em:</span>{' '}
                  <span className="font-mono text-foreground">
                    {formatDateBR(viewingCustomer.created)}
                  </span>
                </div>
              </div>

              {/* Related movements */}
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-1.5">
                  <FileText className="h-4 w-4" />
                  Movimentações ({customerMovements.length})
                </h4>

                {customerMovementsLoading ? (
                  <div className="space-y-2">
                    <div className="h-12 w-full rounded bg-secondary animate-pulse" />
                    <div className="h-12 w-full rounded bg-secondary animate-pulse" />
                  </div>
                ) : customerMovements.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-4 text-center">
                    Nenhuma movimentação registrada para este cliente.
                  </p>
                ) : (
                  <div className="space-y-2" role="list">
                    {customerMovements.map((mov) => (
                      <div
                        key={mov.id}
                        role="listitem"
                        className="p-2.5 rounded-lg border border-border/70 bg-secondary/20 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-foreground">
                            {mov.expand?.item?.nome || 'Item'}
                          </span>
                          <Badge variant="outline" className="text-[10px]">
                            {mov.tipo}
                          </Badge>
                        </div>
                        <div className="flex items-center justify-between text-muted-foreground text-[11px]">
                          <span>Data: {formatDateBR(mov.data)}</span>
                          <span className="font-mono font-medium text-foreground">
                            Qtd: {mov.quantidade} &bull; {formatBRL(mov.valor)}
                          </span>
                        </div>
                        {mov.observacoes && (
                          <p className="text-[11px] text-muted-foreground/80 italic">
                            "{mov.observacoes}"
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* Delete Confirmation Alert */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent className="bg-card border-border">
          <AlertDialogHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-destructive/15 text-destructive">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <AlertDialogTitle>Excluir cliente?</AlertDialogTitle>
            </div>
            <AlertDialogDescription className="text-xs text-muted-foreground pt-2">
              Tem certeza que deseja excluir o cliente{' '}
              <strong className="text-foreground">{deleteTarget?.nome}</strong>? Esta ação não
              poderá ser desfeita. Clientes com movimentações registradas não podem ser excluídos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? 'Excluindo...' : 'Excluir Cliente'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
