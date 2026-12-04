import i18n from 'i18next'
import { toast } from 'sonner'
import { ApiError } from './api'

export const rel = (iso: string) => {
  const rtf = new Intl.RelativeTimeFormat(i18n.language, { numeric: 'auto' })
  const s = (new Date(iso).getTime() - Date.now()) / 1000
  const a = Math.abs(s)
  if (a < 45) return rtf.format(0, 'second')
  if (a < 3600) return rtf.format(Math.round(s / 60), 'minute')
  if (a < 86400) return rtf.format(Math.round(s / 3600), 'hour')
  return rtf.format(Math.round(s / 86400), 'day')
}

export const num = (n: number) => new Intl.NumberFormat(i18n.language).format(n)

// Backend errors are mapped by code; unknown codes fall back to the generic message.
export function errorText(e: unknown) {
  const code = e instanceof ApiError ? e.code : undefined
  const key = `error.${code}`
  return i18n.exists(key) ? i18n.t(key as 'error.generic') : i18n.t('error.generic')
}

export const toastError = (e: unknown) => toast.error(errorText(e))

// Accent- and case-insensitive; the backend must fold the same way or matches are found but not highlighted.
// Internal row key the backend requires in every sheet; never shown in forms. Cells match headers by position, so hide it, never drop it.
export const ID_HEADER = '_id'
export const fold = (s: string) => [...s].map((c) => [...c.normalize('NFD')][0]!).join('').toLowerCase()
export const orgSlug = (name: string) => `${fold(name).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${crypto.randomUUID().slice(0, 6)}`
export const MAX_ORGS = 3 // must match organizationLimit in relay-backend/src/lib/auth.ts
