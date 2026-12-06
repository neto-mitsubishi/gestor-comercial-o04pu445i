import { useEffect, useState, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  ArrowLeftRight,
  ArrowDownLeft,
  ArrowUpRight,
  Wrench,
  Plus,
  Trash2,
  Calendar,
  Loader2,
  AlertTriangle,
} from 'lucide-react'
import { movementsService } from '@/services/movements'
import { itemsService } from '@/services/items'
import { customersService } from '@/services/customers'
import { useRealtime } from '@/hooks/use-realtime'
import type { Movement, MovementType, Item, Customer } from '@/types/business'
import { formatDateBR, formatBRL } from '@/types/business'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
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
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { getErrorMessage } from '@/lib/pocketbase/errors'
import { APP_SHORT_NAME } from '@/config/app'

const movementSchema = z.object({
  tipo: z.enum(['entrada', 'saida', 'atendimento']),
  item: z.string().min(1, 'Selecione um item'),
  cliente: z.string().optional(),
  quantidade: z.number().min(1, 'Quantidade mínima é 1'),
  valor_unitario: z.number().min(0, 'Valor unitário deve ser positivo'),
  data: z.string().min(1, 'Selecione a data'),
  observacoes: z.string().optional(),
})

type MovementFormValues = z.infer<typeof movementSchema>

