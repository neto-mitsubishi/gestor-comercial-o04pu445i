import pb from '@/lib/pocketbase/client'
import type { Customer } from '@/types/business'

export const customersService = {
  async getAll(): Promise<Customer[]> {
    return pb.collection('customers').getFullList<Customer>({
      sort: '-created',
    })
  },

  async getById(id: string): Promise<Customer> {
    return pb.collection('customers').getOne<Customer>(id)
  },

  async create(data: { nome: string; contato?: string; observacoes?: string }): Promise<Customer> {
    const ownerId = pb.authStore.record?.id
    if (!ownerId) throw new Error('Usuário não autenticado')
    return pb.collection('customers').create<Customer>({
      ...data,
      owner: ownerId,
    })
  },

  async update(
    id: string,
    data: { nome?: string; contato?: string; observacoes?: string },
  ): Promise<Customer> {
    return pb.collection('customers').update<Customer>(id, data)
  },

  async delete(id: string): Promise<boolean> {
    // Check if there are related movements before deleting
    const movements = await pb.collection('movements').getList(1, 1, {
      filter: `cliente = '${id}'`,
    })
    if (movements.totalItems > 0) {
      throw new Error(
        'Não é possível excluir este cliente pois existem movimentações vinculadas a ele.',
      )
    }
    return pb.collection('customers').delete(id)
  },
}
