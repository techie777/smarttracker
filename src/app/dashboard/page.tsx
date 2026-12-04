'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { 
  Car, Users, FileText, TrendingUp, PlusCircle, 
  Gauge, ShieldAlert, Fuel, ArrowRight, DollarSign, Camera, 
  CheckCircle2, ExternalLink, Calendar, RefreshCw,
  Milk, ShieldCheck, Home, UtensilsCrossed, CreditCard,
  Key, ArrowUpRight, ChevronRight, Sparkles, Building, Coins,
  Clock, Check
} from 'lucide-react'
import { useSyncRegistry } from '@/hooks/use-sync'
import { format } from 'date-fns'
import { 
  VehicleRepository, RiderRepository, DailyLogRepository, ChallanRepository 
} from '@/lib/repository'
import { DailyLog, Challan } from '@/types'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { cn } from '@/lib/utils'

export default function DashboardPage() {
  const { data: session } = useSession()
  const [vehicles, setVehicles] = useState<any[]>([])
  const [drivers, setDrivers] = useState<any[]>([])
  const [dailyLogs, setDailyLogs] = useState<DailyLog[]>([])
  const [challans, setChallans] = useState<Challan[]>([])
  const [dairyLogs, setDairyLogs] = useState<any[]>([])
  const [familyDocsCount, setFamilyDocsCount] = useState<number>(0)
  const [homeExpensesTotal, setHomeExpensesTotal] = useState<number>(0)
  const [recipesCount, setRecipesCount] = useState<number>(0)
  const [cardSpendsTotal, setCardSpendsTotal] = useState<number>(0)
  const [isLoading, setIsLoading] = useState(true)
  const [selectedProofLog, setSelectedProofLog] = useState<DailyLog | null>(null)
  
  // Active vertical tab: 'all' | 'fleet' | 'dairy' | 'family' | 'expenses' | 'kitchen' | 'finance'
  const [activeVertical, setActiveVertical] = useState<string>('all')

  const fetchDashboardData = useCallback(async () => {
    try {
      const [vehRes, userRes, logsRes, challanRes, dairyRes, famDocsRes, famExpRes, recRes, spendRes] = await Promise.all([
        VehicleRepository.getAll(),
        RiderRepository.getAll(),
        DailyLogRepository.getAll(),
        ChallanRepository.getAll(),
        fetch('/api/dairy', { cache: 'no-store' }).then(r => r.ok ? r.json() : { logs: [] }).catch(() => ({ logs: [] })),
        fetch('/api/family/documents', { cache: 'no-store' }).then(r => r.ok ? r.json() : { documents: [] }).catch(() => ({ documents: [] })),
        fetch('/api/family/expenses', { cache: 'no-store' }).then(r => r.ok ? r.json() : { logs: [] }).catch(() => ({ logs: [] })),
        fetch('/api/recipes', { cache: 'no-store' }).then(r => r.ok ? r.json() : []).catch(() => []),
        fetch('/api/credit-cards/spends', { cache: 'no-store' }).then(r => r.ok ? r.json() : []).catch(() => [])
      ])

      const vehList = Array.isArray(vehRes) ? vehRes : []
      const userList = Array.isArray(userRes) ? userRes.filter((u: any) => u.role === 'driver' || u.role === 'cab_vendor') : []
      const logList = Array.isArray(logsRes) ? logsRes : []
      const chList = Array.isArray(challanRes) ? challanRes : []

      setVehicles(vehList)
      setDrivers(userList)
      setDailyLogs(logList)
      setChallans(chList)
      setDairyLogs(Array.isArray(dairyRes?.logs) ? dairyRes.logs : [])
      setFamilyDocsCount(Array.isArray(famDocsRes?.documents) ? famDocsRes.documents.length : 0)
      const expLogs = Array.isArray(famExpRes?.logs) ? famExpRes.logs : []
      setHomeExpensesTotal(expLogs.reduce((s: number, e: any) => s + (Number(e.total) || 0), 0))
      setRecipesCount(Array.isArray(recRes) ? recRes.length : 0)
      const spList = Array.isArray(spendRes) ? spendRes : []
      setCardSpendsTotal(spList.reduce((s: number, c: any) => s + (Number(c.amount) || 0), 0))
    } catch (err) {
      console.error('Failed to load fleet dashboard data:', err)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchDashboardData()
  }, [fetchDashboardData])

  // Live-Sync Registration
  useSyncRegistry(fetchDashboardData, ['vehicles', 'users', 'daily-logs', 'daily_logs', 'challans', 'credit-card-spends', 'collections'])

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount || 0)
  }

  // Active Core Fleet Analytics (Swift Dzire & Hyundai Aura)
  const dzireVehicle = vehicles.find(v => v.registrationNumber?.toUpperCase().includes('MP09DS6685'))
  const auraVehicle = vehicles.find(v => v.registrationNumber?.toUpperCase().includes('MP09BH7647'))
  const dzireDriverName = dzireVehicle?.driver?.profile?.name || drivers.find(d => d._id?.toString() === dzireVehicle?.driverId?.toString())?.profile?.name || 'कोई ड्राइवर नहीं'
  const auraDriverName = auraVehicle?.driver?.profile?.name || drivers.find(d => d._id?.toString() === auraVehicle?.driverId?.toString())?.profile?.name || 'कोई ड्राइवर नहीं'

  const dzireLog = dailyLogs.find(l => l.vehiclePlate?.toUpperCase().includes('MP09DS6685'))
  const auraLog = dailyLogs.find(l => l.vehiclePlate?.toUpperCase().includes('MP09BH7647'))

  const pendingChallans = challans.filter(c => c.status === 'pending')
  const totalPendingFines = pendingChallans.reduce((sum, c) => sum + (c.amount || 0), 0)

  // Overall metrics from real logged shifts
  const todayKm = dailyLogs.reduce((s, l) => s + (Number(l.totalKm) || 0), 0)
  const todayGross = dailyLogs.reduce((s, l) => s + (Number(l.earnings?.total) || 0), 0)
  const todayExpenses = dailyLogs.reduce((s, l) => s + (Number(l.expenses?.total) || 0), 0)
  const todayNet = dailyLogs.reduce((s, l) => s + (Number(l.netProfit) || 0), 0)
  const avgProfitPerKm = todayKm > 0 ? (todayNet / todayKm).toFixed(2) : '0.00'
  const latestDairy = dairyLogs[0] || null

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      
      {/* 1. MASTER EXECUTIVE HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-200/90 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              Master Dashboard
            </h1>
            <Badge className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[10px] font-bold">
              ● Live Atlas
            </Badge>
          </div>
          <p className="text-xs text-slate-400 dark:text-slate-500 font-medium mt-0.5">
            एकीकृत नियंत्रण हब · ऑल वर्टिकल्स लाइव
          </p>
        </div>

        {/* Quick Top Actions */}
        <div className="flex items-center gap-2">
          <Link href="/dashboard/roles">
            <Button
              variant="outline"
              size="sm"
              className="h-8 rounded-md text-xs font-bold border-slate-200 dark:border-slate-700 gap-1.5 cursor-pointer"
            >
              <Key className="w-3.5 h-3.5 text-primary" />
              <span>रोल व पासवर्ड</span>
            </Button>
          </Link>
          <Link href="/dashboard/daily-logs">
            <Button
              size="sm"
              className="h-8 rounded-md bg-primary hover:bg-primary/90 text-white font-bold text-xs gap-1.5 shadow-xs cursor-pointer"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              <span>+ लॉग शिफ्ट</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* 2. वर्टिकल सेलेक्टर टैब्स (Vertical Switcher Tabs) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar border-b border-slate-200/70 dark:border-slate-800">
        {[
          { id: 'all', label: '🌐 सभी वर्टिकल्स' },
          { id: 'fleet', label: '🚖 कैब फ्लीट' },
          { id: 'dairy', label: '🥛 डेयरी फार्म' },
          { id: 'family', label: '🪪 फैमिली वॉल्ट' },
          { id: 'expenses', label: '🏠 घरेलू खर्च' },
          { id: 'kitchen', label: '🍳 क्लाउड किचन' },
          { id: 'finance', label: '💳 लोन व कार्ड्स' },
        ].map(tab => {
          const isActive = activeVertical === tab.id
          return (
            <button
              key={tab.id}
              onClick={() => setActiveVertical(tab.id)}
              className={cn(
                "px-3 py-1.5 rounded-md text-xs font-bold whitespace-nowrap transition-all cursor-pointer border",
                isActive
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 border-transparent shadow-xs"
                  : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
              )}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* 3. मुख्य वर्टिकल्स कार्ड्स ग्रिड (MASTER VERTICALS GRID - LESS TEXT, CLEAN METRICS) */}
      {(activeVertical === 'all' || activeVertical === 'fleet') && (
        <div className="space-y-3.5">
          
          {/* Section Header */}
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <span>⚡</span> एक्टिव पोर्टल्स (Active Portals)
            </h2>
            <Badge className="bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 border-0 text-[10px] font-bold">
              6 वर्टिकल्स
            </Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            
            {/* V1: कैब फ्लीट (Cab Fleet) */}
            <div className="bg-white dark:bg-slate-900 rounded-md border border-slate-200/90 dark:border-slate-800 p-4 space-y-3 shadow-2xs hover:border-sky-400/50 transition-all">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-md bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center font-black border border-sky-200/80 dark:border-sky-800 shrink-0">
                    <Car className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white leading-tight">कैब फ्लीट (Cab Fleet)</h3>
                    <span className="text-[10px] font-bold text-slate-400 font-mono">2 Cabs · Dzire / Aura</span>
                  </div>
                </div>
                <Badge className="bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 border-0 text-[10px] font-bold">
                  Live
                </Badge>
              </div>

              {/* High Contrast Numbers */}
              <div className="grid grid-cols-2 gap-2 bg-slate-50 dark:bg-slate-950/60 p-2.5 rounded border border-slate-200/80 dark:border-slate-800">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">ग्रॉस (Gross)</span>
                  <span className="font-black font-mono text-emerald-600 text-base">{formatCurrency(todayGross)}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">नेट बचत (Net)</span>
                  <span className="font-black font-mono text-slate-900 dark:text-white text-base">{formatCurrency(todayNet)}</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-0.5">
                <div className="text-[11px] font-bold text-slate-500 font-mono">
                  <span>{todayKm} KM</span> · <span className={pendingChallans.length > 0 ? "text-rose-600" : "text-emerald-600"}>{pendingChallans.length} चालान</span>
                </div>
                <Link href="/dashboard/daily-logs">
                  <Button size="sm" className="h-7 px-3 rounded bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs gap-1 cursor-pointer">
                    ओपन करें <ChevronRight className="w-3.5 h-3.5" />
                  </Button>
                </Link>
              </div>
            </div>

            {/* V2: डेयरी फार्मिंग (Dairy Farm) */}
            <div className="bg-white dark:bg-slate-900 rounded-md border border-slate-200/90 dark:border-slate-800 p-4 space-y-3 shadow-2xs hover:border-emerald-400/50 transition-all">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-black border border-emerald-200/80 dark:border-emerald-800 shrink-0">
                    <Milk className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white leading-tight">डेयरी फार्म (Dairy Farm)</h3>
                    <span className="text-[10px] font-bold text-slate-400 font-mono">40/60 लाभ पार्टनरशिप · 2+2 पशु</span>
                  </div>
                </div>
                <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-0 text-[10px] font-bold">
                  40/60
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-2 bg-slate-50 dark:bg-slate-950/60 p-2.5 rounded border border-slate-200/80 dark:border-slate-800">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">दैनिक दूध</span>
                  <span className="font-black font-mono text-emerald-600 text-base">{Number(latestDairy?.totalYield || latestDairy?.totalLiters || 0)} L</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">शुद्ध मुनाफा</span>
                  <span className="font-black font-mono text-slate-900 dark:text-white text-base">{formatCurrency(Number(latestDairy?.netProfit || 0))}</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-0.5">
                <span className="text-[11px] font-bold text-slate-400 font-mono">पूंजी: ₹2,00,000</span>
                <Link href="/dashboard/dairy-farming/ledger">
                  <Button size="sm" className="h-7 px-3 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs gap-1 cursor-pointer">
                    ओपन करें <ChevronRight className="w-3.5 h-3.5" />
                  </Button>
                </Link>
              </div>
            </div>

            {/* V3: पारिवारिक दस्तावेज़ (Doc Vault) */}
            <div className="bg-white dark:bg-slate-900 rounded-md border border-slate-200/90 dark:border-slate-800 p-4 space-y-3 shadow-2xs hover:border-blue-400/50 transition-all">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center font-black border border-blue-200/80 dark:border-blue-800 shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white leading-tight">फैमिली वॉल्ट (Doc Vault)</h3>
                    <span className="text-[10px] font-bold text-slate-400 font-mono">8 सदस्य श्रेणियां</span>
                  </div>
                </div>
                <Badge className="bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border-0 text-[10px] font-bold">
                  लॉकर
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-2 bg-slate-50 dark:bg-slate-950/60 p-2.5 rounded border border-slate-200/80 dark:border-slate-800">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">दस्तावेज़ रिकॉर्ड</span>
                  <span className="font-black font-mono text-blue-600 text-base">{familyDocsCount} Records</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">मेंबर्स</span>
                  <span className="font-black text-slate-900 dark:text-white text-base">8 श्रेणियां</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-0.5">
                <span className="text-[11px] font-bold text-slate-400 font-mono">Aadhar · PAN · DL</span>
                <Link href="/dashboard/family/documents">
                  <Button size="sm" className="h-7 px-3 rounded bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs gap-1 cursor-pointer">
                    ओपन करें <ChevronRight className="w-3.5 h-3.5" />
                  </Button>
                </Link>
              </div>
            </div>

            {/* V4: मासिक घरेलू खर्च (Home Expenses) */}
            <div className="bg-white dark:bg-slate-900 rounded-md border border-slate-200/90 dark:border-slate-800 p-4 space-y-3 shadow-2xs hover:border-teal-400/50 transition-all">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-md bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center font-black border border-teal-200/80 dark:border-teal-800 shrink-0">
                    <Home className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white leading-tight">घरेलू खर्च (Home Expenses)</h3>
                    <span className="text-[10px] font-bold text-slate-400 font-mono">राशन · बिजली · गैस · दूध</span>
                  </div>
                </div>
                <Badge className="bg-teal-100 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300 border-0 text-[10px] font-bold">
                  बजट
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-2 bg-slate-50 dark:bg-slate-950/60 p-2.5 rounded border border-slate-200/80 dark:border-slate-800">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">कुल खर्च</span>
                  <span className="font-black text-teal-600 text-base font-mono">{formatCurrency(homeExpensesTotal)}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">भुगतान</span>
                  <span className="font-black text-slate-900 dark:text-white text-base">UPI / नकद</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-0.5">
                <span className="text-[11px] font-bold text-slate-400 font-mono">मासिक लेजर</span>
                <Link href="/dashboard/family/expenses">
                  <Button size="sm" className="h-7 px-3 rounded bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs gap-1 cursor-pointer">
                    ओपन करें <ChevronRight className="w-3.5 h-3.5" />
                  </Button>
                </Link>
              </div>
            </div>

            {/* V5: क्लाउड किचन (Cloud Kitchen) */}
            <div className="bg-white dark:bg-slate-900 rounded-md border border-slate-200/90 dark:border-slate-800 p-4 space-y-3 shadow-2xs hover:border-amber-400/50 transition-all">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-md bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center font-black border border-amber-200/80 dark:border-amber-800 shrink-0">
                    <UtensilsCrossed className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white leading-tight">क्लाउड किचन (Kitchen)</h3>
                    <span className="text-[10px] font-bold text-slate-400 font-mono">रेसिपीज व कॉस्टिंग</span>
                  </div>
                </div>
                <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-0 text-[10px] font-bold">
                  फूड टेक
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-2 bg-slate-50 dark:bg-slate-950/60 p-2.5 rounded border border-slate-200/80 dark:border-slate-800">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">सहेजी रेसिपीज</span>
                  <span className="font-black text-amber-600 text-base font-mono">{recipesCount} Recipes</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">क्रेडिट कार्ड खर्च</span>
                  <span className="font-black text-slate-900 dark:text-white text-base font-mono">{formatCurrency(cardSpendsTotal)}</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-0.5">
                <span className="text-[11px] font-bold text-slate-400 font-mono">पनीर टिक्का · ग्रेवी</span>
                <Link href="/dashboard/food-recipe">
                  <Button size="sm" className="h-7 px-3 rounded bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs gap-1 cursor-pointer">
                    ओपन करें <ChevronRight className="w-3.5 h-3.5" />
                  </Button>
                </Link>
              </div>
            </div>

            {/* V6: फाइनेंस व कार्ड्स (Finance) */}
            <div className="bg-white dark:bg-slate-900 rounded-md border border-slate-200/90 dark:border-slate-800 p-4 space-y-3 shadow-2xs hover:border-purple-400/50 transition-all">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-md bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center font-black border border-purple-200/80 dark:border-purple-800 shrink-0">
                    <CreditCard className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white leading-tight">लोन व कार्ड्स (Finance)</h3>
                    <span className="text-[10px] font-bold text-slate-400 font-mono">Jupiter CSB · कार EMI</span>
                  </div>
                </div>
                <Badge className="bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300 border-0 text-[10px] font-bold">
                  फाइनेंस
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-2 bg-slate-50 dark:bg-slate-950/60 p-2.5 rounded border border-slate-200/80 dark:border-slate-800">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">कार EMI</span>
                  <span className="font-black text-purple-600 text-base font-mono">₹13,950</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">क्रेडिट कार्ड</span>
                  <span className="font-black text-slate-900 dark:text-white text-base">Jupiter CSB</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-0.5">
                <span className="text-[11px] font-bold text-slate-400 font-mono">बिल 26 · देय 11</span>
                <Link href="/dashboard/ledger">
                  <Button size="sm" className="h-7 px-3 rounded bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs gap-1 cursor-pointer">
                    ओपन करें <ChevronRight className="w-3.5 h-3.5" />
                  </Button>
                </Link>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* 4. FLEET OPERATIONS SECTION (Detailed Vehicle View) */}
      {(activeVertical === 'all' || activeVertical === 'fleet') && (
        <div className="space-y-3.5 pt-3 border-t border-slate-200/90 dark:border-slate-800">
          
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Car className="w-4 h-4 sm:w-5 sm:h-5 text-sky-600" />
                कैब फ्लीट लाइव ट्रैकिंग
              </h2>
              <p className="text-[11px] text-slate-400 font-medium font-mono">Swift Dzire (MP09DS6685) · Hyundai Aura (MP09BH7647)</p>
            </div>

            <Link href="/dashboard/daily-logs">
              <Button size="sm" variant="outline" className="h-7 text-xs font-bold border-slate-200 dark:border-slate-700 cursor-pointer">
                लॉग देखें →
              </Button>
            </Link>
          </div>

          {/* Traffic Challan Alert */}
          {pendingChallans.length > 0 && (
            <div className="bg-rose-50/70 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-md p-3 flex flex-col md:flex-row items-start md:items-center justify-between gap-2.5 shadow-2xs">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-md bg-rose-500/20 text-rose-600 flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-slate-900 dark:text-white text-xs">
                      {pendingChallans.length} ट्रैफिक चालान पेंडिंग ({formatCurrency(totalPendingFines)})
                    </span>
                    <Badge className="bg-rose-500 text-white text-[9px] uppercase font-bold px-1.5 py-0">जरूरी</Badge>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    इंदौर RTO ई-चालान का समय पर भुगतान करें।
                  </p>
                </div>
              </div>
              <Link href="/dashboard/challans">
                <Button size="sm" className="h-6 rounded bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs gap-1 cursor-pointer">
                  चालान देखें <ArrowRight className="w-3 h-3" />
                </Button>
              </Link>
            </div>
          )}

          {/* 4 Fleet Metric Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            <div className="bg-white dark:bg-slate-900 rounded-md p-3 border border-slate-200/90 dark:border-slate-800 shadow-2xs">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">दैनिक दूरी</span>
              <p className="text-xl sm:text-2xl font-mono font-black text-slate-900 dark:text-white mt-0.5">{todayKm} KM</p>
              <span className="text-[10px] font-bold text-slate-400 font-mono">2 Cabs Live</span>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-md p-3 border border-slate-200/90 dark:border-slate-800 shadow-2xs">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">ग्रॉस आय (Gross)</span>
              <p className="text-xl sm:text-2xl font-mono font-black text-emerald-600 mt-0.5">{formatCurrency(todayGross)}</p>
              <span className="text-[10px] font-bold text-emerald-600/70 font-mono">Total Revenue</span>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-md p-3 border border-slate-200/90 dark:border-slate-800 shadow-2xs">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">दैनिक खर्च (Expenses)</span>
              <p className="text-xl sm:text-2xl font-mono font-black text-rose-600 mt-0.5">{formatCurrency(todayExpenses)}</p>
              <span className="text-[10px] font-bold text-rose-600/70 font-mono">Fuel / Toll</span>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-md p-3 border border-slate-200/90 dark:border-slate-800 shadow-2xs">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">शुद्ध लाभ (Net)</span>
              <p className="text-xl sm:text-2xl font-mono font-black text-sky-600 mt-0.5">{formatCurrency(todayNet)}</p>
              <span className="text-[10px] font-bold text-sky-600/80 font-mono">₹{avgProfitPerKm}/KM Avg</span>
            </div>
          </div>

          {/* 2 Core Vehicle Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            
            {/* 1. Swift Dzire */}
            <div className="bg-white dark:bg-slate-900 rounded-md border border-slate-200/90 dark:border-slate-800 p-3.5 space-y-3 shadow-2xs">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-black text-sm sm:text-base text-slate-900 dark:text-white">Maruti Swift Dzire</span>
                    <Badge className="bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 font-mono text-[10px] font-bold">MP09DS6685</Badge>
                  </div>
                  <span className="text-xs text-slate-400 font-medium">चालक: {dzireDriverName}</span>
                </div>
                <Badge className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[10px] font-bold">
                  ● ऑन ड्यूटी
                </Badge>
              </div>

              <div className="grid grid-cols-3 gap-2 bg-slate-50 dark:bg-slate-950/60 p-2.5 rounded border border-slate-200/80 dark:border-slate-800 text-center text-xs">
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">रन</span>
                  <span className="font-black font-mono text-sm">{dzireLog?.totalKm || 0} KM</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">ग्रॉस</span>
                  <span className="font-black font-mono text-sm text-emerald-600">{formatCurrency(dzireLog?.earnings?.total || 0)}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">शुद्ध</span>
                  <span className="font-black font-mono text-sm text-sky-600">{formatCurrency(dzireLog?.netProfit || 0)}</span>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-0.5">
                <span className="text-slate-400 font-bold font-mono">दैनिक EMI: ₹465</span>
                <Link href="/dashboard/daily-logs">
                  <Button size="sm" variant="outline" className="h-6 text-xs font-bold border-slate-200 dark:border-slate-700 cursor-pointer">
                    लॉग देखें →
                  </Button>
                </Link>
              </div>
            </div>

            {/* 2. Hyundai Aura */}
            <div className="bg-white dark:bg-slate-900 rounded-md border border-slate-200/90 dark:border-slate-800 p-3.5 space-y-3 shadow-2xs">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-black text-sm sm:text-base text-slate-900 dark:text-white">Hyundai Aura</span>
                    <Badge className="bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 font-mono text-[10px] font-bold">MP09BH7647</Badge>
                  </div>
                  <span className="text-xs text-slate-400 font-medium">चालक: {auraDriverName}</span>
                </div>
                <Badge className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[10px] font-bold">
                  ● ऑन ड्यूटी
                </Badge>
              </div>

              <div className="grid grid-cols-3 gap-2 bg-slate-50 dark:bg-slate-950/60 p-2.5 rounded border border-slate-200/80 dark:border-slate-800 text-center text-xs">
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">रन</span>
                  <span className="font-black font-mono text-sm">{auraLog?.totalKm || 0} KM</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">ग्रॉस</span>
                  <span className="font-black font-mono text-sm text-emerald-600">{formatCurrency(auraLog?.earnings?.total || 0)}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">शुद्ध</span>
                  <span className="font-black font-mono text-sm text-sky-600">{formatCurrency(auraLog?.netProfit || 0)}</span>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-0.5">
                <span className="text-slate-400 font-bold font-mono">दैनिक EMI: ₹465</span>
                <Link href="/dashboard/daily-logs">
                  <Button size="sm" variant="outline" className="h-6 text-xs font-bold border-slate-200 dark:border-slate-700 cursor-pointer">
                    लॉग देखें →
                  </Button>
                </Link>
              </div>
            </div>

          </div>

        </div>
      )}

      {/* 5. DAIRY & VAULT QUICK JUMP SECTIONS */}
      {activeVertical === 'dairy' && (
        <div className="space-y-4 pt-2">
          <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 rounded-md p-4 space-y-2.5">
            <h3 className="font-black text-base text-emerald-950 dark:text-emerald-200 flex items-center gap-2">
              <Milk className="w-5 h-5 text-emerald-600" />
              डेयरी फार्मिंग ऑपरेशन्स (2 भैंसें + 2 कटड़ी)
            </h3>
            <p className="text-xs text-emerald-700 dark:text-emerald-300 font-medium">
              पार्टनरशिप 40/60 (आपका ₹1,50,000 · सौरभ ₹50,000 निवेश) · दैनिक दूध व चारा बहीखाता
            </p>
            <div className="flex items-center gap-2 pt-1 flex-wrap">
              <Link href="/dashboard/dairy-farming/ledger">
                <Button className="h-8 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs gap-1.5 cursor-pointer">
                  दूध व खर्च खाता <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </Link>
              <Link href="/dashboard/dairy-farming/setup">
                <Button variant="outline" className="h-8 rounded-md text-xs font-bold border-emerald-300 text-emerald-800 dark:border-emerald-700 dark:text-emerald-200 cursor-pointer">
                  पशु व पूंजी
                </Button>
              </Link>
              <Link href="/dashboard/dairy-farming/targets">
                <Button variant="outline" className="h-8 rounded-md text-xs font-bold border-emerald-300 text-emerald-800 dark:border-emerald-700 dark:text-emerald-200 cursor-pointer">
                  लक्ष्य
                </Button>
              </Link>
            </div>
          </div>
        </div>
      )}

      {activeVertical === 'family' && (
        <div className="space-y-4 pt-2">
          <div className="bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/60 rounded-md p-4 space-y-2.5">
            <h3 className="font-black text-base text-blue-950 dark:text-blue-200 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-blue-600" />
              पारिवारिक दस्तावेज़ प्रबंधन (Family Vault)
            </h3>
            <p className="text-xs text-blue-700 dark:text-blue-300 font-medium">
              सदस्यों के पहचान पत्र (Aadhar, PAN, DL), जमीन, प्रॉपर्टी व वाहन कागजात
            </p>
            <div className="flex items-center gap-2 pt-1">
              <Link href="/dashboard/family/documents">
                <Button className="h-8 rounded-md bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs gap-1.5 cursor-pointer">
                  वॉल्ट खोलें <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      )}

      {activeVertical === 'expenses' && (
        <div className="space-y-4 pt-2">
          <div className="bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-900/60 rounded-md p-4 space-y-2.5">
            <h3 className="font-black text-base text-teal-950 dark:text-teal-200 flex items-center gap-2">
              <Home className="w-5 h-5 text-teal-600" />
              मासिक घरेलू खर्च (Home Expenses)
            </h3>
            <p className="text-xs text-teal-700 dark:text-teal-300 font-medium">
              किराना, सब्जी, बिल, गैस, दूध व अन्य घरेलू खर्चों का स्वचालित बहीखाता
            </p>
            <div className="flex items-center gap-2 pt-1">
              <Link href="/dashboard/family/expenses">
                <Button className="h-8 rounded-md bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs gap-1.5 cursor-pointer">
                  खर्च बहीखाता <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      )}

      {activeVertical === 'kitchen' && (
        <div className="space-y-4 pt-2">
          <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 rounded-md p-4 space-y-2.5">
            <h3 className="font-black text-base text-amber-950 dark:text-amber-200 flex items-center gap-2">
              <UtensilsCrossed className="w-5 h-5 text-amber-600" />
              क्लाउड किचन व फ़ूड बिजनेस
            </h3>
            <p className="text-xs text-amber-700 dark:text-amber-300 font-medium">
              रेसिपी कॉस्टिंग, पनीर टिक्का/ग्रेवी फॉर्मूले व कमर्शियल इक्विपमेंट
            </p>
            <div className="flex items-center gap-2 pt-1 flex-wrap">
              <Link href="/dashboard/food-recipe">
                <Button className="h-8 rounded-md bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs gap-1.5 cursor-pointer">
                  रेसिपी कैलकुलेटर <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </Link>
              <Link href="/dashboard/cloud-kitchen/business">
                <Button variant="outline" className="h-8 rounded-md text-xs font-bold border-amber-300 text-amber-800 dark:border-amber-700 dark:text-amber-200 cursor-pointer">
                  बिजनेस मॉडल
                </Button>
              </Link>
            </div>
          </div>
        </div>
      )}

      {activeVertical === 'finance' && (
        <div className="space-y-4 pt-2">
          <div className="bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-900/60 rounded-md p-4 space-y-2.5">
            <h3 className="font-black text-base text-purple-950 dark:text-purple-200 flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-purple-600" />
              लोन, क्रेडिट कार्ड व वित्तीय लेजर
            </h3>
            <p className="text-xs text-purple-700 dark:text-purple-300 font-medium">
              वाहन लोन EMI, Jupiter CSB कार्ड लिमिट व मासिक पेमेंट चक्र
            </p>
            <div className="flex items-center gap-2 pt-1 flex-wrap">
              <Link href="/dashboard/ledger">
                <Button className="h-8 rounded-md bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs gap-1.5 cursor-pointer">
                  लेजर देखें <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </Link>
              <Link href="/dashboard/loans">
                <Button variant="outline" className="h-8 rounded-md text-xs font-bold border-purple-300 text-purple-800 dark:border-purple-700 dark:text-purple-200 cursor-pointer">
                  लोन ट्रैकर
                </Button>
              </Link>
              <Link href="/dashboard/credit-cards">
                <Button variant="outline" className="h-8 rounded-md text-xs font-bold border-purple-300 text-purple-800 dark:border-purple-700 dark:text-purple-200 cursor-pointer">
                  क्रेडिट कार्ड्स
                </Button>
              </Link>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}
