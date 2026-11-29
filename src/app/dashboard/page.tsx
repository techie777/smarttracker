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
  const [isLoading, setIsLoading] = useState(true)
  const [selectedProofLog, setSelectedProofLog] = useState<DailyLog | null>(null)
  
  // Active vertical tab: 'all' | 'fleet' | 'dairy' | 'family' | 'expenses' | 'kitchen' | 'finance'
  const [activeVertical, setActiveVertical] = useState<string>('all')

  const fetchDashboardData = useCallback(async () => {
    try {
      const [vehRes, userRes, logsRes, challanRes] = await Promise.all([
        VehicleRepository.getAll(),
        RiderRepository.getAll(),
        DailyLogRepository.getAll(),
        ChallanRepository.getAll()
      ])

      const vehList = Array.isArray(vehRes) ? vehRes : []
      const userList = Array.isArray(userRes) ? userRes.filter((u: any) => u.role === 'driver' || u.role === 'cab_vendor') : []
      const logList = Array.isArray(logsRes) ? logsRes : []
      const chList = Array.isArray(challanRes) ? challanRes : []

      setVehicles(vehList)
      setDrivers(userList)
      setDailyLogs(logList)
      setChallans(chList)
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
  useSyncRegistry(fetchDashboardData, ['vehicles', 'users', 'daily-logs', 'challans'])

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount || 0)
  }

  // Active Core Fleet Analytics (Swift Dzire & Hyundai Aura)
  const dzireLog = dailyLogs.find(l => l.vehiclePlate?.toUpperCase().includes('MP09DS6685'))
  const auraLog = dailyLogs.find(l => l.vehiclePlate?.toUpperCase().includes('MP09BH7647'))

  const pendingChallans = challans.filter(c => c.status === 'pending')
  const totalPendingFines = pendingChallans.reduce((sum, c) => sum + (c.amount || 0), 0)

  // Overall today's metrics
  const todayKm = (dzireLog?.totalKm || 0) + (auraLog?.totalKm || 0)
  const todayGross = (dzireLog?.earnings?.total || 0) + (auraLog?.earnings?.total || 0)
  const todayExpenses = (dzireLog?.expenses?.total || 0) + (auraLog?.expenses?.total || 0)
  const todayNet = (dzireLog?.netProfit || 0) + (auraLog?.netProfit || 0)
  const avgProfitPerKm = todayKm > 0 ? (todayNet / todayKm).toFixed(2) : '0.00'

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      
      {/* 1. MASTER EXECUTIVE HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-200/90 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              SmartTracker मास्टर होम डैशबोर्ड
            </h1>
            <Badge className="bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300 border-0 text-[10px] font-black">
              मास्टर एडमिन हब
            </Badge>
            <Badge className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[10px] font-bold">
              ● Atlas लाइव
            </Badge>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
            सभी व्यावसायिक व पारिवारिक वर्टिकल्स (कैब फ्लीट, डेयरी फार्म, फैमिली वॉल्ट, घरेलू खर्च व फाइनेंस) का एकीकृत नियंत्रण केंद्र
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
              <PlusCircle className="h-3.5 h-3.5" />
              <span>लॉग डे शिफ्ट</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* 2. वर्टिकल सेलेक्टर टैब्स (Vertical Switcher Tabs) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar border-b border-slate-200/70 dark:border-slate-800">
        {[
          { id: 'all', label: '🌐 सभी वर्टिकल्स', desc: 'All Verticals' },
          { id: 'fleet', label: '🚖 कैब फ्लीट', desc: 'Fleet Operations' },
          { id: 'dairy', label: '🥛 डेयरी फार्म', desc: 'Dairy Operations' },
          { id: 'family', label: '🪪 फैमिली वॉल्ट', desc: 'Doc Vault' },
          { id: 'expenses', label: '🏠 घरेलू खर्च', desc: 'Home Expenses' },
          { id: 'kitchen', label: '🍳 क्लाउड किचन', desc: 'Food Business' },
          { id: 'finance', label: '💳 लोन व कार्ड्स', desc: 'Finance' },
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

      {/* 3. मुख्य वर्टिकल्स कार्ड्स ग्रिड (MASTER VERTICALS GRID) */}
      {(activeVertical === 'all' || activeVertical === 'fleet') && (
        <div className="space-y-4">
          
          {/* Section Banner */}
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
              <span>🚀</span> मुख्य व्यवसाय व पारिवारिक वर्टिकल्स (Active Portals)
            </h2>
            <span className="text-[11px] font-bold text-slate-500">6 वर्टिकल्स सक्रिय</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            
            {/* V1: कैब फ्लीट (Cab Fleet Operations) */}
            <div className="bg-white dark:bg-slate-900 rounded-md border border-slate-200/90 dark:border-slate-800 p-4 space-y-3.5 shadow-2xs hover:border-sky-400/50 transition-all">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-md bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center font-black border border-sky-200/80 dark:border-sky-800">
                    <Car className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white">वाहन फ्लीट व कैब ऑपरेशन्स</h3>
                    <span className="text-[11px] text-slate-500 font-semibold block">Swift Dzire व Hyundai Aura (Indore)</span>
                  </div>
                </div>
                <Badge className="bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 border-0 text-[10px] font-bold">
                  2 Cabs Live
                </Badge>
              </div>

              {/* Real-time KPI Pill */}
              <div className="grid grid-cols-2 gap-2 bg-slate-50 dark:bg-slate-950/60 p-2.5 rounded border border-slate-200/80 dark:border-slate-800 text-xs">
                <div>
                  <span className="text-[10px] font-semibold text-slate-500 block">आज का ग्रॉस रेवेन्यू</span>
                  <span className="font-black font-mono text-emerald-600 text-sm">{formatCurrency(todayGross)}</span>
                </div>
                <div>
                  <span className="text-[10px] font-semibold text-slate-500 block">शुद्ध दैनिक बचत</span>
                  <span className="font-black font-mono text-slate-900 dark:text-white text-sm">{formatCurrency(todayNet)}</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-bold">
                  <span>{todayKm} KM रन</span> · <span className={pendingChallans.length > 0 ? "text-rose-600 font-semibold" : "text-emerald-600 font-semibold"}>{pendingChallans.length} चालान</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Link href="/dashboard/daily-logs">
                    <Button size="sm" variant="outline" className="h-7 text-[11px] font-bold px-2.5 border-slate-200 dark:border-slate-700 cursor-pointer">
                      दैनिक रन
                    </Button>
                  </Link>
                  <button 
                    onClick={() => setActiveVertical('fleet')}
                    className="h-7 px-3 rounded bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs flex items-center gap-1 cursor-pointer"
                  >
                    विवरण <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* V2: डेयरी फार्मिंग (Dairy Farming) */}
            <div className="bg-white dark:bg-slate-900 rounded-md border border-slate-200/90 dark:border-slate-800 p-4 space-y-3.5 shadow-2xs hover:border-emerald-400/50 transition-all">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-black border border-emerald-200/80 dark:border-emerald-800">
                    <Milk className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white">डेयरी फार्मिंग ऑपरेशन्स</h3>
                    <span className="text-[11px] text-slate-500 font-semibold block">सौरभ सिंह परमार (50/50 पार्टनरशिप)</span>
                  </div>
                </div>
                <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-0 text-[10px] font-bold">
                  2 भैंस + 2 कटड़ी
                </Badge>
              </div>

              {/* Real-time KPI Pill */}
              <div className="grid grid-cols-2 gap-2 bg-slate-50 dark:bg-slate-950/60 p-2.5 rounded border border-slate-200/80 dark:border-slate-800 text-xs">
                <div>
                  <span className="text-[10px] font-semibold text-slate-500 block">दैनिक दूध पैदावार</span>
                  <span className="font-black font-mono text-emerald-600 text-sm">0L / ₹0</span>
                </div>
                <div>
                  <span className="text-[10px] font-semibold text-slate-500 block">शुद्ध दैनिक मुनाफा</span>
                  <span className="font-black font-mono text-slate-900 dark:text-white text-sm">₹0 (50/50 शेयर)</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] text-slate-500 font-bold">₹2,00,000 निवेश पूंजी</span>
                <div className="flex items-center gap-1.5">
                  <Link href="/dashboard/dairy-farming/ledger">
                    <Button size="sm" className="h-7 text-[11px] font-bold px-3 bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer gap-1">
                      खाता खोलें <ArrowUpRight className="w-3 h-3" />
                    </Button>
                  </Link>
                </div>
              </div>
            </div>

            {/* V3: पारिवारिक दस्तावेज़ प्रबंधन (Family Vault) */}
            <div className="bg-white dark:bg-slate-900 rounded-md border border-slate-200/90 dark:border-slate-800 p-4 space-y-3.5 shadow-2xs hover:border-blue-400/50 transition-all">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center font-black border border-blue-200/80 dark:border-blue-800">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white">पारिवारिक दस्तावेज़ प्रबंधन</h3>
                    <span className="text-[11px] text-slate-500 font-semibold block">Father, Mother, स्वयं, जमीन व प्रॉपर्टी</span>
                  </div>
                </div>
                <Badge className="bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border-0 text-[10px] font-bold">
                  डिजिटल लॉकर
                </Badge>
              </div>

              {/* Real-time KPI Pill */}
              <div className="grid grid-cols-2 gap-2 bg-slate-50 dark:bg-slate-950/60 p-2.5 rounded border border-slate-200/80 dark:border-slate-800 text-xs">
                <div>
                  <span className="text-[10px] font-semibold text-slate-500 block">कुल दस्तावेज़ स्लॉट्स</span>
                  <span className="font-black font-mono text-blue-600 text-sm">13+ Records</span>
                </div>
                <div>
                  <span className="text-[10px] font-semibold text-slate-500 block">सदस्य श्रेणियां</span>
                  <span className="font-black text-slate-900 dark:text-white text-sm">8 श्रेणियां</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] text-slate-500 font-bold">Aadhar, PAN, DL, Voter ID</span>
                <Link href="/dashboard/family/documents">
                  <Button size="sm" className="h-7 text-[11px] font-bold px-3 bg-blue-600 hover:bg-blue-700 text-white cursor-pointer gap-1">
                    लॉकर देखें <ArrowUpRight className="w-3 h-3" />
                  </Button>
                </Link>
              </div>
            </div>

            {/* V4: मासिक घरेलू खर्च (Home Expenses) */}
            <div className="bg-white dark:bg-slate-900 rounded-md border border-slate-200/90 dark:border-slate-800 p-4 space-y-3.5 shadow-2xs hover:border-emerald-400/50 transition-all">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-md bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center font-black border border-teal-200/80 dark:border-teal-800">
                    <Home className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white">मासिक घरेलू खर्च</h3>
                    <span className="text-[11px] text-slate-500 font-semibold block">राशन, सब्जी, बिजली, गैस, दूध, फुटकर</span>
                  </div>
                </div>
                <Badge className="bg-teal-100 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300 border-0 text-[10px] font-bold">
                  घरेलू बजट
                </Badge>
              </div>

              {/* Real-time KPI Pill */}
              <div className="grid grid-cols-2 gap-2 bg-slate-50 dark:bg-slate-950/60 p-2.5 rounded border border-slate-200/80 dark:border-slate-800 text-xs">
                <div>
                  <span className="text-[10px] font-semibold text-slate-500 block">ट्रैक की जाने वाली श्रेणियां</span>
                  <span className="font-black text-teal-600 text-sm">6 श्रेणियां</span>
                </div>
                <div>
                  <span className="text-[10px] font-semibold text-slate-500 block">भुगतान माध्यम</span>
                  <span className="font-black text-slate-900 dark:text-white text-sm">UPI / नकद / कार्ड</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] text-slate-500 font-bold">लाइव टिकर व गणना</span>
                <Link href="/dashboard/family/expenses">
                  <Button size="sm" className="h-7 text-[11px] font-bold px-3 bg-teal-600 hover:bg-teal-700 text-white cursor-pointer gap-1">
                    खर्च दर्ज करें <ArrowUpRight className="w-3 h-3" />
                  </Button>
                </Link>
              </div>
            </div>

            {/* V5: क्लाउड किचन (Cloud Kitchen) */}
            <div className="bg-white dark:bg-slate-900 rounded-md border border-slate-200/90 dark:border-slate-800 p-4 space-y-3.5 shadow-2xs hover:border-amber-400/50 transition-all">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-md bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center font-black border border-amber-200/80 dark:border-amber-800">
                    <UtensilsCrossed className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white">क्लाउड किचन व फ़ूड बिजनेस</h3>
                    <span className="text-[11px] text-slate-500 font-semibold block">बिजनेस आइडिया, रेसिपी व सामग्री कैलकुलेटर</span>
                  </div>
                </div>
                <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-0 text-[10px] font-bold">
                  फूड टेक
                </Badge>
              </div>

              {/* Real-time KPI Pill */}
              <div className="grid grid-cols-2 gap-2 bg-slate-50 dark:bg-slate-950/60 p-2.5 rounded border border-slate-200/80 dark:border-slate-800 text-xs">
                <div>
                  <span className="text-[10px] font-semibold text-slate-500 block">सहेजी गई रेसिपीज</span>
                  <span className="font-black text-amber-600 text-sm">3 प्रीमियम रेसिपीज</span>
                </div>
                <div>
                  <span className="text-[10px] font-semibold text-slate-500 block">प्रॉफ़िट मार्जिन</span>
                  <span className="font-black text-slate-900 dark:text-white text-sm">65% Target</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] text-slate-500 font-bold">पनीर टिक्का, ग्रेवी, बर्गर</span>
                <Link href="/dashboard/food-recipe">
                  <Button size="sm" className="h-7 text-[11px] font-bold px-3 bg-amber-600 hover:bg-amber-700 text-white cursor-pointer gap-1">
                    रेसिपीज देखें <ArrowUpRight className="w-3 h-3" />
                  </Button>
                </Link>
              </div>
            </div>

            {/* V6: लोन, क्रेडिट कार्ड व लेजर (Finance) */}
            <div className="bg-white dark:bg-slate-900 rounded-md border border-slate-200/90 dark:border-slate-800 p-4 space-y-3.5 shadow-2xs hover:border-purple-400/50 transition-all">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-md bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center font-black border border-purple-200/80 dark:border-purple-800">
                    <CreditCard className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white">लोन, क्रेडिट कार्ड व लेजर</h3>
                    <span className="text-[11px] text-slate-500 font-semibold block">गाड़ी लोन, कार्ड्स व वित्तीय लेजर</span>
                  </div>
                </div>
                <Badge className="bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300 border-0 text-[10px] font-bold">
                  फाइनेंशियल
                </Badge>
              </div>

              {/* Real-time KPI Pill */}
              <div className="grid grid-cols-2 gap-2 bg-slate-50 dark:bg-slate-950/60 p-2.5 rounded border border-slate-200/80 dark:border-slate-800 text-xs">
                <div>
                  <span className="text-[10px] font-semibold text-slate-500 block">सक्रिय लोन</span>
                  <span className="font-black text-purple-600 text-sm">2 गाड़ियां (Dzire/Aura)</span>
                </div>
                <div>
                  <span className="text-[10px] font-semibold text-slate-500 block">क्रेडिट कार्ड</span>
                  <span className="font-black text-slate-900 dark:text-white text-sm">Jupiter CSB Bank</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] text-slate-500 font-bold">EMI व ड्यू डेट ट्रैकिंग</span>
                <Link href="/dashboard/ledger">
                  <Button size="sm" className="h-7 text-[11px] font-bold px-3 bg-purple-600 hover:bg-purple-700 text-white cursor-pointer gap-1">
                    लेजर खोलें <ArrowUpRight className="w-3 h-3" />
                  </Button>
                </Link>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* 4. FLEET OPERATIONS SECTION (Detailed Vehicle View) */}
      {(activeVertical === 'all' || activeVertical === 'fleet') && (
        <div className="space-y-4 pt-4 border-t border-slate-200/90 dark:border-slate-800">
          
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Car className="w-5 h-5 text-sky-600" />
                कैब फ्लीट - दैनिक लाइव विवरण (Indore Cabs)
              </h2>
              <p className="text-xs text-slate-500 font-medium">Swift Dzire (MP09DS6685) · Hyundai Aura (MP09BH7647)</p>
            </div>

            <Link href="/dashboard/daily-logs">
              <Button size="sm" variant="outline" className="h-8 rounded-md text-xs font-bold border-slate-200 dark:border-slate-700 cursor-pointer">
                सभी लॉग देखें
              </Button>
            </Link>
          </div>

          {/* Traffic Challan Alert */}
          {pendingChallans.length > 0 && (
            <div className="bg-rose-50/70 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-md p-3.5 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 shadow-2xs">
              <div className="flex items-start sm:items-center gap-2.5">
                <div className="w-8 h-8 rounded-md bg-rose-500/20 text-rose-600 flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-slate-900 dark:text-white text-xs">
                      {pendingChallans.length} ट्रैफिक चालान लंबित ({formatCurrency(totalPendingFines)})
                    </span>
                    <Badge className="bg-rose-500 text-white text-[9px] uppercase font-bold px-1.5 py-0">कार्रवाई जरूरी</Badge>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 font-medium">
                    इंदौर RTO ई-चालान नोटिस लंबित हैं। कोर्ट समन से बचने के लिए समय पर भरें।
                  </p>
                </div>
              </div>
              <Link href="/dashboard/challans">
                <Button size="sm" className="h-7 rounded-md bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs gap-1 cursor-pointer">
                  चालान देखें <ArrowRight className="w-3 h-3" />
                </Button>
              </Link>
            </div>
          )}

          {/* 4 Fleet Metric Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white dark:bg-slate-900 rounded-md p-3.5 border border-slate-200/90 dark:border-slate-800 shadow-2xs">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">दैनिक दूरी</span>
              <p className="text-xl sm:text-2xl font-mono font-black text-slate-900 dark:text-white mt-1">{todayKm} KM</p>
              <span className="text-[10px] text-slate-400 font-medium">2 गाड़ियां लाइव</span>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-md p-3.5 border border-slate-200/90 dark:border-slate-800 shadow-2xs">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">ग्रॉस आय (Gross)</span>
              <p className="text-xl sm:text-2xl font-mono font-black text-emerald-600 mt-1">{formatCurrency(todayGross)}</p>
              <span className="text-[10px] text-slate-400 font-medium">Ola, Uber, Rapido, Cash</span>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-md p-3.5 border border-slate-200/90 dark:border-slate-800 shadow-2xs">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">दैनिक खर्च (Expenses)</span>
              <p className="text-xl sm:text-2xl font-mono font-black text-rose-600 mt-1">{formatCurrency(todayExpenses)}</p>
              <span className="text-[10px] text-slate-400 font-medium">CNG, टोल व पंचर</span>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-md p-3.5 border border-slate-200/90 dark:border-slate-800 shadow-2xs">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">शुद्ध लाभ (Net Profit)</span>
              <p className="text-xl sm:text-2xl font-mono font-black text-sky-600 mt-1">{formatCurrency(todayNet)}</p>
              <span className="text-[10px] text-slate-400 font-medium">₹{avgProfitPerKm}/KM औसत</span>
            </div>
          </div>

          {/* 2 Core Vehicle Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            
            {/* 1. Swift Dzire */}
            <div className="bg-white dark:bg-slate-900 rounded-md border border-slate-200/90 dark:border-slate-800 p-4 space-y-3.5 shadow-2xs">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-black text-base text-slate-900 dark:text-white">Maruti Suzuki Swift Dzire</span>
                    <Badge className="bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 font-mono text-[10px] font-bold">MP09DS6685</Badge>
                  </div>
                  <span className="text-xs text-slate-500 font-medium">चालक: विनय डोबरे (Vinay Dobre)</span>
                </div>
                <Badge className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[10px] font-bold">
                  ● ऑन ड्यूटी
                </Badge>
              </div>

              <div className="grid grid-cols-3 gap-2 bg-slate-50 dark:bg-slate-950/60 p-2.5 rounded border border-slate-200/80 dark:border-slate-800 text-center text-xs">
                <div>
                  <span className="text-[10px] text-slate-500 block">रन</span>
                  <span className="font-bold font-mono">{dzireLog?.totalKm || 0} KM</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block">ग्रॉस</span>
                  <span className="font-bold font-mono text-emerald-600">{formatCurrency(dzireLog?.earnings?.total || 0)}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block">शुद्ध</span>
                  <span className="font-bold font-mono text-sky-600">{formatCurrency(dzireLog?.netProfit || 0)}</span>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-1">
                <span className="text-slate-500 font-semibold">दैनिक EMI: ₹465 / दिन</span>
                <Link href="/dashboard/daily-logs">
                  <Button size="sm" variant="outline" className="h-7 text-xs font-bold border-slate-200 dark:border-slate-700 cursor-pointer">
                    शिफ्ट लॉग देखें
                  </Button>
                </Link>
              </div>
            </div>

            {/* 2. Hyundai Aura */}
            <div className="bg-white dark:bg-slate-900 rounded-md border border-slate-200/90 dark:border-slate-800 p-4 space-y-3.5 shadow-2xs">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-black text-base text-slate-900 dark:text-white">Hyundai Aura</span>
                    <Badge className="bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 font-mono text-[10px] font-bold">MP09BH7647</Badge>
                  </div>
                  <span className="text-xs text-slate-500 font-medium">चालक: आर्यन वर्नेकर (Aaryan Vernekar)</span>
                </div>
                <Badge className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[10px] font-bold">
                  ● ऑन ड्यूटी
                </Badge>
              </div>

              <div className="grid grid-cols-3 gap-2 bg-slate-50 dark:bg-slate-950/60 p-2.5 rounded border border-slate-200/80 dark:border-slate-800 text-center text-xs">
                <div>
                  <span className="text-[10px] text-slate-500 block">रन</span>
                  <span className="font-bold font-mono">{auraLog?.totalKm || 0} KM</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block">ग्रॉस</span>
                  <span className="font-bold font-mono text-emerald-600">{formatCurrency(auraLog?.earnings?.total || 0)}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block">शुद्ध</span>
                  <span className="font-bold font-mono text-sky-600">{formatCurrency(auraLog?.netProfit || 0)}</span>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-1">
                <span className="text-slate-500 font-semibold">दैनिक EMI: ₹465 / दिन</span>
                <Link href="/dashboard/daily-logs">
                  <Button size="sm" variant="outline" className="h-7 text-xs font-bold border-slate-200 dark:border-slate-700 cursor-pointer">
                    शिफ्ट लॉग देखें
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
          <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 rounded-md p-5 space-y-3">
            <h3 className="font-black text-base text-emerald-950 dark:text-emerald-200 flex items-center gap-2">
              <Milk className="w-5 h-5 text-emerald-600" />
              डेयरी फार्मिंग ऑपरेशन्स (2 भैंसें + 2 कटड़ी)
            </h3>
            <p className="text-xs text-emerald-800 dark:text-emerald-300 font-medium">
              सौरभ सिंह परमार के साथ 50/50 पार्टनरशिप। ₹2 लाख पूंजी, दूध बहीखाता व चारा खर्च का पूरा हिसाब।
            </p>
            <div className="flex items-center gap-2 pt-2">
              <Link href="/dashboard/dairy-farming/ledger">
                <Button className="h-9 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs gap-1.5 cursor-pointer">
                  दूध व खर्च खाता खोलें <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </Link>
              <Link href="/dashboard/dairy-farming/setup">
                <Button variant="outline" className="h-9 rounded-md text-xs font-bold border-emerald-300 text-emerald-800 dark:border-emerald-700 dark:text-emerald-200 cursor-pointer">
                  पशु व पूंजी संरचना
                </Button>
              </Link>
              <Link href="/dashboard/dairy-farming/targets">
                <Button variant="outline" className="h-9 rounded-md text-xs font-bold border-emerald-300 text-emerald-800 dark:border-emerald-700 dark:text-emerald-200 cursor-pointer">
                  वार्षिक लक्ष्य
                </Button>
              </Link>
            </div>
          </div>
        </div>
      )}

      {activeVertical === 'family' && (
        <div className="space-y-4 pt-2">
          <div className="bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/60 rounded-md p-5 space-y-3">
            <h3 className="font-black text-base text-blue-950 dark:text-blue-200 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-blue-600" />
              पारिवारिक दस्तावेज़ प्रबंधन (Family Vault)
            </h3>
            <p className="text-xs text-blue-800 dark:text-blue-300 font-medium">
              परिवार के सभी सदस्यों (Father, Mother, Myself, Sister, Brother), घर, जमीन व प्रॉपर्टी के कागजातों का क्लाउड लॉकर।
            </p>
            <div className="flex items-center gap-2 pt-2">
              <Link href="/dashboard/family/documents">
                <Button className="h-9 rounded-md bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs gap-1.5 cursor-pointer">
                  फैमिली वॉल्ट खोलें <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      )}

      {activeVertical === 'expenses' && (
        <div className="space-y-4 pt-2">
          <div className="bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-900/60 rounded-md p-5 space-y-3">
            <h3 className="font-black text-base text-teal-950 dark:text-teal-200 flex items-center gap-2">
              <Home className="w-5 h-5 text-teal-600" />
              मासिक घरेलू खर्च (Monthly Home Expenses)
            </h3>
            <p className="text-xs text-teal-800 dark:text-teal-300 font-medium">
              महीने का राशन, सब्जी, बिजली बिल, गैस सिलेंडर, दूध व फुटकर घरेलू खर्चों का स्वचालित बहीखाता।
            </p>
            <div className="flex items-center gap-2 pt-2">
              <Link href="/dashboard/family/expenses">
                <Button className="h-9 rounded-md bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs gap-1.5 cursor-pointer">
                  घरेलू खर्च बहीखाता खोलें <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      )}

      {activeVertical === 'kitchen' && (
        <div className="space-y-4 pt-2">
          <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 rounded-md p-5 space-y-3">
            <h3 className="font-black text-base text-amber-950 dark:text-amber-200 flex items-center gap-2">
              <UtensilsCrossed className="w-5 h-5 text-amber-600" />
              क्लाउड किचन व फ़ूड बिजनेस
            </h3>
            <p className="text-xs text-amber-800 dark:text-amber-300 font-medium">
              क्लाउड किचन बिजनेस मॉडल, पनीर टिक्का व ग्रेवी रेसिपीज और कमर्शियल किचन इक्विपमेंट।
            </p>
            <div className="flex items-center gap-2 pt-2">
              <Link href="/dashboard/food-recipe">
                <Button className="h-9 rounded-md bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs gap-1.5 cursor-pointer">
                  रेसिपी कैलकुलेटर खोलें <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </Link>
              <Link href="/dashboard/cloud-kitchen/business">
                <Button variant="outline" className="h-9 rounded-md text-xs font-bold border-amber-300 text-amber-800 dark:border-amber-700 dark:text-amber-200 cursor-pointer">
                  बिजनेस आइडिया
                </Button>
              </Link>
            </div>
          </div>
        </div>
      )}

      {activeVertical === 'finance' && (
        <div className="space-y-4 pt-2">
          <div className="bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-900/60 rounded-md p-5 space-y-3">
            <h3 className="font-black text-base text-purple-950 dark:text-purple-200 flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-purple-600" />
              लोन, क्रेडिट कार्ड व वित्तीय लेजर
            </h3>
            <p className="text-xs text-purple-800 dark:text-purple-300 font-medium">
              वाहन लोन, क्रेडिट कार्ड्स लिमिट, बिलिंग साइकिल व सम्पूर्ण वित्तीय लेजर।
            </p>
            <div className="flex items-center gap-2 pt-2">
              <Link href="/dashboard/ledger">
                <Button className="h-9 rounded-md bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs gap-1.5 cursor-pointer">
                  लेजर देखें <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </Link>
              <Link href="/dashboard/loans">
                <Button variant="outline" className="h-9 rounded-md text-xs font-bold border-purple-300 text-purple-800 dark:border-purple-700 dark:text-purple-200 cursor-pointer">
                  लोन ट्रैकर
                </Button>
              </Link>
              <Link href="/dashboard/credit-cards">
                <Button variant="outline" className="h-9 rounded-md text-xs font-bold border-purple-300 text-purple-800 dark:border-purple-700 dark:text-purple-200 cursor-pointer">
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
