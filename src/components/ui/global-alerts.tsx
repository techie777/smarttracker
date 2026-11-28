'use client'

import { useEffect, useState, useRef } from 'react'
import { Wallet, X, AlertTriangle } from 'lucide-react'

interface Alert {
  id: string
  title: string
  message: string
  type: 'success' | 'warning'
}

export function GlobalAlerts() {
  const [alerts, setAlerts] = useState<Alert[]>([])
  const recentAlerts = useRef<Set<string>>(new Set())

  useEffect(() => {
    const channel = new BroadcastChannel('smart_sync')
    
    channel.onmessage = (event) => {
      const { type, key, record } = event.data
      
      // We only care about collections/payments updates for alerts
      if (type === 'update' && key === 'collections') {
        const amount = record.amount || 0
        const riderName = record.riderName || 'A Rider'
        const status = record.status
        
        // Deduplicate: Don't show the same exact alert within 10 seconds
        const alertKey = `${record._id}-${status}-${amount}`
        if (recentAlerts.current.has(alertKey)) return
        
        recentAlerts.current.add(alertKey)
        setTimeout(() => {
          recentAlerts.current.delete(alertKey)
        }, 10000)
        
        let newAlert: Alert | null = null

        if (status === 'paid') {
          newAlert = {
            id: Date.now().toString() + Math.random(),
            title: 'Payment Received',
            message: `${riderName} completed a payment of ₹${amount}.`,
            type: 'success'
          }
        } else if (status === 'pending' || status === 'partial') {
           newAlert = {
            id: Date.now().toString() + Math.random(),
            title: 'Payment Update',
            message: `${riderName} updated payment status to ${status.toUpperCase()}.`,
            type: 'warning'
          }
        }
        
        if (newAlert) {
          // Play a gentle notification sound
          try {
            const audio = new Audio('/notification.mp3') // Assume exists or it will just fail silently
            audio.volume = 0.5
            audio.play().catch(() => {})
          } catch (e) {}

          const finalAlert = newAlert
          setAlerts(prev => [...prev, finalAlert])
          
          // Auto dismiss after 5s
          setTimeout(() => {
            setAlerts(prev => prev.filter(a => a.id !== finalAlert.id))
          }, 5000)
        }
      }
    }
    
    return () => channel.close()
  }, [])

  if (alerts.length === 0) return null

  return (
    <div className="fixed bottom-4 right-4 z-[9999] flex flex-col gap-3 pointer-events-none">
      {alerts.map(alert => (
        <div key={alert.id} className={`animate-in slide-in-from-right-8 fade-in duration-300 pointer-events-auto bg-surface border-l-4 ${alert.type === 'success' ? 'border-emerald-500' : 'border-amber-500'} rounded-xl shadow-2xl p-4 min-w-[320px] flex items-start gap-4`}>
          <div className={`${alert.type === 'success' ? 'bg-emerald-500/10' : 'bg-amber-500/10'} p-2 rounded-full shrink-0`}>
             {alert.type === 'success' ? <Wallet className={`w-5 h-5 text-emerald-500`} /> : <AlertTriangle className={`w-5 h-5 text-amber-500`} />}
          </div>
          <div className="flex-1 pt-0.5">
             <h4 className="text-sm font-black text-on-surface tracking-tight">{alert.title}</h4>
             <p className="text-xs text-on-surface-variant font-medium mt-1 leading-relaxed">{alert.message}</p>
          </div>
          <button onClick={() => setAlerts(prev => prev.filter(a => a.id !== alert.id))} className="text-on-surface-variant/40 hover:text-on-surface transition-colors">
             <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  )
}
