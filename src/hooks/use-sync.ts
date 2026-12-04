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
    const mountedAt = Date.now()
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

    // Delay initial background pulse check so it doesn't contend with cold initial page data fetch
    const initialPulseTimer = setTimeout(checkPulse, 5000)
    const pulseInterval = setInterval(checkPulse, 5000)

    const fallbackInterval = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return
      callbackRef.current()
    }, 30000)

    const handleFocusOrVisible = () => {
      if (document.visibilityState === 'hidden') return
      if (Date.now() - mountedAt < 2500) return
      checkPulse()
      callbackRef.current()
    }
    window.addEventListener('focus', handleFocusOrVisible)
    document.addEventListener('visibilitychange', handleFocusOrVisible)

    return () => {
      channel?.close()
      clearTimeout(initialPulseTimer)
      clearInterval(pulseInterval)
      clearInterval(fallbackInterval)
      window.removeEventListener('focus', handleFocusOrVisible)
      document.removeEventListener('visibilitychange', handleFocusOrVisible)
    }
  }, [keysKey])
}
