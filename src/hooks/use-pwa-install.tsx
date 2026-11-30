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
import { Download, Smartphone, Share, PlusSquare, CheckCircle2, X } from 'lucide-react'

// Global reference for beforeinstallprompt event across component mounts
let globalDeferredPrompt: any = null

export function usePwaInstall() {
  const [isInstallable, setIsInstallable] = useState(false)
  const [isInstalled, setIsInstalled] = useState(false)
  const [isIOS, setIsIOS] = useState(false)
  const [showGuideModal, setShowGuideModal] = useState(false)

  useEffect(() => {
    // 1. Check if already installed / standalone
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

    // 3. Listen to beforeinstallprompt
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault()
      globalDeferredPrompt = e
      setIsInstallable(true)
    }

    // 4. Listen to appinstalled
    const handleAppInstalled = () => {
      setIsInstalled(true)
      setIsInstallable(false)
      globalDeferredPrompt = null
      if (typeof window !== 'undefined') {
        localStorage.setItem('smarttracker_pwa_installed', 'true')
      }
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstall)
    window.addEventListener('appinstalled', handleAppInstalled)

    // If deferred prompt was already captured earlier
    if (globalDeferredPrompt) {
      setIsInstallable(true)
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall)
      window.removeEventListener('appinstalled', handleAppInstalled)
    }
  }, [])

  const promptInstall = useCallback(async () => {
    // If native prompt is available (Android / Chrome / Edge)
    if (globalDeferredPrompt) {
      try {
        globalDeferredPrompt.prompt()
        const choiceResult = await globalDeferredPrompt.userChoice
        if (choiceResult.outcome === 'accepted') {
          setIsInstalled(true)
          setIsInstallable(false)
        }
        globalDeferredPrompt = null
      } catch (err) {
        console.error('PWA install prompt error:', err)
        setShowGuideModal(true)
      }
    } else {
      // Show manual guide modal (iOS or browsers without native prompt)
      setShowGuideModal(true)
    }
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
  isIOS
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  isIOS: boolean
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-3xl p-6 bg-white shadow-2xl border border-slate-200">
        <DialogHeader className="text-left space-y-1">
          <div className="h-11 w-11 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-1">
            <Smartphone className="h-6 w-6" />
          </div>
          <DialogTitle className="text-lg font-black text-slate-900">
            {isIOS ? 'iPhone पर SmartTracker इंस्टॉल करें' : 'मोबाइल ऐप इंस्टॉल करें'}
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500 font-medium">
            इसे अपने फोन की होम स्क्रीन पर जोड़ें ताकि यह असली ऐप की तरह फुल-स्क्रीन में चले।
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3.5 pt-2">
          {isIOS ? (
            <div className="space-y-3 text-xs font-semibold text-slate-700 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
              <div className="flex items-start gap-2.5">
                <span className="h-6 w-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center text-xs font-black shrink-0">1</span>
                <p className="pt-0.5">Safari ब्राउज़र में नीचे दिए गए <Share className="inline h-4 w-4 text-indigo-600 mx-1" /> <strong>'Share'</strong> बटन पर टैप करें।</p>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="h-6 w-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center text-xs font-black shrink-0">2</span>
                <p className="pt-0.5">नीचे स्क्रॉल करें और <PlusSquare className="inline h-4 w-4 text-emerald-600 mx-1" /> <strong>'Add to Home Screen'</strong> (होम स्क्रीन में जोड़ें) चुनें।</p>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="h-6 w-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center text-xs font-black shrink-0">3</span>
                <p className="pt-0.5">ऊपर दाईं ओर <strong>'Add'</strong> पर टैप करें। ऐप आपके फोन पर तैयार हो जाएगा!</p>
              </div>
            </div>
          ) : (
            <div className="space-y-3 text-xs font-semibold text-slate-700 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
              <div className="flex items-start gap-2.5">
                <span className="h-6 w-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center text-xs font-black shrink-0">1</span>
                <p className="pt-0.5">ब्राउज़र के ऊपर दाईं ओर <strong>तीन बिंदुओं (⋮)</strong> मेनू पर टैप करें।</p>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="h-6 w-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center text-xs font-black shrink-0">2</span>
                <p className="pt-0.5"><Download className="inline h-4 w-4 text-indigo-600 mx-1" /> <strong>'Install app'</strong> या <strong>'Add to Home screen'</strong> पर टैप करें।</p>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="h-6 w-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center text-xs font-black shrink-0">3</span>
                <p className="pt-0.5">कंफर्मेशन पर <strong>'Install'</strong> दबाएं। ऐप तुरंत इंस्टॉल हो जाएगा!</p>
              </div>
            </div>
          )}

          <div className="flex items-center gap-2 pt-1 text-[11px] text-emerald-600 font-bold">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>फास्ट लोडिंग, ऑफलाइन एक्सेस व नेटिव ऐप जैसा अनुभव</span>
          </div>
        </div>

        <div className="pt-2">
          <Button
            onClick={() => onOpenChange(false)}
            className="w-full h-11 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-600/20"
          >
            समझ गया (Done)
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
