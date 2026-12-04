import { format, parseISO } from 'date-fns'

/**
 * Universal Date Formatter for SmartTracker
 * Always formats dates in DD/MM/YYYY as strictly requested by the user.
 * e.g. '2026-11-30' -> '30/11/2026'
 */
export function formatDateDDMMYYYY(dateInput: string | Date | number | null | undefined): string {
  if (!dateInput) return ''
  try {
    if (typeof dateInput === 'string') {
      // If already DD/MM/YYYY
      if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateInput)) {
        return dateInput
      }
      // Quick parse for YYYY-MM-DD
      const parts = dateInput.split('T')[0].split('-')
      if (parts.length === 3 && parts[0].length === 4) {
        return `${parts[2]}/${parts[1]}/${parts[0]}`
      }
      const parsed = parseISO(dateInput)
      if (!isNaN(parsed.getTime())) {
        return format(parsed, 'dd/MM/yyyy')
      }
    }
    const d = dateInput instanceof Date ? dateInput : new Date(dateInput)
    if (!isNaN(d.getTime())) {
      return format(d, 'dd/MM/yyyy')
    }
    return String(dateInput)
  } catch {
    return String(dateInput)
  }
}

export function formatDateTimeDDMMYYYY(dateInput: string | Date | number | null | undefined): string {
  if (!dateInput) return ''
  try {
    const d = dateInput instanceof Date ? dateInput : (typeof dateInput === 'string' ? parseISO(dateInput) : new Date(dateInput))
    if (!isNaN(d.getTime())) {
      return format(d, 'dd/MM/yyyy hh:mm a')
    }
    return formatDateDDMMYYYY(dateInput)
  } catch {
    return formatDateDDMMYYYY(dateInput)
  }
}

/**
 * Formats a timestamp with full weekday name, DD/MM/YYYY date, and 12-hour time in IST.
 * e.g. 'सोमवार, 30/11/2026 • 07:46 PM'
 */
export function formatFullDayDateTime(dateInput: string | Date | number | null | undefined): string {
  if (!dateInput) return ''
  try {
    const d = dateInput instanceof Date ? dateInput : new Date(dateInput)
    if (isNaN(d.getTime())) return String(dateInput)

    const weekday = d.toLocaleDateString('hi-IN', {
      weekday: 'long',
      timeZone: 'Asia/Kolkata'
    })
    const datePart = d.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      timeZone: 'Asia/Kolkata'
    })
    const timePart = d.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      timeZone: 'Asia/Kolkata'
    }).toUpperCase()

    return `${weekday}, ${datePart} • ${timePart}`
  } catch {
    return formatDateDDMMYYYY(dateInput)
  }
}

/**
 * Formats seconds (or minutes when isMinutes=true) into human readable "8h 45m" or "45m".
 */
export function formatWorkingHours(value: number | null | undefined, isMinutes: boolean = false): string {
  const rawSec = Math.max(0, Math.round(Number(value) || 0) * (isMinutes ? 60 : 1))
  if (rawSec === 0) return '0m'
  const totalMins = Math.floor(rawSec / 60)
  const hrs = Math.floor(totalMins / 60)
  const mins = totalMins % 60
  if (hrs > 0 && mins > 0) return `${hrs}h ${mins}m`
  if (hrs > 0) return `${hrs}h 0m`
  return `${Math.max(1, mins)}m`
}

/**
 * Formats a stopwatch duration in seconds as HH:MM:SS.
 */
export function formatStopwatch(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds || 0))
  const h = String(Math.floor(safe / 3600)).padStart(2, '0')
  const m = String(Math.floor((safe % 3600) / 60)).padStart(2, '0')
  const s = String(safe % 60).padStart(2, '0')
  return `${h}:${m}:${s}`
}

/**
 * Formats an ISO timestamp into 12-hour IST time (e.g. "09:15 AM").
 */
export function formatTime12hIST(dateInput: string | Date | number | null | undefined): string {
  if (!dateInput) return ''
  try {
    const d = dateInput instanceof Date ? dateInput : new Date(dateInput)
    if (isNaN(d.getTime())) return ''
    return d.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      timeZone: 'Asia/Kolkata'
    }).toUpperCase()
  } catch {
    return ''
  }
}
