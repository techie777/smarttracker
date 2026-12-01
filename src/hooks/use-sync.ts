import { useEffect, useRef } from 'react'

/**
 * useSyncRegistry Hook
 * 
 * Listens for 'smart_sync' events from any tab and triggers a re-fetch.
 * Also polls the authoritative server SyncPulse version with no-store caching
 * so Admin and Vendor portals always reflect real-time DB changes without stale data.
 */
export function useSyncRegistry(callback: () => void, keys: string[] = []) {
  const callbackRef = useRef(callback)
  callbackRef.current = callback
  const keysKey = JSON.stringify(keys)

  useEffect(() => {
    const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('smart_sync') : null

    const handleMessage = (event: MessageEvent) => {
      if (keys.length > 0 && event.data?.key && !keys.includes(event.data.key)) {
        return
      }
      callbackRef.current()
    }

    if (channel) {
      channel.onmessage = handleMessage
    }

    let lastPulse = -1
    const checkPulse = async () => {
      if (typeof document !== 'undefined' && document.hidden) return
      try {
        const res = await fetch('/api/sync/pulse', { cache: 'no-store' })
        if (!res.ok) return
        const { version } = await res.json()
        if (lastPulse !== -1 && version !== lastPulse) {
          callbackRef.current()
        }
        lastPulse = version
      } catch {
        // Ignore transient network errors
      }
    }

    const pulseInterval = setInterval(checkPulse, 3500)
    checkPulse()

    const fallbackInterval = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return
      callbackRef.current()
    }, 30000)

    const handleFocusOrVisible = () => {
      if (document.visibilityState === 'hidden') return
      checkPulse()
      callbackRef.current()
    }
    window.addEventListener('focus', handleFocusOrVisible)
    document.addEventListener('visibilitychange', handleFocusOrVisible)

    return () => {
      channel?.close()
      clearInterval(pulseInterval)
      clearInterval(fallbackInterval)
      window.removeEventListener('focus', handleFocusOrVisible)
      document.removeEventListener('visibilitychange', handleFocusOrVisible)
    }
  }, [keysKey])
}
