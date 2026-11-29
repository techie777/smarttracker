'use client'

import { useState, useEffect, useMemo } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { 
  Coins, Plus, Minus, Trash2, TrendingUp, Droplets, Calendar, 
  Sparkles, CheckCircle2, Check, User, Download, Search, 
  Wheat, Milk, HeartHandshake, DollarSign, Layers, Lock, X,
  LogOut, ShieldCheck, ArrowRight, ArrowLeft, Clock, Award, Wallet, RotateCcw
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useSession, signOut } from 'next-auth/react'
import { cn } from '@/lib/utils'

export interface DailyDairyLog {
  id: string
  date: string // YYYY-MM-DD
  loggedBy: string // "सौरभ सिंह परमार" | "एडमिन"
  
  // भैंस 1 (Buffalo 1): ~10 लीटर (5L सुबह + 5L शाम)
  b1Morning: number
  b1Evening: number
  b1Total: number

  // भैंस 2 (Buffalo 2): ~5-6 लीटर (2.5L सुबह + 2.5L शाम)
  b2Morning: number
  b2Evening: number
  b2Total: number

  // बछड़ों का दूध व घरेलू खपत
  calfMilk: number
  totalYield: number
  soldMilk: number

  // बिक्री दर व कुल कमाई
  sellingRate: number // ₹60/लीटर
  grossRevenue: number

  // दैनिक चारा व दाना खर्च
  haraCharaMorning: number
  haraCharaEvening: number
  sukhaCharaMorning: number
  sukhaCharaEvening: number
  danaMorning: number
  danaEvening: number
  totalFeedCost: number

  // अन्य खर्च (दवाई, मिनरल मिक्सचर आदि)
  medicineCost: number
  mineralMixtureCost: number
  otherMiscCost: number
  totalMiscCost: number

  // कुल दैनिक खर्च व शुद्ध मुनाफा
  totalDailyCost: number
  netProfit: number

  // हिस्सेदारी (50% आपका + 50% सौरभ सिंह परमार)
  partner1Share: number // 50%
  partner2Share: number // 50%
  notes?: string
}

// डिफ़ॉल्ट शुरुआती डेटा (2 भैंस व 2 कटड़ियों के वास्तविक आंकड़े)
const INITIAL_LOGS: DailyDairyLog[] = [
  {
    id: 'log-1',
    date: '2026-11-28',
    loggedBy: 'सौरभ सिंह परमार',
    b1Morning: 5.0,
    b1Evening: 5.0,
    b1Total: 10.0,
    b2Morning: 2.5,
    b2Evening: 2.5,
    b2Total: 5.0,
    calfMilk: 1.0,
    totalYield: 15.0,
    soldMilk: 14.0,
    sellingRate: 60,
    grossRevenue: 840,
    haraCharaMorning: 40,
    haraCharaEvening: 40,
    sukhaCharaMorning: 50,
    sukhaCharaEvening: 50,
    danaMorning: 70,
    danaEvening: 70,
    totalFeedCost: 320,
    medicineCost: 0,
    mineralMixtureCost: 20,
    otherMiscCost: 0,
    totalMiscCost: 20,
    totalDailyCost: 340,
    netProfit: 500,
    partner1Share: 250,
    partner2Share: 250,
    notes: 'दोनों कटड़ियों को पर्याप्त दूध दिया, स्वस्थ स्थिति'
  },
  {
    id: 'log-2',
    date: '2026-11-27',
    loggedBy: 'सौरभ सिंह परमार',
    b1Morning: 5.0,
    b1Evening: 5.0,
    b1Total: 10.0,
    b2Morning: 2.5,
    b2Evening: 2.5,
    b2Total: 5.0,
    calfMilk: 1.0,
    totalYield: 15.0,
    soldMilk: 14.0,
    sellingRate: 60,
    grossRevenue: 840,
    haraCharaMorning: 40,
    haraCharaEvening: 40,
    sukhaCharaMorning: 50,
    sukhaCharaEvening: 50,
    danaMorning: 70,
    danaEvening: 70,
    totalFeedCost: 320,
    medicineCost: 0,
    mineralMixtureCost: 20,
    otherMiscCost: 0,
    totalMiscCost: 20,
    totalDailyCost: 340,
    netProfit: 500,
    partner1Share: 250,
    partner2Share: 250,
    notes: 'सामान्य दिनचर्या, बढ़िया दूध फैट'
  },
  {
    id: 'log-3',
    date: '2026-11-26',
    loggedBy: 'सौरभ सिंह परमार',
    b1Morning: 5.0,
    b1Evening: 5.0,
    b1Total: 10.0,
    b2Morning: 3.0,
    b2Evening: 2.5,
    b2Total: 5.5,
    calfMilk: 1.0,
    totalYield: 15.5,
    soldMilk: 14.5,
    sellingRate: 60,
    grossRevenue: 870,
    haraCharaMorning: 40,
    haraCharaEvening: 40,
    sukhaCharaMorning: 50,
    sukhaCharaEvening: 50,
    danaMorning: 70,
    danaEvening: 70,
    totalFeedCost: 320,
    medicineCost: 0,
    mineralMixtureCost: 20,
    otherMiscCost: 0,
    totalMiscCost: 20,
    totalDailyCost: 340,
    netProfit: 530,
    partner1Share: 265,
    partner2Share: 265,
    notes: 'शाम की डिलीवरी समय पर पूरी हुई'
  },
  {
    id: 'log-4',
    date: '2026-11-25',
    loggedBy: 'सौरभ सिंह परमार',
    b1Morning: 5.0,
    b1Evening: 4.8,
    b1Total: 9.8,
    b2Morning: 2.5,
    b2Evening: 2.7,
    b2Total: 5.2,
    calfMilk: 1.0,
    totalYield: 15.0,
    soldMilk: 14.0,
    sellingRate: 60,
    grossRevenue: 840,
    haraCharaMorning: 40,
    haraCharaEvening: 40,
    sukhaCharaMorning: 50,
    sukhaCharaEvening: 50,
    danaMorning: 70,
    danaEvening: 70,
    totalFeedCost: 320,
    medicineCost: 50,
    mineralMixtureCost: 20,
    otherMiscCost: 0,
    totalMiscCost: 70,
    totalDailyCost: 390,
    netProfit: 450,
    partner1Share: 225,
    partner2Share: 225,
    notes: 'पशुओं को कैल्शियम व पेट के कीड़े की दवा दी'
  },
  {
    id: 'log-5',
    date: '2026-11-24',
    loggedBy: 'सौरभ सिंह परमार',
    b1Morning: 5.2,
    b1Evening: 5.0,
    b1Total: 10.2,
    b2Morning: 2.5,
    b2Evening: 2.5,
    b2Total: 5.0,
    calfMilk: 1.2,
    totalYield: 15.2,
    soldMilk: 14.0,
    sellingRate: 60,
    grossRevenue: 840,
    haraCharaMorning: 40,
    haraCharaEvening: 40,
    sukhaCharaMorning: 50,
    sukhaCharaEvening: 50,
    danaMorning: 70,
    danaEvening: 70,
    totalFeedCost: 320,
    medicineCost: 0,
    mineralMixtureCost: 20,
    otherMiscCost: 0,
    totalMiscCost: 20,
    totalDailyCost: 340,
    netProfit: 500,
    partner1Share: 250,
    partner2Share: 250,
    notes: 'ताजा हरा चारा खिलाया'
  }
]

