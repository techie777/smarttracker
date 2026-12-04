'use client'

import Link from 'next/link'
import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { performFullLogout } from '@/lib/logout'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { 
  LogOut, 
  BarChart3, 
  Wallet, 
  CarFront, 
  Users, 
  FileText, 
  UtensilsCrossed, 
  LifeBuoy,
  Calculator,
  Car,
  Settings2,
  ChefHat,
  CookingPot,
  Lightbulb,
  ClipboardList,
  Coins,
  Target,
  CreditCard,
  Gauge,
  ShieldAlert,
  ShieldCheck,
  BookOpen,
  Milk,
  Home,
  Key,
  Wrench,
  X,
  ChevronRight,
  Type,
  Minus,
  Plus,
  LayoutDashboard,
  Clock
} from 'lucide-react'
import { formatFullDayDateTime } from '@/lib/date-format'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Badge } from '@/components/ui/badge'
import { usePwaInstall, PwaInstallModal } from '@/hooks/use-pwa-install'
import { Smartphone, Download, CheckCircle2 } from 'lucide-react'
import { useSidebar } from '@/components/layout/sidebar-context'

interface MenuItem {
  name: string
  subtitle: string
  href: string
  icon: any
  iconBg: string
  iconColor: string
  badge?: string
  badgeColor?: string
}

const dairyFarmingItems: MenuItem[] = [
  { 
    name: 'दूध व खर्च हिसाब', 
    subtitle: 'दैनिक पैदावार, चारा व 40/60 बचत', 
    href: '/dashboard/dairy-farming/ledger', 
    icon: Coins, 
    iconBg: 'bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800', 
    iconColor: 'text-emerald-600 dark:text-emerald-400', 
    badge: 'LIVE', 
    badgeColor: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' 
  },
  { 
    name: 'पशु व पूंजी संरचना', 
    subtitle: '2 भैंसें, ₹1.5L / ₹50k निवेश', 
    href: '/dashboard/dairy-farming/setup', 
    icon: ClipboardList, 
    iconBg: 'bg-amber-50 dark:bg-amber-950/60 border border-amber-200/80 dark:border-amber-800', 
    iconColor: 'text-amber-600 dark:text-amber-400', 
    badge: '40/60', 
    badgeColor: 'bg-amber-500/15 text-amber-700 dark:text-amber-300' 
  },
  { 
    name: 'डेयरी ज्ञान व नोट्स', 
    subtitle: 'आहार प्रबंधन, फॉर्मूले व जरूरी टिप्स', 
    href: '/dashboard/dairy-farming/learn', 
    icon: BookOpen, 
    iconBg: 'bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/80 dark:border-indigo-800', 
    iconColor: 'text-indigo-600 dark:text-indigo-400', 
    badge: 'गाइड', 
    badgeColor: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300' 
  },
  { 
    name: 'डेयरी लक्ष्य (Targets)', 
    subtitle: 'मासिक दूध बिक्री व लाभ लक्ष्य', 
    href: '/dashboard/dairy-farming/targets', 
    icon: Target, 
    iconBg: 'bg-fuchsia-50 dark:bg-fuchsia-950/60 border border-fuchsia-200/80 dark:border-fuchsia-800', 
    iconColor: 'text-fuchsia-600 dark:text-fuchsia-400', 
    badge: 'टारगेट', 
    badgeColor: 'bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-300' 
  },
]

