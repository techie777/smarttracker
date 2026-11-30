'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { 
  TrendingUp, 
  TrendingDown, 
  PlusCircle, 
  Gauge, 
  DollarSign, 
  Fuel, 
  Wrench, 
  Calendar, 
  Car, 
  User, 
  Eye, 
  Image as ImageIcon, 
  Upload, 
  CheckCircle, 
  AlertCircle, 
  X, 
  Target, 
  ArrowUpRight, 
  ArrowDownRight,
  Calculator,
  RefreshCw,
  CreditCard,
  FileText,
  Shield,
  ShieldCheck
} from 'lucide-react'
import { DailyLogRepository, VehicleRepository, RiderRepository } from '@/lib/repository'
import { DailyLog } from '@/types'
import { format, subDays, addDays, isAfter, isBefore, parseISO } from 'date-fns'
import { formatDateDDMMYYYY } from '@/lib/date-format'
import { useSyncRegistry } from '@/hooks/use-sync'
import { cn } from '@/lib/utils'

export default function DailyLogsPage() {
  const [logs, setLogs] = useState<DailyLog[]>([])
  const [vehicles, setVehicles] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedVehicle, setSelectedVehicle] = useState('all')
  const [selectedDateFilter, setSelectedDateFilter] = useState('')
  const [activeTab, setActiveTab] = useState<'dailyRuns' | 'serviceBook' | 'creditCardSpends'>('dailyRuns')
  const [timeframe, setTimeframe] = useState<'daily' | 'weekly' | 'monthly' | 'all'>('all')

  // New Modals for Service Book and Credit Card Spends
  const [showAddServiceModal, setShowAddServiceModal] = useState(false)
  const [showAddCardSpendModal, setShowAddCardSpendModal] = useState(false)

  // Service records state (Synced with driver portal localStorage)
  const [serviceRecords, setServiceRecords] = useState<any[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('smarttracker_driver_service_records')
        if (saved) return JSON.parse(saved)
      } catch {}
    }
    return [
      {
        id: 'srv-1',
        date: '2026-11-20',
        vehiclePlate: 'MP09BH7647',
        vehicleModel: 'Hyundai Aura',
        driverName: 'Jitendra Goswami',
        serviceKm: 54000,
        workDone: 'CNG किट ट्यूनिंग, थ्रॉटल बॉडी क्लीनिंग, 5W-30 सिंथेटिक ऑइल व ऑइल फ़िल्टर चेंज',
        nextServiceKm: 64000,
        nextServiceDate: '2027-05-20',
        serviceStationName: 'हुंडई अधिकृत वर्कशॉप (राजश्री हुंडई, इंदौर)',
        serviceStationPhone: '+91 98261 44332',
        cost: 3850,
        notes: 'CNG माइलेज टेस्ट ओके, पिकअप नॉर्मल'
      },
      {
        id: 'srv-2',
        date: '2026-10-15',
        vehiclePlate: 'MP09DS6685',
        vehicleModel: 'Maruti Suzuki Swift Dzire',
        driverName: 'Vinay Dobre',
        serviceKm: 70000,
        workDone: 'फुल जनरल सर्विस: 5W-30 सिंथेटिक इंजन ऑइल, ऑइल फ़िल्टर, कूलेंट टॉप-अप, ब्रेक पैड चेक व व्हील एलाइनमेंट',
        nextServiceKm: 80000,
        nextServiceDate: '2027-04-15',
        serviceStationName: 'मारुति सुजुकी अधिकृत वर्कशॉप (राधा मोटर्स, इंदौर)',
        serviceStationPhone: '+91 98260 55443',
        cost: 3450,
        notes: 'गाड़ी स्मूथ चल रही है, सस्पेंशन कंडीशन A1'
      },
      {
        id: 'srv-3',
        date: '2026-05-20',
        vehiclePlate: 'MP09DS6685',
        vehicleModel: 'Maruti Suzuki Swift Dzire',
        driverName: 'Vinay Dobre',
        serviceKm: 60000,
        workDone: 'मेजर 60,000 KM सर्विस: इंजन ऑइल, 4x स्पार्क प्लग, गियर ऑइल, एयर फ़िल्टर व केबिन AC फ़िल्टर चेंज',
        nextServiceKm: 70000,
        nextServiceDate: '2026-10-20',
        serviceStationName: 'राधा मोटर्स सर्विस हब, इंदौर',
        serviceStationPhone: '+91 98260 55443',
        cost: 5800,
        notes: 'माइलेज व पिकअप टेस्ट सफल'
      }
    ]
  })

  // Credit card spends state (Synced with driver portal localStorage)
  const [cardSpends, setCardSpends] = useState<any[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('smarttracker_driver_card_spends_v2')
        if (saved) return JSON.parse(saved)
      } catch {}
    }
    return [
      {
        id: 'csp-1',
        date: '2026-11-28',
        vehiclePlate: 'MP09BH7647',
        driverName: 'Jitendra Goswami',
        merchant: 'Aavantika Gas CNG Station, Bypass',
        category: 'CNG Fuel',
        cardName: 'Fleet Fuel Card (ICICI 4088)',
        amount: 850,
        receiptUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&q=80&w=600',
        status: 'verified',
        billingDate: '26 Nov 2026'
      },
      {
        id: 'csp-2',
        date: '2026-11-27',
        vehiclePlate: 'MP09DS6685',
        driverName: 'Vinay Dobre',
        merchant: 'Indian Oil CNG Pump, Bhawarkua',
        category: 'CNG Fuel',
        cardName: 'Fleet Fuel Card (ICICI 4088)',
        amount: 720,
        receiptUrl: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&q=80&w=600',
        status: 'verified',
        billingDate: '26 Nov 2026'
      },
      {
        id: 'csp-3',
        date: '2026-11-25',
        vehiclePlate: 'MP09BH7647',
        driverName: 'Jitendra Goswami',
        merchant: 'Apollo Tyres Service Hub',
        category: 'Tyre Repair / Valve',
        cardName: 'Corporate Expense Card (HDFC 1104)',
        amount: 450,
        receiptUrl: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?auto=format&fit=crop&q=80&w=600',
        status: 'verified',
        billingDate: '26 Nov 2026'
      },
      {
        id: 'csp-4',
        date: '2026-11-22',
        vehiclePlate: 'MP09DS6685',
        driverName: 'Vinay Dobre',
        merchant: 'Radha Motors Parts Counter',
        category: 'Wiper Blades & Bulb',
        cardName: 'Corporate Expense Card (HDFC 1104)',
        amount: 680,
        receiptUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&q=80&w=600',
        status: 'verified',
        billingDate: '26 Nov 2026'
      },
      {
        id: 'csp-5',
        date: '2026-11-18',
        vehiclePlate: 'MP09DS6685',
        driverName: 'Vinay Dobre',
        merchant: 'NHAI Fastag Toll Recharge',
        category: 'Toll / Fastag',
        cardName: 'Fleet Fuel Card (ICICI 4088)',
        amount: 500,
        receiptUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&q=80&w=600',
        status: 'verified',
        billingDate: '26 Nov 2026'
      }
    ]
  })

  // Service form state
  const [serviceForm, setServiceForm] = useState({
    date: format(new Date(), 'yyyy-MM-dd'),
    vehiclePlate: 'MP09BH7647',
    vehicleModel: 'Hyundai Aura',
    driverName: 'Jitendra Goswami',
    serviceKm: '',
    workDone: '',
    nextServiceKm: '',
    nextServiceDate: '',
    serviceStationName: '',
    serviceStationPhone: '',
    cost: '',
    notes: ''
  })

  // Card spend form state
  const [cardSpendForm, setCardSpendForm] = useState({
    date: format(new Date(), 'yyyy-MM-dd'),
    vehiclePlate: 'MP09DS6685',
    driverName: 'Vinay Dobre',
    merchant: '',
    category: 'CNG Fuel',
    cardName: 'Fleet Fuel Card (ICICI 4088)',
    amount: '',
    receiptUrl: '',
    notes: ''
  })

  // Auto Meter Carry Forward Helper (Yesterday's end KM becomes today's start KM)
  const getAutoStartKm = useCallback((plate: string) => {
    if (!plate) return ''
    const vehicleLogs = logs.filter(l => (l.vehiclePlate || '').toUpperCase() === plate.toUpperCase())
    const sorted = [...vehicleLogs].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    const lastEnd = sorted.find(l => Number(l.endKm) > 0)
    if (lastEnd?.endKm) return String(lastEnd.endKm)
    const veh = vehicles.find(v => (v.plate || v.registrationNumber || '').toUpperCase() === plate.toUpperCase())
    return veh?.currentOdometer ? String(veh.currentOdometer) : (veh?.baseReading ? String(veh.baseReading) : '')
  }, [logs, vehicles])

  // Dialog & View states
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [showDetailDialog, setShowDetailDialog] = useState(false)
  const [showProofModal, setShowProofModal] = useState(false)
  const [activeLog, setActiveLog] = useState<DailyLog | null>(null)
  const [selectedProofUrl, setSelectedProofUrl] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [uploadingScreen, setUploadingScreen] = useState<string | null>(null)

  // Form states
  const [formData, setFormData] = useState({
    vehiclePlate: 'MP09DS6685',
    vehicleModel: 'Maruti Suzuki Swift Dzire',
    driverName: 'Vinay Dobre',
    driverId: 'vinay_id',
    date: format(new Date(), 'yyyy-MM-dd'),
    startKm: '',
    endKm: '',
    rapido: '',
    ola: '',
    uber: '',
    offline: '',
    cng: '',
    puncture: '',
    maintenance: '',
    toll: '',
    driverPass: '',
    other: '',
    otherNote: '',
    dailyTarget: '2000',
    dailyRent: '700',
    screenshotRapido: '',
    screenshotOla: '',
    screenshotUber: '',
    notes: ''
  })

  // Update startKm when opening add dialog or changing vehicle
  const handleOpenAddDialog = useCallback(() => {
    const currentPlate = formData.vehiclePlate || 'MP09DS6685'
    const autoKm = getAutoStartKm(currentPlate)
    setFormData(prev => ({
      ...prev,
      startKm: prev.startKm || autoKm
    }))
    setShowAddDialog(true)
  }, [formData.vehiclePlate, getAutoStartKm])

  const fetchLogs = useCallback(async () => {
    setLoading(true)
    try {
      const [logsData, vehiclesData, spendsData] = await Promise.all([
        DailyLogRepository.getAll(),
        VehicleRepository.getAll(),
        fetch('/api/credit-cards/spends').then(r => r.ok ? r.json() : []).catch(() => [])
      ])
      setLogs(logsData || [])
      setVehicles(vehiclesData || [])
      if (Array.isArray(spendsData) && spendsData.length > 0) {
        setCardSpends(spendsData)
      }
    } catch (e) {
      console.error('Failed to fetch daily logs or spends:', e)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchLogs()
  }, [fetchLogs])

  useSyncRegistry(fetchLogs, ['daily-logs', 'vehicles', 'credit-card-spends', 'credit-cards'])

  // Timeframe checking helper
  const matchesTimeframe = useCallback((dateStr: string) => {
    if (!dateStr) return true
    if (timeframe === 'all' && !selectedDateFilter) return true
    if (selectedDateFilter) {
      if (timeframe === 'daily') return dateStr === selectedDateFilter
    }
    
    try {
      const itemDate = parseISO(dateStr)
      const now = selectedDateFilter ? parseISO(selectedDateFilter) : new Date()

      if (timeframe === 'daily') {
        const todayStr = selectedDateFilter || format(new Date(), 'yyyy-MM-dd')
        return dateStr === todayStr
      }
      if (timeframe === 'weekly') {
        const past7 = subDays(now, 7)
        return isAfter(itemDate, past7) && isBefore(itemDate, addDays(now, 1))
      }
      if (timeframe === 'monthly') {
        const past30 = subDays(now, 30)
        return isAfter(itemDate, past30) && isBefore(itemDate, addDays(now, 1))
      }
    } catch (e) {
      return true
    }
    return true
  }, [timeframe, selectedDateFilter])

  // Filtered logs with timeframe
  const filteredLogs = useMemo(() => {
    return logs.filter(l => {
      const matchVehicle = selectedVehicle === 'all' || l.vehiclePlate?.toLowerCase() === selectedVehicle.toLowerCase()
      const matchTime = matchesTimeframe(l.date)
      return matchVehicle && matchTime
    })
  }, [logs, selectedVehicle, matchesTimeframe])

  // Filtered Service Records
  const filteredServiceRecords = useMemo(() => {
    return serviceRecords.filter(s => {
      const matchVehicle = selectedVehicle === 'all' || s.vehiclePlate?.toLowerCase() === selectedVehicle.toLowerCase()
      const matchTime = matchesTimeframe(s.date)
      return matchVehicle && matchTime
    })
  }, [serviceRecords, selectedVehicle, matchesTimeframe])

  // Filtered Credit Card Spends
  const filteredCardSpends = useMemo(() => {
    return cardSpends.filter(c => {
      const matchVehicle = selectedVehicle === 'all' || c.vehiclePlate?.toLowerCase() === selectedVehicle.toLowerCase()
      const matchTime = matchesTimeframe(c.date)
      return matchVehicle && matchTime
    })
  }, [cardSpends, selectedVehicle, matchesTimeframe])

  // Service Book Summary
  const serviceSummary = useMemo(() => {
    const totalCost = filteredServiceRecords.reduce((sum, s) => sum + (Number(s.cost) || 0), 0)
    const count = filteredServiceRecords.length
    const avgCost = count > 0 ? Math.round(totalCost / count) : 0
    return { count, totalCost, avgCost }
  }, [filteredServiceRecords])

  // Credit Card Spends Summary
  const cardSummary = useMemo(() => {
    const totalAmount = filteredCardSpends.reduce((sum, c) => sum + (Number(c.amount) || 0), 0)
    const count = filteredCardSpends.length
    const cngTotal = filteredCardSpends
      .filter(c => c.category?.toLowerCase().includes('cng') || c.category?.toLowerCase().includes('fuel'))
      .reduce((sum, c) => sum + (Number(c.amount) || 0), 0)
    return { count, totalAmount, cngTotal }
  }, [filteredCardSpends])

  // Summary Metrics
  const summary = useMemo(() => {
    let totalGrossEarnings = 0
    let totalRapido = 0
    let totalOla = 0
    let totalUber = 0
    let totalOffline = 0
    let totalExpenses = 0
    let totalCng = 0
    let totalPuncture = 0
    let totalMaint = 0
    let totalToll = 0
    let totalKmRun = 0
    let targetsAchieved = 0

    filteredLogs.forEach(l => {
      totalGrossEarnings += (l.earnings?.total || 0)
      totalRapido += (l.earnings?.rapido || 0)
      totalOla += (l.earnings?.ola || 0)
      totalUber += (l.earnings?.uber || 0)
      totalOffline += (l.earnings?.offline || 0)

      totalExpenses += (l.expenses?.total || 0)
      totalCng += (l.expenses?.cng || 0)
      totalPuncture += (l.expenses?.puncture || 0)
      totalMaint += (l.expenses?.maintenance || 0)
      totalToll += (l.expenses?.toll || 0)

      totalKmRun += (l.totalKm || 0)
      if (l.targetAchieved) targetsAchieved++
    })

    const netOperatingProfit = totalGrossEarnings - totalExpenses
    const earningPerKm = totalKmRun > 0 ? (totalGrossEarnings / totalKmRun).toFixed(2) : '0.00'
    const expensePerKm = totalKmRun > 0 ? (totalExpenses / totalKmRun).toFixed(2) : '0.00'
    const profitPerKm = totalKmRun > 0 ? (netOperatingProfit / totalKmRun).toFixed(2) : '0.00'

    return {
      count: filteredLogs.length,
      totalGrossEarnings,
      totalRapido,
      totalOla,
      totalUber,
      totalOffline,
      totalExpenses,
      totalCng,
      totalPuncture,
      totalMaint,
      totalToll,
      totalKmRun,
      netOperatingProfit,
      earningPerKm,
      expensePerKm,
      profitPerKm,
      targetsAchieved,
      targetRate: filteredLogs.length > 0 ? Math.round((targetsAchieved / filteredLogs.length) * 100) : 0
    }
  }, [filteredLogs])

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, platform: 'rapido' | 'ola' | 'uber') => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingScreen(platform)
    const fd = new FormData()
    fd.append('file', file)
    fd.append('category', 'daily-earnings')

    try {
      const res = await fetch('/api/upload', { method: 'POST', body: fd })
      const data = await res.json()
      if (res.ok && data.url) {
        if (platform === 'rapido') setFormData(prev => ({ ...prev, screenshotRapido: data.url }))
        if (platform === 'ola') setFormData(prev => ({ ...prev, screenshotOla: data.url }))
        if (platform === 'uber') setFormData(prev => ({ ...prev, screenshotUber: data.url }))
      }
    } catch (err) {
      console.error(err)
    } finally {
      setUploadingScreen(null)
    }
  }

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      const payload = {
        vehiclePlate: formData.vehiclePlate,
        vehicleModel: formData.vehicleModel,
        driverName: formData.driverName,
        driverId: formData.driverId,
        date: formData.date,
        startKm: Number(formData.startKm) || 0,
        endKm: Number(formData.endKm) || 0,
        earnings: {
          rapido: Number(formData.rapido) || 0,
          ola: Number(formData.ola) || 0,
          uber: Number(formData.uber) || 0,
          offline: Number(formData.offline) || 0
        },
        screenshots: {
          rapido: formData.screenshotRapido,
          ola: formData.screenshotOla,
          uber: formData.screenshotUber,
          general: [formData.screenshotRapido, formData.screenshotOla, formData.screenshotUber].filter(Boolean)
        },
        expenses: {
          cng: Number(formData.cng) || 0,
          puncture: Number(formData.puncture) || 0,
          maintenance: Number(formData.maintenance) || 0,
          toll: Number(formData.toll) || 0,
          driverPass: Number(formData.driverPass) || 0,
          other: Number(formData.other) || 0,
          otherNote: formData.otherNote
        },
        dailyTarget: Number(formData.dailyTarget) || 2000,
        dailyRent: Number(formData.dailyRent) || 700,
        notes: formData.notes
      }

      await DailyLogRepository.save(payload)
      setShowAddDialog(false)
      fetchLogs()
      setFormData({
        vehiclePlate: 'MP09DS6685',
        vehicleModel: 'Maruti Suzuki Swift Dzire',
        driverName: 'Vinay Dobre',
        driverId: 'vinay_id',
        date: format(new Date(), 'yyyy-MM-dd'),
        startKm: '',
        endKm: '',
        rapido: '',
        ola: '',
        uber: '',
        offline: '',
        cng: '',
        puncture: '',
        maintenance: '',
        toll: '',
        driverPass: '',
        other: '',
        otherNote: '',
        dailyTarget: '2000',
        dailyRent: '700',
        screenshotRapido: '',
        screenshotOla: '',
        screenshotUber: '',
        notes: ''
      })
    } catch (e) {
      console.error(e)
    } finally {
      setIsSubmitting(false)
    }
  }

  // Pre-calculated live form stats
  const formCalculations = useMemo(() => {
    const s = Number(formData.startKm) || 0
    const e = Number(formData.endKm) || 0
    const km = Math.max(0, e - s)

    const r = Number(formData.rapido) || 0
    const o = Number(formData.ola) || 0
    const u = Number(formData.uber) || 0
    const off = Number(formData.offline) || 0
    const totEarn = r + o + u + off

    const c = Number(formData.cng) || 0
    const p = Number(formData.puncture) || 0
    const m = Number(formData.maintenance) || 0
    const t = Number(formData.toll) || 0
    const pass = Number(formData.driverPass) || 0
    const oth = Number(formData.other) || 0
    const totExp = c + p + m + t + pass + oth

    const net = totEarn - totExp
    const rent = Number(formData.dailyRent) || 700
    const netAfterRent = net - rent
    const target = Number(formData.dailyTarget) || 2000

    return { km, totEarn, totExp, net, netAfterRent, targetAchieved: totEarn >= target }
  }, [formData])

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* 1. Clean Header with Category Tabs & Actions */}
      <div className="space-y-4 pb-2 border-b border-outline/10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-on-surface tracking-tight">Driver Shift Logs & Spends</h1>
              <Badge className="bg-emerald-500/15 text-emerald-600 border border-emerald-500/20 text-[10px] font-bold">Live Sync</Badge>
            </div>
            <p className="text-xs text-on-surface-variant font-medium mt-0.5">
              चालकों द्वारा पोर्टल से अपडेट किए गए दैनिक रन, सर्विस बुक व क्रेडिट कार्ड खर्च का ऑडिट
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {activeTab === 'dailyRuns' && (
              <Button
                onClick={handleOpenAddDialog}
                className="rounded-xl bg-primary hover:bg-primary/90 text-white font-bold h-10 px-4 text-xs shadow-md shadow-primary/20 gap-1.5 cursor-pointer"
              >
                <PlusCircle className="h-4 w-4" /> + दैनिक शिफ्ट दर्ज करें
              </Button>
            )}
            {activeTab === 'serviceBook' && (
              <Button
                onClick={() => setShowAddServiceModal(true)}
                className="rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white font-bold h-10 px-4 text-xs shadow-md shadow-amber-600/20 gap-1.5 cursor-pointer"
              >
                <Wrench className="h-4 w-4" /> + नई सर्विस एंट्री
              </Button>
            )}
            {activeTab === 'creditCardSpends' && (
              <Button
                onClick={() => setShowAddCardSpendModal(true)}
                className="rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold h-10 px-4 text-xs shadow-md shadow-purple-600/20 gap-1.5 cursor-pointer"
              >
                <CreditCard className="h-4 w-4" /> + कार्ड खर्च एंट्री
              </Button>
            )}
          </div>
        </div>

        {/* 3 Main Category Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-outline/10">
          <button
            onClick={() => setActiveTab('dailyRuns')}
            className={cn(
              "px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap",
              activeTab === 'dailyRuns'
                ? "bg-primary text-white shadow-md shadow-primary/20"
                : "bg-surface-container-low hover:bg-surface-container-high text-on-surface-variant"
            )}
          >
            <Gauge className="h-4 w-4" />
            <span>⚡ दैनिक रन व कमाई (Daily Runs - {filteredLogs.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('serviceBook')}
            className={cn(
              "px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap",
              activeTab === 'serviceBook'
                ? "bg-amber-600 text-white shadow-md shadow-amber-600/20"
                : "bg-surface-container-low hover:bg-surface-container-high text-on-surface-variant"
            )}
          >
            <Wrench className="h-4 w-4" />
            <span>🛠️ गाड़ी सर्विस बुक (Service Book - {filteredServiceRecords.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('creditCardSpends')}
            className={cn(
              "px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap",
              activeTab === 'creditCardSpends'
                ? "bg-purple-600 text-white shadow-md shadow-purple-600/20"
                : "bg-surface-container-low hover:bg-surface-container-high text-on-surface-variant"
            )}
          >
            <CreditCard className="h-4 w-4" />
            <span>💳 क्रेडिट कार्ड खर्च (Card Spends - {filteredCardSpends.length})</span>
          </button>
        </div>
      </div>

      {/* 2. Sleek KPI Metric Cards (Changes based on activeTab) */}
      {activeTab === 'dailyRuns' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 animate-in fade-in duration-200">
          {/* Total KM */}
          <div className="bg-surface rounded-2xl p-4 sm:p-5 border border-outline/10 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between text-on-surface-variant">
              <span className="text-[11px] font-bold uppercase tracking-wider">Distance</span>
              <Gauge className="w-4 h-4 text-indigo-500" />
            </div>
            <div className="mt-2">
              <p className="text-2xl sm:text-3xl font-mono font-bold text-on-surface">{summary.totalKmRun} KM</p>
              <p className="text-[11px] text-on-surface-variant font-medium mt-0.5">{summary.count} Shifts Logged</p>
            </div>
          </div>

          {/* Gross Revenue */}
          <div className="bg-surface rounded-2xl p-4 sm:p-5 border border-outline/10 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between text-on-surface-variant">
              <span className="text-[11px] font-bold uppercase tracking-wider">Gross Revenue</span>
              <DollarSign className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="mt-2">
              <p className="text-2xl sm:text-3xl font-mono font-bold text-emerald-600">₹{summary.totalGrossEarnings.toLocaleString('en-IN')}</p>
              <p className="text-[11px] text-emerald-700/80 font-medium mt-0.5">₹{summary.earningPerKm}/KM avg</p>
            </div>
          </div>

          {/* Expenses */}
          <div className="bg-surface rounded-2xl p-4 sm:p-5 border border-outline/10 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between text-on-surface-variant">
              <span className="text-[11px] font-bold uppercase tracking-wider">Day Expenses</span>
              <Fuel className="w-4 h-4 text-rose-500" />
            </div>
            <div className="mt-2">
              <p className="text-2xl sm:text-3xl font-mono font-bold text-rose-600">₹{summary.totalExpenses.toLocaleString('en-IN')}</p>
              <p className="text-[11px] text-rose-700/80 font-medium mt-0.5">CNG ₹{summary.totalCng} · Puncture ₹{summary.totalPuncture}</p>
            </div>
          </div>

          {/* Net Profit */}
          <div className="bg-surface rounded-2xl p-4 sm:p-5 border border-outline/10 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between text-on-surface-variant">
              <span className="text-[11px] font-bold uppercase tracking-wider">Net Profit</span>
              <TrendingUp className="w-4 h-4 text-primary" />
            </div>
            <div className="mt-2">
              <p className="text-2xl sm:text-3xl font-mono font-bold text-primary">₹{summary.netOperatingProfit.toLocaleString('en-IN')}</p>
              <p className="text-[11px] text-primary/80 font-medium mt-0.5">₹{summary.profitPerKm}/KM · {summary.targetRate}% target met</p>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'serviceBook' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 animate-in fade-in duration-200">
          <div className="bg-surface rounded-2xl p-4 sm:p-5 border border-outline/10 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between text-on-surface-variant">
              <span className="text-[11px] font-bold uppercase tracking-wider">Total Services</span>
              <Wrench className="w-4 h-4 text-amber-600" />
            </div>
            <div className="mt-2">
              <p className="text-2xl sm:text-3xl font-mono font-bold text-on-surface">{serviceSummary.count}</p>
              <p className="text-[11px] text-slate-500 font-medium mt-0.5">लॉग की गई सर्विस हिस्ट्री</p>
            </div>
          </div>

          <div className="bg-surface rounded-2xl p-4 sm:p-5 border border-outline/10 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between text-on-surface-variant">
              <span className="text-[11px] font-bold uppercase tracking-wider">Total Maintenance</span>
              <DollarSign className="w-4 h-4 text-amber-600" />
            </div>
            <div className="mt-2">
              <p className="text-2xl sm:text-3xl font-mono font-bold text-amber-600">₹{serviceSummary.totalCost.toLocaleString('en-IN')}</p>
              <p className="text-[11px] text-slate-500 font-medium mt-0.5">कुल सर्विस व पार्ट्स खर्च</p>
            </div>
          </div>

          <div className="bg-surface rounded-2xl p-4 sm:p-5 border border-outline/10 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between text-on-surface-variant">
              <span className="text-[11px] font-bold uppercase tracking-wider">Average / Service</span>
              <Calculator className="w-4 h-4 text-indigo-500" />
            </div>
            <div className="mt-2">
              <p className="text-2xl sm:text-3xl font-mono font-bold text-on-surface">₹{serviceSummary.avgCost.toLocaleString('en-IN')}</p>
              <p className="text-[11px] text-slate-500 font-medium mt-0.5">प्रति सर्विस औसत लागत</p>
            </div>
          </div>

          <div className="bg-surface rounded-2xl p-4 sm:p-5 border border-outline/10 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between text-on-surface-variant">
              <span className="text-[11px] font-bold uppercase tracking-wider">Service Status</span>
              <CheckCircle className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="mt-2">
              <p className="text-lg sm:text-xl font-bold text-emerald-600">100% फिट</p>
              <p className="text-[11px] text-slate-500 font-medium mt-0.5">ऑइल व सस्पेंशन A1</p>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'creditCardSpends' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 animate-in fade-in duration-200">
          <div className="bg-surface rounded-2xl p-4 sm:p-5 border border-outline/10 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between text-on-surface-variant">
              <span className="text-[11px] font-bold uppercase tracking-wider">Total Card Spends</span>
              <CreditCard className="w-4 h-4 text-purple-600" />
            </div>
            <div className="mt-2">
              <p className="text-2xl sm:text-3xl font-mono font-bold text-purple-600">₹{cardSummary.totalAmount.toLocaleString('en-IN')}</p>
              <p className="text-[11px] text-slate-500 font-medium mt-0.5">{cardSummary.count} ट्रांजेक्शन्स दर्ज</p>
            </div>
          </div>

          <div className="bg-surface rounded-2xl p-4 sm:p-5 border border-outline/10 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between text-on-surface-variant">
              <span className="text-[11px] font-bold uppercase tracking-wider">CNG & Fuel Spends</span>
              <Fuel className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="mt-2">
              <p className="text-2xl sm:text-3xl font-mono font-bold text-emerald-600">₹{cardSummary.cngTotal.toLocaleString('en-IN')}</p>
              <p className="text-[11px] text-slate-500 font-medium mt-0.5">फ्यूल कार्ड से भुगतान</p>
            </div>
          </div>

          <div className="bg-surface rounded-2xl p-4 sm:p-5 border border-outline/10 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between text-on-surface-variant">
              <span className="text-[11px] font-bold uppercase tracking-wider">Billing Cycle</span>
              <Calendar className="w-4 h-4 text-indigo-500" />
            </div>
            <div className="mt-2">
              <p className="text-lg sm:text-xl font-bold text-on-surface">बिल: 26 तारीख</p>
              <p className="text-[11px] text-slate-500 font-medium mt-0.5">देय तिथि: 11 तारीख</p>
            </div>
          </div>

          <div className="bg-surface rounded-2xl p-4 sm:p-5 border border-outline/10 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between text-on-surface-variant">
              <span className="text-[11px] font-bold uppercase tracking-wider">Audit Status</span>
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="mt-2">
              <p className="text-lg sm:text-xl font-bold text-emerald-600">सत्यापित ✓</p>
              <p className="text-[11px] text-slate-500 font-medium mt-0.5">रसीदें ऑडिटेड</p>
            </div>
          </div>
        </div>
      )}

      {/* 3. Timeframe Filter + Vehicle Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-surface rounded-2xl p-3 px-4 border border-outline/10 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          {/* Timeframe Buttons: Daily, Weekly, Monthly, All */}
          <div className="flex items-center bg-surface-container-low rounded-xl p-1 gap-1">
            <button
              onClick={() => setTimeframe('daily')}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer",
                timeframe === 'daily'
                  ? "bg-white text-primary shadow-xs"
                  : "text-on-surface-variant hover:text-on-surface"
              )}
            >
              दैनिक (Daily)
            </button>
            <button
              onClick={() => setTimeframe('weekly')}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer",
                timeframe === 'weekly'
                  ? "bg-white text-primary shadow-xs"
                  : "text-on-surface-variant hover:text-on-surface"
              )}
            >
              साप्ताहिक (Weekly)
            </button>
            <button
              onClick={() => setTimeframe('monthly')}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer",
                timeframe === 'monthly'
                  ? "bg-white text-primary shadow-xs"
                  : "text-on-surface-variant hover:text-on-surface"
              )}
            >
              मासिक (Monthly)
            </button>
            <button
              onClick={() => setTimeframe('all')}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer",
                timeframe === 'all'
                  ? "bg-white text-primary shadow-xs"
                  : "text-on-surface-variant hover:text-on-surface"
              )}
            >
              सभी (All)
            </button>
          </div>

          {/* Vehicle Selector */}
          <Select value={selectedVehicle} onValueChange={setSelectedVehicle}>
            <SelectTrigger className="h-9 w-48 rounded-xl bg-surface-container-low border-0 font-bold text-xs">
              <SelectValue placeholder="सभी वाहन (All Vehicles)" />
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              <SelectItem value="all">सभी वाहन (All Vehicles)</SelectItem>
              <SelectItem value="MP09DS6685">Swift Dzire (MP09DS6685)</SelectItem>
              <SelectItem value="MP09BH7647">Hyundai Aura (MP09BH7647)</SelectItem>
              {vehicles.filter(v => !['MP09DS6685', 'MP09BH7647'].includes(v.registrationNumber)).map(v => (
                <SelectItem key={v._id || v.registrationNumber} value={v.registrationNumber}>
                  {v.make} {v.model} ({v.registrationNumber})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Date Picker */}
          <Input
            type="date"
            value={selectedDateFilter}
            onChange={(e) => setSelectedDateFilter(e.target.value)}
            className="h-9 w-38 rounded-xl bg-surface-container-low border-0 font-bold text-xs"
            title="विशिष्ट तारीख से फ़िल्टर करें"
          />

          {(selectedVehicle !== 'all' || selectedDateFilter || timeframe !== 'all') && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => { setSelectedVehicle('all'); setSelectedDateFilter(''); setTimeframe('all'); }}
              className="h-9 px-3 rounded-xl text-on-surface-variant hover:text-on-surface text-xs font-bold cursor-pointer"
            >
              Reset Filters
            </Button>
          )}
        </div>

        <div className="text-xs text-on-surface-variant font-medium">
          {activeTab === 'dailyRuns' && `${filteredLogs.length} Shifts`}
          {activeTab === 'serviceBook' && `${filteredServiceRecords.length} Services`}
          {activeTab === 'creditCardSpends' && `${filteredCardSpends.length} Spends`}
        </div>
      </div>

      {/* 4. Active Tab Table Views */}
      {/* VIEW 1: DAILY SHIFTS TABLE */}
      {activeTab === 'dailyRuns' && (
        <div className="bg-surface rounded-2xl border border-outline/10 overflow-hidden shadow-sm animate-in fade-in duration-200">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-container-low/60 border-b border-outline/10">
                <tr>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase text-on-surface-variant/70 tracking-wider">Date & Vehicle</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase text-on-surface-variant/70 tracking-wider">Distance</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase text-on-surface-variant/70 tracking-wider">Platform Earnings</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase text-on-surface-variant/70 tracking-wider">Expenses</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase text-on-surface-variant/70 tracking-wider">Net Profit</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase text-on-surface-variant/70 tracking-wider text-right w-44">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline/10 text-xs">
                {filteredLogs.length > 0 ? (
                  filteredLogs.map((log) => {
                    const proofCount = (log.screenshots?.general?.length || 0) + (log.screenshots?.rapido ? 1 : 0) + (log.screenshots?.ola ? 1 : 0) + (log.screenshots?.uber ? 1 : 0)
                    return (
                      <tr key={log._id || `${log.vehiclePlate}_${log.date}`} className="hover:bg-surface-container-low/40 transition-colors">
                        {/* Date & Vehicle */}
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="font-bold text-on-surface text-sm">
                            {formatDateDDMMYYYY(log.date)}
                          </div>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="font-mono font-bold text-xs text-primary">{log.vehiclePlate}</span>
                            <span className="text-on-surface-variant/40">·</span>
                            <span className="text-on-surface-variant font-medium text-xs">{log.driverName}</span>
                          </div>
                        </td>

                        {/* Distance */}
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          {(log as any).isOffDuty ? (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md">
                              <span>🏖️</span> छुट्टी (0 KM)
                            </span>
                          ) : (
                            <>
                              <div className="font-mono font-bold text-sm text-on-surface">{log.totalKm} KM</div>
                              <div className="text-[11px] font-mono text-on-surface-variant/70 mt-0.5">
                                {log.startKm?.toLocaleString()} → {log.endKm?.toLocaleString()}
                              </div>
                            </>
                          )}
                        </td>

                        {/* Earnings */}
                        <td className="px-4 py-3.5">
                          {(log as any).isOffDuty ? (
                            <span className="text-xs font-bold text-slate-400">₹0 (ऑफ ड्यूटी)</span>
                          ) : (
                            <>
                              <div className="font-mono font-bold text-sm text-emerald-600">
                                ₹{(log.earnings?.total || 0).toLocaleString('en-IN')}
                              </div>
                              <div className="flex flex-wrap gap-x-2 gap-y-0.5 text-[11px] text-on-surface-variant/80 mt-0.5">
                                {log.earnings?.ola ? <span>Ola ₹{log.earnings.ola}</span> : null}
                                {log.earnings?.uber ? <span>Uber ₹{log.earnings.uber}</span> : null}
                                {log.earnings?.rapido ? <span>Rapido ₹{log.earnings.rapido}</span> : null}
                                {log.earnings?.offline ? <span>Cash ₹{log.earnings.offline}</span> : null}
                              </div>
                            </>
                          )}
                        </td>

                        {/* Expenses */}
                        <td className="px-4 py-3.5">
                          {(log as any).isOffDuty ? (
                            <span className="text-xs font-bold text-slate-400">₹0</span>
                          ) : (
                            <>
                              <div className="font-mono font-bold text-sm text-rose-600">
                                ₹{(log.expenses?.total || 0).toLocaleString('en-IN')}
                              </div>
                              <div className="flex flex-wrap gap-x-2 gap-y-0.5 text-[11px] text-on-surface-variant/80 mt-0.5">
                                {log.expenses?.cng ? <span>CNG ₹{log.expenses.cng}</span> : null}
                                {log.expenses?.puncture ? <span className="text-rose-600 font-semibold">Puncture ₹{log.expenses.puncture}</span> : null}
                                {log.expenses?.maintenance ? <span>Maint ₹{log.expenses.maintenance}</span> : null}
                                {log.expenses?.toll ? <span>Toll ₹{log.expenses.toll}</span> : null}
                                {log.expenses?.driverPass ? <span className="text-amber-700 font-semibold">Pass ₹{log.expenses.driverPass}</span> : null}
                              </div>
                            </>
                          )}
                        </td>

                        {/* Net Profit */}
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          {(log as any).isOffDuty ? (
                            <span className="text-xs font-bold text-slate-400">₹0</span>
                          ) : (
                            <>
                              <div className={cn(
                                "font-mono font-bold text-sm",
                                (log.netProfit || 0) >= 0 ? "text-primary" : "text-rose-600"
                              )}>
                                ₹{(log.netProfit || 0).toLocaleString('en-IN')}
                              </div>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                {log.targetAchieved ? (
                                  <Badge className="bg-emerald-500/15 text-emerald-600 border-0 font-bold text-[10px]">
                                    Target Met ✓
                                  </Badge>
                                ) : (
                                  <Badge className="bg-amber-500/15 text-amber-600 border-0 font-bold text-[10px]">
                                    Due ₹{Math.max(0, 2500 - (log.earnings?.total || 0))}
                                  </Badge>
                                )}
                              </div>
                            </>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            {proofCount > 0 && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  const first = log.screenshots?.rapido || log.screenshots?.ola || log.screenshots?.uber || log.screenshots?.general?.[0]
                                  setSelectedProofUrl(first || null)
                                  setShowProofModal(true)
                                }}
                                className="h-7 px-2 rounded-lg font-bold text-[11px] border-outline/20 text-indigo-600 hover:bg-indigo-50 gap-1 cursor-pointer"
                                title="प्रूफ स्क्रीनशॉट देखें"
                              >
                                <ImageIcon className="h-3 w-3" />
                                <span>{proofCount} प्रूफ</span>
                              </Button>
                            )}

                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setActiveLog(log)
                                setShowDetailDialog(true)
                              }}
                              className="h-7 px-2.5 rounded-lg text-on-surface-variant hover:text-primary font-bold text-[11px] cursor-pointer"
                            >
                              विवरण
                            </Button>
                          </div>
                        </td>
                      </tr>
                    )
                  })
                ) : (
                  <tr>
                    <td colSpan={6} className="text-center py-12 text-on-surface-variant font-medium">
                      कोई दैनिक शिफ्ट रिकॉर्ड नहीं मिला।
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 2: SERVICE BOOK TABLE */}
      {activeTab === 'serviceBook' && (
        <div className="bg-surface rounded-2xl border border-outline/10 overflow-hidden shadow-sm animate-in fade-in duration-200">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-container-low/60 border-b border-outline/10">
                <tr>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase text-on-surface-variant/70 tracking-wider">Date & Vehicle</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase text-on-surface-variant/70 tracking-wider">Service KM & Work Done</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase text-on-surface-variant/70 tracking-wider">Workshop / Station</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase text-on-surface-variant/70 tracking-wider">Next Due</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase text-on-surface-variant/70 tracking-wider">Total Cost</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase text-on-surface-variant/70 tracking-wider text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline/10 text-xs">
                {filteredServiceRecords.length > 0 ? (
                  filteredServiceRecords.map((srv: any) => (
                    <tr key={srv.id} className="hover:bg-surface-container-low/40 transition-colors">
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="font-bold text-on-surface text-sm">
                          {srv.date ? format(new Date(srv.date), 'dd MMM yyyy') : 'N/A'}
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="font-mono font-bold text-xs text-amber-700">{srv.vehiclePlate}</span>
                          <span className="text-slate-400">·</span>
                          <span className="text-slate-600 font-medium text-xs">{srv.driverName}</span>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 max-w-sm">
                        <div className="font-mono font-bold text-sm text-slate-900">
                          {Number(srv.serviceKm).toLocaleString()} KM
                        </div>
                        <p className="text-xs text-slate-600 line-clamp-2 mt-0.5">
                          {srv.workDone}
                        </p>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="font-bold text-xs text-slate-900">{srv.serviceStationName}</div>
                        {srv.serviceStationPhone && (
                          <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                            {srv.serviceStationPhone}
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="font-mono font-bold text-xs text-amber-700">
                          {srv.nextServiceKm ? `${Number(srv.nextServiceKm).toLocaleString()} KM` : 'N/A'}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {srv.nextServiceDate ? format(new Date(srv.nextServiceDate), 'dd MMM yyyy') : 'ड्यू तारीख बाकी'}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="font-mono font-bold text-sm text-emerald-600">
                          ₹{Number(srv.cost || 0).toLocaleString('en-IN')}
                        </div>
                        <span className="text-[10px] text-slate-400 font-medium">पेड / बिल जनरेटेड</span>
                      </td>

                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <Badge className="bg-emerald-500/15 text-emerald-600 border-0 font-bold text-[10px]">
                          सत्यापित ✓
                        </Badge>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="text-center py-12 text-on-surface-variant font-medium">
                      कोई सर्विस बुक रिकॉर्ड नहीं मिला।
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 3: CREDIT CARD SPENDS TABLE */}
      {activeTab === 'creditCardSpends' && (
        <div className="bg-surface rounded-2xl border border-outline/10 overflow-hidden shadow-sm animate-in fade-in duration-200">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-container-low/60 border-b border-outline/10">
                <tr>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase text-on-surface-variant/70 tracking-wider">Date & Vehicle</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase text-on-surface-variant/70 tracking-wider">Merchant / Purpose</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase text-on-surface-variant/70 tracking-wider">Payment Card</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase text-on-surface-variant/70 tracking-wider">Amount</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase text-on-surface-variant/70 tracking-wider">Billing Date</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase text-on-surface-variant/70 tracking-wider text-right">Receipt / Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline/10 text-xs">
                {filteredCardSpends.length > 0 ? (
                  filteredCardSpends.map((csp: any) => (
                    <tr key={csp.id} className="hover:bg-surface-container-low/40 transition-colors">
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="font-bold text-on-surface text-sm">
                          {csp.date ? format(new Date(csp.date), 'dd MMM yyyy') : 'N/A'}
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="font-mono font-bold text-xs text-purple-700">{csp.vehiclePlate}</span>
                          <span className="text-slate-400">·</span>
                          <span className="text-slate-600 font-medium text-xs">{csp.driverName}</span>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 max-w-sm">
                        <div className="font-bold text-xs text-slate-900">{csp.merchant}</div>
                        <span className="inline-block px-2 py-0.5 mt-0.5 rounded-md bg-purple-50 text-purple-700 font-bold text-[10px]">
                          {csp.category}
                        </span>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="font-mono font-bold text-xs text-slate-800">{csp.cardName}</div>
                        <span className="text-[10px] text-slate-400">कंपनी अधिकृत कार्ड</span>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="font-mono font-bold text-sm text-purple-700">
                          ₹{Number(csp.amount || 0).toLocaleString('en-IN')}
                        </div>
                        <span className="text-[10px] text-slate-400 font-medium">ऑनलाइन स्वाइप</span>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="font-mono font-bold text-xs text-slate-800">{csp.billingDate || '26 Nov 2026'}</div>
                        <span className="text-[10px] text-slate-400">ड्यू: 11 Dec 2026</span>
                      </td>

                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {csp.receiptUrl && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setSelectedProofUrl(csp.receiptUrl)
                                setShowProofModal(true)
                              }}
                              className="h-7 px-2 rounded-lg font-bold text-[11px] border-outline/20 text-indigo-600 hover:bg-indigo-50 gap-1 cursor-pointer"
                              title="रसीद देखें"
                            >
                              <FileText className="h-3 w-3" />
                              <span>रसीद</span>
                            </Button>
                          )}
                          <Badge className="bg-emerald-500/15 text-emerald-600 border-0 font-bold text-[10px]">
                            सत्यापित ✓
                          </Badge>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="text-center py-12 text-on-surface-variant font-medium">
                      कोई क्रेडिट कार्ड खर्च रिकॉर्ड नहीं मिला।
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL 1: Add Service Record Dialog */}
      <Dialog open={showAddServiceModal} onOpenChange={setShowAddServiceModal}>
        <DialogContent className="sm:max-w-md rounded-3xl p-6 bg-white shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-black text-slate-900 flex items-center gap-2">
              <Wrench className="h-5 w-5 text-amber-600" />
              <span>गाड़ी सर्विस बुक एंट्री (Add Service Entry)</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500 font-medium">
              सर्विसिंग की तारीख, वर्तमान मीटर, बदले गए पार्ट्स व वर्कशॉप विवरण दर्ज करें।
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={(e) => {
            e.preventDefault()
            if (!serviceForm.serviceKm || !serviceForm.workDone) return
            const newRecord = {
              id: 'srv-' + Date.now(),
              date: serviceForm.date,
              vehiclePlate: serviceForm.vehiclePlate,
              vehicleModel: serviceForm.vehicleModel,
              driverName: serviceForm.driverName,
              serviceKm: Number(serviceForm.serviceKm),
              workDone: serviceForm.workDone,
              nextServiceKm: Number(serviceForm.nextServiceKm) || (Number(serviceForm.serviceKm) + 10000),
              nextServiceDate: serviceForm.nextServiceDate || '',
              serviceStationName: serviceForm.serviceStationName || 'अधिकृत वर्कशॉप',
              serviceStationPhone: serviceForm.serviceStationPhone || '',
              cost: Number(serviceForm.cost) || 0,
              notes: serviceForm.notes || ''
            }
            setServiceRecords(prev => [newRecord, ...prev])
            if (typeof window !== 'undefined') {
              const current = JSON.parse(localStorage.getItem('smarttracker_driver_service_records') || '[]')
              localStorage.setItem('smarttracker_driver_service_records', JSON.stringify([newRecord, ...current]))
            }
            setShowAddServiceModal(false)
            setServiceForm({
              date: format(new Date(), 'yyyy-MM-dd'),
              vehiclePlate: 'MP09BH7647',
              vehicleModel: 'Hyundai Aura',
              driverName: 'Jitendra Goswami',
              serviceKm: '',
              workDone: '',
              nextServiceKm: '',
              nextServiceDate: '',
              serviceStationName: '',
              serviceStationPhone: '',
              cost: '',
              notes: ''
            })
          }} className="space-y-4 pt-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700">गाड़ी (Vehicle)</Label>
                <Select 
                  value={serviceForm.vehiclePlate} 
                  onValueChange={(val) => {
                    const isDzire = val === 'MP09DS6685'
                    setServiceForm({
                      ...serviceForm,
                      vehiclePlate: val,
                      vehicleModel: isDzire ? 'Maruti Suzuki Swift Dzire' : 'Hyundai Aura',
                      driverName: isDzire ? 'Vinay Dobre' : 'Jitendra Goswami'
                    })
                  }}
                >
                  <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-slate-200 text-xs font-bold font-mono">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl">
                    <SelectItem value="MP09BH7647">Hyundai Aura (MP09BH7647)</SelectItem>
                    <SelectItem value="MP09DS6685">Swift Dzire (MP09DS6685)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700">सर्विस तारीख (Date)</Label>
                <Input
                  type="date"
                  value={serviceForm.date}
                  onChange={(e) => setServiceForm({ ...serviceForm, date: e.target.value })}
                  required
                  className="h-10 rounded-xl bg-slate-50 border-slate-200 text-xs font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700">सर्विस मीटर (KM)</Label>
                <Input
                  type="number"
                  placeholder="e.g. 54000"
                  value={serviceForm.serviceKm}
                  onChange={(e) => setServiceForm({ ...serviceForm, serviceKm: e.target.value })}
                  required
                  className="h-10 rounded-xl bg-slate-50 border-slate-200 text-xs font-bold font-mono"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700">सर्विस खर्च (₹)</Label>
                <Input
                  type="number"
                  placeholder="e.g. 3500"
                  value={serviceForm.cost}
                  onChange={(e) => setServiceForm({ ...serviceForm, cost: e.target.value })}
                  required
                  className="h-10 rounded-xl bg-slate-50 border-slate-200 text-xs font-bold font-mono text-emerald-600"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-bold text-slate-700">किया गया कार्य (Work Done)</Label>
              <Input
                placeholder="e.g. इंजन ऑइल, ऑइल फ़िल्टर, ब्रेक पैड चेक"
                value={serviceForm.workDone}
                onChange={(e) => setServiceForm({ ...serviceForm, workDone: e.target.value })}
                required
                className="h-10 rounded-xl bg-slate-50 border-slate-200 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700">वर्कशॉप का नाम</Label>
                <Input
                  placeholder="e.g. राजश्री हुंडई, इंदौर"
                  value={serviceForm.serviceStationName}
                  onChange={(e) => setServiceForm({ ...serviceForm, serviceStationName: e.target.value })}
                  className="h-10 rounded-xl bg-slate-50 border-slate-200 text-xs"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700">वर्कशॉप फोन नंबर</Label>
                <Input
                  placeholder="e.g. +91 98260 00000"
                  value={serviceForm.serviceStationPhone}
                  onChange={(e) => setServiceForm({ ...serviceForm, serviceStationPhone: e.target.value })}
                  className="h-10 rounded-xl bg-slate-50 border-slate-200 text-xs font-mono"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setShowAddServiceModal(false)}
                className="h-10 px-4 rounded-xl text-slate-600 font-bold text-xs"
              >
                रद्द करें
              </Button>
              <Button
                type="submit"
                className="h-10 px-5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-md shadow-amber-600/20"
              >
                सर्विस सेव करें
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL 2: Add Credit Card Spend Dialog */}
      <Dialog open={showAddCardSpendModal} onOpenChange={setShowAddCardSpendModal}>
        <DialogContent className="sm:max-w-md rounded-3xl p-6 bg-white shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-black text-slate-900 flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-purple-600" />
              <span>क्रेडिट कार्ड खर्च एंट्री (Add Card Spend)</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500 font-medium">
              कार्ड द्वारा किया गया फ्यूल, टोल या मेंटेनेंस खर्च दर्ज करें।
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={async (e) => {
            e.preventDefault()
            if (!cardSpendForm.amount || !cardSpendForm.merchant) return
            const tempId = 'csp-' + Date.now()
            const newCardSpend = {
              id: tempId,
              date: cardSpendForm.date,
              vehiclePlate: cardSpendForm.vehiclePlate,
              driverName: cardSpendForm.driverName,
              merchant: cardSpendForm.merchant,
              purpose: cardSpendForm.merchant,
              category: cardSpendForm.category,
              cardName: cardSpendForm.cardName,
              amount: Number(cardSpendForm.amount),
              receiptUrl: cardSpendForm.receiptUrl || 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&q=80&w=600',
              status: 'verified',
              billingDate: '26 Nov 2026'
            }
            setCardSpends(prev => [newCardSpend, ...prev])
            setShowAddCardSpendModal(false)
            try {
              const res = await fetch('/api/credit-cards/spends', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newCardSpend)
              })
              if (res.ok) {
                const saved = await res.json()
                setCardSpends(prev => prev.map(s => s.id === tempId ? { ...saved, id: saved._id || saved.id } : s))
              }
            } catch (err) {
              console.error('Failed to post card spend:', err)
            }
            setCardSpendForm({
              date: format(new Date(), 'yyyy-MM-dd'),
              vehiclePlate: 'MP09DS6685',
              driverName: 'Vinay Dobre',
              merchant: '',
              category: 'CNG Fuel',
              cardName: 'Fleet Fuel Card (ICICI 4088)',
              amount: '',
              receiptUrl: '',
              notes: ''
            })
          }} className="space-y-4 pt-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700">गाड़ी व चालक</Label>
                <Select 
                  value={cardSpendForm.vehiclePlate} 
                  onValueChange={(val) => {
                    const isDzire = val === 'MP09DS6685'
                    setCardSpendForm({
                      ...cardSpendForm,
                      vehiclePlate: val,
                      driverName: isDzire ? 'Vinay Dobre' : 'Jitendra Goswami'
                    })
                  }}
                >
                  <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-slate-200 text-xs font-bold font-mono">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl">
                    <SelectItem value="MP09DS6685">Swift Dzire (Vinay)</SelectItem>
                    <SelectItem value="MP09BH7647">Hyundai Aura (Jitendra)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700">खर्च तारीख</Label>
                <Input
                  type="date"
                  value={cardSpendForm.date}
                  onChange={(e) => setCardSpendForm({ ...cardSpendForm, date: e.target.value })}
                  required
                  className="h-10 rounded-xl bg-slate-50 border-slate-200 text-xs font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700">मर्चेंट / पंप का नाम</Label>
                <Input
                  placeholder="e.g. अवंतिका गैस सीएनजी"
                  value={cardSpendForm.merchant}
                  onChange={(e) => setCardSpendForm({ ...cardSpendForm, merchant: e.target.value })}
                  required
                  className="h-10 rounded-xl bg-slate-50 border-slate-200 text-xs"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700">राशि (₹ Amount)</Label>
                <Input
                  type="number"
                  placeholder="e.g. 800"
                  value={cardSpendForm.amount}
                  onChange={(e) => setCardSpendForm({ ...cardSpendForm, amount: e.target.value })}
                  required
                  className="h-10 rounded-xl bg-slate-50 border-slate-200 text-xs font-bold font-mono text-purple-700"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700">खर्च श्रेणी (Category)</Label>
                <Select 
                  value={cardSpendForm.category} 
                  onValueChange={(val) => setCardSpendForm({ ...cardSpendForm, category: val })}
                >
                  <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-slate-200 text-xs font-bold">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl">
                    <SelectItem value="CNG Fuel">CNG Fuel (गैस)</SelectItem>
                    <SelectItem value="Toll / Fastag">Toll / Fastag</SelectItem>
                    <SelectItem value="Maintenance">Maintenance / Spare Parts</SelectItem>
                    <SelectItem value="Tyre Repair / Valve">Tyre Repair / Valve</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700">कार्ड का नाम</Label>
                <Select 
                  value={cardSpendForm.cardName} 
                  onValueChange={(val) => setCardSpendForm({ ...cardSpendForm, cardName: val })}
                >
                  <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-slate-200 text-xs font-bold">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl">
                    <SelectItem value="Fleet Fuel Card (ICICI 4088)">Fleet Fuel Card (ICICI 4088)</SelectItem>
                    <SelectItem value="Corporate Expense Card (HDFC 1104)">Corporate Expense (HDFC 1104)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setShowAddCardSpendModal(false)}
                className="h-10 px-4 rounded-xl text-slate-600 font-bold text-xs"
              >
                रद्द करें
              </Button>
              <Button
                type="submit"
                className="h-10 px-5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md shadow-purple-600/20"
              >
                खर्च सेव करें
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
      {/* Add New Daily Log Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="rounded-[36px] max-w-2xl p-8 bg-white max-h-[92vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black text-slate-900 tracking-tight">Record Daily Vehicle Shift</DialogTitle>
            <DialogDescription className="text-slate-500 font-medium text-xs">
              Enter vehicle odometer, earnings on Rapido/Ola/Uber/Offline, and daily maintenance expenses.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAddSubmit} className="space-y-6 mt-6">
            {/* Vehicle & Date */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Select Vehicle</Label>
                <Select
                  value={formData.vehiclePlate}
                  onValueChange={(val) => {
                    const match = vehicles.find(v => v.registrationNumber === val)
                    const model = val === 'MP09DS6685' ? 'Maruti Suzuki Swift Dzire' : val === 'MP09BH7647' ? 'Hyundai Aura' : `${match?.make || ''} ${match?.model || ''}`.trim()
                    const driver = val === 'MP09DS6685' ? 'Vinay Dobre' : val === 'MP09BH7647' ? 'Jitendra Goswami' : match?.driver?.profile?.name || ''
                    const driverId = val === 'MP09DS6685' ? '6b09477b51929ef0a8c2190c' : val === 'MP09BH7647' ? '6b09477b51929ef0a8c2190d' : match?.driverId || ''
                    setFormData(prev => ({ ...prev, vehiclePlate: val, vehicleModel: model, driverName: driver, driverId }))
                  }}
                >
                  <SelectTrigger className="h-12 rounded-2xl bg-slate-50 border-0 font-bold">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-2xl">
                    <SelectItem value="MP09DS6685">Swift Dzire (MP09DS6685)</SelectItem>
                    <SelectItem value="MP09BH7647">Hyundai Aura (MP09BH7647)</SelectItem>
                    {vehicles.filter(v => !['MP09DS6685', 'MP09BH7647'].includes(v.registrationNumber)).map(v => (
                      <SelectItem key={v._id || v.registrationNumber} value={v.registrationNumber}>
                        {v.make} {v.model} ({v.registrationNumber})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Date</Label>
                <Input
                  type="date"
                  required
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="h-12 rounded-2xl bg-slate-50 border-0 font-bold"
                />
              </div>
            </div>

            {/* Meter Readings */}
            <div className="bg-slate-50 p-5 rounded-3xl border border-slate-100 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <Gauge className="h-4 w-4 text-primary" /> Odometer Readings
                </span>
                <Badge className="bg-primary text-white font-black text-xs px-3 py-1">
                  Total Run: {formCalculations.km} KM
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label className="text-[10px] font-black uppercase text-slate-400">Starting KM</Label>
                  <Input
                    type="number"
                    required
                    placeholder="e.g. 72450"
                    value={formData.startKm}
                    onChange={(e) => setFormData({ ...formData, startKm: e.target.value })}
                    className="h-12 rounded-2xl bg-white border-slate-200 font-black text-slate-900"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px] font-black uppercase text-slate-400">Vehicle End KM</Label>
                  <Input
                    type="number"
                    required
                    placeholder="e.g. 72640"
                    value={formData.endKm}
                    onChange={(e) => setFormData({ ...formData, endKm: e.target.value })}
                    className="h-12 rounded-2xl bg-white border-slate-200 font-black text-slate-900"
                  />
                </div>
              </div>
            </div>

            {/* Platform Earnings */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <DollarSign className="h-4 w-4 text-emerald-600" /> Platform Earnings (₹)
                </span>
                <span className="text-sm font-black text-emerald-600">Total: ₹{formCalculations.totEarn}</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="space-y-1">
                  <Label className="text-[10px] font-black uppercase text-slate-400">Rapido (₹)</Label>
                  <Input
                    type="number"
                    placeholder="0"
                    value={formData.rapido}
                    onChange={(e) => setFormData({ ...formData, rapido: e.target.value })}
                    className="h-12 rounded-2xl bg-slate-50 border-0 font-bold"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px] font-black uppercase text-slate-400">Ola (₹)</Label>
                  <Input
                    type="number"
                    placeholder="0"
                    value={formData.ola}
                    onChange={(e) => setFormData({ ...formData, ola: e.target.value })}
                    className="h-12 rounded-2xl bg-slate-50 border-0 font-bold"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px] font-black uppercase text-slate-400">Uber (₹)</Label>
                  <Input
                    type="number"
                    placeholder="0"
                    value={formData.uber}
                    onChange={(e) => setFormData({ ...formData, uber: e.target.value })}
                    className="h-12 rounded-2xl bg-slate-50 border-0 font-bold"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px] font-black uppercase text-slate-400">Offline / Cash (₹)</Label>
                  <Input
                    type="number"
                    placeholder="0"
                    value={formData.offline}
                    onChange={(e) => setFormData({ ...formData, offline: e.target.value })}
                    className="h-12 rounded-2xl bg-slate-50 border-0 font-bold"
                  />
                </div>
              </div>
            </div>

            {/* Income Screenshot Uploads */}
            <div className="space-y-3">
              <span className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <ImageIcon className="h-4 w-4 text-primary" /> Screenshot Proofs of Income
              </span>
              <div className="grid grid-cols-3 gap-3">
                {/* Rapido */}
                <label className="flex flex-col items-center justify-center p-3 border-2 border-dashed border-slate-200 rounded-2xl hover:bg-slate-50 cursor-pointer text-center text-[10px] font-bold text-slate-500">
                  <Upload className="h-4 w-4 mb-1 text-slate-400" />
                  {uploadingScreen === 'rapido' ? 'Uploading...' : formData.screenshotRapido ? 'Rapido ✓' : 'Rapido Proof'}
                  <input type="file" className="hidden" accept="image/*" onChange={(e) => handleFileUpload(e, 'rapido')} />
                </label>

                {/* Ola */}
                <label className="flex flex-col items-center justify-center p-3 border-2 border-dashed border-slate-200 rounded-2xl hover:bg-slate-50 cursor-pointer text-center text-[10px] font-bold text-slate-500">
                  <Upload className="h-4 w-4 mb-1 text-slate-400" />
                  {uploadingScreen === 'ola' ? 'Uploading...' : formData.screenshotOla ? 'Ola ✓' : 'Ola Proof'}
                  <input type="file" className="hidden" accept="image/*" onChange={(e) => handleFileUpload(e, 'ola')} />
                </label>

                {/* Uber */}
                <label className="flex flex-col items-center justify-center p-3 border-2 border-dashed border-slate-200 rounded-2xl hover:bg-slate-50 cursor-pointer text-center text-[10px] font-bold text-slate-500">
                  <Upload className="h-4 w-4 mb-1 text-slate-400" />
                  {uploadingScreen === 'uber' ? 'Uploading...' : formData.screenshotUber ? 'Uber ✓' : 'Uber Proof'}
                  <input type="file" className="hidden" accept="image/*" onChange={(e) => handleFileUpload(e, 'uber')} />
                </label>
              </div>
            </div>

            {/* Expenses */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <Fuel className="h-4 w-4 text-rose-500" /> Daily Expenses (₹)
                </span>
                <span className="text-sm font-black text-rose-500">Total: ₹{formCalculations.totExp}</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="space-y-1">
                  <Label className="text-[10px] font-black uppercase text-slate-400">CNG / Fuel (₹)</Label>
                  <Input
                    type="number"
                    placeholder="0"
                    value={formData.cng}
                    onChange={(e) => setFormData({ ...formData, cng: e.target.value })}
                    className="h-12 rounded-2xl bg-slate-50 border-0 font-bold"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px] font-black uppercase text-slate-400">Puncture / Tyre (₹)</Label>
                  <Input
                    type="number"
                    placeholder="0"
                    value={formData.puncture}
                    onChange={(e) => setFormData({ ...formData, puncture: e.target.value })}
                    className="h-12 rounded-2xl bg-slate-50 border-0 font-bold"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px] font-black uppercase text-slate-400">Repair / Maint (₹)</Label>
                  <Input
                    type="number"
                    placeholder="0"
                    value={formData.maintenance}
                    onChange={(e) => setFormData({ ...formData, maintenance: e.target.value })}
                    className="h-12 rounded-2xl bg-slate-50 border-0 font-bold"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px] font-black uppercase text-slate-400">Toll / Parking (₹)</Label>
                  <Input
                    type="number"
                    placeholder="0"
                    value={formData.toll}
                    onChange={(e) => setFormData({ ...formData, toll: e.target.value })}
                    className="h-12 rounded-2xl bg-slate-50 border-0 font-bold"
                  />
                </div>
                <div className="space-y-1 col-span-2 sm:col-span-4">
                  <Label className="text-[10px] font-black uppercase text-slate-400">Ola / Uber / Rapido Driver Pass (₹)</Label>
                  <Input
                    type="number"
                    placeholder="0"
                    value={formData.driverPass}
                    onChange={(e) => setFormData({ ...formData, driverPass: e.target.value })}
                    className="h-12 rounded-2xl bg-slate-50 border-0 font-bold"
                  />
                </div>
              </div>
            </div>

            {/* Live Profit Preview Box */}
            <div className="bg-slate-900 text-white p-5 rounded-3xl flex items-center justify-between">
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-white/40">Net Day Profit</p>
                <p className="text-2xl font-black text-emerald-400">₹{formCalculations.net}</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-black uppercase tracking-widest text-white/40">Daily Target (₹{formData.dailyTarget})</p>
                <p className={cn("text-xs font-black uppercase tracking-wider", formCalculations.targetAchieved ? "text-emerald-400" : "text-rose-400")}>
                  {formCalculations.targetAchieved ? '✓ Target Achieved' : 'Shortfall'}
                </p>
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setShowAddDialog(false)}
                className="h-12 rounded-2xl font-bold"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting || !formData.startKm || !formData.endKm}
                className="h-12 px-8 rounded-2xl bg-primary text-white font-black shadow-lg"
              >
                {isSubmitting ? 'Submitting...' : 'Save Shift Log'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Proof Lightbox Modal */}
      {showProofModal && activeLog && (
        <Dialog open={showProofModal} onOpenChange={setShowProofModal}>
          <DialogContent className="rounded-[36px] max-w-xl p-8 bg-white">
            <DialogHeader>
              <DialogTitle className="text-2xl font-black text-slate-900 tracking-tight">Income Screenshots & Proofs</DialogTitle>
              <DialogDescription className="text-xs text-slate-400 font-medium">
                {activeLog.vehiclePlate} • {activeLog.date ? format(new Date(activeLog.date), 'dd MMM yyyy') : ''} • Driver: {activeLog.driverName}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 mt-4">
              {/* Image Preview Box */}
              {selectedProofUrl ? (
                <div className="rounded-3xl overflow-hidden border border-slate-100 bg-slate-950 flex items-center justify-center max-h-96">
                  <img src={selectedProofUrl} alt="Income Proof" className="object-contain max-h-96 w-full" />
                </div>
              ) : (
                <div className="p-12 text-center text-slate-400 font-bold text-xs bg-slate-50 rounded-3xl">
                  No image selected
                </div>
              )}

              {/* Thumbnails row */}
              <div className="flex gap-2 overflow-x-auto pb-2">
                {activeLog.screenshots?.rapido && (
                  <button
                    onClick={() => setSelectedProofUrl(activeLog.screenshots?.rapido || null)}
                    className={cn("h-16 w-20 rounded-xl overflow-hidden border-2 shrink-0", selectedProofUrl === activeLog.screenshots?.rapido ? "border-primary" : "border-slate-200")}
                  >
                    <img src={activeLog.screenshots?.rapido} alt="Rapido" className="h-full w-full object-cover" />
                  </button>
                )}
                {activeLog.screenshots?.ola && (
                  <button
                    onClick={() => setSelectedProofUrl(activeLog.screenshots?.ola || null)}
                    className={cn("h-16 w-20 rounded-xl overflow-hidden border-2 shrink-0", selectedProofUrl === activeLog.screenshots?.ola ? "border-primary" : "border-slate-200")}
                  >
                    <img src={activeLog.screenshots?.ola} alt="Ola" className="h-full w-full object-cover" />
                  </button>
                )}
                {activeLog.screenshots?.uber && (
                  <button
                    onClick={() => setSelectedProofUrl(activeLog.screenshots?.uber || null)}
                    className={cn("h-16 w-20 rounded-xl overflow-hidden border-2 shrink-0", selectedProofUrl === activeLog.screenshots?.uber ? "border-primary" : "border-slate-200")}
                  >
                    <img src={activeLog.screenshots?.uber} alt="Uber" className="h-full w-full object-cover" />
                  </button>
                )}
                {activeLog.screenshots?.general?.map((url, i) => (
                  <button
                    key={i}
                    onClick={() => setSelectedProofUrl(url)}
                    className={cn("h-16 w-20 rounded-xl overflow-hidden border-2 shrink-0", selectedProofUrl === url ? "border-primary" : "border-slate-200")}
                  >
                    <img src={url} alt={`Proof ${i}`} className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Log Detail Dialog */}
      {showDetailDialog && activeLog && (
        <Dialog open={showDetailDialog} onOpenChange={setShowDetailDialog}>
          <DialogContent className="rounded-[36px] max-w-lg p-8 bg-white max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <div className="flex items-center justify-between">
                <div>
                  <DialogTitle className="text-2xl font-black text-slate-900 tracking-tight">Shift Financial Statement</DialogTitle>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">
                    {activeLog.date ? format(new Date(activeLog.date), 'dd MMMM yyyy') : ''}
                  </p>
                </div>
                <Badge className={cn("border-0 text-[10px] font-black uppercase px-3 py-1", activeLog.targetAchieved ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600")}>
                  {activeLog.targetAchieved ? "Target Met" : "Shortfall"}
                </Badge>
              </div>
            </DialogHeader>

            <div className="space-y-6 mt-6">
              <div className="bg-slate-900 rounded-3xl p-6 text-white space-y-4">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-white/40">Vehicle & Driver</p>
                    <p className="text-2xl font-black">{activeLog.vehiclePlate}</p>
                    <p className="text-xs text-white/60 font-medium">{activeLog.driverName}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-black uppercase tracking-widest text-white/40">Net Day Profit</p>
                    <p className="text-3xl font-black text-emerald-400">₹{activeLog.netProfit}</p>
                  </div>
                </div>
              </div>

              {/* Running summary */}
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="bg-slate-50 p-3 rounded-2xl">
                  <p className="text-[10px] font-black uppercase text-slate-400">Start KM</p>
                  <p className="font-black text-slate-900 mt-1">{activeLog.startKm.toLocaleString()}</p>
                </div>
                <div className="bg-slate-50 p-3 rounded-2xl">
                  <p className="text-[10px] font-black uppercase text-slate-400">End KM</p>
                  <p className="font-black text-slate-900 mt-1">{activeLog.endKm.toLocaleString()}</p>
                </div>
                <div className="bg-indigo-50 p-3 rounded-2xl">
                  <p className="text-[10px] font-black uppercase text-indigo-500">Total KM</p>
                  <p className="font-black text-indigo-900 mt-1">{activeLog.totalKm} KM</p>
                </div>
              </div>

              {/* Earnings Table */}
              <div className="bg-slate-50 p-4 rounded-3xl space-y-2">
                <p className="text-xs font-black uppercase text-slate-600 tracking-wider">Revenue Breakdown</p>
                <div className="space-y-1 text-sm font-medium text-slate-600">
                  <div className="flex justify-between"><span>Rapido</span><span className="font-bold text-slate-900">₹{activeLog.earnings?.rapido || 0}</span></div>
                  <div className="flex justify-between"><span>Ola</span><span className="font-bold text-slate-900">₹{activeLog.earnings?.ola || 0}</span></div>
                  <div className="flex justify-between"><span>Uber</span><span className="font-bold text-slate-900">₹{activeLog.earnings?.uber || 0}</span></div>
                  <div className="flex justify-between"><span>Offline / Cash</span><span className="font-bold text-slate-900">₹{activeLog.earnings?.offline || 0}</span></div>
                  <div className="flex justify-between pt-2 border-t font-black text-slate-900"><span>Total Gross</span><span className="text-emerald-600">₹{activeLog.earnings?.total || 0}</span></div>
                </div>
              </div>

              {/* Expenses Table */}
              <div className="bg-slate-50 p-4 rounded-3xl space-y-2">
                <p className="text-xs font-black uppercase text-slate-600 tracking-wider">Expenses Breakdown</p>
                <div className="space-y-1 text-sm font-medium text-slate-600">
                  <div className="flex justify-between"><span>CNG / Fuel</span><span className="font-bold text-slate-900">₹{activeLog.expenses?.cng || 0}</span></div>
                  <div className="flex justify-between"><span>Puncture / Tyre</span><span className="font-bold text-rose-500">₹{activeLog.expenses?.puncture || 0}</span></div>
                  <div className="flex justify-between"><span>Maintenance</span><span className="font-bold text-slate-900">₹{activeLog.expenses?.maintenance || 0}</span></div>
                  <div className="flex justify-between"><span>Toll / Parking</span><span className="font-bold text-slate-900">₹{activeLog.expenses?.toll || 0}</span></div>
                  {activeLog.expenses?.driverPass ? (
                    <div className="flex justify-between"><span>Driver Pass</span><span className="font-bold text-slate-900">₹{activeLog.expenses.driverPass}</span></div>
                  ) : null}
                  {activeLog.expenses?.other ? (
                    <div className="flex justify-between"><span>Other ({activeLog.expenses.otherNote || 'Misc'})</span><span className="font-bold text-slate-900">₹{activeLog.expenses.other}</span></div>
                  ) : null}
                  <div className="flex justify-between pt-2 border-t font-black text-slate-900"><span>Total Expenses</span><span className="text-rose-500">₹{activeLog.expenses?.total || 0}</span></div>
                </div>
              </div>

              {activeLog.notes && (
                <div className="bg-amber-50 p-4 rounded-2xl border border-amber-100">
                  <p className="text-[10px] font-black uppercase text-amber-600 tracking-widest">Shift Remarks</p>
                  <p className="text-xs font-medium text-amber-900 mt-1">{activeLog.notes}</p>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
