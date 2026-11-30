import type { TranslationValues } from '@/lib/i18n'

export type TranslateFn = (source: string, values?: TranslationValues) => string

export interface HomeColorOption {
  label: string
  value: string
  darkValue: string
}

export function getHomeColorOptions(t: TranslateFn): HomeColorOption[] {
  // Each accent keeps its saved light value and uses a coordinated surface in dark mode.
  return [
    { label: t('Putih'), value: '#ffffff', darkValue: '#272729' },
    { label: t('Perkamen'), value: '#f5f5f7', darkValue: '#303033' },
    { label: t('Biru Lembut'), value: '#e8f2ff', darkValue: '#26364a' },
    { label: t('Biru Langit'), value: '#eaf6ff', darkValue: '#263949' },
    { label: t('Kuning Amber Lembut'), value: '#fff8e6', darkValue: '#403721' },
    { label: t('Hijau Mint Lembut'), value: '#eafaf1', darkValue: '#263d32' },
    { label: t('Merah Mawar'), value: '#fff0f2', darkValue: '#432d34' },
    { label: t('Lavendel'), value: '#f2edff', darkValue: '#352f45' },
    { label: t('Persik'), value: '#fff0e6', darkValue: '#453329' },
    { label: t('Hijau Kebiruan'), value: '#e6f7f7', darkValue: '#263d40' },
    { label: t('Hijau Sage'), value: '#edf4e8', darkValue: '#323c29' },
    { label: t('Perak'), value: '#eceff1', darkValue: '#30363b' },
  ]
}

const DARK_ACCENT_MAP: Record<string, string> = {
  '#ffffff': '#272729',
  '#f5f5f7': '#303033',
  '#e8f2ff': '#26364a',
  '#eaf6ff': '#263949',
  '#fff8e6': '#403721',
  '#eafaf1': '#263d32',
  '#fff0f2': '#432d34',
  '#f2edff': '#352f45',
  '#fff0e6': '#453329',
  '#e6f7f7': '#263d40',
  '#edf4e8': '#323c29',
  '#eceff1': '#30363b',
}

export function getAccentSurface(value: string, isDarkMode: boolean): string {
  if (!isDarkMode) return value
  return DARK_ACCENT_MAP[(value || '#ffffff').toLowerCase()] ?? '#272729'
}

export function formatDate(dateStr: string, locale: string): string {
  try {
    const d = new Date(dateStr)
    return d.toLocaleDateString(locale, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
  } catch {
    return dateStr
  }
}

export function formatDateOnly(dateStr: string, locale: string): string {
  try {
    const d = new Date(dateStr)
    return d.toLocaleDateString(locale, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  } catch {
    return dateStr
  }
}

export function formatNoteDate(dateStr: string | undefined, locale: string, t: TranslateFn): string {
  if (!dateStr) return ''
  try {
    const d = new Date(dateStr)
    const now = new Date()
    const isToday = d.toDateString() === now.toDateString()
    const yesterday = new Date(now)
    yesterday.setDate(yesterday.getDate() - 1)
    const isYesterday = d.toDateString() === yesterday.toDateString()

    if (isToday) return t('Hari ini')
    if (isYesterday) return t('Kemarin')
    return d.toLocaleDateString(locale, {
      day: 'numeric',
      month: 'short',
      year: d.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
    })
  } catch {
    return dateStr
  }
}
