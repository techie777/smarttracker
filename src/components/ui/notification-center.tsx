'use client'

import { useState, useEffect, useCallback } from 'react'
import { 
  Bell, Check, ExternalLink, AlertTriangle, FileWarning, Info,
  Car, Milk, Wallet, Banknote, CreditCard, Clock, Wrench
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { 
  Sheet, 
  SheetContent, 
  SheetDescription, 
  SheetHeader, 
  SheetTitle, 
  SheetTrigger,
  SheetFooter
} from '@/components/ui/sheet'
import { useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import { useSyncRegistry } from '@/hooks/use-sync'
import { formatFullDayDateTime } from '@/lib/date-format'

interface Notification {
  _id: string
  type: string
  priority: 'low' | 'medium' | 'high'
  title: string
  message: string
  targetId: string
  targetType: string
  isRead: boolean
  createdAt: string
  vendorName?: string
  vendorRole?: string
}

export function NotificationCenter() {
  const router = useRouter()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [isOpen, setIsOpen] = useState(false)

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/notifications', { cache: 'no-store' })
      const data = await res.json()
      if (Array.isArray(data)) {
        setNotifications(data)
        setUnreadCount(data.filter(n => !n.isRead).length)
      }
    } catch (err) {
      console.error('Failed to fetch notifications:', err)
    }
  }, [])

  useEffect(() => {
    fetchNotifications()
    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return
      fetchNotifications()
    }, 20 * 1000)
    return () => clearInterval(interval)
  }, [fetchNotifications])

  // Instantly re-fetch notifications if the registry detects a change 
  // (such as a vendor saving a daily shift log, dairy entry, card spend, or collection)
  useSyncRegistry(fetchNotifications, ['collections', 'notifications', 'daily_logs', 'daily-logs', 'dairy_logs', 'credit-card-spends'])

  const markAsRead = async (id: string) => {
    try {
      await fetch('/api/admin/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, isRead: true })
      })
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, isRead: true } : n))
      setUnreadCount(prev => Math.max(0, prev - 1))
    } catch (err) {
      console.error('Failed to mark as read:', err)
    }
  }

  const clearAll = async () => {
    try {
      await fetch('/api/admin/notifications?all=true', { method: 'DELETE' })
      setNotifications([])
      setUnreadCount(0)
    } catch (err) {
      console.error('Failed to clear notifications:', err)
    }
  }

  const getIcon = (n: Notification) => {
    const isCardSpend = n.targetType === 'credit_card' || (n.type === 'expense' && (n.vendorRole === 'cab_vendor' || n.title?.includes('क्रेडिट कार्ड') || n.message?.includes('क्रेडिट कार्ड')))
    if (isCardSpend) return <CreditCard className="w-5 h-5 text-purple-600 shrink-0" />

    switch (n.type) {
      case 'daily_log': return <Car className="w-5 h-5 text-sky-500 shrink-0" />
      case 'service_book': return <Wrench className="w-5 h-5 text-amber-600 shrink-0" />
      case 'dairy': return <Milk className="w-5 h-5 text-emerald-500 shrink-0" />
      case 'expense': return <Wallet className="w-5 h-5 text-teal-500 shrink-0" />
      case 'payment': return <Banknote className="w-5 h-5 text-emerald-500 shrink-0" />
      case 'arrears': return <AlertTriangle className={cn("w-5 h-5 shrink-0", n.priority === 'high' ? "text-red-500" : "text-amber-500")} />
      case 'expiry': return <FileWarning className="w-5 h-5 text-amber-500 shrink-0" />
      default: return <Info className="w-5 h-5 text-blue-500 shrink-0" />
    }
  }

  const getTargetLink = (n: Notification) => {
    const id = n.targetId
    const tType = n.targetType
    const type = n.type

    // Credit card spends always go to /dashboard/credit-cards
    if (
      tType === 'credit_card' ||
      (type === 'expense' && (n.vendorRole === 'cab_vendor' || n.title?.includes('क्रेडिट कार्ड') || n.message?.includes('क्रेडिट कार्ड')))
    ) {
      return `/dashboard/credit-cards`
    }

    if (type === 'service_book' || tType === 'service_book') {
      return `/dashboard/daily-logs?tab=serviceBook`
    }

    if (type === 'daily_log' || type === 'payment' || tType === 'daily_log') {
      return `/dashboard/daily-logs`
    }

    if (type === 'dairy' || tType === 'dairy') {
      return `/dashboard/dairy-farming/ledger`
    }

    if (type === 'expense' || tType === 'expense') {
      return `/dashboard/family/expenses`
    }

    if (type === 'arrears' || tType === 'rider') {
      return id ? `/dashboard/drivers/${id}` : `/dashboard/drivers`
    }

    if (tType === 'vehicle') {
      return id ? `/dashboard/vehicles?id=${id}` : `/dashboard/vehicles`
    }

    if (type === 'expiry' || tType === 'document') {
      return `/dashboard/documents`
    }

    return '/dashboard'
  }

  const handleOpenNotification = (notification: Notification) => {
    const targetUrl = getTargetLink(notification)
    if (!notification.isRead) {
      markAsRead(notification._id)
    }
    setIsOpen(false)
    router.push(targetUrl)
  }

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button 
          variant="ghost" 
          size="icon" 
          className="relative rounded-full hover:bg-surface-container-low transition-all active:scale-95"
        >
          <Bell className="w-5 h-5 text-on-surface-variant/60" />
          {unreadCount > 0 && (
            <Badge 
              className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 bg-error text-white border-2 border-surface text-[10px]"
            >
              {unreadCount > 9 ? '9+' : unreadCount}
            </Badge>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-md p-0 flex flex-col gap-0 border-l border-outline/10 shadow-2xl bg-surface">
        <SheetHeader className="p-6 border-b border-outline/10">
          <div className="flex items-center justify-between">
            <SheetTitle className="text-lg font-black text-on-surface tracking-tight uppercase tracking-wider">सूचनाएं (Notifications)</SheetTitle>
            {notifications.length > 0 && (
              <Button variant="ghost" size="sm" onClick={clearAll} className="text-on-surface-variant/60 font-bold text-xs uppercase tracking-wider hover:text-error hover:bg-error/5 transition-all">
                Clear All
              </Button>
            )}
          </div>
          <SheetDescription className="text-on-surface-variant/60 font-medium text-xs mt-0.5">
            सिस्टम अलर्ट, सुरक्षा व वित्तीय सूचनाएं
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 px-8 text-center">
              <div className="w-14 h-14 bg-emerald-50 dark:bg-emerald-950/40 rounded-full flex items-center justify-center mb-3">
                <Bell className="w-7 h-7 text-emerald-600 dark:text-emerald-400" />
              </div>
              <p className="text-emerald-700 dark:text-emerald-400 font-black text-sm">सब ठीक है (All Clear)</p>
              <p className="text-xs text-on-surface-variant/60 mt-1">वर्तमान में कोई लंबित अलर्ट या सूचना नहीं है (No Pending Alerts)।</p>
            </div>
          ) : (
            <div className="divide-y divide-outline/5">
              {notifications.map((notification) => (
                <div 
                  key={notification._id} 
                  onClick={() => handleOpenNotification(notification)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleOpenNotification(notification); } }}
                  className={cn(
                    "p-5 sm:p-6 flex gap-3.5 transition-colors group relative cursor-pointer text-left",
                    !notification.isRead ? "bg-surface-container-low/60 hover:bg-surface-container-low" : "hover:bg-surface-container-low/40"
                  )}
                >
                  <div className="mt-1">
                    {getIcon(notification)}
                  </div>
                  <div className="flex-1 space-y-1.5 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h4 className={cn(
                          "text-sm font-bold tracking-tight",
                          !notification.isRead ? "text-on-surface" : "text-on-surface-variant"
                        )}>
                          {notification.title}
                        </h4>
                        {notification.vendorName && (
                          <Badge variant="outline" className="text-[10px] py-0 px-1.5 h-4 font-bold bg-primary/10 text-primary border-primary/20">
                            {notification.vendorName}
                          </Badge>
                        )}
                      </div>
                    </div>

                    {/* Full Day, Date & Time badge */}
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-primary/85 bg-primary/5 border border-primary/15 px-2 py-0.5 rounded-md w-fit">
                      <Clock className="w-3 h-3 shrink-0" />
                      <span>{formatFullDayDateTime(notification.createdAt)}</span>
                    </div>

                    <p className="text-[13px] text-on-surface-variant/80 leading-relaxed font-medium">
                      {notification.message}
                    </p>
                    <div className="flex items-center gap-2 pt-1.5">
                      {!notification.isRead && (
                        <Button 
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            markAsRead(notification._id)
                          }}
                          size="sm" 
                          variant="outline" 
                          className="h-7 rounded-lg px-2.5 text-[11px] font-bold gap-1 border-outline/15 text-on-surface hover:bg-surface-container-high transition-all cursor-pointer"
                        >
                          <Check className="w-3 h-3 text-emerald-500" />
                          पढ़ लिया (Mark Read)
                        </Button>
                      )}
                      <Button 
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleOpenNotification(notification)
                        }}
                        size="sm" 
                        variant="ghost" 
                        className="h-7 rounded-lg px-2.5 text-[11px] font-bold gap-1 text-primary hover:bg-primary/10 transition-all cursor-pointer"
                      >
                        <ExternalLink className="w-3 h-3" />
                        देखें (View)
                      </Button>
                    </div>
                  </div>
                  {!notification.isRead && (
                    <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary rounded-r-full" />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <SheetFooter className="p-6 border-t border-outline/10 bg-surface-container-low/30 uppercase tracking-[0.2em] text-[9px] font-black text-on-surface-variant/40 justify-center">
          Vigilance Core Active
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
