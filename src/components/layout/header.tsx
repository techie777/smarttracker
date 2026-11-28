'use client'

import { useSession } from 'next-auth/react'
import { User, Search, Car, Milk, Home, Key, Menu } from 'lucide-react'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NotificationCenter } from '@/components/ui/notification-center'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { useSidebar } from '@/components/layout/sidebar-context'

export function Header() {
  const { data: session } = useSession()
  const { toggleSidebar } = useSidebar()

  const userRole = session?.user?.role || 'admin'
  const userName = session?.user?.name || session?.user?.username || 'Admin User'
  const assignedVehicle = session?.user?.assignedVehicle

  return (
    <header className="fixed top-0 left-0 right-0 lg:left-72 z-40 h-14 sm:h-16 flex items-center bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/90 dark:border-slate-800 shadow-xs px-3 sm:px-8 transition-all">
      <div className="flex justify-between items-center w-full">
        
        {/* Left Side: Mobile Logo & Title */}
        <div className="flex items-center gap-2.5 lg:hidden">
          <div className={cn(
            "h-8 w-8 rounded-md flex items-center justify-center text-white font-bold text-xs shadow-xs shrink-0",
            userRole === 'milk_vendor' ? "bg-gradient-to-tr from-emerald-600 to-teal-500" :
            userRole === 'cab_vendor' ? "bg-gradient-to-tr from-sky-600 to-blue-500" :
            "bg-gradient-to-tr from-primary to-purple-600"
          )}>
            {userRole === 'milk_vendor' ? '🥛' : userRole === 'cab_vendor' ? '🚖' : 'ST'}
          </div>
          <div className="flex flex-col">
            <span className="font-black text-xs sm:text-sm text-slate-900 dark:text-white leading-tight">SmartTracker</span>
            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
              {userRole === 'milk_vendor' ? 'मिल्क पोर्टल' : userRole === 'cab_vendor' ? 'कैब पोर्टल' : 'डैशबोर्ड'}
            </span>
          </div>
        </div>

        {/* Desktop Search Bar */}
        <div className="hidden sm:flex items-center flex-1 max-w-md">
          <div className="relative w-full">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              type="search"
              placeholder="Search across SmartTracker..."
              className="w-full bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 rounded-md pl-10 pr-4 py-1.5 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:ring-2 focus:ring-primary/20 transition-all"
            />
          </div>
        </div>

        {/* Right Side Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 ml-auto">
          {/* Active Role Indicator Badge */}
          {session?.user && (
            <div className="hidden sm:flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800/80 px-2.5 py-1 rounded-md border border-slate-200/80 dark:border-slate-700 text-xs font-semibold">
              {userRole === 'admin' ? (
                <span className="flex items-center gap-1.5 font-bold text-purple-700 dark:text-purple-300">
                  <span className="text-xs">👑</span>
                  <span className="hidden md:inline">Master Admin</span>
                </span>
              ) : userRole === 'cab_vendor' ? (
                <span className="flex items-center gap-1.5 font-bold text-sky-700 dark:text-sky-300">
                  <Car className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">Cab: {assignedVehicle || userName}</span>
                  <span className="md:hidden">Cab</span>
                </span>
              ) : userRole === 'milk_vendor' ? (
                <span className="flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-300">
                  <Milk className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">मिल्क वेंडर ({userName})</span>
                  <span className="md:hidden">Milk</span>
                </span>
              ) : (
                <span className="flex items-center gap-1.5 font-bold text-amber-800 dark:text-amber-300">
                  <Home className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">Family ({userName})</span>
                  <span className="md:hidden">Home</span>
                </span>
              )}

              {userRole === 'admin' && (
                <Link 
                  href="/dashboard/roles" 
                  className="hidden lg:flex items-center gap-1 text-[11px] font-bold text-primary hover:underline ml-1 pl-2 border-l border-slate-300 dark:border-slate-700"
                >
                  <Key className="w-3 h-3" /> परमिशन
                </Link>
              )}
            </div>
          )}

          {/* Theme Toggle */}
          <ThemeToggle />
          
          {/* Notifications */}
          <NotificationCenter />

          {/* User Profile Avatar */}
          <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-md overflow-hidden border border-slate-200 dark:border-slate-700 shadow-2xs">
            <div className="w-full h-full bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center text-white font-black text-xs">
              {userName ? userName.charAt(0).toUpperCase() : 'U'}
            </div>
          </div>

          {/* Mobile View: Hamburger Menu on the RIGHT SIDE */}
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={toggleSidebar}
            className="lg:hidden h-8 w-8 sm:h-9 sm:w-9 rounded-md border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-white cursor-pointer shadow-xs active:scale-95 transition-all"
            aria-label="Open Navigation Menu"
          >
            <Menu className="w-4 h-4" />
          </Button>

        </div>
      </div>
    </header>
  )
}