const cabVendorItems: MenuItem[] = [
  { 
    name: 'ड्राइवर हब (My Cab)', 
    subtitle: 'दैनिक शिफ्ट, लाइव मीटर व स्टेटस', 
    href: '/driver', 
    icon: CarFront, 
    iconBg: 'bg-sky-50 dark:bg-sky-950/60 border border-sky-200/80 dark:border-sky-800', 
    iconColor: 'text-sky-600 dark:text-sky-400', 
    badge: 'हब', 
    badgeColor: 'bg-sky-500/15 text-sky-700 dark:text-sky-300' 
  },
  { 
    name: 'दैनिक रन व P&L', 
    subtitle: 'किलोमीटर रन, कमाई व बचत विवरण', 
    href: '/dashboard/daily-logs', 
    icon: Gauge, 
    iconBg: 'bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800', 
    iconColor: 'text-emerald-600 dark:text-emerald-400', 
    badge: 'Live', 
    badgeColor: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' 
  },
  { 
    name: 'गाड़ी सर्विस बुक', 
    subtitle: 'सर्विस तारीख, काम व वर्कशॉप फोन', 
    href: '/driver?tab=serviceBook', 
    icon: Wrench, 
    iconBg: 'bg-amber-50 dark:bg-amber-950/60 border border-amber-200/80 dark:border-amber-800', 
    iconColor: 'text-amber-600 dark:text-amber-400', 
    badge: 'नया', 
    badgeColor: 'bg-amber-500/15 text-amber-700 dark:text-amber-300' 
  },
  { 
    name: 'क्रेडिट कार्ड खर्च', 
    subtitle: '26th बिल जनरेशन, 11th ड्यू तारीख', 
    href: '/driver?tab=creditCard', 
    icon: CreditCard, 
    iconBg: 'bg-violet-50 dark:bg-violet-950/60 border border-violet-200/80 dark:border-violet-800', 
    iconColor: 'text-violet-600 dark:text-violet-400', 
    badge: 'कार्ड', 
    badgeColor: 'bg-violet-500/15 text-violet-700 dark:text-violet-300' 
  },
  { 
    name: 'वाहन जानकारी', 
    subtitle: 'Swift Dzire मॉडल व चेचिस विवरण', 
    href: '/dashboard/vehicles', 
    icon: Car, 
    iconBg: 'bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700', 
    iconColor: 'text-slate-700 dark:text-slate-300' 
  },
  { 
    name: 'वाहन दस्तावेज़', 
    subtitle: 'RC, बीमा, परमिट व फिटनेस पेपर्स', 
    href: '/dashboard/documents', 
    icon: FileText, 
    iconBg: 'bg-blue-50 dark:bg-blue-950/60 border border-blue-200/80 dark:border-blue-800', 
    iconColor: 'text-blue-600 dark:text-blue-400' 
  },
  { 
    name: 'ट्रैफ़िक चालान', 
    subtitle: 'लंबित व चुकता चालान का ब्योरा', 
    href: '/dashboard/challans', 
    icon: ShieldAlert, 
    iconBg: 'bg-rose-50 dark:bg-rose-950/60 border border-rose-200/80 dark:border-rose-800', 
    iconColor: 'text-rose-600 dark:text-rose-400', 
    badge: 'चालान', 
    badgeColor: 'bg-rose-500/15 text-rose-700 dark:text-rose-300' 
  },
]

const masterDashboardItem: MenuItem = { 
  name: 'Master Dashboard', 
  subtitle: 'ऑल वर्टिकल्स लाइव हब', 
  href: '/dashboard', 
  icon: LayoutDashboard, 
  iconBg: 'bg-primary/10 dark:bg-primary/20 border border-primary/20 dark:border-primary/30', 
  iconColor: 'text-primary dark:text-purple-400', 
  badge: 'HUB', 
  badgeColor: 'bg-primary/15 text-primary dark:text-purple-300' 
}

