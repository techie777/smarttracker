/**
 * Parses a User-Agent (and optional Client Hints) string into a clean human-readable device name.
 * Used to display device activity in the Recent Login tab.
 */
export function parseDeviceName(
  userAgent: string = '',
  secChPlatform: string = '',
  secChMobile: string = ''
): string {
  const ua = (userAgent || '').trim()
  const lower = ua.toLowerCase()
  const platformClean = secChPlatform.replace(/"/g, '').trim()

  let device = 'Unknown Device'
  let browser = ''

  // Detect browser / app container
  if (lower.includes('edg/') || lower.includes('edga/') || lower.includes('edgios/')) {
    browser = 'Edge'
  } else if (lower.includes('opr/') || lower.includes('opera')) {
    browser = 'Opera'
  } else if (lower.includes('samsungbrowser')) {
    browser = 'Samsung Internet'
  } else if (lower.includes('chrome') || lower.includes('crios')) {
    browser = 'Chrome'
  } else if (lower.includes('firefox') || lower.includes('fxios')) {
    browser = 'Firefox'
  } else if (lower.includes('safari') && !lower.includes('chrome')) {
    browser = 'Safari'
  }

  // Detect OS / hardware device
  if (lower.includes('iphone')) {
    device = 'iPhone (iOS)'
  } else if (lower.includes('ipad')) {
    device = 'iPad (iPadOS)'
  } else if (lower.includes('android')) {
    // Try to extract model token from Android UA e.g. "(Linux; Android 13; SM-A536E Build/...)"
    const androidMatch = ua.match(/Android\s+[^;)]*;\s*([^;)]+?)(?:\s+Build\/|[;)])/i)
    const rawModel = androidMatch?.[1]?.trim()
    if (rawModel && rawModel.toLowerCase() !== 'k' && rawModel.length > 1 && rawModel.length < 36) {
      device = `Android (${rawModel})`
    } else {
      device = 'Android Mobile'
    }
  } else if (lower.includes('windows') || platformClean.toLowerCase() === 'windows') {
    device = 'Windows PC'
  } else if (lower.includes('macintosh') || lower.includes('mac os') || platformClean.toLowerCase() === 'macos') {
    device = 'MacBook / macOS'
  } else if (lower.includes('linux')) {
    device = secChMobile === '?1' ? 'Mobile Device' : 'Linux PC'
  } else if (platformClean) {
    device = platformClean
  }

  return browser ? `${device} • ${browser}` : device
}
