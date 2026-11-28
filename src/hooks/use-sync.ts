import { useEffect } from 'react'

/**
 * useSyncRegistry Hook
 * 
 * Listens for 'smart_sync' events from any tab and triggers a re-fetch.
 * Also implements a fallback interval for cross-session/cross-browser eventually-consistent sync.
 */
export function useSyncRegistry(callback: () => void, keys: string[] = []) {
  useEffect(() => {
    // 1. Listen for Broadcast Events (Instant Cross-Tab Sync)
    const channel = new BroadcastChannel('smart_sync')
    
    const handleMessage = (event: MessageEvent) => {
      // If keys are provided, only sync if the broadcast key matches
      if (keys.length > 0 && event.data?.key && !keys.includes(event.data.key)) {
        return
      }
      
      console.log(`[SmartSync] Signal received for ${event.data?.key || 'all'}. Re-fetching...`)
      callback()
    }
    
    channel.onmessage = handleMessage
    
    // 2. Global Pulse Listener (Cross-Account/Cross-Browser Sync)
    // Every 3 seconds, check the registry version on the server
    let lastPulse = -1
    const checkPulse = async () => {
      try {
        const res = await fetch('/api/sync/pulse')
        if (!res.ok) return
        const { version } = await res.json()
        if (lastPulse !== -1 && version > lastPulse) {
          console.log(`[SmartSync] Pulse version ${version} > ${lastPulse}. Triggering global refresh...`)
          callback()
        }
        lastPulse = version
      } catch (e) {
        // Silently handle offline/failure
      }
    }

    const pulseInterval = setInterval(checkPulse, 3000)
    checkPulse() // Initial check

    // 3. Fallback Interval (Eventual Consistency)
    // Every 30 seconds, force a refresh regardless of pulse
    const fallbackInterval = setInterval(() => {
      callback()
    }, 30000)

    // 4. Window Focus Sync
    // Refetch when the user comes back to this tab
    const handleFocus = () => {
      checkPulse() // Check pulse immediately on focus
      callback()
    }
    window.addEventListener('focus', handleFocus)

    return () => {
      channel.close()
      clearInterval(pulseInterval)
      clearInterval(fallbackInterval)
      window.removeEventListener('focus', handleFocus)
    }
  }, [callback, JSON.stringify(keys)])
}
