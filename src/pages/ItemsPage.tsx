import { useEffect, useState, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Package,
  Search,
  Plus,
  Edit2,
  Trash2,
  Upload,
  Calendar,
  Shield,
  Loader2,
  AlertTriangle,
  Image as ImageIcon,
} from 'lucide-react'
import { itemsService } from '@/services/items'
import { useRealtime } from '@/hooks/use-realtime'
import type { Item, CategoryType, WarrantyStatus } from '@/types/business'
import { calculateWarranty, formatBRL, formatDateBR } from '@/types/business'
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

const CATEGORIES: CategoryType[] = [
  'Eletrônicos',
  'Eletrodomésticos',
  'Peças',
  'Serviços',
  'Outros',
]

const itemSchema = z.object({
  nome: z.string().min(2, 'Informe o nome do item/produto'),
  descricao: z.string().optional(),
  categoria: z.enum(['Eletrônicos', 'Eletrodomésticos', 'Peças', 'Serviços', 'Outros']),
  quantidade: z.number().min(0, 'Quantidade não pode ser negativa'),
  preco: z.number().min(0, 'Preço deve ser positivo'),
  data_compra: z.string().min(1, 'Informe a data de compra'),
  garantia_dias: z.number().min(1, 'Garantia deve ser de pelo menos 1 dia'),
})

type ItemFormValues = z.infer<typeof itemSchema>

