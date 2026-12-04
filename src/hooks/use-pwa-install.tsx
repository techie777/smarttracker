'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Download, Smartphone, Share, PlusSquare, CheckCircle2, Copy, Check, AlertTriangle } from 'lucide-react'

// Global reference for beforeinstallprompt event across component mounts
let globalDeferredPrompt: any = null

export function usePwaInstall() {
  const [isInstallable, setIsInstallable] = useState(false)
  const [isInstalled, setIsInstalled] = useState(false)
  const [isIOS, setIsIOS] = useState(false)
  const [showGuideModal, setShowGuideModal] = useState(false)

  useEffect(() => {
    // 1. Check if already installed / running in standalone PWA mode
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true ||
      document.referrer.includes('android-app://')

    if (isStandalone) {
      setIsInstalled(true)
    }

    // 2. Detect iOS
    const userAgent = window.navigator.userAgent.toLowerCase()
    const isAppleDevice = /iphone|ipad|ipod/.test(userAgent) && !(window as any).MSStream
    setIsIOS(isAppleDevice)

    // 3. Pick up early pre-hydration beforeinstallprompt if captured in layout.tsx <head>
    const winPrompt = (window as any).__pwaDeferredPrompt
    if (winPrompt) {
      globalDeferredPrompt = winPrompt
      setIsInstallable(true)
    } else if (globalDeferredPrompt) {
      setIsInstallable(true)
    }

    // 4. Listen to future beforeinstallprompt events
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault()
      globalDeferredPrompt = e
      ;(window as any).__pwaDeferredPrompt = e
      setIsInstallable(true)
    }

    // 5. Listen to appinstalled
    const handleAppInstalled = () => {
      setIsInstalled(true)
      setIsInstallable(false)
      globalDeferredPrompt = null
      ;(window as any).__pwaDeferredPrompt = null
      try {
        localStorage.setItem('smarttracker_pwa_installed', 'true')
      } catch {}
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstall)
    window.addEventListener('appinstalled', handleAppInstalled)

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall)
      window.removeEventListener('appinstalled', handleAppInstalled)
    }
  }, [])

  const promptInstall = useCallback(async () => {
    const activePrompt = globalDeferredPrompt || (typeof window !== 'undefined' ? (window as any).__pwaDeferredPrompt : null)
    if (activePrompt) {
      try {
        await activePrompt.prompt()
        const choiceResult = await activePrompt.userChoice
        if (choiceResult?.outcome === 'accepted') {
          setIsInstalled(true)
          setIsInstallable(false)
          setShowGuideModal(false)
        }
        globalDeferredPrompt = null
        if (typeof window !== 'undefined') {
          ;(window as any).__pwaDeferredPrompt = null
        }
        setIsInstallable(false)
        return
      } catch (err) {
        console.error('PWA install prompt error:', err)
      }
    }
    // Always open interactive install guide wizard when native prompt is blocked (Incognito, iOS, Firefox, etc.)
    setShowGuideModal(true)
  }, [])

  return {
    isInstallable,
    isInstalled,
    isIOS,
    showGuideModal,
    setShowGuideModal,
    promptInstall
  }
}