export default function DairyLedgerPage() {
  const { data: session } = useSession()
  const [logs, setLogs] = useState<DailyDairyLog[]>([])
  const [showLogModal, setShowLogModal] = useState(false)
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  // आज की निश्चित तारीख
  const todayISO = useMemo(() => new Date().toISOString().split('T')[0], [])
  const todayFormattedHindi = useMemo(() => {
    return new Date().toLocaleDateString('hi-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    })
  }, [])

  // नए दिन की एंट्री का फ़ॉर्म डेटा
  const [formData, setFormData] = useState({
    date: todayISO,
    loggedBy: 'सौरभ सिंह परमार',
    b1Morning: 5.0,
    b1Evening: 5.0,
    b2Morning: 2.5,
    b2Evening: 2.5,
    calfMilk: 1.0,
    sellingRate: 60,
    haraCharaMorning: 40,
    haraCharaEvening: 40,
    sukhaCharaMorning: 50,
    sukhaCharaEvening: 50,
    danaMorning: 70,
    danaEvening: 70,
    medicineCost: 0,
    mineralMixtureCost: 20,
    otherMiscCost: 0,
    notes: ''
  })

  // MongoDB Atlas से सीधा लाइव डेटा लोड करें (No localStorage)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  const fetchLogs = async () => {
    try {
      setIsLoading(true)
      const res = await fetch('/api/dairy')
      const data = await res.json()
      if (data.success && Array.isArray(data.logs)) {
        setLogs(data.logs)
      } else {
        setLogs([])
      }
    } catch (e) {
      console.error('Error loading dairy logs from MongoDB:', e)
      setLogs([])
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchLogs()
  }, [])

  // गैर-ऋणात्मक (Non-negative) नंबर इनपुट हैंडलर - 0 से नीचे कभी नहीं जाने देगा
  const handleNumericInput = (field: string, val: string) => {
    if (val === '') {
      setFormData(p => ({ ...p, [field]: 0 }))
      return
    }
    const num = parseFloat(val)
    if (isNaN(num)) return
    // Never allow negative values - strictly clamp at 0
    setFormData(p => ({ ...p, [field]: Math.max(0, num) }))
  }

  // माइनस (-) या नकारात्मक इनपुट को सीधे कीबोर्ड से ही ब्लॉक करें
  const preventNegativeKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === '-' || e.key === 'Subtract') {
      e.preventDefault()
    }
  }

  // क्विक स्टेप एड्जस्टर (+0.5L, -0.5L आदि)
  const adjustMilk = (field: 'b1Morning' | 'b1Evening' | 'b2Morning' | 'b2Evening' | 'calfMilk', delta: number) => {
    setFormData(p => {
      const current = Number(p[field] || 0)
      const next = Math.max(0, Math.round((current + delta) * 10) / 10)
      return { ...p, [field]: next }
    })
  }

  // चारा व अन्य खर्च के लिए क्विक स्टेप एड्जस्टर (+10, -10 आदि)
  const adjustCost = (field: keyof typeof formData, delta: number) => {
    setFormData(p => {
      const current = Number(p[field] || 0)
      const next = Math.max(0, Math.round(current + delta))
      return { ...p, [field]: next }
    })
  }

  // बॉडी स्क्रॉल लॉक जब फुल-स्क्रीन पेज खुला हो
  useEffect(() => {
    if (showLogModal) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [showLogModal])

  // ESC की दबाने पर फुल-स्क्रीन पेज बंद करें
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && showLogModal) {
        setShowLogModal(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [showLogModal])

  // लाइव हिसाब (फ़ॉर्म भरते समय तुरंत कुल दिखे)
  const modalCalculations = useMemo(() => {
    const b1M = Math.max(0, Number(formData.b1Morning || 0))
    const b1E = Math.max(0, Number(formData.b1Evening || 0))
    const b2M = Math.max(0, Number(formData.b2Morning || 0))
    const b2E = Math.max(0, Number(formData.b2Evening || 0))
    const b1Total = b1M + b1E
    const b2Total = b2M + b2E
    const totalYield = b1Total + b2Total
    const calf = Math.max(0, Number(formData.calfMilk || 0))
    const soldMilk = Math.max(0, totalYield - calf)
    const rate = Math.max(0, Number(formData.sellingRate || 60))
    const grossRevenue = soldMilk * rate

    const feedCost = 
      Math.max(0, Number(formData.haraCharaMorning || 0)) + 
      Math.max(0, Number(formData.haraCharaEvening || 0)) +
      Math.max(0, Number(formData.sukhaCharaMorning || 0)) + 
      Math.max(0, Number(formData.sukhaCharaEvening || 0)) +
      Math.max(0, Number(formData.danaMorning || 0)) + 
      Math.max(0, Number(formData.danaEvening || 0))

    const miscCost = 
      Math.max(0, Number(formData.medicineCost || 0)) + 
      Math.max(0, Number(formData.mineralMixtureCost || 0)) + 
      Math.max(0, Number(formData.otherMiscCost || 0))

    const totalCost = feedCost + miscCost
    const netProfit = grossRevenue - totalCost

    return {
      b1Total,
      b2Total,
      totalYield,
      soldMilk,
      grossRevenue,
      feedCost,
      miscCost,
      totalCost,
      netProfit,
      partner1Share: Math.round(netProfit * 0.50 * 10) / 10,
      partner2Share: Math.round(netProfit * 0.50 * 10) / 10
    }
  }, [formData])

  // आज के आंकड़े
  const todayLog = useMemo(() => {
    return logs.find(l => l.date === todayISO) || null
  }, [logs, todayISO])

  const isTodayLogged = useMemo(() => {
    return logs.some(l => l.date === todayISO)
  }, [logs, todayISO])

  // इस हफ्ते के आंकड़े (Week Stats - Last 7 Days)
  const weekStats = useMemo(() => {
    const slice = logs.slice(0, 7)
    const gross = slice.reduce((sum, l) => sum + (l.grossRevenue || 0), 0)
    const sold = slice.reduce((sum, l) => sum + (l.soldMilk || 0), 0)
    const net = slice.reduce((sum, l) => sum + (l.netProfit || 0), 0)
    return { gross, sold, net, days: slice.length }
  }, [logs])

  // इस महीने के आंकड़े (Monthly Stats - Month to Date)
  const monthStats = useMemo(() => {
    const currentMonthPrefix = todayISO.substring(0, 7) // "2026-11"
    const monthLogs = logs.filter(l => l.date.startsWith(currentMonthPrefix))
    const gross = monthLogs.reduce((sum, l) => sum + (l.grossRevenue || 0), 0)
    const sold = monthLogs.reduce((sum, l) => sum + (l.soldMilk || 0), 0)
    const net = monthLogs.reduce((sum, l) => sum + (l.netProfit || 0), 0)
    const partner1 = Math.round(net * 0.50)
    const partner2 = Math.round(net * 0.50)
    return { gross, sold, net, partner1, partner2, count: monthLogs.length }
  }, [logs, todayISO])

  // एंट्री सेव करें - MongoDB Atlas में सीधा सुरक्षित करें
  const handleSaveEntry = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)

    const newEntry: DailyDairyLog = {
      id: `log-${Date.now()}`,
      date: todayISO,
      loggedBy: formData.loggedBy,
      b1Morning: Math.max(0, Number(formData.b1Morning) || 0),
      b1Evening: Math.max(0, Number(formData.b1Evening) || 0),
      b1Total: modalCalculations.b1Total,
      b2Morning: Math.max(0, Number(formData.b2Morning) || 0),
      b2Evening: Math.max(0, Number(formData.b2Evening) || 0),
      b2Total: modalCalculations.b2Total,
      calfMilk: Math.max(0, Number(formData.calfMilk) || 0),
      totalYield: modalCalculations.totalYield,
      soldMilk: modalCalculations.soldMilk,
      sellingRate: Math.max(0, Number(formData.sellingRate) || 0),
      grossRevenue: modalCalculations.grossRevenue,
      haraCharaMorning: Math.max(0, Number(formData.haraCharaMorning) || 0),
      haraCharaEvening: Math.max(0, Number(formData.haraCharaEvening) || 0),
      sukhaCharaMorning: Math.max(0, Number(formData.sukhaCharaMorning) || 0),
      sukhaCharaEvening: Math.max(0, Number(formData.sukhaCharaEvening) || 0),
      danaMorning: Math.max(0, Number(formData.danaMorning) || 0),
      danaEvening: Math.max(0, Number(formData.danaEvening) || 0),
      totalFeedCost: modalCalculations.feedCost,
      medicineCost: Math.max(0, Number(formData.medicineCost) || 0),
      mineralMixtureCost: Math.max(0, Number(formData.mineralMixtureCost) || 0),
      otherMiscCost: Math.max(0, Number(formData.otherMiscCost) || 0),
      totalMiscCost: modalCalculations.miscCost,
      totalDailyCost: modalCalculations.totalCost,
      netProfit: modalCalculations.netProfit,
      partner1Share: modalCalculations.partner1Share,
      partner2Share: modalCalculations.partner2Share,
      notes: formData.notes
    }

    try {
      const res = await fetch('/api/dairy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newEntry)
      })
      const data = await res.json()
      if (data.success) {
        await fetchLogs()
      } else {
        const existingIndex = logs.findIndex(l => l.date === todayISO)
        let updated: DailyDairyLog[]
        if (existingIndex >= 0) {
          updated = [...logs]
          updated[existingIndex] = newEntry
        } else {
          updated = [newEntry, ...logs]
        }
        setLogs(updated)
      }
    } catch (err) {
      console.error('Error saving dairy log to MongoDB Atlas:', err)
      const existingIndex = logs.findIndex(l => l.date === todayISO)
      let updated: DailyDairyLog[]
      if (existingIndex >= 0) {
        updated = [...logs]
        updated[existingIndex] = newEntry
      } else {
        updated = [newEntry, ...logs]
      }
      setLogs(updated)
    } finally {
      setIsSaving(false)
      setShowLogModal(false)
    }
  }

  // एंट्री डिलीट करें - MongoDB Atlas से हटाएं
  const handleDeleteLog = async (id: string, date?: string) => {
    if (confirm('क्या आप इस तारीख की दूध व खर्च एंट्री हटाना चाहते हैं?')) {
      try {
        setLogs(prev => prev.filter(l => l.id !== id))
        const url = `/api/dairy?id=${encodeURIComponent(id)}${date ? `&date=${encodeURIComponent(date)}` : ''}`
        await fetch(url, { method: 'DELETE' })
      } catch (err) {
        console.error('Error deleting log from MongoDB Atlas:', err)
      }
    }
  }

  // खोज व फ़िल्टर
  const filteredLogs = useMemo(() => {
    return logs.filter(log => {
      return searchQuery === '' || 
        log.date.includes(searchQuery) ||
        (log.notes && log.notes.includes(searchQuery)) ||
        log.loggedBy.includes(searchQuery)
    })
  }, [logs, searchQuery])

  // CSV एक्सेल डाउनलोड
  const handleExportCSV = () => {
    const headers = [
      'तारीख', 'भैंस 1 (लीटर)', 'भैंस 2 (लीटर)', 'बछड़ों का दूध (लीटर)', 
      'बिका दूध (लीटर)', 'भाव (₹/L)', 'कुल कमाई (₹)', 'हरा चारा (₹)', 
      'सूखा चारा (₹)', 'दाना खर्च (₹)', 'कुल चारा खर्च (₹)', 'दवाई/अन्य (₹)', 
      'कुल खर्च (₹)', 'शुद्ध मुनाफा (₹)', 'आपका हिस्सा 50% (₹)', 'सौरभ सिंह 50% (₹)', 'दर्जकर्ता'
    ]
    const rows = logs.map(l => [
      l.date,
      l.b1Total,
      l.b2Total,
      l.calfMilk,
      l.soldMilk,
      l.sellingRate,
      l.grossRevenue,
      l.haraCharaMorning + l.haraCharaEvening,
      l.sukhaCharaMorning + l.sukhaCharaEvening,
      l.danaMorning + l.danaEvening,
      l.totalFeedCost,
      l.totalMiscCost,
      l.totalDailyCost,
      l.netProfit,
      l.partner1Share,
      l.partner2Share,
      `"${l.loggedBy}"`
    ])
    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n')
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `Dairy_Milk_Ledger_${todayISO}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16 font-sans">
      
      {/* 1. TOP EXECUTIVE HEADER BANNER (Minimal, Text-Free & No Logout Button) */}
      <div className="bg-white dark:bg-slate-900 rounded-md p-3.5 sm:p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          
          {/* User Profile & Info */}
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 sm:h-12 sm:w-12 rounded-md bg-gradient-to-tr from-emerald-600 to-teal-500 text-white font-black text-lg flex items-center justify-center shadow-xs shrink-0">
              SP
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
                  सौरभ सिंह परमार
                </h1>
                <span className="text-[10px] font-bold text-slate-400">
                  {todayFormattedHindi}
                </span>
              </div>

              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
                <span>2 भैंसें</span>
                <span className="text-slate-300 dark:text-slate-700">•</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-bold">50/50 पार्टनरशिप</span>
                <span className="text-slate-300 dark:text-slate-700">•</span>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 px-1.5 py-0.5 rounded border border-teal-200 dark:border-teal-800">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  MongoDB Atlas
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons (Clean single-row, no logout) */}
          <div className="flex items-center gap-2 shrink-0">
            <Button
              onClick={() => setShowLogModal(true)}
              className="h-9 sm:h-10 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-black px-3.5 text-xs shadow-xs gap-1.5 cursor-pointer transition-all"
            >
              <Plus className="w-4 h-4" /> आज का हिसाब
            </Button>

            <Button
              variant="outline"
              onClick={handleExportCSV}
              className="h-9 sm:h-10 rounded-md text-xs font-bold gap-1.5 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> एक्सेल
            </Button>
          </div>

        </div>
      </div>

      {/* 2. TOP 3 VIBRANT EARNING STAT CARDS (Executive Minimal Theme) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        
        {/* कार्ड 1: आज की दूध कमाई */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-md p-4 sm:p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="text-lg">🥛</span>
              <span className="text-xs font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                आज की कमाई
              </span>
            </div>
            <span className="text-[10px] font-extrabold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded">
              लाइव
            </span>
          </div>

          <div className="my-2.5">
            <p className="text-3xl font-black text-emerald-600 dark:text-emerald-400 tracking-tight font-mono">
              ₹{(todayLog?.grossRevenue || 0).toLocaleString()}
            </p>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
              {todayLog ? `${todayLog.soldMilk}L बिका @ ₹${todayLog.sellingRate}/L` : '0L बिका @ ₹60/L'}
            </p>
          </div>

          <div className="bg-emerald-50 dark:bg-emerald-950/50 rounded px-2.5 py-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center justify-between border border-emerald-100 dark:border-emerald-900/40">
            <span>शुद्ध बचत:</span>
            <span className="text-sm font-black text-emerald-700 dark:text-emerald-400 font-mono">
              {todayLog ? `+₹${todayLog.netProfit.toLocaleString()}` : '+₹0'}
            </span>
          </div>
        </div>

        {/* कार्ड 2: इस हफ्ते की कमाई (7 Days) */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-md p-4 sm:p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="text-lg">📅</span>
              <span className="text-xs font-black uppercase tracking-wider text-sky-800 dark:text-sky-300">
                इस हफ्ते
              </span>
            </div>
            <span className="text-[10px] font-extrabold bg-sky-500/15 text-sky-700 dark:text-sky-300 px-2 py-0.5 rounded">
              {weekStats.days} दिन
            </span>
          </div>

          <div className="my-2.5">
            <p className="text-3xl font-black text-sky-600 dark:text-sky-400 tracking-tight font-mono">
              ₹{weekStats.gross.toLocaleString()}
            </p>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
              {weekStats.sold.toFixed(1)}L कुल बिक्री
            </p>
          </div>

          <div className="bg-sky-50 dark:bg-sky-950/50 rounded px-2.5 py-1.5 text-xs font-bold text-sky-800 dark:text-sky-300 flex items-center justify-between border border-sky-100 dark:border-sky-900/40">
            <span>शुद्ध बचत:</span>
            <span className="text-sm font-black text-sky-700 dark:text-sky-400 font-mono">+₹{weekStats.net.toLocaleString()}</span>
          </div>
        </div>

        {/* कार्ड 3: इस महीने की कमाई */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-md p-4 sm:p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="text-lg">🏆</span>
              <span className="text-xs font-black uppercase tracking-wider text-purple-800 dark:text-purple-300">
                इस महीने
              </span>
            </div>
            <span className="text-[10px] font-extrabold bg-purple-500/15 text-purple-700 dark:text-purple-300 px-2 py-0.5 rounded">
              चालू माह
            </span>
          </div>

          <div className="my-2.5">
            <p className="text-3xl font-black text-purple-600 dark:text-purple-400 tracking-tight font-mono">
              ₹{monthStats.gross.toLocaleString()}
            </p>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
              {monthStats.sold.toFixed(1)}L कुल बिक्री
            </p>
          </div>

          <div className="bg-purple-50 dark:bg-purple-950/50 rounded px-2.5 py-1.5 text-xs font-bold text-purple-800 dark:text-purple-300 flex items-center justify-between border border-purple-100 dark:border-purple-900/40">
            <span>शुद्ध बचत:</span>
            <span className="text-sm font-black text-purple-700 dark:text-purple-400 font-mono">+₹{monthStats.net.toLocaleString()}</span>
          </div>
        </div>

      </div>

      {/* 3. SECONDARY 4 METRICS ROW (Clean compact cards) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        
        {/* मीट्रिक 1: आज का चारा खर्च */}
        <div className="bg-white dark:bg-slate-900 rounded-md p-3.5 sm:p-4 border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              चारा खर्च
            </span>
            <span className="text-xs">🌾</span>
          </div>
          <div className="mt-2">
            <p className="text-2xl font-black text-rose-600 tracking-tight font-mono">
              ₹{(todayLog?.totalFeedCost || 0).toLocaleString()}
            </p>
            <p className="text-[11px] font-semibold text-slate-400 mt-0.5">
              हरा, सूखा व दाना
            </p>
          </div>
        </div>

        {/* मीट्रिक 2: आज का शुद्ध मुनाफा (50/50) */}
        <div className="bg-white dark:bg-slate-900 rounded-md p-3.5 sm:p-4 border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              शुद्ध मुनाफा (50/50)
            </span>
            <span className="text-xs">💰</span>
          </div>
          <div className="mt-2">
            <p className="text-2xl font-black text-emerald-600 tracking-tight font-mono">
              +₹{(todayLog?.netProfit || 0).toLocaleString()}
            </p>
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
              {todayLog ? `आपका ₹${todayLog.partner1Share} • पार्टनर ₹${todayLog.partner2Share}` : 'पार्टनरशिप 50/50'}
            </p>
          </div>
        </div>

        {/* मीट्रिक 3: कुल पशु स्थिति */}
        <div className="bg-white dark:bg-slate-900 rounded-md p-3.5 sm:p-4 border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              पशु
            </span>
            <span className="text-xs">🐃</span>
          </div>
          <div className="mt-2">
            <p className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              2 भैंस + 2 कटड़ी
            </p>
            <p className="text-[11px] font-semibold text-slate-400 mt-0.5">
              कुल 4 पशु
            </p>
          </div>
        </div>

        {/* मीट्रिक 4: दूध बिक्री दर */}
        <div className="bg-white dark:bg-slate-900 rounded-md p-3.5 sm:p-4 border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              दूध भाव
            </span>
            <span className="text-xs">🏷️</span>
          </div>
          <div className="mt-2">
            <p className="text-2xl font-black text-emerald-600 tracking-tight font-mono">
              ₹{todayLog?.sellingRate || 60} <span className="text-xs text-slate-400 font-bold">/L</span>
            </p>
            <p className="text-[11px] font-semibold text-slate-400 mt-0.5">
              दैनिक 14-15L बिक्री
            </p>
          </div>
        </div>

      </div>

      {/* 4. TODAY'S SHIFT / ENTRY ACTION CARD */}
      <div className={cn(
        "rounded-md p-4 sm:p-5 border shadow-xs transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4",
        isTodayLogged 
          ? "bg-gradient-to-r from-emerald-50 via-teal-50/40 to-white dark:from-emerald-950/20 dark:to-slate-900 border-emerald-300 dark:border-emerald-800"
          : "bg-gradient-to-r from-amber-50 via-purple-50/30 to-white dark:from-amber-950/20 dark:to-slate-900 border-amber-300 dark:border-amber-800"
      )}>
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Badge className={cn(
              "text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 border-0 rounded",
              isTodayLogged ? "bg-emerald-600 text-white" : "bg-amber-500 text-white"
            )}>
              {isTodayLogged ? "दर्ज है" : "बाकी है"}
            </Badge>
            <span className="text-xs font-semibold text-slate-500">
              • {todayFormattedHindi}
            </span>
          </div>

          <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
            {isTodayLogged && todayLog
              ? `आज का दूध: ${todayLog.soldMilk}L बिका • कमाई ₹${todayLog.grossRevenue} • बचत +₹${todayLog.netProfit}`
              : "आज का दूध उत्पादन व चारा खर्च दर्ज करें"}
          </h2>
        </div>

        <Button
          onClick={() => setShowLogModal(true)}
          className={cn(
            "h-10 rounded-md font-black text-xs px-5 shadow-xs shrink-0 cursor-pointer transition-all gap-1.5",
            isTodayLogged
              ? "bg-emerald-600 hover:bg-emerald-700 text-white"
              : "bg-primary hover:bg-primary/90 text-white"
          )}
        >
          {isTodayLogged ? "✏️ हिसाब देखें / बदलें" : "+ आज का हिसाब दर्ज करें 🚀"}
        </Button>
      </div>

      {/* 5. FEED BREAKDOWN & CAPITAL INVESTMENT (2-Column Grid) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        
        {/* कार्ड 1: दैनिक चारा व आहार खर्च विवरण */}
        <div className="bg-white dark:bg-slate-900 rounded-md p-4 sm:p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
            <div className="flex items-center gap-2">
              <span className="text-base">🌾</span>
              <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
                दैनिक चारा खर्च
              </h3>
            </div>
            <span className="text-xs font-black text-rose-600 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded font-mono">
              कुल: ₹{todayLog ? todayLog.totalFeedCost : 0}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-xs">
            <div className="bg-emerald-50/70 dark:bg-emerald-950/20 rounded p-2.5 border border-emerald-200/60 dark:border-emerald-800/40 space-y-0.5">
              <span className="font-bold text-emerald-900 dark:text-emerald-300 text-[11px] block">हरा चारा</span>
              <p className="text-sm font-black text-emerald-700 dark:text-emerald-400 font-mono">
                ₹{todayLog ? (todayLog.haraCharaMorning + todayLog.haraCharaEvening) : 0}
              </p>
            </div>

            <div className="bg-amber-50/70 dark:bg-amber-950/20 rounded p-2.5 border border-amber-200/60 dark:border-amber-800/40 space-y-0.5">
              <span className="font-bold text-amber-900 dark:text-amber-300 text-[11px] block">सूखा चारा</span>
              <p className="text-sm font-black text-amber-700 dark:text-amber-400 font-mono">
                ₹{todayLog ? (todayLog.sukhaCharaMorning + todayLog.sukhaCharaEvening) : 0}
              </p>
            </div>

            <div className="bg-purple-50/70 dark:bg-purple-950/20 rounded p-2.5 border border-purple-200/60 dark:border-purple-800/40 space-y-0.5">
              <span className="font-bold text-purple-900 dark:text-purple-300 text-[11px] block">दाना / खली</span>
              <p className="text-sm font-black text-purple-700 dark:text-purple-400 font-mono">
                ₹{todayLog ? (todayLog.danaMorning + todayLog.danaEvening) : 0}
              </p>
            </div>
          </div>

          <div className="bg-slate-50 dark:bg-slate-800/50 rounded px-2.5 py-1.5 text-xs flex items-center justify-between text-slate-600 dark:text-slate-400 font-semibold">
            <span>दवाई व अन्य खर्च:</span>
            <span className="font-black text-slate-800 dark:text-white font-mono">₹{todayLog ? todayLog.totalMiscCost : 0}</span>
          </div>
        </div>

        {/* कार्ड 2: 50-50 पार्टनरशिप संरचना (Capital & 50/50 Shares) */}
        <div className="bg-white dark:bg-slate-900 rounded-md p-4 sm:p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
            <div className="flex items-center gap-2">
              <span className="text-base">🤝</span>
              <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
                50/50 पार्टनरशिप
              </h3>
            </div>
            <span className="text-xs font-black text-primary bg-primary/10 px-2 py-0.5 rounded font-mono">
              पूंजी: ₹2,00,000
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="bg-primary/5 rounded p-3 border border-primary/20 space-y-1">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">आपका हिस्सा (50%)</span>
              <p className="text-lg font-black text-primary font-mono">₹1,00,000</p>
              <Badge className="bg-primary text-white text-[9px] font-extrabold border-0 rounded">
                50% शेयर
              </Badge>
            </div>

            <div className="bg-amber-500/5 rounded p-3 border border-amber-500/20 space-y-1">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">सौरभ सिंह (50%)</span>
              <p className="text-lg font-black text-amber-700 dark:text-amber-400 font-mono">₹1,00,000</p>
              <Badge className="bg-amber-500 text-white text-[9px] font-extrabold border-0 rounded">
                50% शेयर
              </Badge>
            </div>
          </div>
        </div>

      </div>

      {/* 6. DAILY MILK LEDGER TABLE (Clean, Zero Overflow) */}
      <div className="bg-white dark:bg-slate-900 rounded-md border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden p-4 sm:p-5 space-y-3">
        
        {/* Table Header & Search */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2.5 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-1.5">
              <span className="text-lg">📋</span> दैनिक बहीखाता
            </h2>
          </div>

          <div className="relative w-full sm:w-60">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="तारीख या दर्जकर्ता खोजें..."
              className="h-9 pl-9 text-xs rounded-md bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white font-medium"
            />
          </div>
        </div>

        {/* Scrollable Container with Clean Responsive Table */}
        <div className="overflow-x-auto -mx-4 sm:mx-0">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 dark:bg-slate-800/60 border-y border-slate-200/70 text-slate-600 dark:text-slate-300 font-black text-[11px] uppercase tracking-wider">
                <th className="px-3 py-2.5 whitespace-nowrap">तारीख</th>
                <th className="px-2.5 py-2.5 whitespace-nowrap">भैंस 1</th>
                <th className="px-2.5 py-2.5 whitespace-nowrap">भैंस 2</th>
                <th className="px-2.5 py-2.5 whitespace-nowrap">बछड़े</th>
                <th className="px-2.5 py-2.5 whitespace-nowrap">बिका दूध</th>
                <th className="px-2.5 py-2.5 whitespace-nowrap">कमाई</th>
                <th className="px-2.5 py-2.5 whitespace-nowrap">चारा खर्च</th>
                <th className="px-2.5 py-2.5 whitespace-nowrap">कुल खर्च</th>
                <th className="px-2.5 py-2.5 whitespace-nowrap">शुद्ध बचत</th>
                <th className="px-2.5 py-2.5 whitespace-nowrap">50/50 शेयर</th>
                <th className="px-2.5 py-2.5 whitespace-nowrap">दर्जकर्ता</th>
                <th className="px-3 py-2.5 whitespace-nowrap text-right">हटाएं</th>
              </tr>
            </thead>
            {filteredLogs.length > 0 && (
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                    
                    {/* तारीख */}
                    <td className="px-3 py-2.5 whitespace-nowrap font-black text-slate-900 dark:text-white text-xs">
                      {log.date}
                      {log.date === todayISO && (
                        <span className="ml-1.5 text-[9px] font-black bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded">
                          आज
                        </span>
                      )}
                    </td>

                    {/* भैंस 1 */}
                    <td className="px-2.5 py-2.5 whitespace-nowrap">
                      <span className="font-extrabold text-slate-900 dark:text-white">{log.b1Total}L</span>
                      <span className="text-[10px] text-slate-400 block font-medium">({log.b1Morning}+{log.b1Evening})</span>
                    </td>

                    {/* भैंस 2 */}
                    <td className="px-2.5 py-2.5 whitespace-nowrap">
                      <span className="font-extrabold text-slate-900 dark:text-white">{log.b2Total}L</span>
                      <span className="text-[10px] text-slate-400 block font-medium">({log.b2Morning}+{log.b2Evening})</span>
                    </td>

                    {/* बछड़े */}
                    <td className="px-2.5 py-2.5 whitespace-nowrap font-bold text-amber-600">
                      {log.calfMilk}L
                    </td>

                    {/* बिका दूध */}
                    <td className="px-2.5 py-2.5 whitespace-nowrap">
                      <span className="font-extrabold text-sky-800 bg-sky-50 dark:bg-sky-950/40 dark:text-sky-300 px-1.5 py-0.5 rounded border border-sky-200/50">
                        {log.soldMilk}L @ ₹{log.sellingRate}
                      </span>
                    </td>

                    {/* कुल कमाई */}
                    <td className="px-2.5 py-2.5 whitespace-nowrap font-black text-emerald-600 font-mono text-xs">
                      ₹{log.grossRevenue.toLocaleString()}
                    </td>

                    {/* चारा खर्च */}
                    <td className="px-2.5 py-2.5 whitespace-nowrap font-extrabold text-rose-600 font-mono text-xs">
                      ₹{log.totalFeedCost}
                    </td>

                    {/* कुल खर्च */}
                    <td className="px-2.5 py-2.5 whitespace-nowrap font-extrabold text-rose-700 font-mono text-xs">
                      ₹{log.totalDailyCost}
                    </td>

                    {/* शुद्ध बचत */}
                    <td className="px-2.5 py-2.5 whitespace-nowrap">
                      <Badge className="bg-emerald-500/15 text-emerald-700 border-0 font-black font-mono text-xs rounded">
                        +₹{log.netProfit.toLocaleString()}
                      </Badge>
                    </td>

                    {/* 50/50 बंटवारा */}
                    <td className="px-2.5 py-2.5 whitespace-nowrap">
                      <span className="font-black text-primary font-mono">₹{log.partner1Share}</span>
                      <span className="text-slate-300 text-[10px]"> / </span>
                      <span className="font-black text-amber-600 font-mono">₹{log.partner2Share}</span>
                    </td>

                    {/* दर्जकर्ता */}
                    <td className="px-2.5 py-2.5 whitespace-nowrap text-slate-500 text-xs font-medium">
                      {log.loggedBy}
                    </td>

                    {/* एक्शन */}
                    <td className="px-3 py-2.5 whitespace-nowrap text-right">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDeleteLog(log.id)}
                        className="h-7 w-7 p-0 rounded-md text-rose-500 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                        title="हटाएं"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </td>

                  </tr>
                ))}
              </tbody>
            )}
          </table>
        </div>

        {filteredLogs.length === 0 && (
          <div className="text-center py-12 px-4 bg-slate-50/50 dark:bg-slate-900/40 rounded-md border border-dashed border-slate-200 dark:border-slate-800 m-4">
            <div className="text-4xl mb-2.5">🥛</div>
            <p className="font-black text-slate-800 dark:text-white text-sm">
              कोई दूध या खर्च रिकॉर्ड उपलब्ध नहीं है (No Data Available)
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
              डेयरी पोर्टल लाइव है। वेंडर द्वारा रोज़ाना दूध उत्पादन व चारा खर्च दर्ज करने के बाद यहाँ पूरा बहीखाता व 50/50 लाभ दिखेगा।
            </p>
            <div className="mt-4">
              <Button
                onClick={() => setShowLogModal(true)}
                className="h-9 px-4 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs gap-1.5 shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>+ आज का पहला हिसाब दर्ज करें</span>
              </Button>
            </div>
          </div>
        )}

      </div>

      {/* 7. FULL-SCREEN DEDICATED DAILY MILK, FEED & P&L WORKSPACE (DESKTOP & MOBILE FULL VIEW) */}
      {showLogModal && (
        <div 
          role="dialog" 
          aria-modal="true" 
          aria-label="दैनिक दूध व चारा हिसाब"
          className="fixed inset-0 z-[100] w-screen h-screen bg-slate-50 dark:bg-slate-950 overflow-y-auto flex flex-col animate-in fade-in-0 duration-150"
        >
          {/* A. शीर्ष नेविगेशन बार (Sticky Top Navbar) */}
          <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/90 dark:border-slate-800 px-4 sm:px-6 py-3 flex items-center justify-between gap-4 shadow-xs">
            <div className="flex items-center gap-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowLogModal(false)}
                className="h-9 px-3 rounded-md border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-extrabold text-xs text-slate-700 dark:text-slate-200 cursor-pointer flex items-center gap-1.5 shadow-2xs"
              >
                <ArrowLeft className="w-4 h-4 text-emerald-600" />
                <span className="hidden sm:inline">वापस</span>
              </Button>
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-md bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center shadow-sm shrink-0">
                  <Milk className="w-4 h-4" />
                </div>
                <div>
                  <h1 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                    दैनिक दूध व चारा हिसाब 🚀
                  </h1>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Badge className="bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[11px] font-black px-2.5 py-1 rounded hidden sm:flex items-center gap-1.5">
                <Calendar className="w-3 h-3 text-emerald-600" />
                <span>{todayISO}</span>
              </Badge>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setShowLogModal(false)}
                className="h-8 w-8 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                title="बंद करें (ESC)"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </header>

          {/* B. मुख्य फ़ॉर्म सामग्री */}
          <form id="daily-dairy-log-form" onSubmit={handleSaveEntry} className="flex-1">
            <div className="max-w-6xl mx-auto w-full p-3 sm:p-5 lg:p-6 space-y-4 pb-36">
              
              {/* 1. कॉम्पैक्ट संदर्भ स्ट्रिप: तारीख, दर्जकर्ता, पशु (Text-Free & Crisp Rectangular) */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md p-3 flex flex-wrap items-center justify-between gap-2 shadow-xs">
                <div className="flex items-center gap-2 text-xs font-black text-slate-900 dark:text-white">
                  <span className="bg-emerald-600 text-white p-1 rounded">
                    <Calendar className="w-3.5 h-3.5" />
                  </span>
                  <span>{todayFormattedHindi}</span>
                  <span className="text-[10px] font-mono font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded">
                    {todayISO}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
                  <span className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded border border-slate-200 dark:border-slate-700">
                    <User className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{formData.loggedBy}</span>
                  </span>
                  <span className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded border border-slate-200 dark:border-slate-700">
                    <Layers className="w-3.5 h-3.5 text-primary" />
                    <span>2 भैंसें + 2 बछड़े</span>
                  </span>
                </div>
              </div>

              {/* 2. ग्रिड: 1. दूध उत्पादन & 2. चारा व खर्च */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
                
                {/* 1. दूध उत्पादन बॉक्स */}
                <div className="bg-white dark:bg-slate-900 rounded-md p-4 sm:p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
                    <div className="flex items-center gap-2">
                      <Droplets className="w-4 h-4 text-sky-600" />
                      <h2 className="font-black text-slate-900 dark:text-white text-sm">
                        दूध उत्पादन
                      </h2>
                    </div>
                    <Badge className="bg-sky-600 text-white border-0 text-xs font-black font-mono px-2.5 py-0.5 rounded">
                      कुल: {modalCalculations.totalYield.toFixed(1)} L
                    </Badge>
                  </div>

                  {/* भैंस 1 */}
                  <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-md border border-slate-200 dark:border-slate-700 space-y-2">
                    <div className="flex items-center justify-between text-xs font-extrabold text-slate-900 dark:text-white">
                      <span>🐄 भैंस 1</span>
                      <span className="text-emerald-700 dark:text-emerald-400 font-mono font-black text-xs bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 rounded">
                        {modalCalculations.b1Total.toFixed(1)} L
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      {/* B1 Morning */}
                      <div className="bg-white dark:bg-slate-900 p-2.5 rounded-md border border-slate-200 dark:border-slate-700 space-y-1">
                        <Label className="text-[10px] font-bold text-slate-500">सुबह (L)</Label>
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={() => adjustMilk('b1Morning', -0.5)}
                            className="h-8 w-8 rounded-md border-slate-200 text-slate-600 hover:bg-slate-100 shrink-0 cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </Button>
                          <Input
                            type="number"
                            step="0.1"
                            min="0"
                            onKeyDown={preventNegativeKey}
                            value={formData.b1Morning}
                            onChange={(e) => handleNumericInput('b1Morning', e.target.value)}
                            className="h-8 rounded-md bg-slate-50 dark:bg-slate-800 border-slate-200 text-xs font-black text-center"
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={() => adjustMilk('b1Morning', 0.5)}
                            className="h-8 w-8 rounded-md border-slate-200 text-slate-600 hover:bg-slate-100 shrink-0 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>

                      {/* B1 Evening */}
                      <div className="bg-white dark:bg-slate-900 p-2.5 rounded-md border border-slate-200 dark:border-slate-700 space-y-1">
                        <Label className="text-[10px] font-bold text-slate-500">शाम (L)</Label>
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={() => adjustMilk('b1Evening', -0.5)}
                            className="h-8 w-8 rounded-md border-slate-200 text-slate-600 hover:bg-slate-100 shrink-0 cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </Button>
                          <Input
                            type="number"
                            step="0.1"
                            min="0"
                            onKeyDown={preventNegativeKey}
                            value={formData.b1Evening}
                            onChange={(e) => handleNumericInput('b1Evening', e.target.value)}
                            className="h-8 rounded-md bg-slate-50 dark:bg-slate-800 border-slate-200 text-xs font-black text-center"
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={() => adjustMilk('b1Evening', 0.5)}
                            className="h-8 w-8 rounded-md border-slate-200 text-slate-600 hover:bg-slate-100 shrink-0 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* भैंस 2 */}
                  <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-md border border-slate-200 dark:border-slate-700 space-y-2">
                    <div className="flex items-center justify-between text-xs font-extrabold text-slate-900 dark:text-white">
                      <span>🐄 भैंस 2</span>
                      <span className="text-emerald-700 dark:text-emerald-400 font-mono font-black text-xs bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 rounded">
                        {modalCalculations.b2Total.toFixed(1)} L
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      {/* B2 Morning */}
                      <div className="bg-white dark:bg-slate-900 p-2.5 rounded-md border border-slate-200 dark:border-slate-700 space-y-1">
                        <Label className="text-[10px] font-bold text-slate-500">सुबह (L)</Label>
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={() => adjustMilk('b2Morning', -0.5)}
                            className="h-8 w-8 rounded-md border-slate-200 text-slate-600 hover:bg-slate-100 shrink-0 cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </Button>
                          <Input
                            type="number"
                            step="0.1"
                            min="0"
                            onKeyDown={preventNegativeKey}
                            value={formData.b2Morning}
                            onChange={(e) => handleNumericInput('b2Morning', e.target.value)}
                            className="h-8 rounded-md bg-slate-50 dark:bg-slate-800 border-slate-200 text-xs font-black text-center"
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={() => adjustMilk('b2Morning', 0.5)}
                            className="h-8 w-8 rounded-md border-slate-200 text-slate-600 hover:bg-slate-100 shrink-0 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>

                      {/* B2 Evening */}
                      <div className="bg-white dark:bg-slate-900 p-2.5 rounded-md border border-slate-200 dark:border-slate-700 space-y-1">
                        <Label className="text-[10px] font-bold text-slate-500">शाम (L)</Label>
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={() => adjustMilk('b2Evening', -0.5)}
                            className="h-8 w-8 rounded-md border-slate-200 text-slate-600 hover:bg-slate-100 shrink-0 cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </Button>
                          <Input
                            type="number"
                            step="0.1"
                            min="0"
                            onKeyDown={preventNegativeKey}
                            value={formData.b2Evening}
                            onChange={(e) => handleNumericInput('b2Evening', e.target.value)}
                            className="h-8 rounded-md bg-slate-50 dark:bg-slate-800 border-slate-200 text-xs font-black text-center"
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={() => adjustMilk('b2Evening', 0.5)}
                            className="h-8 w-8 rounded-md border-slate-200 text-slate-600 hover:bg-slate-100 shrink-0 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* बछड़े & बिक्री भाव */}
                  <div className="grid grid-cols-2 gap-2.5">
                    {/* बछड़े */}
                    <div className="bg-amber-50/70 dark:bg-amber-950/20 p-2.5 rounded-md border border-amber-200 dark:border-amber-800/50 space-y-1">
                      <Label className="text-[11px] font-black text-amber-950 dark:text-amber-200">
                        🍼 बछड़े (L)
                      </Label>
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() => adjustMilk('calfMilk', -0.5)}
                          className="h-8 w-8 rounded-md border-amber-300 text-amber-800 hover:bg-amber-100 shrink-0 cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </Button>
                        <Input
                          type="number"
                          step="0.1"
                          min="0"
                          onKeyDown={preventNegativeKey}
                          value={formData.calfMilk}
                          onChange={(e) => handleNumericInput('calfMilk', e.target.value)}
                          className="h-8 rounded-md bg-white dark:bg-slate-800 border-amber-200 text-xs font-black text-amber-800 dark:text-amber-300 text-center"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() => adjustMilk('calfMilk', 0.5)}
                          className="h-8 w-8 rounded-md border-amber-300 text-amber-800 hover:bg-amber-100 shrink-0 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>

                    {/* बिक्री भाव */}
                    <div className="bg-emerald-50/70 dark:bg-emerald-950/20 p-2.5 rounded-md border border-emerald-200 dark:border-emerald-800/50 space-y-1">
                      <div className="flex items-center justify-between">
                        <Label className="text-[11px] font-black text-emerald-950 dark:text-emerald-200">
                          💰 भाव (₹/L)
                        </Label>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setFormData(p => ({ ...p, sellingRate: 60 }))}
                            className={cn(
                              "text-[10px] font-bold px-1.5 py-0.5 rounded cursor-pointer",
                              formData.sellingRate === 60 ? "bg-emerald-600 text-white" : "bg-emerald-100 text-emerald-800"
                            )}
                          >
                            60
                          </button>
                          <button
                            type="button"
                            onClick={() => setFormData(p => ({ ...p, sellingRate: 65 }))}
                            className={cn(
                              "text-[10px] font-bold px-1.5 py-0.5 rounded cursor-pointer",
                              formData.sellingRate === 65 ? "bg-emerald-600 text-white" : "bg-emerald-100 text-emerald-800"
                            )}
                          >
                            65
                          </button>
                        </div>
                      </div>
                      <Input
                        type="number"
                        step="1"
                        min="0"
                        onKeyDown={preventNegativeKey}
                        value={formData.sellingRate}
                        onChange={(e) => handleNumericInput('sellingRate', e.target.value)}
                        className="h-8 rounded-md bg-white dark:bg-slate-800 border-emerald-200 text-xs font-black text-emerald-700 dark:text-emerald-300 text-center"
                      />
                    </div>
                  </div>

                  {/* दूध बिक्री सारांश पट्टी */}
                  <div className="bg-sky-50 dark:bg-sky-950/40 p-2.5 rounded-md border border-sky-200 dark:border-sky-800/50 flex items-center justify-between text-xs font-black">
                    <span className="text-sky-950 dark:text-sky-200">
                      बिक्री: <strong className="font-mono text-sky-600">{modalCalculations.soldMilk.toFixed(1)} L</strong>
                    </span>
                    <span className="font-mono text-emerald-700 dark:text-emerald-400">
                      कमाई: ₹{modalCalculations.grossRevenue}
                    </span>
                  </div>
                </div>

                {/* 2. चारा व खर्च बॉक्स */}
                <div className="bg-white dark:bg-slate-900 rounded-md p-4 sm:p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
                    <div className="flex items-center gap-2">
                      <Wheat className="w-4 h-4 text-amber-600" />
                      <h2 className="font-black text-slate-900 dark:text-white text-sm">
                        चारा व अन्य खर्च
                      </h2>
                    </div>
                    <Badge className="bg-rose-600 text-white border-0 text-xs font-black font-mono px-2.5 py-0.5 rounded">
                      कुल: ₹{modalCalculations.totalCost}
                    </Badge>
                  </div>

                  {/* 1. हरा चारा */}
                  <div className="bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-md border border-slate-200 dark:border-slate-700 space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-black text-emerald-800 dark:text-emerald-400">
                      <span>🌱 हरा चारा</span>
                      <span className="font-mono font-bold text-slate-600 dark:text-slate-300">
                        ₹{Number(formData.haraCharaMorning || 0) + Number(formData.haraCharaEvening || 0)}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="bg-white dark:bg-slate-900 p-2 rounded-md border border-slate-200 dark:border-slate-700">
                        <Label className="text-[10px] font-bold text-slate-500">सुबह (₹)</Label>
                        <Input
                          type="number"
                          min="0"
                          onKeyDown={preventNegativeKey}
                          value={formData.haraCharaMorning}
                          onChange={(e) => handleNumericInput('haraCharaMorning', e.target.value)}
                          className="h-8 rounded-md bg-slate-50 dark:bg-slate-800 border-slate-200 text-xs font-black mt-0.5"
                        />
                      </div>
                      <div className="bg-white dark:bg-slate-900 p-2 rounded-md border border-slate-200 dark:border-slate-700">
                        <Label className="text-[10px] font-bold text-slate-500">शाम (₹)</Label>
                        <Input
                          type="number"
                          min="0"
                          onKeyDown={preventNegativeKey}
                          value={formData.haraCharaEvening}
                          onChange={(e) => handleNumericInput('haraCharaEvening', e.target.value)}
                          className="h-8 rounded-md bg-slate-50 dark:bg-slate-800 border-slate-200 text-xs font-black mt-0.5"
                        />
                      </div>
                    </div>
                  </div>

                  {/* 2. सूखा चारा */}
                  <div className="bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-md border border-slate-200 dark:border-slate-700 space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-black text-amber-800 dark:text-amber-400">
                      <span>🌾 सूखा चारा</span>
                      <span className="font-mono font-bold text-slate-600 dark:text-slate-300">
                        ₹{Number(formData.sukhaCharaMorning || 0) + Number(formData.sukhaCharaEvening || 0)}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="bg-white dark:bg-slate-900 p-2 rounded-md border border-slate-200 dark:border-slate-700">
                        <Label className="text-[10px] font-bold text-slate-500">सुबह (₹)</Label>
                        <Input
                          type="number"
                          min="0"
                          onKeyDown={preventNegativeKey}
                          value={formData.sukhaCharaMorning}
                          onChange={(e) => handleNumericInput('sukhaCharaMorning', e.target.value)}
                          className="h-8 rounded-md bg-slate-50 dark:bg-slate-800 border-slate-200 text-xs font-black mt-0.5"
                        />
                      </div>
                      <div className="bg-white dark:bg-slate-900 p-2 rounded-md border border-slate-200 dark:border-slate-700">
                        <Label className="text-[10px] font-bold text-slate-500">शाम (₹)</Label>
                        <Input
                          type="number"
                          min="0"
                          onKeyDown={preventNegativeKey}
                          value={formData.sukhaCharaEvening}
                          onChange={(e) => handleNumericInput('sukhaCharaEvening', e.target.value)}
                          className="h-8 rounded-md bg-slate-50 dark:bg-slate-800 border-slate-200 text-xs font-black mt-0.5"
                        />
                      </div>
                    </div>
                  </div>

                  {/* 3. दाना / खली */}
                  <div className="bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-md border border-slate-200 dark:border-slate-700 space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-black text-purple-800 dark:text-purple-400">
                      <span>🥣 दाना / खली</span>
                      <span className="font-mono font-bold text-slate-600 dark:text-slate-300">
                        ₹{Number(formData.danaMorning || 0) + Number(formData.danaEvening || 0)}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="bg-white dark:bg-slate-900 p-2 rounded-md border border-slate-200 dark:border-slate-700">
                        <Label className="text-[10px] font-bold text-slate-500">सुबह (₹)</Label>
                        <Input
                          type="number"
                          min="0"
                          onKeyDown={preventNegativeKey}
                          value={formData.danaMorning}
                          onChange={(e) => handleNumericInput('danaMorning', e.target.value)}
                          className="h-8 rounded-md bg-slate-50 dark:bg-slate-800 border-slate-200 text-xs font-black mt-0.5"
                        />
                      </div>
                      <div className="bg-white dark:bg-slate-900 p-2 rounded-md border border-slate-200 dark:border-slate-700">
                        <Label className="text-[10px] font-bold text-slate-500">शाम (₹)</Label>
                        <Input
                          type="number"
                          min="0"
                          onKeyDown={preventNegativeKey}
                          value={formData.danaEvening}
                          onChange={(e) => handleNumericInput('danaEvening', e.target.value)}
                          className="h-8 rounded-md bg-slate-50 dark:bg-slate-800 border-slate-200 text-xs font-black mt-0.5"
                        />
                      </div>
                    </div>
                  </div>

                  {/* 4. दवाई व मिनरल */}
                  <div className="bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-md border border-slate-200 dark:border-slate-700 space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-black text-rose-800 dark:text-rose-400">
                      <span>💊 दवाई व मिनरल</span>
                      <span className="font-mono font-bold text-slate-600 dark:text-slate-300">
                        ₹{modalCalculations.miscCost}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div className="bg-white dark:bg-slate-900 p-1.5 rounded-md border border-slate-200 dark:border-slate-700">
                        <Label className="text-[10px] font-bold text-slate-500">दवाई (₹)</Label>
                        <Input
                          type="number"
                          min="0"
                          onKeyDown={preventNegativeKey}
                          value={formData.medicineCost}
                          onChange={(e) => handleNumericInput('medicineCost', e.target.value)}
                          className="h-7 rounded-md bg-slate-50 dark:bg-slate-800 border-slate-200 text-xs font-black mt-0.5"
                        />
                      </div>
                      <div className="bg-white dark:bg-slate-900 p-1.5 rounded-md border border-slate-200 dark:border-slate-700">
                        <Label className="text-[10px] font-bold text-slate-500">मिनरल (₹)</Label>
                        <Input
                          type="number"
                          min="0"
                          onKeyDown={preventNegativeKey}
                          value={formData.mineralMixtureCost}
                          onChange={(e) => handleNumericInput('mineralMixtureCost', e.target.value)}
                          className="h-7 rounded-md bg-slate-50 dark:bg-slate-800 border-slate-200 text-xs font-black mt-0.5"
                        />
                      </div>
                      <div className="bg-white dark:bg-slate-900 p-1.5 rounded-md border border-slate-200 dark:border-slate-700">
                        <Label className="text-[10px] font-bold text-slate-500">अन्य (₹)</Label>
                        <Input
                          type="number"
                          min="0"
                          onKeyDown={preventNegativeKey}
                          value={formData.otherMiscCost}
                          onChange={(e) => handleNumericInput('otherMiscCost', e.target.value)}
                          className="h-7 rounded-md bg-slate-50 dark:bg-slate-800 border-slate-200 text-xs font-black mt-0.5"
                        />
                      </div>
                    </div>
                  </div>
                </div>

              </div>

              {/* 3. लाइव शुद्ध लाभ व 50-50 बंटवारा (VISUAL EQUATION + 50/50 SPLIT - RECTANGLE CORNERS) */}
              <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-md border-2 border-emerald-300 dark:border-emerald-700 shadow-xs space-y-4">
                
                {/* Visual Equation Banner */}
                <div>
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-600" /> शुद्ध लाभ समीकरण
                    </span>
                    <Badge className="bg-emerald-600 text-white font-mono font-black text-[11px] px-2 py-0.5 rounded">
                      लाइव
                    </Badge>
                  </div>

                  {/* Math Equation Visual Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5 items-center text-center">
                    {/* Item 1: Gross Revenue */}
                    <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-md border border-emerald-200 dark:border-emerald-800">
                      <span className="text-[11px] font-bold text-slate-500 block">दूध बिक्री (+)</span>
                      <p className="text-lg font-black font-mono text-emerald-600 mt-0.5">
                        +₹{modalCalculations.grossRevenue}
                      </p>
                    </div>

                    {/* Operator - */}
                    <div className="hidden md:flex justify-center">
                      <div className="w-8 h-8 rounded-md bg-rose-100 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center font-black text-lg">
                        −
                      </div>
                    </div>

                    {/* Item 2: Total Cost */}
                    <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-md border border-rose-200 dark:border-rose-800">
                      <span className="text-[11px] font-bold text-slate-500 block">कुल खर्च (−)</span>
                      <p className="text-lg font-black font-mono text-rose-600 mt-0.5">
                        -₹{modalCalculations.totalCost}
                      </p>
                    </div>

                    {/* Operator = */}
                    <div className="hidden md:flex justify-center">
                      <div className="w-8 h-8 rounded-md bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 flex items-center justify-center font-black text-lg">
                        =
                      </div>
                    </div>

                    {/* Item 3: Net Profit */}
                    <div className="bg-gradient-to-tr from-emerald-600 to-teal-600 text-white p-3 rounded-md shadow-sm">
                      <span className="text-[11px] font-black uppercase text-emerald-100 block">शुद्ध लाभ (=)</span>
                      <p className="text-xl font-black font-mono mt-0.5">
                        +₹{modalCalculations.netProfit}
                      </p>
                    </div>
                  </div>
                </div>

                {/* 50/50 Split Cards */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                  <span className="text-[11px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider block mb-2">
                    💰 50-50 लाभ बंटवारा:
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-md border-2 border-primary/30 flex items-center justify-between">
                      <span className="text-xs font-black text-primary flex items-center gap-1.5">
                        <span>👤</span> आपका 50%
                      </span>
                      <span className="text-lg font-black font-mono text-primary bg-primary/10 px-3 py-1 rounded">
                        ₹{modalCalculations.partner1Share}
                      </span>
                    </div>

                    <div className="bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-md border-2 border-amber-400/30 flex items-center justify-between">
                      <span className="text-xs font-black text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                        <span>🤝</span> सौरभ 50%
                      </span>
                      <span className="text-lg font-black font-mono text-amber-700 dark:text-amber-400 bg-amber-500/10 px-3 py-1 rounded">
                        ₹{modalCalculations.partner2Share}
                      </span>
                    </div>
                  </div>
                </div>

              </div>

              {/* 4. टिप्पणी व त्वरित चिप्स */}
              <div className="bg-white dark:bg-slate-900 p-4 rounded-md border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-2.5">
                <Label className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                  <span>📝</span> टिप्पणी (Optional)
                </Label>

                <Input
                  value={formData.notes}
                  onChange={(e) => setFormData(p => ({ ...p, notes: e.target.value }))}
                  placeholder="उदा. कटड़ियों को पर्याप्त दूध दिया, स्वस्थ स्थिति..."
                  className="h-10 rounded-md bg-slate-50 dark:bg-slate-800 border-slate-200 text-xs font-medium"
                />

                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  {[
                    'कटड़ियों को दूध दिया',
                    'सभी पशु स्वस्थ हैं',
                    'ताजा हरा चारा दिया',
                    'मिनरल व नमक दिया'
                  ].map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setFormData(p => ({
                        ...p,
                        notes: p.notes ? `${p.notes}, ${preset}` : preset
                      }))}
                      className="text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
                    >
                      + {preset}
                    </button>
                  ))}
                </div>
              </div>

            </div>

            {/* C. फ़िक्स बॉटम स्टिकी बार */}
            <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200/90 dark:border-slate-800 px-4 sm:px-6 py-3 flex flex-col md:flex-row items-center justify-between gap-3 shadow-xl">
              {/* Live stats ticker */}
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300">
                <span className="bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 px-2.5 py-1 rounded border border-sky-200 dark:border-sky-800">
                  🥛 {modalCalculations.soldMilk.toFixed(1)}L (₹{modalCalculations.grossRevenue})
                </span>
                <span className="bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 px-2.5 py-1 rounded border border-rose-200 dark:border-rose-800">
                  🌾 ₹{modalCalculations.totalCost}
                </span>
                <span className="bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 px-2.5 py-1 rounded border border-emerald-200 dark:border-emerald-800 font-black">
                  💰 +₹{modalCalculations.netProfit} (50%: ₹{modalCalculations.partner1Share})
                </span>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2.5 w-full md:w-auto justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowLogModal(false)}
                  className="h-10 rounded-md text-xs font-bold px-4 border-slate-300 text-slate-700 hover:bg-slate-100 cursor-pointer flex-1 md:flex-none"
                >
                  रद्द करें
                </Button>
                <Button
                  type="submit"
                  disabled={isSaving}
                  className="h-10 rounded-md bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-black px-6 text-xs shadow-sm cursor-pointer flex-1 md:flex-none flex items-center justify-center gap-1.5 disabled:opacity-60"
                >
                  <Check className="w-4 h-4" />
                  <span>{isSaving ? 'सुरक्षित हो रहा है...' : 'सुरक्षित करें 🚀'}</span>
                </Button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* 8. LOGOUT CONFIRMATION DIALOG (Solid Opaque White Background - Rectangle Corners) */}
      {showLogoutConfirm && (
        <Dialog open={showLogoutConfirm} onOpenChange={setShowLogoutConfirm}>
          <DialogContent className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200/90 shadow-2xl p-6 sm:p-7 max-w-sm w-full mx-auto z-[100] text-center">
            <DialogHeader className="flex flex-col items-center gap-3">
              <div className="h-12 w-12 bg-rose-50 text-rose-600 rounded-md flex items-center justify-center shadow-inner">
                <LogOut className="h-6 w-6" />
              </div>
              <DialogTitle className="text-xl font-black text-slate-900 dark:text-white">
                लॉगआउट करें?
              </DialogTitle>
              <DialogDescription className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                क्या आप वाकई मिल्क वेंडर खाते से लॉगआउट करना चाहते हैं?
              </DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-3 mt-6">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowLogoutConfirm(false)}
                className="h-10 rounded-md border-slate-300 text-slate-700 hover:bg-slate-100 font-bold text-xs cursor-pointer"
              >
                रद्द करें
              </Button>
              <Button
                type="button"
                onClick={() => signOut({ callbackUrl: '/login' })}
                className="h-10 rounded-md bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs shadow-md shadow-rose-600/30 cursor-pointer"
              >
                लॉगआउट
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

    </div>
  )
}