const vehicleFleetItems: MenuItem[] = [
  { 
    name: 'दैनिक रन व P&L', 
    subtitle: 'सभी वाहनों का दैनिक किलोमीटर व मुनाफा', 
    href: '/dashboard/daily-logs', 
    icon: Gauge, 
    iconBg: 'bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800', 
    iconColor: 'text-emerald-600 dark:text-emerald-400', 
    badge: 'Live', 
    badgeColor: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' 
  },
  { 
    name: 'क्रेडिट कार्ड खर्च', 
    subtitle: 'कार्ड खर्च, तारीख व ड्यू पेमेंट्स', 
    href: '/dashboard/credit-cards', 
    icon: CreditCard, 
    iconBg: 'bg-violet-50 dark:bg-violet-950/60 border border-violet-200/80 dark:border-violet-800', 
    iconColor: 'text-violet-600 dark:text-violet-400', 
    badge: 'कार्ड', 
    badgeColor: 'bg-violet-500/15 text-violet-700 dark:text-violet-300' 
  },
  { 
    name: 'ट्रैफ़िक चालान', 
    subtitle: 'चालान पेनल्टी व कोर्ट हियरिंग रिकॉर्ड', 
    href: '/dashboard/challans', 
    icon: ShieldAlert, 
    iconBg: 'bg-rose-50 dark:bg-rose-950/60 border border-rose-200/80 dark:border-rose-800', 
    iconColor: 'text-rose-600 dark:text-rose-400', 
    badge: 'Fines', 
    badgeColor: 'bg-rose-500/15 text-rose-700 dark:text-rose-300' 
  },
  { 
    name: 'वाहन फ्लीट', 
    subtitle: 'गाड़ी रजिस्ट्रेशन, माइलेज व स्टेटस', 
    href: '/dashboard/vehicles', 
    icon: Car, 
    iconBg: 'bg-sky-50 dark:bg-sky-950/60 border border-sky-200/80 dark:border-sky-800', 
    iconColor: 'text-sky-600 dark:text-sky-400' 
  },
  { 
    name: 'फ्लीट दस्तावेज़', 
    subtitle: 'वाहन परमिट, इंश्योरेंस व पॉल्यूशन', 
    href: '/dashboard/documents', 
    icon: FileText, 
    iconBg: 'bg-blue-50 dark:bg-blue-950/60 border border-blue-200/80 dark:border-blue-800', 
    iconColor: 'text-blue-600 dark:text-blue-400' 
  },
  { 
    name: 'ड्राइवर पोर्टल', 
    subtitle: 'चालक प्रोफाइल, लाइसेंस व हिसाब', 
    href: '/dashboard/drivers', 
    icon: Users, 
    iconBg: 'bg-teal-50 dark:bg-teal-950/60 border border-teal-200/80 dark:border-teal-800', 
    iconColor: 'text-teal-600 dark:text-teal-400' 
  },
]

const cloudKitchenItems: MenuItem[] = [
  { 
    name: 'फ़ूड रेसिपी', 
    subtitle: 'व्यंजन विधियां व सामग्री सूची', 
    href: '/dashboard/food-recipe', 
    icon: UtensilsCrossed, 
    iconBg: 'bg-orange-50 dark:bg-orange-950/60 border border-orange-200/80 dark:border-orange-800', 
    iconColor: 'text-orange-600 dark:text-orange-400' 
  },
  { 
    name: 'शुरुआती गाइड', 
    subtitle: 'किचन सेटअप व लाइसेंस प्रक्रिया', 
    href: '/dashboard/cloud-kitchen/start', 
    icon: ChefHat, 
    iconBg: 'bg-amber-50 dark:bg-amber-950/60 border border-amber-200/80 dark:border-amber-800', 
    iconColor: 'text-amber-600 dark:text-amber-400' 
  },
  { 
    name: 'इक्विपमेंट्स SOP', 
    subtitle: 'रसोई उपकरण व रखरखाव गाइड', 
    href: '/dashboard/cloud-kitchen/equipments', 
    icon: CookingPot, 
    iconBg: 'bg-teal-50 dark:bg-teal-950/60 border border-teal-200/80 dark:border-teal-800', 
    iconColor: 'text-teal-600 dark:text-teal-400' 
  },
  { 
    name: 'बिजनेस आइडिया', 
    subtitle: 'मुनाफा मार्जिन व मार्केटिंग प्लान', 
    href: '/dashboard/cloud-kitchen/business', 
    icon: Lightbulb, 
    iconBg: 'bg-yellow-50 dark:bg-yellow-950/60 border border-yellow-200/80 dark:border-yellow-800', 
    iconColor: 'text-yellow-600 dark:text-yellow-400' 
  },
]

