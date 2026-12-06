import type { RecordModel } from 'pocketbase'

export type LicenseStatus = 'ativa' | 'vitalicia' | 'pendente' | 'vencida' | 'bloqueada'

export interface LicenseInfo {
  status: LicenseStatus
  /** true quando a conta pode usar o sistema */
  liberada: boolean
  ate: Date | null
  diasRestantes: number | null
}

export interface LicenseFields {
  bloqueado?: boolean
  licenca_vitalicia?: boolean
  licenca_ate?: string
}

/** Mesma regra do banco (pocketbase/migrations/0003): bloqueio > vitalícia > data de validade. */
export function getLicense(rec: (RecordModel & LicenseFields) | LicenseFields | null): LicenseInfo {
  if (!rec) return { status: 'pendente', liberada: false, ate: null, diasRestantes: null }
  const ate = rec.licenca_ate ? new Date(rec.licenca_ate.replace(' ', 'T')) : null
  const valida = ate && !isNaN(ate.getTime()) ? ate : null
  const diasRestantes = valida ? Math.ceil((valida.getTime() - Date.now()) / 864e5) : null

  if (rec.bloqueado) return { status: 'bloqueada', liberada: false, ate: valida, diasRestantes }
  if (rec.licenca_vitalicia)
    return { status: 'vitalicia', liberada: true, ate: valida, diasRestantes }
  if (valida && valida.getTime() > Date.now())
    return { status: 'ativa', liberada: true, ate: valida, diasRestantes }
  if (valida) return { status: 'vencida', liberada: false, ate: valida, diasRestantes }
  return { status: 'pendente', liberada: false, ate: null, diasRestantes: null }
}

export const LICENSE_LABEL: Record<LicenseStatus, string> = {
  ativa: 'Ativa',
  vitalicia: 'Vitalícia',
  pendente: 'Aguardando ativação',
  vencida: 'Vencida',
  bloqueada: 'Bloqueada',
}

/** Só números. */
export const onlyDigits = (v: string) => v.replace(/\D/g, '')

export function isValidCPF(value: string): boolean {
  const cpf = onlyDigits(value)
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return false
  for (const len of [9, 10]) {
    let soma = 0
    for (let i = 0; i < len; i++) soma += Number(cpf[i]) * (len + 1 - i)
    const r = (soma * 10) % 11
    if ((r === 10 ? 0 : r) !== Number(cpf[len])) return false
  }
  return true
}

export function formatCPF(value: string): string {
  const d = onlyDigits(value).slice(0, 11)
  return d
    .replace(/^(\d{3})(\d)/, '$1.$2')
    .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1-$2')
}

export function formatPhone(value: string): string {
  const d = onlyDigits(value).slice(0, 11)
  if (d.length <= 2) return d.length ? `(${d}` : ''
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
}