export default function ItemsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [items, setItems] = useState<Item[]>([])
  const [loading, setLoading] = useState(true)

  // Filters state
  const [search, setSearch] = useState(searchParams.get('q') || '')
  const [selectedCategory, setSelectedCategory] = useState<string>('todos')
  const [selectedWarrantyStatus, setSelectedWarrantyStatus] = useState<string>('todas')
  const [onlyOutOfStock, setOnlyOutOfStock] = useState(false)

  // Modal / Delete state
  const [modalOpen, setModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<Item | null>(null)
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Item | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => {
    document.title = `Itens e Produtos | ${APP_SHORT_NAME}`
  }, [])

  const form = useForm<ItemFormValues>({
    resolver: zodResolver(itemSchema),
    mode: 'onTouched',
    defaultValues: {
      nome: '',
      descricao: '',
      categoria: 'Eletrônicos',
      quantidade: 1,
      preco: 0,
      data_compra: new Date().toISOString().split('T')[0],
      garantia_dias: 90,
    },
  })

  const loadItems = async () => {
    try {
      const list = await itemsService.getAll()
      setItems(list)
    } catch (err) {
      toast.error('Erro ao buscar lista de itens')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadItems()
  }, [])

  useRealtime<Item>('items', () => loadItems())

  // Check URL query param ?novo=true or ?q=
  useEffect(() => {
    if (searchParams.get('novo') === 'true') {
      handleOpenCreate()
      const newParams = new URLSearchParams(searchParams)
      newParams.delete('novo')
      setSearchParams(newParams, { replace: true })
    }
    const qParam = searchParams.get('q')
    if (qParam !== null && qParam !== undefined) {
      setSearch(qParam)
    }
  }, [searchParams])

  // Filtered Items logic
  const filteredItems = useMemo(() => {
    const q = search.toLowerCase().trim()
    return items.filter((item) => {
      // Search match
      if (q) {
        const matchesName = item.nome.toLowerCase().includes(q)
        const matchesDesc = (item.descricao || '').toLowerCase().includes(q)
        if (!matchesName && !matchesDesc) return false
      }

      // Category match
      if (selectedCategory !== 'todos' && item.categoria !== selectedCategory) {
        return false
      }

      // Out of stock match
      if (onlyOutOfStock) {
        if (item.categoria === 'Serviços' || (Number(item.quantidade) || 0) > 0) {
          return false
        }
      }

      // Warranty status match
      if (selectedWarrantyStatus !== 'todas') {
        const w = calculateWarranty(item.data_compra, item.garantia_dias)
        if (w.status !== (selectedWarrantyStatus as WarrantyStatus)) {
          return false
        }
      }

      return true
    })
  }, [items, search, selectedCategory, selectedWarrantyStatus, onlyOutOfStock])

  const handleOpenCreate = () => {
    setEditingItem(null)
    setPhotoFile(null)
    setPhotoPreview(null)
    form.reset({
      nome: '',
      descricao: '',
      categoria: 'Eletrônicos',
      quantidade: 1,
      preco: 0,
      data_compra: new Date().toISOString().split('T')[0],
      garantia_dias: 90,
    })
    setModalOpen(true)
  }

  const handleOpenEdit = (it: Item) => {
    setEditingItem(it)
    setPhotoFile(null)
    setPhotoPreview(itemsService.getItemImageUrl(it))
    const formattedDate =
      (it.data_compra || '').split('T')[0] || new Date().toISOString().split('T')[0]
    form.reset({
      nome: it.nome,
      descricao: it.descricao || '',
      categoria: it.categoria,
      quantidade: it.quantidade ?? 0,
      preco: it.preco ?? 0,
      data_compra: formattedDate,
      garantia_dias: it.garantia_dias ?? 90,
    })
    setModalOpen(true)
  }

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > 2 * 1024 * 1024) {
      toast.error('A imagem deve ter no máximo 2MB.')
      return
    }

    setPhotoFile(file)
    const reader = new FileReader()
    reader.onload = (event) => {
      setPhotoPreview(event.target?.result as string)
    }
    reader.readAsDataURL(file)
  }

  const onSubmit = async (values: ItemFormValues) => {
    try {
      if (editingItem) {
        await itemsService.update(editingItem.id, {
          nome: values.nome,
          descricao: values.descricao,
          categoria: values.categoria,
          quantidade: values.quantidade,
          preco: values.preco,
          data_compra: values.data_compra,
          garantia_dias: values.garantia_dias,
          foto: photoFile,
        })
        toast.success(`Item "${values.nome}" atualizado!`)
      } else {
        await itemsService.create({
          nome: values.nome,
          descricao: values.descricao,
          categoria: values.categoria,
          quantidade: values.quantidade,
          preco: values.preco,
          data_compra: values.data_compra,
          garantia_dias: values.garantia_dias,
          foto: photoFile,
        })
        toast.success(`Item "${values.nome}" cadastrado com sucesso!`)
      }
      setModalOpen(false)
      loadItems()
    } catch (err) {
      toast.error(getErrorMessage(err))
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setIsDeleting(true)
    try {
      await itemsService.delete(deleteTarget.id)
      toast.success(`Item "${deleteTarget.nome}" excluído com sucesso.`)
      setDeleteTarget(null)
      loadItems()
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
            Cadastro de Itens e Produtos
          </h2>
          <p className="text-xs text-muted-foreground">
            Controle de produtos, peças e serviços com cálculo dinâmico de garantias
          </p>
        </div>
        <Button
          onClick={handleOpenCreate}
          className="bg-primary text-primary-foreground font-medium self-start sm:self-auto"
        >
          <Plus className="mr-1.5 h-4 w-4" />
          Novo Item
        </Button>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-wrap items-center gap-3 bg-card p-3 rounded-xl border border-border/70">
        {/* Search */}
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Buscar por nome ou descrição..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-secondary/50 border-border/80 h-9 text-xs"
          />
        </div>

        {/* Category filter */}
        <div className="w-40">
          <Select value={selectedCategory} onValueChange={setSelectedCategory}>
            <SelectTrigger className="h-9 text-xs bg-secondary/50 border-border/80">
              <SelectValue placeholder="Categoria" />
            </SelectTrigger>
            <SelectContent className="bg-card border-border">
              <SelectItem value="todos">Todas Categorias</SelectItem>
              {CATEGORIES.map((cat) => (
                <SelectItem key={cat} value={cat}>
                  {cat}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Warranty status filter */}
        <div className="w-40">
          <Select value={selectedWarrantyStatus} onValueChange={setSelectedWarrantyStatus}>
            <SelectTrigger className="h-9 text-xs bg-secondary/50 border-border/80">
              <SelectValue placeholder="Garantia" />
            </SelectTrigger>
            <SelectContent className="bg-card border-border">
              <SelectItem value="todas">Todas Garantias</SelectItem>
              <SelectItem value="ativa">Ativa (&gt; 30d)</SelectItem>
              <SelectItem value="avisando">Avisando (0–30d)</SelectItem>
              <SelectItem value="expirada">Expirada</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Out of stock toggle button */}
        <Button
          type="button"
          variant={onlyOutOfStock ? 'destructive' : 'outline'}
          size="sm"
          onClick={() => setOnlyOutOfStock((prev) => !prev)}
          className="h-9 text-xs"
        >
          {onlyOutOfStock ? '✓ Em Falta' : 'Apenas Em Falta'}
        </Button>

        <span className="text-xs text-muted-foreground ml-auto hidden md:inline">
          {filteredItems.length} item(ns)
        </span>
      </div>

      {/* Grid of Product Cards */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-64 rounded-xl bg-card animate-pulse" />
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 text-center rounded-2xl border border-dashed border-border bg-card/40 space-y-3">
          <Package className="h-10 w-10 text-muted-foreground" />
          <div className="space-y-1">
            <p className="text-base font-semibold text-foreground">Nenhum item encontrado</p>
            <p className="text-xs text-muted-foreground max-w-xs">
              Tente redefinir os filtros aplicados ou cadastre um novo produto ou peça.
            </p>
          </div>
          <Button
            onClick={handleOpenCreate}
            size="sm"
            className="bg-primary text-primary-foreground"
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Cadastrar Item
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredItems.map((item) => {
            const warranty = calculateWarranty(item.data_compra, item.garantia_dias)
            const imageUrl = itemsService.getItemImageUrl(item)
            const isOutOfStock =
              item.categoria !== 'Serviços' && (Number(item.quantidade) || 0) <= 0

            const warrantyBadgeConfig = {
              ativa: {
                label: `Ativa • ${warranty.diasRestantes} dias`,
                className: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30',
              },
              avisando: {
                label: `Avisando • ${warranty.diasRestantes} dias`,
                className: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
              },
              expirada: {
                label: 'Expirada',
                className: 'bg-red-500/15 text-red-400 border-red-500/30',
              },
            }[warranty.status]

            return (
              <div
                key={item.id}
                className="group relative flex flex-col justify-between overflow-hidden rounded-xl border border-border/80 bg-card p-4 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-primary/50 hover:shadow-lg"
              >
                {/* Photo & Category Badge */}
                <div className="relative mb-3 flex h-40 w-full items-center justify-center overflow-hidden rounded-lg bg-secondary/40">
                  {imageUrl ? (
                    <img
                      src={imageUrl}
                      alt={item.nome}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-muted-foreground">
                      <ImageIcon className="h-10 w-10 opacity-40 mb-1" />
                      <span className="text-[11px] uppercase tracking-wider">Sem foto</span>
                    </div>
                  )}

                  {/* Category chip top left */}
                  <span className="absolute left-2 top-2 rounded-md bg-background/80 px-2 py-0.5 text-[10px] font-medium text-foreground backdrop-blur-sm border border-border/60">
                    {item.categoria}
                  </span>

                  {/* Stock tag top right */}
                  {isOutOfStock ? (
                    <span className="absolute right-2 top-2 rounded-md bg-destructive px-2 py-0.5 text-[10px] font-bold text-destructive-foreground">
                      Em falta
                    </span>
                  ) : item.categoria !== 'Serviços' ? (
                    <span className="absolute right-2 top-2 rounded-md bg-cyan-950/80 px-2 py-0.5 text-[10px] font-semibold text-cyan-300 backdrop-blur-sm border border-cyan-500/30">
                      {item.quantidade} em estoque
                    </span>
                  ) : (
                    <span className="absolute right-2 top-2 rounded-md bg-purple-950/80 px-2 py-0.5 text-[10px] font-semibold text-purple-300 backdrop-blur-sm border border-purple-500/30">
                      Serviço
                    </span>
                  )}
                </div>

                {/* Content details */}
                <div className="space-y-2">
                  <div className="flex flex-col">
                    <h3
                      className="font-semibold text-sm text-foreground line-clamp-1"
                      title={item.nome}
                    >
                      {item.nome}
                    </h3>
                    <p className="text-xs text-muted-foreground line-clamp-2 min-h-[32px] mt-0.5">
                      {item.descricao || 'Nenhuma descrição detalhada informada.'}
                    </p>
                  </div>

                  {/* Price & Purchase date */}
                  <div className="flex items-center justify-between text-xs pt-1 border-t border-border/50">
                    <span className="text-base font-bold text-foreground">
                      {formatBRL(item.preco)}
                    </span>
                    <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {formatDateBR(item.data_compra)}
                    </span>
                  </div>

                  {/* Warranty Badge */}
                  <div className="pt-1">
                    <Badge
                      variant="outline"
                      className={`w-full justify-center text-xs py-1 ${warrantyBadgeConfig.className}`}
                    >
                      <Shield className="mr-1 h-3 w-3" />
                      {warrantyBadgeConfig.label}
                    </Badge>
                  </div>
                </div>

                {/* Action buttons (always accessible, lifted on hover) */}
                <div className="flex items-center justify-end gap-1 border-t border-border/60 pt-3 mt-3">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleOpenEdit(item)}
                    className="h-8 text-xs text-muted-foreground hover:text-foreground"
                    aria-label={`Editar ${item.nome}`}
                  >
                    <Edit2 className="mr-1 h-3.5 w-3.5" />
                    Editar
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDeleteTarget(item)}
                    className="h-8 text-xs text-destructive hover:bg-destructive/10"
                    aria-label={`Excluir ${item.nome}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Modal: Create / Edit Item */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-xl max-h-[90dvh] overflow-y-auto bg-card border-border">
          <DialogHeader>
            <DialogTitle>{editingItem ? 'Editar Item' : 'Novo Item / Produto'}</DialogTitle>
            <DialogDescription>
              Cadastre as especificações, quantidade, preço e prazo de garantia do item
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
                      Nome do item{' '}
                      <span aria-hidden="true" className="text-primary">
                        *
                      </span>
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Ex: Smartphone Galaxy A54 256GB"
                        autoComplete="off"
                        required
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="categoria"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Categoria{' '}
                        <span aria-hidden="true" className="text-primary">
                          *
                        </span>
                      </FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger className="bg-secondary/40">
                            <SelectValue placeholder="Selecione..." />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="bg-card border-border">
                          {CATEGORIES.map((cat) => (
                            <SelectItem key={cat} value={cat}>
                              {cat}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="preco"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Preço unitário (R$)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder="0,00"
                          value={field.value}
                          onChange={(e) => field.onChange(e.target.valueAsNumber || 0)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="quantidade"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Quantidade em estoque</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min="0"
                          placeholder="0"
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
                  name="data_compra"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Data de compra</FormLabel>
                      <FormControl>
                        <Input type="date" required {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="garantia_dias"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Garantia (dias)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min="1"
                          placeholder="90"
                          required
                          value={field.value}
                          onChange={(e) => field.onChange(e.target.valueAsNumber || 1)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="descricao"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Descrição do produto / detalhes</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Número de série, modelo, voltagem ou condições"
                        rows={2}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Photo Upload with Live Preview */}
              <div>
                <label
                  htmlFor="item-photo-upload"
                  className="text-sm font-medium text-foreground block mb-1.5"
                >
                  Foto do item (opcional, máx 2MB)
                </label>
                <div className="flex items-center gap-4">
                  {photoPreview ? (
                    <div className="relative h-20 w-20 overflow-hidden rounded-lg border border-border">
                      <img
                        src={photoPreview}
                        alt="Prévia da foto"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="flex h-20 w-20 items-center justify-center rounded-lg border border-dashed border-border bg-secondary/40 text-muted-foreground">
                      <Upload className="h-6 w-6 opacity-60" />
                    </div>
                  )}

                  <div className="flex-1">
                    <Input
                      id="item-photo-upload"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handlePhotoSelect}
                      className="cursor-pointer file:cursor-pointer text-xs"
                    />
                    <p className="text-[11px] text-muted-foreground mt-1">
                      Formatos suportados: JPG, PNG ou WebP.
                    </p>
                  </div>
                </div>
              </div>

              <DialogFooter className="gap-2 sm:gap-0 pt-3">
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
                  ) : editingItem ? (
                    'Salvar Alterações'
                  ) : (
                    'Cadastrar Item'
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
              <AlertDialogTitle>Excluir item?</AlertDialogTitle>
            </div>
            <AlertDialogDescription className="text-xs text-muted-foreground pt-2">
              Deseja realmente excluir{' '}
              <strong className="text-foreground">{deleteTarget?.nome}</strong>? Itens com
              movimentações de estoque não podem ser excluídos para manter o histórico íntegro.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? 'Excluindo...' : 'Excluir Item'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