const generalItems: MenuItem[] = [
  { 
    name: 'रोल व परमिशन प्रबंधन', 
    subtitle: 'वेंडर व ड्राइवर एक्सेस कंट्रोल', 
    href: '/dashboard/roles', 
    icon: Key, 
    iconBg: 'bg-purple-50 dark:bg-purple-950/60 border border-purple-200/80 dark:border-purple-800', 
    iconColor: 'text-purple-600 dark:text-purple-400', 
    badge: 'Admin', 
    badgeColor: 'bg-purple-500/15 text-purple-700 dark:text-purple-300' 
  },
  { 
    name: 'अकाउंट सेटिंग्स', 
    subtitle: 'प्रोफाइल, पासवर्ड व प्राथमिकताएं', 
    href: '/dashboard/settings', 
    icon: Settings2, 
    iconBg: 'bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700', 
    iconColor: 'text-slate-700 dark:text-slate-300' 
  },
]

const familyItems: MenuItem[] = [
  { 
    name: 'दस्तावेज़ प्रबंधन (Doc Vault)', 
    subtitle: 'Father, Mother, स्वयं, प्रॉपर्टी व कागजात', 
    href: '/dashboard/family/documents', 
    icon: ShieldCheck, 
    iconBg: 'bg-blue-50 dark:bg-blue-950/60 border border-blue-200/80 dark:border-blue-800', 
    iconColor: 'text-blue-600 dark:text-blue-400', 
    badge: 'लॉकर', 
    badgeColor: 'bg-blue-500/15 text-blue-700 dark:text-blue-300' 
  },
  { 
    name: 'मासिक घरेलू खर्च', 
    subtitle: 'राशन, सब्जी, बिजली, गैस, दूध व अन्य', 
    href: '/dashboard/family/expenses', 
    icon: Wallet, 
    iconBg: 'bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800', 
    iconColor: 'text-emerald-600 dark:text-emerald-400', 
    badge: 'खर्च', 
    badgeColor: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' 
  },
]

