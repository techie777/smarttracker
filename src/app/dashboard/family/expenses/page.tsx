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
  Filter, Layers, ArrowUpRight, DollarSign, Clock, Check
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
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

export default function MonthlyHomeExpensesPage() {
  const [expenses, setExpenses] = useState<HomeExpenseItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [showAddModal, setShowAddModal] = useState(false)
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

  // मोडल में लाइव कुल हिसाब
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

  // गैर-ऋणात्मक नंबर इनपुट
  const handleNumericInput = (field: keyof typeof formData, val: string) => {
    if (val === '') {
      setFormData(p => ({ ...p, [field]: 0 }))
      return
    }
    const num = parseFloat(val)
    if (isNaN(num)) return
    setFormData(p => ({ ...p, [field]: Math.max(0, num) }))
  }

  const preventNegativeKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === '-' || e.key === 'Subtract') {
      e.preventDefault()
    }
  }

  // मोडल ओपन
  const openNewEntry = () => {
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
    setShowAddModal(true)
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
        setShowAddModal(false)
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
              onClick={openNewEntry}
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
          <span className="text-[10px] text-slate-400">माह: {selectedMonth}</span>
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
            <span className="text-xs text-slate-400">({monthExpenses.length} रिकॉर्ड)</span>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="तारीख या टिप्पणी खोजें..."
              className="pl-9 h-8 rounded-md bg-slate-50 dark:bg-slate-850 text-xs"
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
            <Button onClick={openNewEntry} className="rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs">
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

      {/* 5. ADD / RECORD EXPENSE MODAL */}
      <Dialog open={showAddModal} onOpenChange={setShowAddModal}>
        <DialogContent className="rounded-md bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-5 sm:p-6 max-w-lg w-full">
          <DialogHeader>
            <DialogTitle className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Wallet className="w-5 h-5 text-emerald-600" />
              <span>घरेलू खर्च दर्ज करें (Add Home Expense)</span>
            </DialogTitle>
            <DialogDescription className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              राशन, सब्जी, बिजली, गैस, दूध व अन्य सभी खर्च दर्ज करें। कुल खर्च अपने आप जुड़ जाएगा।
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveExpense} className="space-y-4 mt-3">
            
            {/* Date & Payment Mode */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">तारीख (Entry Date) *</Label>
                <Input
                  type="date"
                  required
                  value={formData.date}
                  onChange={(e) => setFormData(p => ({ ...p, date: e.target.value }))}
                  className="h-10 rounded-md text-xs font-semibold"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">भुगतान माध्यम (Mode)</Label>
                <select
                  value={formData.paymentMode}
                  onChange={(e) => setFormData(p => ({ ...p, paymentMode: e.target.value as any }))}
                  className="w-full h-10 px-3 rounded-md bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100"
                >
                  <option value="UPI">UPI (GPay / PhonePe / Paytm)</option>
                  <option value="Cash">नकद (Cash)</option>
                  <option value="Card">क्रेडिट/डेबिट कार्ड (Card)</option>
                  <option value="NetBanking">नेटबैंकिंग (Net Banking)</option>
                </select>
              </div>
            </div>

            {/* 6 Expense Categories Inputs */}
            <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 dark:bg-slate-850 rounded-md border border-slate-200/80 dark:border-slate-800">
              
              {/* 1. Grocery */}
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <ShoppingCart className="w-3.5 h-3.5 text-blue-600" />
                  <span>महीने का राशन (Grocery ₹)</span>
                </Label>
                <Input
                  type="number"
                  min="0"
                  step="any"
                  value={formData.grocery || ''}
                  onKeyDown={preventNegativeKey}
                  onChange={(e) => handleNumericInput('grocery', e.target.value)}
                  placeholder="0"
                  className="h-9 rounded font-mono font-bold text-xs"
                />
              </div>

              {/* 2. Vegetables */}
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <Carrot className="w-3.5 h-3.5 text-emerald-600" />
                  <span>सब्जियां व फल (Veg ₹)</span>
                </Label>
                <Input
                  type="number"
                  min="0"
                  step="any"
                  value={formData.vegetables || ''}
                  onKeyDown={preventNegativeKey}
                  onChange={(e) => handleNumericInput('vegetables', e.target.value)}
                  placeholder="0"
                  className="h-9 rounded font-mono font-bold text-xs"
                />
              </div>

              {/* 3. Electricity */}
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <Zap className="w-3.5 h-3.5 text-amber-500" />
                  <span>बिजली का बिल (Power ₹)</span>
                </Label>
                <Input
                  type="number"
                  min="0"
                  step="any"
                  value={formData.electricity || ''}
                  onKeyDown={preventNegativeKey}
                  onChange={(e) => handleNumericInput('electricity', e.target.value)}
                  placeholder="0"
                  className="h-9 rounded font-mono font-bold text-xs"
                />
              </div>

              {/* 4. Gas */}
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-rose-500" />
                  <span>रसोई गैस (LPG Gas ₹)</span>
                </Label>
                <Input
                  type="number"
                  min="0"
                  step="any"
                  value={formData.gas || ''}
                  onKeyDown={preventNegativeKey}
                  onChange={(e) => handleNumericInput('gas', e.target.value)}
                  placeholder="0"
                  className="h-9 rounded font-mono font-bold text-xs"
                />
              </div>

              {/* 5. Milk */}
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <Milk className="w-3.5 h-3.5 text-cyan-600" />
                  <span>दूध का खर्च (Milk ₹)</span>
                </Label>
                <Input
                  type="number"
                  min="0"
                  step="any"
                  value={formData.milk || ''}
                  onKeyDown={preventNegativeKey}
                  onChange={(e) => handleNumericInput('milk', e.target.value)}
                  placeholder="0"
                  className="h-9 rounded font-mono font-bold text-xs"
                />
              </div>

              {/* 6. Other Misc */}
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <Package className="w-3.5 h-3.5 text-purple-600" />
                  <span>अन्य फुटकर (Misc ₹)</span>
                </Label>
                <Input
                  type="number"
                  min="0"
                  step="any"
                  value={formData.misc || ''}
                  onKeyDown={preventNegativeKey}
                  onChange={(e) => handleNumericInput('misc', e.target.value)}
                  placeholder="0"
                  className="h-9 rounded font-mono font-bold text-xs"
                />
              </div>

            </div>

            {/* Real-time Total Indicator */}
            <div className="bg-emerald-50 dark:bg-emerald-950/50 p-3 rounded-md border border-emerald-200 dark:border-emerald-800 flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                कुल जोड़ (Total Entry Cost):
              </span>
              <span className="text-xl font-black font-mono text-emerald-700 dark:text-emerald-400">
                ₹{modalCalculations.sum.toLocaleString()}
              </span>
            </div>

            {/* Notes / Remarks */}
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">टिप्पणी / विवरण (Remarks)</Label>
              <Input
                value={formData.notes}
                onChange={(e) => setFormData(p => ({ ...p, notes: e.target.value }))}
                placeholder="उदा. महीने का मुख्य किराना, सिलेंडर बुकिंग आदि"
                className="h-10 rounded-md text-xs font-semibold"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowAddModal(false)}
                className="h-10 rounded-md text-xs font-bold cursor-pointer"
              >
                रद्द करें
              </Button>
              <Button
                type="submit"
                disabled={isSaving}
                className="h-10 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs px-5 shadow-xs cursor-pointer gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>{isSaving ? 'सुरक्षित हो रहा है...' : 'खर्च सुरक्षित करें 🚀'}</span>
              </Button>
            </div>

          </form>
        </DialogContent>
      </Dialog>

    </div>
  )
}
