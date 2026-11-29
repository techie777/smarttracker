'use client'

import { useState, useEffect, useMemo } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { 
  Wallet, Plus, Trash2, Calendar, Download, RefreshCw,
  Search, ShoppingCart, Carrot, Zap, Flame, Milk, Package,
  TrendingDown, TrendingUp, IndianRupee, CheckCircle2, ChevronRight,
  Filter, Layers, ArrowUpRight, DollarSign, Clock, Check, ArrowLeft, X,
  CreditCard, Smartphone, Banknote, Building2
} from 'lucide-react'
import { cn } from '@/lib/utils'

export interface HomeExpenseItem {
  id: string
  month: string // e.g. "2026-11"
  date: string // e.g. "2026-11-29"
  grocery: number
  vegetables: number
  electricity: number
  gas: number
  milk: number
  misc: number
  total: number
  notes?: string
  paymentMode: 'UPI' | 'Cash' | 'Card' | 'NetBanking'
  loggedBy?: string
  createdAt?: string
}

// टिप्पणी के लिए त्वरित विकल्प (Quick Remark Presets)
const REMARK_PRESETS = [
  'महीने का मुख्य राशन व किराना',
  'साप्ताहिक ताजी सब्जियां व फल',
  'मासिक बिजली बिल भुगतान',
  'रसोई गैस सिलेंडर रिफिल',
  'डेयरी दूध का मासिक हिसाब',
  'फुटकर घरेलू मेंटेनेंस व जरूरी सामान'
]