export function Sidebar() {
  const { data: session } = useSession()
  const pathname = usePathname()
  const { sidebarOpen, setSidebarOpen } = useSidebar()
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [showRecentLogins, setShowRecentLogins] = useState(false)
  const [recentLogins, setRecentLogins] = useState<any[]>([])
  const [loadingLogins, setLoadingLogins] = useState(false)
  const [fontScale, setFontScale] = useState<number>(110)

  const openRecentLogins = async () => {
    setShowRecentLogins(true)
    setLoadingLogins(true)
    try {
      const res = await fetch('/api/auth/login-activity')
      if (res.ok) {
        const data = await res.json()
        setRecentLogins(Array.isArray(data.logs) ? data.logs : [])
      }
    } catch {
      // Ignore network errors cleanly
    } finally {
      setLoadingLogins(false)
    }
  }
  const { isInstallable, isInstalled, isIOS, showGuideModal, setShowGuideModal, promptInstall } = usePwaInstall()

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('smarttracker_font_scale')
      if (saved) {
        const parsed = parseInt(saved, 10)
        if (parsed >= 80 && parsed <= 140) {
          setFontScale(parsed)
          const px = Math.round(16 * (parsed / 100) * 10) / 10
          document.documentElement.style.setProperty('--app-font-size', `${px}px`)
        }
      } else {
        document.documentElement.style.setProperty('--app-font-size', '17.6px')
      }
    }
  }, [])

  const adjustFontScale = (delta: number) => {
    setFontScale(prev => {
      const next = Math.min(135, Math.max(90, prev + delta))
      if (typeof window !== 'undefined') {
        localStorage.setItem('smarttracker_font_scale', next.toString())
        const px = Math.round(16 * (next / 100) * 10) / 10
        document.documentElement.style.setProperty('--app-font-size', `${px}px`)
      }
      return next
    })
  }

  const userRole = session?.user?.role || 'admin'
  const isAdmin = userRole === 'admin'
  const isCabVendor = userRole === 'cab_vendor' || userRole === 'driver'
  const isMilkVendor = userRole === 'milk_vendor'

  const userName = session?.user?.name || session?.user?.username || 'User'
  const initials = userName
    .split(' ')
    .map((n: string) => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase() || 'SP'

  const renderNavCard = (item: MenuItem) => {
    const isActive = pathname === item.href
    const Icon = item.icon

    return (
      <Link
        key={item.name}
        href={item.href}
        onClick={() => setSidebarOpen(false)}
        className={cn(
          "flex items-center gap-3 px-3 py-2.5 rounded-md transition-all duration-150 group relative border",
          isActive
            ? isMilkVendor 
              ? "bg-gradient-to-r from-emerald-600 to-teal-600 text-white border-emerald-600 shadow-md shadow-emerald-600/25"
              : "bg-gradient-to-r from-primary to-indigo-600 text-white border-primary shadow-md shadow-primary/25"
            : "bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/60 shadow-2xs"
        )}
      >
        {/* Vibrant Themed Icon Box */}
        <div className={cn(
          "w-9 h-9 rounded-md flex items-center justify-center shrink-0 transition-transform group-hover:scale-105",
          isActive
            ? "bg-white/20 text-white border-0 shadow-xs"
            : item.iconBg
        )}>
          <Icon className={cn("w-4 h-4", isActive ? "text-white" : item.iconColor)} />
        </div>

        {/* Text Details (Title + Subtitle) */}
        <div className="flex-1 min-w-0 pr-1">
          <div className="flex items-center justify-between gap-1">
            <span className={cn(
              "text-xs font-black tracking-tight truncate",
              isActive ? "text-white" : "text-slate-900 dark:text-white group-hover:text-primary transition-colors"
            )}>
              {item.name}
            </span>
            {item.badge && (
              <span className={cn(
                "text-[9px] font-black px-1.5 py-0.2 rounded uppercase tracking-wider shrink-0",
                isActive ? "bg-white/25 text-white" : item.badgeColor
              )}>
                {item.badge}
              </span>
            )}
          </div>
          <p className={cn(
            "text-[10px] font-medium truncate mt-0.5",
            isActive ? "text-emerald-100 dark:text-emerald-100" : "text-slate-500 dark:text-slate-400"
          )}>
            {item.subtitle}
          </p>
        </div>

        <ChevronRight className={cn(
          "w-3.5 h-3.5 shrink-0 opacity-40 group-hover:opacity-100 transition-opacity",
          isActive ? "text-white opacity-80" : "text-slate-400"
        )} />
      </Link>
    )
  }

  return (
    <>
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs lg:hidden transition-opacity duration-200"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      
      {/* Sidebar Drawer Container */}
      <aside className={cn(
        "fixed top-0 bottom-0 z-50 flex flex-col h-screen w-80 max-w-[86vw] bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800 shadow-2xl transition-transform duration-300 ease-in-out overflow-y-auto overscroll-contain",
        // Mobile View: Drawer on the RIGHT SIDE
        "right-0 left-auto border-l",
        sidebarOpen ? "translate-x-0" : "translate-x-full",
        // Desktop View: Permanent Left Sidebar
        "lg:left-0 lg:right-auto lg:w-72 lg:translate-x-0 lg:border-r lg:border-l-0 lg:shadow-xs"
      )}>
        
        {/* 1. Header (Single Clean Brand & Portal Title - No Dual Header) */}
        <div className="h-14 sm:h-16 px-4 border-b border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/90 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className={cn(
              "h-8 w-8 rounded-md flex items-center justify-center text-white font-black text-sm shadow-xs shrink-0",
              isMilkVendor ? "bg-gradient-to-tr from-emerald-600 to-teal-500" :
              isCabVendor ? "bg-gradient-to-tr from-sky-600 to-blue-500" :
              "bg-gradient-to-tr from-primary to-purple-600"
            )}>
              {isMilkVendor ? '🥛' : isCabVendor ? '🚖' : 'ST'}
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-black text-slate-900 dark:text-white tracking-tight leading-none">
                  SmartTracker
                </span>
                <span className="text-[9px] font-black px-1.5 py-0.2 rounded bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                  {isAdmin ? 'एडमिन' : isMilkVendor ? 'मिल्क' : isCabVendor ? 'कैब' : 'होम'}
                </span>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mt-0.5">
                {isAdmin ? 'Master Portal' : isCabVendor ? 'Cab Fleet Portal' : isMilkVendor ? 'डेयरी फार्म पोर्टल' : 'Family Portal'}
              </span>
            </div>
          </div>

          {/* Close Button on Mobile Drawer */}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden h-8 w-8 rounded-md text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Close menu"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* 2. Menu Navigation Options */}
        <div className="flex-1 space-y-3.5 p-3 overflow-y-auto">
          
          {/* TOP ITEM: Master Dashboard (For Admin) */}
          {isAdmin && (
            <div className="space-y-1 pb-1">
              {renderNavCard(masterDashboardItem)}
            </div>
          )}

          {/* A. डेयरी फार्मिंग मेन्यू (Milk Vendor / Admin) */}
          {(isAdmin || isMilkVendor) && (
            <div className="space-y-1.5">
              <div className="px-2 pt-1">
                <p className="text-[10px] font-black uppercase text-emerald-800 dark:text-emerald-400 tracking-wider flex items-center gap-1.5">
                  <span>🥛</span> डेयरी फार्मिंग ऑपरेशन्स
                </p>
              </div>
              <div className="space-y-1.5">
                {dairyFarmingItems.map(renderNavCard)}
              </div>
            </div>
          )}

          {/* B. कैब वेंडर मेन्यू (Cab Vendor View) */}
          {isCabVendor && (
            <div className="space-y-1.5">
              <div className="px-2 pt-1">
                <p className="text-[10px] font-black uppercase text-sky-800 dark:text-sky-400 tracking-wider flex items-center gap-1.5">
                  <span>🚖</span> कैब वेंडर ऑपरेशन्स
                </p>
              </div>
              <div className="space-y-1.5">
                {cabVendorItems.map(renderNavCard)}
              </div>
            </div>
          )}

          {/* C. एडमिन के लिए वाहन फ्लीट (Admin View) */}
          {isAdmin && (
            <div className="space-y-1.5 pt-2">
              <div className="px-2">
                <p className="text-[10px] font-black uppercase text-slate-500 dark:text-slate-400 tracking-wider flex items-center gap-1.5">
                  <span>🚗</span> वाहन फ्लीट ऑपरेशन्स
                </p>
              </div>
              <div className="space-y-1.5">
                {vehicleFleetItems.map(renderNavCard)}
              </div>
            </div>
          )}

          {/* D. क्लाउड किचन (Admin Only) */}
          {isAdmin && (
            <div className="space-y-1.5 pt-2">
              <div className="px-2">
                <p className="text-[10px] font-black uppercase text-amber-700 dark:text-amber-400 tracking-wider flex items-center gap-1.5">
                  <span>🍳</span> क्लाउड किचन
                </p>
              </div>
              <div className="space-y-1.5">
                {cloudKitchenItems.map(renderNavCard)}
              </div>
            </div>
          )}

          {/* E. पारिवारिक व घरेलू प्रबंधन (Master Admin & Home) */}
          {(isAdmin || userRole === 'home') && (
            <div className="space-y-1.5 pt-2">
              <div className="px-2">
                <p className="text-[10px] font-black uppercase text-blue-700 dark:text-blue-400 tracking-wider flex items-center gap-1.5">
                  <span>🏡</span> पारिवारिक व घरेलू प्रबंधन
                </p>
              </div>
              <div className="space-y-1.5">
                {familyItems.map(renderNavCard)}
              </div>
            </div>
          )}

          {/* F. सेटिंग्स (Admin Only) */}
          {isAdmin && (
            <div className="space-y-1.5 pt-2">
              <div className="px-2">
                <p className="text-[10px] font-black uppercase text-slate-500 dark:text-slate-400 tracking-wider flex items-center gap-1.5">
                  <span>⚙️</span> सिस्टम प्रबंधन
                </p>
              </div>
              <div className="space-y-1.5">
                {generalItems.map(renderNavCard)}
              </div>
            </div>
          )}

        </div>

        {/* 3. Footer: यूजर प्रोफाइल, फॉन्ट व लॉगआउट (Ultra-Compact Layout) */}
        <div className="p-2 border-t border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/90 space-y-1.5 shrink-0">
          
          {/* Mini Profile Row */}
          <div className="bg-white dark:bg-slate-850 px-2 py-1 rounded-md border border-slate-200/90 dark:border-slate-800 flex items-center justify-between shadow-2xs">
            <div className="flex items-center gap-2 min-w-0">
              <div className={cn(
                "h-6 w-6 rounded flex items-center justify-center font-black text-[10px] text-white shadow-xs shrink-0",
                isMilkVendor ? "bg-emerald-600" : isCabVendor ? "bg-sky-600" : "bg-primary"
              )}>
                {initials}
              </div>
              <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                {userName}
              </span>
            </div>

            <Badge className={cn(
              "text-[9px] font-bold border-0 px-1.5 py-0 rounded shrink-0",
              isAdmin ? "bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300" :
              isCabVendor ? "bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300" :
              isMilkVendor ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300" :
              "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
            )}>
              {isAdmin ? 'एडमिन' : isCabVendor ? 'कैब' : isMilkVendor ? 'वेंडर' : 'होम'}
            </Badge>
          </div>

          {/* Compact Inline Row: Font Size Adjuster (- / +) + Support + Logout */}
          <div className="flex items-center gap-1.5">
            {/* Font Adjuster Pill */}
            <div className="flex-1 bg-white dark:bg-slate-850 px-2 h-7 rounded-md border border-slate-200/90 dark:border-slate-800 flex items-center justify-between shadow-2xs">
              <span className="text-[10px] font-bold text-slate-500">फ़ॉन्ट</span>
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => adjustFontScale(-5)}
                  disabled={fontScale <= 90}
                  className="h-5 w-5 flex items-center justify-center rounded bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 font-black text-[10px] text-slate-700 dark:text-slate-200 disabled:opacity-30 cursor-pointer"
                  title="फॉन्ट छोटा करें (-)"
                  aria-label="Decrease Font Size"
                >
                  <Minus className="w-2.5 h-2.5" />
                </button>
                <span className="px-1 text-[10px] font-mono font-bold text-slate-800 dark:text-slate-100 min-w-[32px] text-center">
                  {fontScale}%
                </span>
                <button
                  type="button"
                  onClick={() => adjustFontScale(5)}
                  disabled={fontScale >= 135}
                  className="h-5 w-5 flex items-center justify-center rounded bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 font-black text-[10px] text-slate-700 dark:text-slate-200 disabled:opacity-30 cursor-pointer"
                  title="फॉन्ट बड़ा करें (+)"
                  aria-label="Increase Font Size"
                >
                  <Plus className="w-2.5 h-2.5" />
                </button>
              </div>
            </div>

            {/* Recent Login Activity Button */}
            <button
              type="button"
              onClick={openRecentLogins}
              className="h-7 w-7 rounded-md flex items-center justify-center text-cyan-600 hover:bg-cyan-50 dark:hover:bg-cyan-950/40 border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-850 shrink-0 cursor-pointer"
              title="रीसेंट लॉगिन (Recent Login)"
            >
              <Smartphone className="w-3.5 h-3.5" />
            </button>

            {/* Support Link Icon */}
            <Link
              href="/dashboard/support"
              onClick={() => setSidebarOpen(false)}
              className="h-7 w-7 rounded-md flex items-center justify-center text-slate-500 hover:text-primary hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-850 shrink-0"
              title="हेल्प व सपोर्ट"
            >
              <LifeBuoy className="w-3.5 h-3.5" />
            </Link>

            {/* Logout Button */}
            <button
              type="button"
              onClick={() => setShowLogoutConfirm(true)}
              className="h-7 px-2 rounded-md bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 font-bold text-[11px] flex items-center gap-1 border border-rose-200 dark:border-rose-900/60 cursor-pointer active:scale-95 transition-all shrink-0"
              title="लॉगआउट करें"
            >
              <LogOut className="w-3 h-3" />
              <span>लॉगआउट</span>
            </button>
          </div>
        </div>

      </aside>

      {/* Logout Confirmation Dialog */}
      <Dialog open={showLogoutConfirm} onOpenChange={setShowLogoutConfirm}>
        <DialogContent className="rounded-md border border-slate-200/90 dark:border-slate-800 p-6 shadow-2xl bg-white dark:bg-slate-900 max-w-sm text-center">
          <DialogHeader className="flex flex-col items-center gap-3">
            <div className="h-12 w-12 bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 rounded-md flex items-center justify-center shadow-inner">
              <LogOut className="h-6 w-6" />
            </div>
            <DialogTitle className="text-base font-black text-slate-900 dark:text-white">
              लॉगआउट करें? (Sign Out?)
            </DialogTitle>
            <DialogDescription className="text-center text-xs font-semibold text-slate-500 dark:text-slate-400">
              क्या आप वर्तमान सत्र से बाहर निकलना चाहते हैं?
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3 mt-4">
            <Button 
              variant="outline" 
              onClick={() => setShowLogoutConfirm(false)} 
              className="rounded-md h-10 text-xs font-bold border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              रहने दें (Cancel)
            </Button>
            <Button 
              variant="destructive" 
              disabled={isLoggingOut}
              onClick={async () => {
                if (isLoggingOut) return
                setIsLoggingOut(true)
                await performFullLogout()
              }} 
              className="rounded-md h-10 text-xs font-black bg-rose-600 hover:bg-rose-700 text-white shadow-xs cursor-pointer disabled:opacity-70"
            >
              {isLoggingOut ? 'लॉगआउट हो रहा है...' : 'लॉगआउट करें'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <PwaInstallModal
        open={showGuideModal}
        onOpenChange={setShowGuideModal}
        isIOS={isIOS}
        isInstallable={isInstallable}
        onOneTapInstall={promptInstall}
      />
      {/* Recent Login Activity Dialog */}
      <Dialog open={showRecentLogins} onOpenChange={setShowRecentLogins}>
        <DialogContent className="rounded-xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-2xl bg-white dark:bg-slate-900 max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Smartphone className="h-4.5 w-4.5 text-cyan-600 shrink-0" />
              <span>रीसेंट लॉगिन (Recent Login)</span>
            </DialogTitle>
            <DialogDescription className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              डिवाइस का नाम, दिन, तारीख और लॉगिन समय — लॉगआउट करने तक सेशन सेव रहेगा
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-72 overflow-y-auto space-y-2 mt-2 pr-1">
            {loadingLogins ? (
              <p className="text-xs font-semibold text-slate-500 text-center py-6">लोड हो रहा है...</p>
            ) : recentLogins.length === 0 ? (
              <p className="text-xs font-semibold text-slate-500 text-center py-6">अभी तक कोई लॉगिन रिकॉर्ड नहीं है।</p>
            ) : (
              recentLogins.map((item: any, idx: number) => (
                <div
                  key={item._id || `${item.loginAt}-${idx}`}
                  className={cn(
                    "rounded-lg border p-2.5",
                    idx === 0
                      ? "bg-cyan-50/70 dark:bg-cyan-950/30 border-cyan-200 dark:border-cyan-900"
                      : "bg-slate-50/70 dark:bg-slate-800/50 border-slate-200/80 dark:border-slate-800"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-slate-900 dark:text-white truncate">
                      {item.deviceName || 'Browser / Device'}
                    </span>
                    {idx === 0 && (
                      <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-emerald-600 text-white shrink-0">
                        वर्तमान सेशन
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 mt-1 flex items-center gap-1.5">
                    <Clock className="h-3 w-3 text-cyan-600 shrink-0" />
                    <span>{formatFullDayDateTime(item.loginAt)}</span>
                  </p>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