export default function MovementsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [movements, setMovements] = useState<Movement[]>([])
  const [items, setItems] = useState<Item[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loading, setLoading] = useState(true)

  // Filters
  const [activeTab, setActiveTab] = useState<'todas' | MovementType>('todas')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  // Modal / delete state
  const [modalOpen, setModalOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Movement | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => {
    document.title = `Movimentações | ${APP_SHORT_NAME}`
  }, [])

  const form = useForm<MovementFormValues>({
    resolver: zodResolver(movementSchema),
    mode: 'onTouched',
    defaultValues: {
      tipo: 'entrada',
      item: '',
      cliente: '',
      quantidade: 1,
      valor_unitario: 0,
      data: new Date().toISOString().split('T')[0],
      observacoes: '',
    },
  })

  // Watch form values for auto-computing total value
  const watchedItem = form.watch('item')
  const watchedQuantidade = form.watch('quantidade')
  const watchedValorUnitario = form.watch('valor_unitario')
  const watchedTipo = form.watch('tipo')

  // Auto-fill unit price when item is picked
  useEffect(() => {
    if (watchedItem) {
      const selected = items.find((it) => it.id === watchedItem)
      if (selected && watchedValorUnitario === 0) {
        form.setValue('valor_unitario', selected.preco || 0)
      }
    }
  }, [watchedItem, items, watchedValorUnitario, form])

  const totalCalculatedValue =
    (Number(watchedQuantidade) || 0) * (Number(watchedValorUnitario) || 0)

  const loadData = async () => {
    try {
      const [mList, iList, cList] = await Promise.all([
        movementsService.getAll(),
        itemsService.getAll(),
        customersService.getAll(),
      ])
      setMovements(mList)
      setItems(iList)
      setCustomers(cList)
    } catch (err) {
      toast.error('Erro ao buscar movimentações')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  useRealtime<Movement>('movements', () => loadData())
  useRealtime<Item>('items', () => loadData())

  // Check URL query param ?nova=true & ?itemId= & ?tipo=
  useEffect(() => {
    if (searchParams.get('nova') === 'true') {
      const presetItem = searchParams.get('itemId') || ''
      const presetTipo = (searchParams.get('tipo') as MovementType) || 'entrada'

      handleOpenCreate(presetItem, presetTipo)
      const newParams = new URLSearchParams(searchParams)
      newParams.delete('nova')
      newParams.delete('itemId')
      newParams.delete('tipo')
      setSearchParams(newParams, { replace: true })
    }
  }, [searchParams])

  const handleOpenCreate = (presetItem = '', presetTipo: MovementType = 'entrada') => {
    const defaultPrice = presetItem ? items.find((i) => i.id === presetItem)?.preco || 0 : 0
    form.reset({
      tipo: presetTipo,
      item: presetItem,
      cliente: '',
      quantidade: 1,
      valor_unitario: defaultPrice,
      data: new Date().toISOString().split('T')[0],
      observacoes: '',
    })
    setModalOpen(true)
  }

  // Filtered movements
  const filteredMovements = useMemo(() => {
    return movements.filter((m) => {
      if (activeTab !== 'todas' && m.tipo !== activeTab) {
        return false
      }
      if (dateFrom && (m.data || '').split('T')[0] < dateFrom) {
        return false
      }
      if (dateTo && (m.data || '').split('T')[0] > dateTo) {
        return false
      }
      return true
    })
  }, [movements, activeTab, dateFrom, dateTo])

  const onSubmit = async (values: MovementFormValues) => {
    try {
      const totalVal = values.quantidade * values.valor_unitario
      const dateIso = `${values.data}T12:00:00.000Z`

      await movementsService.create({
        tipo: values.tipo,
        item: values.item,
        cliente: values.cliente ? values.cliente : null,
        quantidade: values.quantidade,
        valor: totalVal,
        data: dateIso,
        observacoes: values.observacoes,
      })

      const stockMsg =
        values.tipo === 'entrada'
          ? `+${values.quantidade}`
          : values.tipo === 'saida'
            ? `-${values.quantidade}`
            : '0'

      toast.success(`Movimentação registrada com sucesso! Estoque atualizado: ${stockMsg}`)
      setModalOpen(false)
      loadData()
    } catch (err) {
      toast.error(getErrorMessage(err))
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setIsDeleting(true)
    try {
      await movementsService.delete(deleteTarget.id)
      toast.success('Movimentação excluída e estoque revertido com sucesso!')
      setDeleteTarget(null)
      loadData()
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Registro de Movimentações
          </h2>
          <p className="text-xs text-muted-foreground">
            Controle de entradas, saídas de estoque e atendimentos comerciais
          </p>
        </div>
        <Button
          onClick={() => handleOpenCreate()}
          className="bg-primary text-primary-foreground font-medium self-start sm:self-auto"
        >
          <Plus className="mr-1.5 h-4 w-4" />
          Nova Movimentação
        </Button>
      </div>

      {/* Filter Segmented Control & Date Pickers */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-card p-3 rounded-xl border border-border/70">
        {/* Type Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {[
            { id: 'todas', label: 'Todas' },
            { id: 'entrada', label: 'Entradas' },
            { id: 'saida', label: 'Saídas' },
            { id: 'atendimento', label: 'Atendimentos' },
          ].map((tab) => (
            <Button
              key={tab.id}
              type="button"
              variant={activeTab === tab.id ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setActiveTab(tab.id as 'todas' | MovementType)}
              className={`text-xs h-8 ${
                activeTab === tab.id
                  ? 'bg-primary text-primary-foreground font-semibold'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.label}
            </Button>
          ))}
        </div>

        {/* Date Filter Range */}
        <div className="flex items-center gap-2 text-xs">
          <div className="flex items-center gap-1 bg-secondary/50 px-2 py-1 rounded-lg border border-border/60">
            <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="bg-transparent text-xs text-foreground focus:outline-none"
              aria-label="Data inicial"
            />
          </div>
          <span className="text-muted-foreground">até</span>
          <div className="flex items-center gap-1 bg-secondary/50 px-2 py-1 rounded-lg border border-border/60">
            <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="bg-transparent text-xs text-foreground focus:outline-none"
              aria-label="Data final"
            />
          </div>
          {(dateFrom || dateTo) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setDateFrom('')
                setDateTo('')
              }}
              className="h-7 text-[11px] text-muted-foreground hover:text-foreground px-2"
            >
              Limpar
            </Button>
          )}
        </div>
      </div>

      {/* Movements Table / Cards */}
      {loading ? (
        <div className="space-y-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-14 rounded-xl bg-card animate-pulse" />
          ))}
        </div>
      ) : filteredMovements.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 text-center rounded-2xl border border-dashed border-border bg-card/40 space-y-3">
          <ArrowLeftRight className="h-10 w-10 text-muted-foreground" />
          <div className="space-y-1">
            <p className="text-base font-semibold text-foreground">
              Nenhuma movimentação encontrada
            </p>
            <p className="text-xs text-muted-foreground max-w-xs">
              Registre uma nova entrada para alimentar o estoque ou uma saída/atendimento para
              clientes.
            </p>
          </div>
          <Button
            onClick={() => handleOpenCreate()}
            size="sm"
            className="bg-primary text-primary-foreground"
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Registrar Movimentação
          </Button>
        </div>
      ) : (
        <>
          {/* Desktop Table View */}
          <div className="hidden md:block rounded-xl border border-border/80 bg-card overflow-hidden shadow-sm">
            <Table>
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent text-xs">
                  <TableHead>Data</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Item / Produto</TableHead>
                  <TableHead>Cliente</TableHead>
                  <TableHead className="text-right">Quantidade</TableHead>
                  <TableHead className="text-right">Valor Total</TableHead>
                  <TableHead className="w-12 text-right">Ação</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredMovements.map((mov) => {
                  const tipoConfig = {
                    entrada: {
                      label: 'Entrada',
                      icon: ArrowDownLeft,
                      className: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
                    },
                    saida: {
                      label: 'Saída',
                      icon: ArrowUpRight,
                      className: 'bg-red-500/15 text-red-400 border-red-500/30',
                    },
                    atendimento: {
                      label: 'Atendimento',
                      icon: Wrench,
                      className: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
                    },
                  }[mov.tipo]

                  const TipoIcon = tipoConfig.icon

                  return (
                    <TableRow
                      key={mov.id}
                      className="border-border/60 hover:bg-secondary/30 text-xs"
                    >
                      <TableCell className="font-mono text-muted-foreground whitespace-nowrap">
                        {formatDateBR(mov.data)}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={`inline-flex items-center gap-1 text-[11px] font-medium ${tipoConfig.className}`}
                        >
                          <TipoIcon className="h-3 w-3" />
                          {tipoConfig.label}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-semibold text-foreground">
                        {mov.expand?.item?.nome || 'Item não especificado'}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {mov.expand?.cliente?.nome || '—'}
                      </TableCell>
                      <TableCell className="text-right font-mono font-medium">
                        {mov.tipo === 'entrada'
                          ? `+${mov.quantidade}`
                          : mov.tipo === 'saida'
                            ? `-${mov.quantidade}`
                            : mov.quantidade}
                      </TableCell>
                      <TableCell className="text-right font-mono font-semibold text-foreground">
                        {formatBRL(mov.valor)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeleteTarget(mov)}
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          aria-label={`Excluir movimentação de ${mov.expand?.item?.nome || 'item'}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>

          {/* Mobile Stacked View */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {filteredMovements.map((mov) => {
              const tipoConfig = {
                entrada: {
                  label: 'Entrada',
                  icon: ArrowDownLeft,
                  className: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
                },
                saida: {
                  label: 'Saída',
                  icon: ArrowUpRight,
                  className: 'bg-red-500/15 text-red-400 border-red-500/30',
                },
                atendimento: {
                  label: 'Atendimento',
                  icon: Wrench,
                  className: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
                },
              }[mov.tipo]

              const TipoIcon = tipoConfig.icon

              return (
                <div
                  key={mov.id}
                  className="rounded-xl border border-border/80 bg-card p-3.5 space-y-2.5 shadow-sm text-xs"
                >
                  <div className="flex items-center justify-between">
                    <Badge
                      variant="outline"
                      className={`inline-flex items-center gap-1 text-[11px] font-medium ${tipoConfig.className}`}
                    >
                      <TipoIcon className="h-3 w-3" />
                      {tipoConfig.label}
                    </Badge>
                    <span className="font-mono text-muted-foreground text-[11px]">
                      {formatDateBR(mov.data)}
                    </span>
                  </div>

                  <div>
                    <h4 className="font-semibold text-foreground text-sm">
                      {mov.expand?.item?.nome || 'Item não especificado'}
                    </h4>
                    {mov.expand?.cliente && (
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Cliente: {mov.expand.cliente.nome}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between border-t border-border/60 pt-2 font-mono">
                    <span>
                      Qtd:{' '}
                      <strong className="text-foreground">
                        {mov.tipo === 'entrada'
                          ? `+${mov.quantidade}`
                          : mov.tipo === 'saida'
                            ? `-${mov.quantidade}`
                            : mov.quantidade}
                      </strong>
                    </span>
                    <span className="font-bold text-foreground">{formatBRL(mov.valor)}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteTarget(mov)}
                      className="h-7 text-destructive hover:bg-destructive/10"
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

      {/* Modal: New Movement */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-lg bg-card border-border">
          <DialogHeader>
            <DialogTitle>Nova Movimentação</DialogTitle>
            <DialogDescription>
              Lance entradas, saídas ou atendimentos com atualização de estoque
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              {/* Movement Type Segmented Selector */}
              <FormField
                control={form.control}
                name="tipo"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tipo de Movimentação</FormLabel>
                    <div className="grid grid-cols-3 gap-2">
                      <Button
                        type="button"
                        variant={field.value === 'entrada' ? 'default' : 'outline'}
                        className={`text-xs ${
                          field.value === 'entrada'
                            ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                            : 'border-border'
                        }`}
                        onClick={() => field.onChange('entrada')}
                      >
                        <ArrowDownLeft className="mr-1 h-3.5 w-3.5" />
                        Entrada (+)
                      </Button>
                      <Button
                        type="button"
                        variant={field.value === 'saida' ? 'default' : 'outline'}
                        className={`text-xs ${
                          field.value === 'saida'
                            ? 'bg-red-600 text-white hover:bg-red-700'
                            : 'border-border'
                        }`}
                        onClick={() => field.onChange('saida')}
                      >
                        <ArrowUpRight className="mr-1 h-3.5 w-3.5" />
                        Saída (-)
                      </Button>
                      <Button
                        type="button"
                        variant={field.value === 'atendimento' ? 'default' : 'outline'}
                        className={`text-xs ${
                          field.value === 'atendimento'
                            ? 'bg-purple-600 text-white hover:bg-purple-700'
                            : 'border-border'
                        }`}
                        onClick={() => field.onChange('atendimento')}
                      >
                        <Wrench className="mr-1 h-3.5 w-3.5" />
                        Atendimento
                      </Button>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Item selection */}
              <FormField
                control={form.control}
                name="item"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Item / Produto{' '}
                      <span aria-hidden="true" className="text-primary">
                        *
                      </span>
                    </FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger className="bg-secondary/40">
                          <SelectValue placeholder="Selecione o produto..." />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="bg-card border-border max-h-56">
                        {items.map((it) => (
                          <SelectItem key={it.id} value={it.id}>
                            {it.nome} ({it.categoria} &bull; Est: {it.quantidade})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Customer selection (optional) */}
              <FormField
                control={form.control}
                name="cliente"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Cliente vinculado (opcional)</FormLabel>
                    <Select
                      value={field.value || 'none'}
                      onValueChange={(v) => field.onChange(v === 'none' ? '' : v)}
                    >
                      <FormControl>
                        <SelectTrigger className="bg-secondary/40">
                          <SelectValue placeholder="Nenhum cliente (venda rápida balcão)" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="bg-card border-border max-h-56">
                        <SelectItem value="none">Nenhum cliente</SelectItem>
                        {customers.map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.nome} {c.contato ? `(${c.contato})` : ''}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Quantity, Unit Price and Date */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <FormField
                  control={form.control}
                  name="quantidade"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Quantidade</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min="1"
                          value={field.value}
                          onChange={(e) => field.onChange(e.target.valueAsNumber || 1)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="valor_unitario"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Valor Unit. (R$)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          value={field.value}
                          onChange={(e) => field.onChange(e.target.valueAsNumber || 0)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="data"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Data</FormLabel>
                      <FormControl>
                        <Input type="date" required {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Computed Total Value Banner */}
              <div className="flex items-center justify-between rounded-lg bg-secondary/50 p-3 text-xs border border-border/60">
                <span className="text-muted-foreground font-medium">
                  Valor total da movimentação:
                </span>
                <span className="text-base font-bold text-foreground font-mono">
                  {formatBRL(totalCalculatedValue)}
                </span>
              </div>

              <FormField
                control={form.control}
                name="observacoes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Observações adicionais</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Motivo da saída, nota fiscal, garantia ou detalhes do atendimento"
                        rows={2}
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
                      Registrando...
                    </>
                  ) : (
                    'Confirmar Movimentação'
                  )}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Alert */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent className="bg-card border-border">
          <AlertDialogHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-destructive/15 text-destructive">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <AlertDialogTitle>Excluir movimentação?</AlertDialogTitle>
            </div>
            <AlertDialogDescription className="text-xs text-muted-foreground pt-2">
              Ao excluir esta movimentação de{' '}
              <strong className="text-foreground">{deleteTarget?.tipo}</strong> do item{' '}
              <strong className="text-foreground">
                {deleteTarget?.expand?.item?.nome || 'selecionado'}
              </strong>
              , o estoque será automaticamente estornado (revertido). Deseja continuar?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? 'Revertendo...' : 'Excluir e Reverter'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