export default function MonthlyHomeExpensesPage() {
  const [expenses, setExpenses] = useState<HomeExpenseItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [showFullPageOverlay, setShowFullPageOverlay] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  // आज की तारीख व महीना
  const todayISO = useMemo(() => new Date().toISOString().split('T')[0], [])
  const currentMonthISO = useMemo(() => new Date().toISOString().substring(0, 7), []) // "2026-11"
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonthISO)

  // नया खर्च फ़ॉर्म डेटा
  const [formData, setFormData] = useState({
    id: '',
    date: todayISO,
    grocery: 0,
    vegetables: 0,
    electricity: 0,
    gas: 0,
    milk: 0,
    misc: 0,
    paymentMode: 'UPI' as 'UPI' | 'Cash' | 'Card' | 'NetBanking',
    notes: ''
  })

  // Body Scroll Lock for Full Page UI
  useEffect(() => {
    if (showFullPageOverlay) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [showFullPageOverlay])

  // ESC key listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && showFullPageOverlay) {
        setShowFullPageOverlay(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [showFullPageOverlay])

  // MongoDB Atlas से डेटा लोड करें
  const fetchExpenses = async () => {
    try {
      setIsLoading(true)
      const res = await fetch('/api/family/expenses')
      const data = await res.json()
      if (data.success && Array.isArray(data.logs)) {
        setExpenses(data.logs)
      }
    } catch (e) {
      console.error('Error fetching home expenses:', e)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchExpenses()
  }, [])

  // उपलब्ध महीनों की सूची
  const availableMonths = useMemo(() => {
    const monthsSet = new Set<string>()
    monthsSet.add(currentMonthISO)
    expenses.forEach(e => {
      if (e.month) monthsSet.add(e.month)
    })
    return Array.from(monthsSet).sort().reverse()
  }, [expenses, currentMonthISO])

  // चुने हुए महीने के अनुसार फ़िल्टर
  const monthExpenses = useMemo(() => {
    return expenses.filter(e => {
      const matchMonth = selectedMonth === 'all' || e.month === selectedMonth
      const matchSearch = searchQuery === '' || 
        e.date.includes(searchQuery) ||
        (e.notes && e.notes.toLowerCase().includes(searchQuery.toLowerCase())) ||
        e.paymentMode.toLowerCase().includes(searchQuery.toLowerCase())
      return matchMonth && matchSearch
    })
  }, [expenses, selectedMonth, searchQuery])

  // कुल आंकड़े व सारांश
  const monthStats = useMemo(() => {
    let totalGrocery = 0
    let totalVegetables = 0
    let totalElectricity = 0
    let totalGas = 0
    let totalMilk = 0
    let totalMisc = 0
    let grandTotal = 0

    monthExpenses.forEach(e => {
      totalGrocery += Number(e.grocery || 0)
      totalVegetables += Number(e.vegetables || 0)
      totalElectricity += Number(e.electricity || 0)
      totalGas += Number(e.gas || 0)
      totalMilk += Number(e.milk || 0)
      totalMisc += Number(e.misc || 0)
      grandTotal += Number(e.total || 0)
    })

    const foodTotal = totalGrocery + totalVegetables
    const utilitiesTotal = totalElectricity + totalGas + totalMilk

    return {
      totalGrocery,
      totalVegetables,
      totalElectricity,
      totalGas,
      totalMilk,
      totalMisc,
      grandTotal,
      foodTotal,
      utilitiesTotal,
      count: monthExpenses.length
    }
  }, [monthExpenses])

  // मोडल / फुल पेज में लाइव कुल हिसाब
  const modalCalculations = useMemo(() => {
    const g = Math.max(0, Number(formData.grocery || 0))
    const v = Math.max(0, Number(formData.vegetables || 0))
    const el = Math.max(0, Number(formData.electricity || 0))
    const gs = Math.max(0, Number(formData.gas || 0))
    const m = Math.max(0, Number(formData.milk || 0))
    const mi = Math.max(0, Number(formData.misc || 0))
    const sum = g + v + el + gs + m + mi
    return { g, v, el, gs, m, mi, sum }
  }, [formData])

  // गैर-ऋणात्मक नंबर इनपुट हैंडलर (Strictly clamp at 0)
  const handleNumericInput = (field: keyof typeof formData, val: string) => {
    if (val === '') {
      setFormData(p => ({ ...p, [field]: 0 }))
      return
    }
    const num = parseFloat(val)
    if (isNaN(num)) return
    setFormData(p => ({ ...p, [field]: Math.max(0, num) }))
  }

  // क्विक स्टेप एड्जस्टर (+100, +500, +1000 आदि)
  const adjustExpense = (field: 'grocery' | 'vegetables' | 'electricity' | 'gas' | 'milk' | 'misc', delta: number) => {
    setFormData(p => {
      const current = Number(p[field] || 0)
      const next = Math.max(0, Math.round(current + delta))
      return { ...p, [field]: next }
    })
  }

  const preventNegativeKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === '-' || e.key === 'Subtract') {
      e.preventDefault()
    }
  }

  // फुल पेज वर्कस्पेस ओपन करें
  const openNewEntryFullPage = () => {
    setFormData({
      id: '',
      date: todayISO,
      grocery: 0,
      vegetables: 0,
      electricity: 0,
      gas: 0,
      milk: 0,
      misc: 0,
      paymentMode: 'UPI',
      notes: ''
    })
    setShowFullPageOverlay(true)
  }

  // एंट्री सेव करें (MongoDB Atlas में सीधा सुरक्षित करें)
  const handleSaveExpense = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setIsSaving(true)
      const payload = {
        id: formData.id || `exp-${Date.now()}`,
        month: formData.date.substring(0, 7),
        date: formData.date,
        grocery: modalCalculations.g,
        vegetables: modalCalculations.v,
        electricity: modalCalculations.el,
        gas: modalCalculations.gs,
        milk: modalCalculations.m,
        misc: modalCalculations.mi,
        total: modalCalculations.sum,
        notes: formData.notes.trim(),
        paymentMode: formData.paymentMode,
        loggedBy: 'मास्टर एडमिन'
      }

      const res = await fetch('/api/family/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      const data = await res.json()
      if (data.success) {
        await fetchExpenses()
        setShowFullPageOverlay(false)
      } else {
        alert(data.error || 'Failed to save expense')
      }
    } catch (err) {
      console.error('Error saving home expense:', err)
      alert('खर्च सेव करने में त्रुटि हुई')
    } finally {
      setIsSaving(false)
    }
  }

  // एंट्री डिलीट करें
  const handleDeleteExpense = async (id: string, date: string) => {
    if (!confirm(`क्या आप ${date} की इस खर्च एंट्री को हटाना चाहते हैं?`)) return

    try {
      setExpenses(prev => prev.filter(e => e.id !== id))
      await fetch(`/api/family/expenses?id=${encodeURIComponent(id)}`, {
        method: 'DELETE'
      })
    } catch (err) {
      console.error('Error deleting expense:', err)
    }
  }

  // CSV एक्सेल डाउनलोड
  const handleExportCSV = () => {
    const headers = [
      'तारीख', 'महीना', 'राशन (Grocery ₹)', 'सब्जी (Vegetables ₹)', 
      'बिजली (Electricity ₹)', 'गैस (Gas ₹)', 'दूध (Milk ₹)', 
      'अन्य फुटकर (Misc ₹)', 'कुल खर्च (Total ₹)', 'भुगतान माध्यम', 'टिप्पणी'
    ]
    const rows = monthExpenses.map(e => [
      e.date,
      e.month,
      e.grocery,
      e.vegetables,
      e.electricity,
      e.gas,
      e.milk,
      e.misc,
      e.total,
      e.paymentMode,
      `"${e.notes || ''}"`
    ])
    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n')
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `Home_Expenses_${selectedMonth}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16 font-sans">
      
      {/* 1. TOP EXECUTIVE HEADER BANNER */}
      <div className="bg-white dark:bg-slate-900 rounded-md p-4 sm:p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-md bg-gradient-to-tr from-emerald-600 to-teal-600 text-white flex items-center justify-center shadow-xs shrink-0">
              <Wallet className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                  मासिक घरेलू खर्च प्रबंधन
                </h1>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 px-2 py-0.5 rounded border border-teal-200 dark:border-teal-800">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  MongoDB Atlas लाइव
                </span>
              </div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
                राशन, सब्जी, बिजली, गैस सिलेंडर, दूध व अन्य सभी घरेलू खर्चों का संपूर्ण डिजिटल हिसाब
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 shrink-0">
            <Button
              onClick={openNewEntryFullPage}
              className="h-10 rounded-md bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-black px-4 text-xs shadow-xs gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> नया खर्च दर्ज करें
            </Button>
            <Button
              variant="outline"
              onClick={handleExportCSV}
              className="h-10 rounded-md text-xs font-bold gap-1.5 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> एक्सेल
            </Button>
            <Button
              variant="outline"
              onClick={fetchExpenses}
              className="h-10 w-10 p-0 rounded-md border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              title="Refresh"
            >
              <RefreshCw className={cn("w-3.5 h-3.5", isLoading && "animate-spin")} />
            </Button>
          </div>

        </div>
      </div>

      {/* 2. MONTH SELECTOR & SUMMARY KPI CARDS */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white dark:bg-slate-900 p-3 rounded-md border border-slate-200/90 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Calendar className="w-4 h-4 text-slate-500" />
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300">माह चुनें:</span>
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="h-9 px-3 rounded-md bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
          >
            <option value="all">सभी महीने (All Time)</option>
            {availableMonths.map(m => (
              <option key={m} value={m}>{m} (मासिक हिसाब)</option>
            ))}
          </select>
        </div>

        <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          कुल प्रविष्टियां: <strong className="text-slate-900 dark:text-white font-mono">{monthStats.count}</strong>
        </div>
      </div>

      {/* Top 4 Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Card 1: कुल मासिक खर्च */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-md p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
              <span>💰</span> कुल खर्च ({selectedMonth})
            </span>
            <span className="text-[10px] font-extrabold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded">
              कुल योग
            </span>
          </div>
          <p className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 font-mono tracking-tight mt-2.5">
            ₹{monthStats.grandTotal.toLocaleString()}
          </p>
          <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-1">
            घरेलू जरूरतों पर कुल भुगतान
          </p>
        </div>

        {/* Card 2: राशन व सब्जी */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-md p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-blue-800 dark:text-blue-300 flex items-center gap-1.5">
              <span>🛒</span> राशन व सब्जी
            </span>
            <span className="text-[10px] font-extrabold bg-blue-500/15 text-blue-700 dark:text-blue-300 px-2 py-0.5 rounded">
              भोजन
            </span>
          </div>
          <p className="text-2xl sm:text-3xl font-black text-blue-600 dark:text-blue-400 font-mono tracking-tight mt-2.5">
            ₹{monthStats.foodTotal.toLocaleString()}
          </p>
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-1">
            <span>किराना: ₹{monthStats.totalGrocery.toLocaleString()}</span>
            <span>सब्जी: ₹{monthStats.totalVegetables.toLocaleString()}</span>
          </div>
        </div>

        {/* Card 3: यूटिलिटी (बिजली, गैस, दूध) */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-md p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
              <span>⚡</span> बिजली, गैस व दूध
            </span>
            <span className="text-[10px] font-extrabold bg-amber-500/15 text-amber-700 dark:text-amber-300 px-2 py-0.5 rounded">
              बिल्स
            </span>
          </div>
          <p className="text-2xl sm:text-3xl font-black text-amber-600 dark:text-amber-400 font-mono tracking-tight mt-2.5">
            ₹{monthStats.utilitiesTotal.toLocaleString()}
          </p>
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-1">
            <span>बिजली: ₹{monthStats.totalElectricity}</span>
            <span>गैस: ₹{monthStats.totalGas}</span>
            <span>दूध: ₹{monthStats.totalMilk}</span>
          </div>
        </div>

        {/* Card 4: अन्य फुटकर खर्च */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-md p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-purple-800 dark:text-purple-300 flex items-center gap-1.5">
              <span>📦</span> अन्य फुटकर खर्च
            </span>
            <span className="text-[10px] font-extrabold bg-purple-500/15 text-purple-700 dark:text-purple-300 px-2 py-0.5 rounded">
              फुटकर
            </span>
          </div>
          <p className="text-2xl sm:text-3xl font-black text-purple-600 dark:text-purple-400 font-mono tracking-tight mt-2.5">
            ₹{monthStats.totalMisc.toLocaleString()}
          </p>
          <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-1">
            विविध आकस्मिक व मेंटेनेंस खर्च
          </p>
        </div>

      </div>

      {/* 3. EXPENSE BREAKDOWN STRIP (6 Categories Bar) */}
      <div className="bg-white dark:bg-slate-900 rounded-md p-4 sm:p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-3">
        <h3 className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white flex items-center justify-between">
          <span>खर्च वर्गीकरण अनुपात (Category Distribution)</span>
          <span className="text-[10px] text-slate-400 font-bold">माह: {selectedMonth}</span>
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          
          <div className="bg-slate-50 dark:bg-slate-850 p-2.5 rounded border border-slate-200/80 dark:border-slate-800">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
              <ShoppingCart className="w-3.5 h-3.5 text-blue-600" />
              <span>किराना (Grocery)</span>
            </div>
            <p className="text-base font-black text-slate-900 dark:text-white font-mono mt-1">
              ₹{monthStats.totalGrocery.toLocaleString()}
            </p>
          </div>

          <div className="bg-slate-50 dark:bg-slate-850 p-2.5 rounded border border-slate-200/80 dark:border-slate-800">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
              <Carrot className="w-3.5 h-3.5 text-emerald-600" />
              <span>सब्जी (Vegetable)</span>
            </div>
            <p className="text-base font-black text-slate-900 dark:text-white font-mono mt-1">
              ₹{monthStats.totalVegetables.toLocaleString()}
            </p>
          </div>

          <div className="bg-slate-50 dark:bg-slate-850 p-2.5 rounded border border-slate-200/80 dark:border-slate-800">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
              <Zap className="w-3.5 h-3.5 text-amber-500" />
              <span>बिजली (Electricity)</span>
            </div>
            <p className="text-base font-black text-slate-900 dark:text-white font-mono mt-1">
              ₹{monthStats.totalElectricity.toLocaleString()}
            </p>
          </div>

          <div className="bg-slate-50 dark:bg-slate-850 p-2.5 rounded border border-slate-200/80 dark:border-slate-800">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
              <Flame className="w-3.5 h-3.5 text-rose-500" />
              <span>गैस (LPG Gas)</span>
            </div>
            <p className="text-base font-black text-slate-900 dark:text-white font-mono mt-1">
              ₹{monthStats.totalGas.toLocaleString()}
            </p>
          </div>

          <div className="bg-slate-50 dark:bg-slate-850 p-2.5 rounded border border-slate-200/80 dark:border-slate-800">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
              <Milk className="w-3.5 h-3.5 text-cyan-600" />
              <span>दूध (Milk)</span>
            </div>
            <p className="text-base font-black text-slate-900 dark:text-white font-mono mt-1">
              ₹{monthStats.totalMilk.toLocaleString()}
            </p>
          </div>

          <div className="bg-slate-50 dark:bg-slate-850 p-2.5 rounded border border-slate-200/80 dark:border-slate-800">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
              <Package className="w-3.5 h-3.5 text-purple-600" />
              <span>अन्य (Other Misc)</span>
            </div>
            <p className="text-base font-black text-slate-900 dark:text-white font-mono mt-1">
              ₹{monthStats.totalMisc.toLocaleString()}
            </p>
          </div>

        </div>
      </div>

      {/* 4. EXPENSE ENTRIES TABLE */}
      <div className="bg-white dark:bg-slate-900 rounded-md border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
        
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-black text-slate-900 dark:text-white">
              दैनिक खर्च विवरण सूची (Expense Log Entries)
            </h3>
            <span className="text-xs text-slate-400 font-bold">({monthExpenses.length} रिकॉर्ड)</span>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="तारीख या टिप्पणी खोजें..."
              className="pl-9 h-8 rounded-md bg-slate-50 dark:bg-slate-850 text-xs font-semibold"
            />
          </div>
        </div>

        {monthExpenses.length === 0 ? (
          <div className="p-12 text-center">
            <ShoppingCart className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300">
              इस महीने की कोई खर्च प्रविष्टि नहीं है
            </h4>
            <p className="text-xs text-slate-400 mt-1 mb-4">
              'नया खर्च दर्ज करें' बटन दबाकर आज का राशन या बिल दर्ज करें।
            </p>
            <Button onClick={openNewEntryFullPage} className="rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs">
              <Plus className="w-4 h-4 mr-1" /> पहला खर्च दर्ज करें
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-850 text-slate-600 dark:text-slate-400 font-bold border-b border-slate-200/80 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">तारीख</th>
                  <th className="py-3 px-3">राशन (₹)</th>
                  <th className="py-3 px-3">सब्जी (₹)</th>
                  <th className="py-3 px-3">बिजली (₹)</th>
                  <th className="py-3 px-3">गैस (₹)</th>
                  <th className="py-3 px-3">दूध (₹)</th>
                  <th className="py-3 px-3">फुटकर (₹)</th>
                  <th className="py-3 px-4 text-emerald-600 dark:text-emerald-400 font-black">कुल खर्च</th>
                  <th className="py-3 px-3">माध्यम</th>
                  <th className="py-3 px-4">टिप्पणी</th>
                  <th className="py-3 px-4 text-right">एक्शन</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                {monthExpenses.map(item => (
                  <tr key={item.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-white font-mono whitespace-nowrap">
                      {item.date}
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-700 dark:text-slate-300">
                      ₹{item.grocery.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-700 dark:text-slate-300">
                      ₹{item.vegetables.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-700 dark:text-slate-300">
                      ₹{item.electricity.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-700 dark:text-slate-300">
                      ₹{item.gas.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-700 dark:text-slate-300">
                      ₹{item.milk.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-700 dark:text-slate-300">
                      ₹{item.misc.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 font-black font-mono text-emerald-600 dark:text-emerald-400 text-sm whitespace-nowrap">
                      ₹{item.total.toLocaleString()}
                    </td>
                    <td className="py-3 px-3">
                      <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                        {item.paymentMode}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-500 dark:text-slate-400 max-w-xs truncate">
                      {item.notes || '—'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteExpense(item.id, item.date)}
                        className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </div>

      {/* 5. FULL-SCREEN DEDICATED HOME EXPENSES WORKSPACE (DESKTOP & MOBILE FULL VIEW) */}
      {showFullPageOverlay && (
        <div 
          role="dialog" 
          aria-modal="true" 
          aria-label="मासिक घरेलू खर्च प्रविष्टि"
          className="fixed inset-0 z-[100] w-screen h-screen bg-slate-50 dark:bg-slate-950 overflow-y-auto flex flex-col animate-in fade-in-0 duration-150"
        >
          {/* A. शीर्ष नेविगेशन बार (Sticky Top Navbar) */}
          <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/90 dark:border-slate-800 px-4 sm:px-6 py-3 flex items-center justify-between gap-4 shadow-xs">
            <div className="flex items-center gap-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowFullPageOverlay(false)}
                className="h-9 px-3 rounded-md border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-extrabold text-xs text-slate-700 dark:text-slate-200 cursor-pointer flex items-center gap-1.5 shadow-2xs"
              >
                <ArrowLeft className="w-4 h-4 text-emerald-600" />
                <span className="hidden sm:inline">वापस</span>
              </Button>
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-md bg-gradient-to-tr from-emerald-600 to-teal-600 text-white flex items-center justify-center shadow-sm shrink-0">
                  <Wallet className="w-5 h-5" />
                </div>
                <div>
                  <h1 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                    <span>घरेलू खर्च प्रविष्टि (Home Expense Entry)</span>
                    <span className="text-xs font-bold text-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                      {formData.date}
                    </span>
                  </h1>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setShowFullPageOverlay(false)}
                className="h-8 w-8 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                title="बंद करें (ESC)"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </header>

          {/* B. मुख्य फ़ॉर्म सामग्री (Full Screen Content) */}
          <form id="home-expense-form" onSubmit={handleSaveExpense} className="flex-1">
            <div className="max-w-5xl mx-auto w-full p-4 sm:p-6 lg:p-8 space-y-6 pb-36">
              
              {/* 1. संदर्भ स्ट्रिप (तारीख व भुगतान माध्यम) */}
              <div className="bg-white dark:bg-slate-900 rounded-md p-4 sm:p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-3">
                <Label className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
                  <span>1.</span>
                  <span>तारीख व भुगतान माध्यम (Date & Payment Mode)</span>
                </Label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">तारीख (Date) *</Label>
                    <Input
                      type="date"
                      required
                      value={formData.date}
                      onChange={(e) => setFormData(p => ({ ...p, date: e.target.value }))}
                      className="h-11 rounded-md text-sm font-semibold font-mono"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">भुगतान माध्यम (Payment Method)</Label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {[
                        { id: 'UPI', label: 'UPI / GPay', icon: Smartphone },
                        { id: 'Cash', label: 'नकद (Cash)', icon: Banknote },
                        { id: 'Card', label: 'कार्ड (Card)', icon: CreditCard },
                        { id: 'NetBanking', label: 'नेटबैंकिंग', icon: Building2 }
                      ].map(mode => {
                        const isSelected = formData.paymentMode === mode.id
                        const Icon = mode.icon
                        return (
                          <button
                            type="button"
                            key={mode.id}
                            onClick={() => setFormData(p => ({ ...p, paymentMode: mode.id as any }))}
                            className={cn(
                              "flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-md border text-xs font-bold transition-all cursor-pointer",
                              isSelected
                                ? "bg-emerald-600 text-white border-emerald-600 shadow-xs ring-1 ring-emerald-500"
                                : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100"
                            )}
                          >
                            <Icon className="w-3.5 h-3.5" />
                            <span>{mode.label}</span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. 6 प्रमुख घरेलू खर्च कार्ड (Grand 6-Categories Grid) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
                    <span>2.</span>
                    <span>खर्च विवरण दर्ज करें (6 प्रमुख घरेलू मदे)</span>
                  </Label>
                  <span className="text-xs font-black font-mono text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 rounded border border-emerald-200 dark:border-emerald-800">
                    लाइव कुल: ₹{modalCalculations.sum.toLocaleString()}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  
                  {/* Category 1: Monthly Grocery */}
                  <div className="bg-white dark:bg-slate-900 rounded-md p-4 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center">
                          <ShoppingCart className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="text-xs font-black text-slate-900 dark:text-white">
                            महीने का राशन (Grocery)
                          </h4>
                          <span className="text-[10px] text-slate-400 font-semibold">किराना, आटा, दाल, तेल आदि</span>
                        </div>
                      </div>
                      <span className="text-xs font-black font-mono text-blue-600">
                        ₹{formData.grocery || 0}
                      </span>
                    </div>

                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-black text-slate-400 font-mono">₹</span>
                      <Input
                        type="number"
                        min="0"
                        step="any"
                        value={formData.grocery || ''}
                        onKeyDown={preventNegativeKey}
                        onChange={(e) => handleNumericInput('grocery', e.target.value)}
                        placeholder="0"
                        className="h-11 pl-7 rounded-md font-mono font-black text-base text-slate-900 dark:text-white"
                      />
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      {[500, 1000, 2000, 5000].map(val => (
                        <button
                          type="button"
                          key={val}
                          onClick={() => adjustExpense('grocery', val)}
                          className="text-[11px] font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                        >
                          +{val}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Category 2: Vegetables */}
                  <div className="bg-white dark:bg-slate-900 rounded-md p-4 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center">
                          <Carrot className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="text-xs font-black text-slate-900 dark:text-white">
                            सब्जियां व फल (Vegetable)
                          </h4>
                          <span className="text-[10px] text-slate-400 font-semibold">मंडी, ताजी सब्जी व फल</span>
                        </div>
                      </div>
                      <span className="text-xs font-black font-mono text-emerald-600">
                        ₹{formData.vegetables || 0}
                      </span>
                    </div>

                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-black text-slate-400 font-mono">₹</span>
                      <Input
                        type="number"
                        min="0"
                        step="any"
                        value={formData.vegetables || ''}
                        onKeyDown={preventNegativeKey}
                        onChange={(e) => handleNumericInput('vegetables', e.target.value)}
                        placeholder="0"
                        className="h-11 pl-7 rounded-md font-mono font-black text-base text-slate-900 dark:text-white"
                      />
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      {[100, 200, 500, 1000].map(val => (
                        <button
                          type="button"
                          key={val}
                          onClick={() => adjustExpense('vegetables', val)}
                          className="text-[11px] font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                        >
                          +{val}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Category 3: Electricity */}
                  <div className="bg-white dark:bg-slate-900 rounded-md p-4 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center">
                          <Zap className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="text-xs font-black text-slate-900 dark:text-white">
                            बिजली का बिल (Electricity)
                          </h4>
                          <span className="text-[10px] text-slate-400 font-semibold">घर का मासिक विद्युत बिल</span>
                        </div>
                      </div>
                      <span className="text-xs font-black font-mono text-amber-600">
                        ₹{formData.electricity || 0}
                      </span>
                    </div>

                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-black text-slate-400 font-mono">₹</span>
                      <Input
                        type="number"
                        min="0"
                        step="any"
                        value={formData.electricity || ''}
                        onKeyDown={preventNegativeKey}
                        onChange={(e) => handleNumericInput('electricity', e.target.value)}
                        placeholder="0"
                        className="h-11 pl-7 rounded-md font-mono font-black text-base text-slate-900 dark:text-white"
                      />
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      {[500, 1000, 1500, 2000].map(val => (
                        <button
                          type="button"
                          key={val}
                          onClick={() => adjustExpense('electricity', val)}
                          className="text-[11px] font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                        >
                          +{val}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Category 4: Gas */}
                  <div className="bg-white dark:bg-slate-900 rounded-md p-4 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded bg-rose-50 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center">
                          <Flame className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="text-xs font-black text-slate-900 dark:text-white">
                            रसोई गैस (LPG Gas)
                          </h4>
                          <span className="text-[10px] text-slate-400 font-semibold">सिलेंडर बुकिंग / पाइप्ड गैस</span>
                        </div>
                      </div>
                      <span className="text-xs font-black font-mono text-rose-600">
                        ₹{formData.gas || 0}
                      </span>
                    </div>

                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-black text-slate-400 font-mono">₹</span>
                      <Input
                        type="number"
                        min="0"
                        step="any"
                        value={formData.gas || ''}
                        onKeyDown={preventNegativeKey}
                        onChange={(e) => handleNumericInput('gas', e.target.value)}
                        placeholder="0"
                        className="h-11 pl-7 rounded-md font-mono font-black text-base text-slate-900 dark:text-white"
                      />
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      {[950, 1050, 1150].map(val => (
                        <button
                          type="button"
                          key={val}
                          onClick={() => setFormData(p => ({ ...p, gas: val }))}
                          className="text-[11px] font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                        >
                          ₹{val}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => adjustExpense('gas', 100)}
                        className="text-[11px] font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 px-2 py-1 rounded border border-slate-200 cursor-pointer"
                      >
                        +100
                      </button>
                    </div>
                  </div>

                  {/* Category 5: Milk */}
                  <div className="bg-white dark:bg-slate-900 rounded-md p-4 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded bg-cyan-50 dark:bg-cyan-950/60 text-cyan-600 flex items-center justify-center">
                          <Milk className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="text-xs font-black text-slate-900 dark:text-white">
                            दूध का खर्च (Milk)
                          </h4>
                          <span className="text-[10px] text-slate-400 font-semibold">दैनिक घरेलू दूध व दही</span>
                        </div>
                      </div>
                      <span className="text-xs font-black font-mono text-cyan-600">
                        ₹{formData.milk || 0}
                      </span>
                    </div>

                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-black text-slate-400 font-mono">₹</span>
                      <Input
                        type="number"
                        min="0"
                        step="any"
                        value={formData.milk || ''}
                        onKeyDown={preventNegativeKey}
                        onChange={(e) => handleNumericInput('milk', e.target.value)}
                        placeholder="0"
                        className="h-11 pl-7 rounded-md font-mono font-black text-base text-slate-900 dark:text-white"
                      />
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      {[500, 1000, 1500, 2400].map(val => (
                        <button
                          type="button"
                          key={val}
                          onClick={() => adjustExpense('milk', val)}
                          className="text-[11px] font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                        >
                          +{val}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Category 6: Other Misc */}
                  <div className="bg-white dark:bg-slate-900 rounded-md p-4 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded bg-purple-50 dark:bg-purple-950/60 text-purple-600 flex items-center justify-center">
                          <Package className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="text-xs font-black text-slate-900 dark:text-white">
                            अन्य फुटकर खर्च (Misc)
                          </h4>
                          <span className="text-[10px] text-slate-400 font-semibold">दवा, सफाई, मरम्मत व विविध</span>
                        </div>
                      </div>
                      <span className="text-xs font-black font-mono text-purple-600">
                        ₹{formData.misc || 0}
                      </span>
                    </div>

                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-black text-slate-400 font-mono">₹</span>
                      <Input
                        type="number"
                        min="0"
                        step="any"
                        value={formData.misc || ''}
                        onKeyDown={preventNegativeKey}
                        onChange={(e) => handleNumericInput('misc', e.target.value)}
                        placeholder="0"
                        className="h-11 pl-7 rounded-md font-mono font-black text-base text-slate-900 dark:text-white"
                      />
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      {[100, 250, 500, 1000].map(val => (
                        <button
                          type="button"
                          key={val}
                          onClick={() => adjustExpense('misc', val)}
                          className="text-[11px] font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                        >
                          +{val}
                        </button>
                      ))}
                    </div>
                  </div>

                </div>
              </div>

              {/* 3. टिप्पणी व त्वरित चिप्स (Remarks & Quick Presets) */}
              <div className="bg-white dark:bg-slate-900 rounded-md p-4 sm:p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-3">
                <Label className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
                  <span>3.</span>
                  <span>विवरण / टिप्पणी (Remarks & Notes)</span>
                </Label>

                <div className="flex flex-wrap gap-2">
                  {REMARK_PRESETS.map((preset, idx) => (
                    <button
                      type="button"
                      key={idx}
                      onClick={() => setFormData(p => ({
                        ...p,
                        notes: p.notes ? `${p.notes}, ${preset}` : preset
                      }))}
                      className="text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                    >
                      + {preset}
                    </button>
                  ))}
                </div>

                <Input
                  value={formData.notes}
                  onChange={(e) => setFormData(p => ({ ...p, notes: e.target.value }))}
                  placeholder="उदा. डी-मार्ट से मासिक राशन, बिजली बिल नंबर 8912..."
                  className="h-11 rounded-md text-sm font-semibold"
                />
              </div>

            </div>

            {/* C. फ़िक्स बॉटम स्टिकी बार (Fixed Bottom Sticky Bar) */}
            <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200/90 dark:border-slate-800 px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xl">
              
              {/* Live Ticker Breakup */}
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300">
                <span className="bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 px-2.5 py-1 rounded border border-blue-200 dark:border-blue-800">
                  🛒 राशन+सब्जी: ₹{(modalCalculations.g + modalCalculations.v).toLocaleString()}
                </span>
                <span className="bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 px-2.5 py-1 rounded border border-amber-200 dark:border-amber-800">
                  ⚡ यूटिलिटी: ₹{(modalCalculations.el + modalCalculations.gs + modalCalculations.m).toLocaleString()}
                </span>
                <span className="bg-emerald-600 text-white px-3 py-1 rounded text-sm font-black font-mono shadow-sm">
                  💰 कुल जोड़: ₹{modalCalculations.sum.toLocaleString()}
                </span>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowFullPageOverlay(false)}
                  className="h-10 rounded-md text-xs font-bold px-5 border-slate-300 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 cursor-pointer flex-1 sm:flex-none"
                >
                  रद्द करें
                </Button>
                <Button
                  type="submit"
                  disabled={isSaving}
                  className="h-10 rounded-md bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-black px-7 text-xs shadow-sm cursor-pointer flex-1 sm:flex-none flex items-center justify-center gap-1.5 disabled:opacity-60"
                >
                  <Check className="w-4 h-4" />
                  <span>{isSaving ? 'सुरक्षित हो रहा है...' : 'खर्च सुरक्षित करें 🚀'}</span>
                </Button>
              </div>

            </div>

          </form>
        </div>
      )}

    </div>
  )
}