export function PwaInstallModal({
  open,
  onOpenChange,
  isIOS,
  isInstallable = false,
  onOneTapInstall
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  isIOS: boolean
  isInstallable?: boolean
  onOneTapInstall?: () => void
}) {
  const [copied, setCopied] = useState(false)

  const handleCopyUrl = async () => {
    try {
      const targetUrl = typeof window !== 'undefined' ? `${window.location.origin}/login` : ''
      if (targetUrl && navigator.clipboard) {
        await navigator.clipboard.writeText(targetUrl)
        setCopied(true)
        setTimeout(() => setCopied(false), 2500)
      }
    } catch {
      // Fallback ignored
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[92vw] max-w-md rounded-3xl p-5 sm:p-6 bg-white shadow-2xl border border-slate-200 z-[150] max-h-[90vh] overflow-y-auto">
        <DialogHeader className="text-left space-y-1.5">
          <div className="h-11 w-11 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-1">
            <Smartphone className="h-6 w-6" />
          </div>
          <DialogTitle className="text-lg font-black text-slate-900">
            {isIOS ? 'iPhone पर SmartTracker इंस्टॉल करें' : 'मोबाइल ऐप इंस्टॉल करें (PWA)'}
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500 font-medium leading-relaxed">
            SmartTracker को फोन की होम स्क्रीन पर जोड़ें ताकि यह बिना एड्रेस बार के असली मोबाइल ऐप की तरह चले।
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 pt-1">
          {isInstallable && onOneTapInstall && (
            <Button
              type="button"
              onClick={onOneTapInstall}
              className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs gap-2 shadow-md shadow-emerald-600/20 cursor-pointer"
            >
              <Download className="h-4 w-4" />
              <span>⚡ अभी 1-क्लिक में इंस्टॉल करें (Install App)</span>
            </Button>
          )}

          {!isIOS && !isInstallable && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 space-y-2 text-xs">
              <div className="flex items-start gap-2 text-amber-900 font-bold">
                <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  क्या आप <strong>Incognito (Private Mode)</strong> में हैं?
                </span>
              </div>
              <p className="text-[11px] text-amber-800 font-medium leading-relaxed">
                Google Chrome <strong>Incognito टैब</strong> में सुरक्षा कारणों से सीधे "Install App" पॉपअप ब्लॉक रखता है। 1-क्लिक इंस्टॉल के लिए कृपया लिंक कॉपी करके <strong>Normal Chrome टैब</strong> में खोलें:
              </p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleCopyUrl}
                className="w-full h-9 rounded-xl bg-white border-amber-300 text-amber-900 hover:bg-amber-100 font-bold text-xs gap-1.5 cursor-pointer"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? 'लिंक कॉपी हो गया ✓ (Normal Chrome में पेस्ट करें)' : '🔗 ऐप लिंक कॉपी करें (Copy Link)'}</span>
              </Button>
            </div>
          )}

          {isIOS ? (
            <div className="space-y-3 text-xs font-semibold text-slate-700 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
              <div className="flex items-start gap-2.5">
                <span className="h-6 w-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center text-xs font-black shrink-0">1</span>
                <p className="pt-0.5">Safari ब्राउज़र में नीचे दिए गए <Share className="inline h-4 w-4 text-indigo-600 mx-1" /> <strong>&apos;Share&apos;</strong> बटन पर टैप करें।</p>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="h-6 w-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center text-xs font-black shrink-0">2</span>
                <p className="pt-0.5">नीचे स्क्रॉल करें और <PlusSquare className="inline h-4 w-4 text-emerald-600 mx-1" /> <strong>&apos;Add to Home Screen&apos;</strong> चुनें।</p>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="h-6 w-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center text-xs font-black shrink-0">3</span>
                <p className="pt-0.5">ऊपर दाईं ओर <strong>&apos;Add&apos;</strong> पर टैप करें। ऐप होम स्क्रीन पर तैयार हो जाएगा!</p>
              </div>
            </div>
          ) : (
            <div className="space-y-3 text-xs font-semibold text-slate-700 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
              <div className="flex items-start gap-2.5">
                <span className="h-6 w-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center text-xs font-black shrink-0">1</span>
                <p className="pt-0.5">Normal Chrome में खोलकर ऊपर दाईं ओर <strong>तीन बिंदुओं (⋮)</strong> पर टैप करें।</p>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="h-6 w-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center text-xs font-black shrink-0">2</span>
                <p className="pt-0.5"><Download className="inline h-4 w-4 text-indigo-600 mx-1" /> <strong>&apos;Install app&apos;</strong> या <strong>&apos;Add to Home screen&apos;</strong> चुनें।</p>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="h-6 w-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center text-xs font-black shrink-0">3</span>
                <p className="pt-0.5"><strong>&apos;Install&apos;</strong> दबाएं — आइकन तुरंत फोन स्क्रीन पर आ जाएगा!</p>
              </div>
            </div>
          )}

          <div className="flex items-center gap-2 pt-1 text-[11px] text-emerald-600 font-bold">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>फास्ट लोडिंग, रियल-टाइम सिंक व नेटिव ऐप जैसा अनुभव</span>
          </div>
        </div>

        <div className="pt-2">
          <Button
            type="button"
            onClick={() => onOpenChange(false)}
            className="w-full h-11 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-600/20 cursor-pointer"
          >
            समझ गया (Done)
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
