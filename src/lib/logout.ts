import { signOut } from 'next-auth/react'

const SNAPSHOT_KEYS = [
  'smarttracker_driver_portal_cache_v1',
]

/**
 * Performs a reliable PWA + desktop sign-out:
 * 1. Clears instant-boot local snapshots.
 * 2. Prevents Credential Management silent auto-login where supported.
 * 3. Calls NextAuth signOut + force-wipes all cookie variants (__Secure- and non-secure) on server.
 * 4. Purges cached HTML shell pages from PWA CacheStorage if present.
 * 5. Navigates via window.location.replace('/login') cleanly.
 */
export async function performFullLogout() {
  if (typeof window === 'undefined') return

  try {
    for (const key of SNAPSHOT_KEYS) {
      localStorage.removeItem(key)
    }
  } catch {
    // Ignore storage errors
  }

  try {
    await (navigator as any)?.credentials?.preventSilentAccess?.()
  } catch {
    // Not supported in all browsers
  }

  try {
    // Run NextAuth client signout (with 2.5s timeout guard) and server cookie wipe concurrently
    await Promise.allSettled([
      Promise.race([
        signOut({ redirect: false }),
        new Promise((resolve) => setTimeout(resolve, 2500)),
      ]),
      fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
        cache: 'no-store',
      }),
    ])
  } catch {
    // Proceed to redirect even if network is flaky
  }

  try {
    if ('caches' in window) {
      const cacheNames = await caches.keys()
      await Promise.all(
        cacheNames
          .filter((name) => name.startsWith('smarttracker-cache-'))
          .map(async (name) => {
            const cache = await caches.open(name)
            await Promise.allSettled([
              cache.delete('/driver'),
              cache.delete('/dashboard'),
              cache.delete('/login'),
            ])
          })
      )
    }
  } catch {
    // Ignore cache API errors
  }

  window.location.replace('/login')
}
