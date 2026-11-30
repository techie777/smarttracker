'use client'

import { useState, useEffect, useCallback } from 'react'
import { 
  Bell, Check, Trash2, ExternalLink, AlertTriangle, FileWarning, Info,
  Car, Milk, Wallet, Banknote, CheckCircle2 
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
import { formatDistanceToNow } from 'date-fns'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { useSyncRegistry } from '@/hooks/use-sync'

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
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [isOpen, setIsOpen] = useState(false)

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/notifications')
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
    // Poll every 15 seconds for rapid updates
    const interval = setInterval(fetchNotifications, 15 * 1000)
    return () => clearInterval(interval)
  }, [fetchNotifications])

  // Instantly re-fetch notifications if the registry detects a change 
  // (such as a vendor saving a daily shift log, dairy entry, or collection)
  useSyncRegistry(fetchNotifications, ['collections', 'notifications', 'daily_logs', 'dairy_logs'])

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

  const clearRead = async () => {
    try {
      await fetch('/api/admin/notifications?all=true', { method: 'DELETE' })
      setNotifications([])
      setUnreadCount(0)
    } catch (err) {
      console.error('Failed to clear notifications:', err)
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

  const getIcon = (type: string, priority: string) => {
    switch (type) {
      case 'daily_log': return <Car className="w-5 h-5 text-sky-500 shrink-0" />
      case 'dairy': return <Milk className="w-5 h-5 text-emerald-500 shrink-0" />
      case 'expense': return <Wallet className="w-5 h-5 text-teal-500 shrink-0" />
      case 'payment': return <Banknote className="w-5 h-5 text-emerald-500 shrink-0" />
      case 'arrears': return <AlertTriangle className={cn("w-5 h-5 shrink-0", priority === 'high' ? "text-red-500" : "text-amber-500")} />
      case 'expiry': return <FileWarning className="w-5 h-5 text-amber-500 shrink-0" />
      default: return <Info className="w-5 h-5 text-blue-500 shrink-0" />
    }
  }

  const getTargetLink = (type: string, id: string) => {
    switch (type) {
      case 'daily_log': return `/dashboard/daily-logs`
      case 'dairy': return `/dashboard/dairy-farming/ledger`
      case 'expense': return `/dashboard/family/expenses`
      case 'payment': return `/dashboard/drivers`
      case 'rider': return id ? `/dashboard/drivers?id=${id}` : `/dashboard/drivers`
      case 'vehicle': return id ? `/dashboard/vehicles?id=${id}` : `/dashboard/vehicles`
      case 'document': return id ? `/dashboard/documents?id=${id}` : `/dashboard/documents`
      default: return '/dashboard'
    }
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
                  className={cn(
                    "p-6 flex gap-4 transition-colors group relative",
                    !notification.isRead ? "bg-surface-container-low/50" : "hover:bg-surface-container-low/30"
                  )}
                >
                  <div className="mt-1">
                    {getIcon(notification.type, notification.priority)}
                  </div>
                  <div className="flex-1 space-y-1">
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
                      <span className="text-[10px] text-on-surface-variant/40 font-medium shrink-0">
                        {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
                      </span>
                    </div>
                    <p className="text-[13px] text-on-surface-variant/70 leading-relaxed font-medium">
                      {notification.message}
                    </p>
                    <div className="flex items-center gap-2 pt-2">
                      {!notification.isRead && (
                        <Button 
                          onClick={() => markAsRead(notification._id)}
                          size="sm" 
                          variant="outline" 
                          className="h-7 rounded-lg px-2.5 text-[11px] font-bold gap-1 border-outline/15 text-on-surface hover:bg-surface-container-high transition-all"
                        >
                          <Check className="w-3 h-3 text-emerald-500" />
                          पढ़ लिया (Mark Read)
                        </Button>
                      )}
                      <Link 
                        href={getTargetLink(notification.targetType || notification.type, notification.targetId)}
                        onClick={() => setIsOpen(false)}
                      >
                         <Button 
                          size="sm" 
                          variant="ghost" 
                          className="h-7 rounded-lg px-2.5 text-[11px] font-bold gap-1 text-primary hover:bg-primary/10 transition-all"
                        >
                          <ExternalLink className="w-3 h-3" />
                          देखें (View)
                        </Button>
                      </Link>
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
