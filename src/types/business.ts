export type CategoryType = 'Eletrônicos' | 'Eletrodomésticos' | 'Peças' | 'Serviços' | 'Outros'

export type MovementType = 'entrada' | 'saida' | 'atendimento'

export type WarrantyStatus = 'ativa' | 'avisando' | 'expirada'

import type { RecordModel } from 'pocketbase'

export interface Customer extends RecordModel {
  owner: string
  nome: string
  contato?: string
  observacoes?: string
}

export interface Item extends RecordModel {
  owner: string
  nome: string
  descricao?: string
  categoria: CategoryType
  quantidade: number
  preco: number
  data_compra: string
  garantia_dias: number
  foto?: string
}

export interface Movement extends RecordModel {
  owner: string
  tipo: MovementType
  item: string
  cliente?: string
  quantidade: number
  valor: number
  data: string
  observacoes?: string
  expand?: {
    item?: Item
    cliente?: Customer
  }
}

export interface WarrantyCalculation {
  status: WarrantyStatus
  diasRestantes: number
  percentualRestante: number
  dataFim: Date
  dataCompra: Date
  totalDias: number
}

/**
 * Calculates warranty status based on purchase date and warranty duration in days
 */
export function calculateWarranty(
  dataCompraStr: string,
  garantiaDias: number,
): WarrantyCalculation {
  const purchase = new Date(dataCompraStr)
  const totalDias = Math.max(1, garantiaDias || 90)

  // Calculate expiration date
  const end = new Date(purchase.getTime() + totalDias * 24 * 60 * 60 * 1000)
  const now = new Date()

  // Difference in days from now to expiration
  const diffTime = end.getTime() - now.getTime()
  const diasRestantes = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

  // Percent of warranty duration remaining (0 to 100)
  const elapsedDays = Math.max(0, (now.getTime() - purchase.getTime()) / (1000 * 60 * 60 * 24))
  const rawPercent = Math.max(0, Math.min(100, ((totalDias - elapsedDays) / totalDias) * 100))

  let status: WarrantyStatus = 'ativa'
  if (diasRestantes <= 0) {
    status = 'expirada'
  } else if (diasRestantes <= 30) {
    status = 'avisando'
  } else {
    status = 'ativa'
  }

  return {
    status,
    diasRestantes,
    percentualRestante: Math.round(rawPercent),
    dataFim: end,
    dataCompra: purchase,
    totalDias,
  }
}

export function formatBRL(value: number | undefined | null): string {
  const num = Number(value) || 0
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(num)
}

export function formatDateBR(dateStr: string | Date | undefined | null): string {
  if (!dateStr) return '—'
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return '—'
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(d)
}
