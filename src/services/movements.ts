import pb from '@/lib/pocketbase/client'
import type { Movement, MovementType } from '@/types/business'

export const movementsService = {
  async getAll(): Promise<Movement[]> {
    return pb.collection('movements').getFullList<Movement>({
      sort: '-data,-created',
      expand: 'item,cliente',
    })
  },

  async getRecent(limit: number = 6): Promise<Movement[]> {
    const res = await pb.collection('movements').getList<Movement>(1, limit, {
      sort: '-data,-created',
      expand: 'item,cliente',
    })
    return res.items
  },

  async create(data: {
    tipo: MovementType
    item: string
    cliente?: string | null
    quantidade: number
    valor?: number
    data?: string
    observacoes?: string
  }): Promise<Movement> {
    const ownerId = pb.authStore.record?.id
    if (!ownerId) throw new Error('Usuário não autenticado')

    return pb.collection('movements').create<Movement>(
      {
        owner: ownerId,
        tipo: data.tipo,
        item: data.item,
        cliente: data.cliente || null,
        quantidade: data.quantidade,
        valor: data.valor ?? 0,
        data: data.data || new Date().toISOString(),
        observacoes: data.observacoes || '',
      },
      {
        expand: 'item,cliente',
      },
    )
  },

  async delete(id: string): Promise<boolean> {
    return pb.collection('movements').delete(id)
  },
}
