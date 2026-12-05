import pb from '@/lib/pocketbase/client'
import type { Item, CategoryType } from '@/types/business'

export const itemsService = {
  async getAll(): Promise<Item[]> {
    return pb.collection('items').getFullList<Item>({
      sort: '-created',
    })
  },

  async getById(id: string): Promise<Item> {
    return pb.collection('items').getOne<Item>(id)
  },

  async create(
    formData:
      | FormData
      | {
          nome: string
          descricao?: string
          categoria: CategoryType
          quantidade: number
          preco?: number
          data_compra: string
          garantia_dias: number
          foto?: File | null
        },
  ): Promise<Item> {
    const ownerId = pb.authStore.record?.id
    if (!ownerId) throw new Error('Usuário não autenticado')

    if (formData instanceof FormData) {
      if (!formData.get('owner')) {
        formData.append('owner', ownerId)
      }
      return pb.collection('items').create<Item>(formData)
    }

    const body = new FormData()
    body.append('owner', ownerId)
    body.append('nome', formData.nome)
    if (formData.descricao) body.append('descricao', formData.descricao)
    body.append('categoria', formData.categoria)
    body.append('quantidade', String(formData.quantidade ?? 0))
    body.append('preco', String(formData.preco ?? 0))
    body.append('data_compra', formData.data_compra)
    body.append('garantia_dias', String(formData.garantia_dias ?? 90))
    if (formData.foto) {
      body.append('foto', formData.foto)
    }

    return pb.collection('items').create<Item>(body)
  },

  async update(
    id: string,
    formData:
      | FormData
      | {
          nome?: string
          descricao?: string
          categoria?: CategoryType
          quantidade?: number
          preco?: number
          data_compra?: string
          garantia_dias?: number
          foto?: File | null
        },
  ): Promise<Item> {
    if (formData instanceof FormData) {
      return pb.collection('items').update<Item>(id, formData)
    }

    const body = new FormData()
    if (formData.nome !== undefined) body.append('nome', formData.nome)
    if (formData.descricao !== undefined) body.append('descricao', formData.descricao)
    if (formData.categoria !== undefined) body.append('categoria', formData.categoria)
    if (formData.quantidade !== undefined) body.append('quantidade', String(formData.quantidade))
    if (formData.preco !== undefined) body.append('preco', String(formData.preco))
    if (formData.data_compra !== undefined) body.append('data_compra', formData.data_compra)
    if (formData.garantia_dias !== undefined)
      body.append('garantia_dias', String(formData.garantia_dias))
    if (formData.foto) {
      body.append('foto', formData.foto)
    }

    return pb.collection('items').update<Item>(id, body)
  },

  async delete(id: string): Promise<boolean> {
    const movements = await pb.collection('movements').getList(1, 1, {
      filter: `item = '${id}'`,
    })
    if (movements.totalItems > 0) {
      throw new Error(
        'Não é possível excluir este item pois existem movimentações registradas para ele.',
      )
    }
    return pb.collection('items').delete(id)
  },

  getItemImageUrl(item: Item): string | null {
    if (!item.foto) return null
    return pb.files.getURL(item, item.foto)
  },
}
