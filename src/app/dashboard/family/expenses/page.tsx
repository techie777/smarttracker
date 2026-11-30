'use client'

import { useState, useEffect, useMemo } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { 
  Wallet, Plus, Trash2, Calendar, Download, RefreshCw, RotateCcw,
  Search, ShoppingCart, Carrot, Zap, Flame, Milk, Package,
  Check, ArrowLeft, X,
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

const REMARK_PRESETS = [
  'राशन व किराना',
  'ताजी सब्जियां',
  'बिजली बिल',
  'गैस सिलेंडर',
  'दूध डेयरी'
]

export default function MonthlyHomeExpensesPage() {
  const [expenses, setExpenses] = useState<HomeExpenseItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [showFullPageOverlay, setShowFullPageOverlay] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  // आज की तारीख व महीना
  const todayISO = useMemo(() => new Date().toISOString().split('T')[0], [])
  const currentMonthISO = useMemo(() => new Date().toISOString().substring(0, 7), [])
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

  // क्विक स्टेप एड्जस्टर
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

  // फुल पेज ओपन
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
        alert(data.error || 'Failed to save')
      }
    } catch (err) {
      console.error('Error saving home expense:', err)
      alert('त्रुटि हुई')
    } finally {
      setIsSaving(false)
    }
  }

  // एंट्री डिलीट करें
  const handleDeleteExpense = async (id: string, date: string) => {
    if (!confirm(`'${date}' की एंट्री हटाएं?`)) return

    try {
      setExpenses(prev => prev.filter(e => e.id !== id))
      await fetch(`/api/family/expenses?id=${encodeURIComponent(id)}`, {
        method: 'DELETE'
      })
    } catch (err) {
      console.error('Error deleting expense:', err)
    }
  }

  // सभी घरेलू खर्च का डेटा रीसेट करें
  const handleResetAllExpenses = async () => {
    if (!confirm('क्या आप सभी घरेलू खर्च का डेटा रीसेट (खाली) करना चाहते हैं?')) return
    try {
      setIsLoading(true)
      const res = await fetch('/api/family/expenses?reset=true', { method: 'DELETE' })
      const data = await res.json()
      if (data.success) {
        setExpenses([])
      }
    } catch (err) {
      console.error('Error resetting expenses:', err)
      alert('रीसेट में त्रुटि हुई')
    } finally {
      setIsLoading(false)
    }
  }

  // CSV एक्सेल डाउनलोड
  const handleExportCSV = () => {
    const headers = ['तारीख', 'महीना', 'राशन', 'सब्जी', 'बिजली', 'गैस', 'दूध', 'फुटकर', 'कुल', 'माध्यम', 'टिप्पणी']
    const rows = monthExpenses.map(e => [
      e.date, e.month, e.grocery, e.vegetables, e.electricity, e.gas, e.milk, e.misc, e.total, e.paymentMode, `"${e.notes || ''}"`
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
    <div className="space-y-4 max-w-7xl mx-auto pb-16 font-sans">
      
      {/* 1. TOP EXECUTIVE HEADER BANNER (Clean & Text-Free) */}
      <div className="bg-white dark:bg-slate-900 rounded-md p-3.5 sm:p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs">
        <div className="flex items-center justify-between gap-3">
          
          <div className="flex items-center gap-2.5">
            <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-md bg-gradient-to-tr from-emerald-600 to-teal-600 text-white flex items-center justify-center shadow-xs shrink-0">
              <Wallet className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
                  घरेलू खर्च
                </h1>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 px-1.5 py-0.5 rounded border border-teal-200 dark:border-teal-800">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Atlas
                </span>
              </div>
              <span className="text-[11px] font-bold text-slate-400 block mt-0.5">
                मासिक राशन, बिल व विविध हिसाब
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              onClick={openNewEntryFullPage}
              className="h-9 sm:h-10 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-black px-3.5 text-xs shadow-xs gap-1 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>नया खर्च</span>
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={handleExportCSV}
              className="h-9 w-9 sm:h-10 sm:w-10 rounded-md border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              title="एक्सेल"
            >
              <Download className="w-4 h-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={fetchExpenses}
              className="h-9 w-9 sm:h-10 sm:w-10 rounded-md border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              title="रीफ्रेश"
            >
              <RefreshCw className={cn("w-3.5 h-3.5", isLoading && "animate-spin")} />
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={handleResetAllExpenses}
              className="h-9 w-9 sm:h-10 sm:w-10 rounded-md border-rose-200 dark:border-rose-900/60 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
              title="डेटा रीसेट करें"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </Button>
          </div>

        </div>

        {/* Minimal Month Selector Strip */}
        <div className="flex items-center justify-between gap-2 pt-3 mt-3 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="h-8 px-2.5 rounded bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
            >
              <option value="all">सभी महीने</option>
              {availableMonths.map(m => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>

          <span className="text-xs font-bold font-mono text-slate-400">
            {monthStats.count} एंट्री
          </span>
        </div>
      </div>

      {/* 2. SUMMARY STAT CARDS (Clean & Bold) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        
        {/* Card 1: Total */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-md p-3.5 shadow-xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            कुल खर्च ({selectedMonth})
          </span>
          <p className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono tracking-tight mt-1">
            ₹{monthStats.grandTotal.toLocaleString()}
          </p>
        </div>

        {/* Card 2: Food */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-md p-3.5 shadow-xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            राशन व सब्जी
          </span>
          <p className="text-xl sm:text-2xl font-black text-blue-600 dark:text-blue-400 font-mono tracking-tight mt-1">
            ₹{monthStats.foodTotal.toLocaleString()}
          </p>
        </div>

        {/* Card 3: Utilities */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-md p-3.5 shadow-xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            बिजली, गैस, दूध
          </span>
          <p className="text-xl sm:text-2xl font-black text-amber-600 dark:text-amber-400 font-mono tracking-tight mt-1">
            ₹{monthStats.utilitiesTotal.toLocaleString()}
          </p>
        </div>

        {/* Card 4: Misc */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-md p-3.5 shadow-xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            अन्य फुटकर
          </span>
          <p className="text-xl sm:text-2xl font-black text-purple-600 dark:text-purple-400 font-mono tracking-tight mt-1">
            ₹{monthStats.totalMisc.toLocaleString()}
          </p>
        </div>

      </div>

      {/* 3. 6 CATEGORIES BREAKDOWN (Clean Chips) */}
      <div className="bg-white dark:bg-slate-900 rounded-md p-3 border border-slate-200/90 dark:border-slate-800 shadow-xs">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          
          <div className="bg-slate-50 dark:bg-slate-850 px-2.5 py-2 rounded border border-slate-200/80 dark:border-slate-800">
            <span className="text-[10px] font-bold text-slate-400 block">🛒 राशन</span>
            <span className="text-xs sm:text-sm font-black font-mono text-slate-900 dark:text-white mt-0.5 block">
              ₹{monthStats.totalGrocery.toLocaleString()}
            </span>
          </div>

          <div className="bg-slate-50 dark:bg-slate-850 px-2.5 py-2 rounded border border-slate-200/80 dark:border-slate-800">
            <span className="text-[10px] font-bold text-slate-400 block">🥦 सब्जी</span>
            <span className="text-xs sm:text-sm font-black font-mono text-slate-900 dark:text-white mt-0.5 block">
              ₹{monthStats.totalVegetables.toLocaleString()}
            </span>
          </div>

          <div className="bg-slate-50 dark:bg-slate-850 px-2.5 py-2 rounded border border-slate-200/80 dark:border-slate-800">
            <span className="text-[10px] font-bold text-slate-400 block">⚡ बिजली</span>
            <span className="text-xs sm:text-sm font-black font-mono text-slate-900 dark:text-white mt-0.5 block">
              ₹{monthStats.totalElectricity.toLocaleString()}
            </span>
          </div>

          <div className="bg-slate-50 dark:bg-slate-850 px-2.5 py-2 rounded border border-slate-200/80 dark:border-slate-800">
            <span className="text-[10px] font-bold text-slate-400 block">⛽ गैस</span>
            <span className="text-xs sm:text-sm font-black font-mono text-slate-900 dark:text-white mt-0.5 block">
              ₹{monthStats.totalGas.toLocaleString()}
            </span>
          </div>

          <div className="bg-slate-50 dark:bg-slate-850 px-2.5 py-2 rounded border border-slate-200/80 dark:border-slate-800">
            <span className="text-[10px] font-bold text-slate-400 block">🥛 दूध</span>
            <span className="text-xs sm:text-sm font-black font-mono text-slate-900 dark:text-white mt-0.5 block">
              ₹{monthStats.totalMilk.toLocaleString()}
            </span>
          </div>

          <div className="bg-slate-50 dark:bg-slate-850 px-2.5 py-2 rounded border border-slate-200/80 dark:border-slate-800">
            <span className="text-[10px] font-bold text-slate-400 block">📦 फुटकर</span>
            <span className="text-xs sm:text-sm font-black font-mono text-slate-900 dark:text-white mt-0.5 block">
              ₹{monthStats.totalMisc.toLocaleString()}
            </span>
          </div>

        </div>
      </div>

      {/* 4. EXPENSE ENTRIES TABLE */}
      <div className="bg-white dark:bg-slate-900 rounded-md border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
        
        <div className="p-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
            खर्च विवरण ({monthExpenses.length})
          </span>

          <div className="relative w-48 sm:w-60">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="खोजें..."
              className="pl-8 h-8 rounded-md bg-slate-50 dark:bg-slate-850 text-xs"
            />
          </div>
        </div>

        {monthExpenses.length === 0 ? (
          <div className="py-12 px-4 text-center">
            <div className="text-4xl mb-2.5">🏠</div>
            <p className="text-sm font-black text-slate-800 dark:text-white">
              कोई घरेलू खर्च रिकॉर्ड उपलब्ध नहीं है (No Data Available)
            </p>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
              इस महीने का राशन, सब्जी, बिजली बिल, गैस सिलेंडर या दूध का खर्च दर्ज करें।
            </p>
            <Button onClick={openNewEntryFullPage} className="mt-4 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs h-9 px-4 cursor-pointer gap-1.5 shadow-xs">
              <Plus className="w-4 h-4" /> + नया घरेलू खर्च दर्ज करें
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-850 text-slate-500 font-bold border-b border-slate-200/80 dark:border-slate-800">
                <tr>
                  <th className="py-2.5 px-3">तारीख</th>
                  <th className="py-2.5 px-2">राशन</th>
                  <th className="py-2.5 px-2">सब्जी</th>
                  <th className="py-2.5 px-2">बिजली</th>
                  <th className="py-2.5 px-2">गैस</th>
                  <th className="py-2.5 px-2">दूध</th>
                  <th className="py-2.5 px-2">फुटकर</th>
                  <th className="py-2.5 px-3 text-emerald-600 dark:text-emerald-400 font-black">कुल</th>
                  <th className="py-2.5 px-2">माध्यम</th>
                  <th className="py-2.5 px-3">टिप्पणी</th>
                  <th className="py-2.5 px-2 text-right"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                {monthExpenses.map(item => (
                  <tr key={item.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-white font-mono whitespace-nowrap">
                      {item.date}
                    </td>
                    <td className="py-2.5 px-2 font-mono text-slate-600 dark:text-slate-300">
                      ₹{item.grocery}
                    </td>
                    <td className="py-2.5 px-2 font-mono text-slate-600 dark:text-slate-300">
                      ₹{item.vegetables}
                    </td>
                    <td className="py-2.5 px-2 font-mono text-slate-600 dark:text-slate-300">
                      ₹{item.electricity}
                    </td>
                    <td className="py-2.5 px-2 font-mono text-slate-600 dark:text-slate-300">
                      ₹{item.gas}
                    </td>
                    <td className="py-2.5 px-2 font-mono text-slate-600 dark:text-slate-300">
                      ₹{item.milk}
                    </td>
                    <td className="py-2.5 px-2 font-mono text-slate-600 dark:text-slate-300">
                      ₹{item.misc}
                    </td>
                    <td className="py-2.5 px-3 font-black font-mono text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                      ₹{item.total.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-2">
                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {item.paymentMode}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-400 max-w-xs truncate">
                      {item.notes || '—'}
                    </td>
                    <td className="py-2.5 px-2 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteExpense(item.id, item.date)}
                        className="text-slate-300 hover:text-rose-600 p-0.5 cursor-pointer"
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

      {/* 5. FULL-SCREEN DEDICATED WORKSPACE (Text-Free & Clean) */}
      {showFullPageOverlay && (
        <div 
          role="dialog" 
          aria-modal="true" 
          aria-label="खर्च प्रविष्टि"
          className="fixed inset-0 z-[100] w-screen h-screen bg-slate-50 dark:bg-slate-950 overflow-y-auto flex flex-col animate-in fade-in-0 duration-150"
        >
          {/* A. शीर्ष नेविगेशन बार (Clean & Compact) */}
          <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/90 dark:border-slate-800 px-4 py-3 flex items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-2.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowFullPageOverlay(false)}
                className="h-8 px-2.5 rounded-md border-slate-300 dark:border-slate-700 text-xs font-bold cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5 mr-1" />
                <span>वापस</span>
              </Button>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-black text-slate-900 dark:text-white">
                  घरेलू खर्च प्रविष्टि
                </span>
                <span className="text-[10px] font-bold font-mono text-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.2 rounded">
                  {formData.date}
                </span>
              </div>
            </div>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setShowFullPageOverlay(false)}
              className="h-8 w-8 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </Button>
          </header>

          {/* B. मुख्य फ़ॉर्म सामग्री (Clean Inputs - No Text Clutter!) */}
          <form id="home-expense-form" onSubmit={handleSaveExpense} className="flex-1">
            <div className="max-w-3xl mx-auto w-full p-4 sm:p-6 space-y-4 pb-32">
              
              {/* 1. संदर्भ स्ट्रिप (तारीख व भुगतान माध्यम) */}
              <div className="bg-white dark:bg-slate-900 rounded-md p-3.5 border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <Label className="text-xs font-bold text-slate-500 shrink-0">तारीख:</Label>
                  <Input
                    type="date"
                    required
                    value={formData.date}
                    onChange={(e) => setFormData(p => ({ ...p, date: e.target.value }))}
                    className="h-9 rounded-md text-xs font-bold font-mono"
                  />
                </div>

                <div className="flex items-center gap-1.5 w-full sm:w-auto justify-end overflow-x-auto">
                  {[
                    { id: 'UPI', label: 'UPI', icon: Smartphone },
                    { id: 'Cash', label: 'नकद', icon: Banknote },
                    { id: 'Card', label: 'कार्ड', icon: CreditCard },
                    { id: 'NetBanking', label: 'नेट', icon: Building2 }
                  ].map(mode => {
                    const isSelected = formData.paymentMode === mode.id
                    const Icon = mode.icon
                    return (
                      <button
                        type="button"
                        key={mode.id}
                        onClick={() => setFormData(p => ({ ...p, paymentMode: mode.id as any }))}
                        className={cn(
                          "flex items-center gap-1 py-1.5 px-2.5 rounded-md border text-xs font-bold transition-all cursor-pointer shrink-0",
                          isSelected
                            ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                            : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                        )}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{mode.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* 2. 6 प्रमुख घरेलू खर्च (Clean 2-Column Responsive Grid) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                
                {/* 1. Grocery */}
                <div className="bg-white dark:bg-slate-900 rounded-md p-3.5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                      <ShoppingCart className="w-4 h-4 text-blue-600" />
                      <span>राशन (Grocery)</span>
                    </span>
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
                      className="h-10 pl-7 rounded-md font-mono font-black text-sm"
                    />
                  </div>

                  <div className="flex items-center gap-1">
                    {[500, 1000, 2000].map(val => (
                      <button
                        type="button"
                        key={val}
                        onClick={() => adjustExpense('grocery', val)}
                        className="text-[11px] font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                      >
                        +{val}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 2. Vegetables */}
                <div className="bg-white dark:bg-slate-900 rounded-md p-3.5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Carrot className="w-4 h-4 text-emerald-600" />
                      <span>सब्जी (Vegetables)</span>
                    </span>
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
                      className="h-10 pl-7 rounded-md font-mono font-black text-sm"
                    />
                  </div>

                  <div className="flex items-center gap-1">
                    {[100, 200, 500].map(val => (
                      <button
                        type="button"
                        key={val}
                        onClick={() => adjustExpense('vegetables', val)}
                        className="text-[11px] font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                      >
                        +{val}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3. Electricity */}
                <div className="bg-white dark:bg-slate-900 rounded-md p-3.5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Zap className="w-4 h-4 text-amber-500" />
                      <span>बिजली (Power)</span>
                    </span>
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
                      className="h-10 pl-7 rounded-md font-mono font-black text-sm"
                    />
                  </div>

                  <div className="flex items-center gap-1">
                    {[500, 1000, 2000].map(val => (
                      <button
                        type="button"
                        key={val}
                        onClick={() => adjustExpense('electricity', val)}
                        className="text-[11px] font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                      >
                        +{val}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 4. Gas */}
                <div className="bg-white dark:bg-slate-900 rounded-md p-3.5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Flame className="w-4 h-4 text-rose-500" />
                      <span>गैस (LPG)</span>
                    </span>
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
                      className="h-10 pl-7 rounded-md font-mono font-black text-sm"
                    />
                  </div>

                  <div className="flex items-center gap-1">
                    {[950, 1050].map(val => (
                      <button
                        type="button"
                        key={val}
                        onClick={() => setFormData(p => ({ ...p, gas: val }))}
                        className="text-[11px] font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                      >
                        ₹{val}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 5. Milk */}
                <div className="bg-white dark:bg-slate-900 rounded-md p-3.5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Milk className="w-4 h-4 text-cyan-600" />
                      <span>दूध (Milk)</span>
                    </span>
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
                      className="h-10 pl-7 rounded-md font-mono font-black text-sm"
                    />
                  </div>

                  <div className="flex items-center gap-1">
                    {[500, 1000, 2000].map(val => (
                      <button
                        type="button"
                        key={val}
                        onClick={() => adjustExpense('milk', val)}
                        className="text-[11px] font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                      >
                        +{val}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 6. Other Misc */}
                <div className="bg-white dark:bg-slate-900 rounded-md p-3.5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Package className="w-4 h-4 text-purple-600" />
                      <span>फुटकर (Misc)</span>
                    </span>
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
                      className="h-10 pl-7 rounded-md font-mono font-black text-sm"
                    />
                  </div>

                  <div className="flex items-center gap-1">
                    {[100, 250, 500].map(val => (
                      <button
                        type="button"
                        key={val}
                        onClick={() => adjustExpense('misc', val)}
                        className="text-[11px] font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                      >
                        +{val}
                      </button>
                    ))}
                  </div>
                </div>

              </div>

              {/* 3. संक्षिप्त टिप्पणी */}
              <div className="bg-white dark:bg-slate-900 rounded-md p-3.5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-2">
                <Label className="text-xs font-bold text-slate-500 block">टिप्पणी</Label>
                <div className="flex flex-wrap gap-1.5">
                  {REMARK_PRESETS.map((preset, idx) => (
                    <button
                      type="button"
                      key={idx}
                      onClick={() => setFormData(p => ({
                        ...p,
                        notes: p.notes ? `${p.notes}, ${preset}` : preset
                      }))}
                      className="text-[11px] font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                    >
                      + {preset}
                    </button>
                  ))}
                </div>
                <Input
                  value={formData.notes}
                  onChange={(e) => setFormData(p => ({ ...p, notes: e.target.value }))}
                  placeholder="अतिरिक्त विवरण..."
                  className="h-10 rounded-md text-xs font-medium"
                />
              </div>

            </div>

            {/* C. फ़िक्स बॉटम स्टिकी बार */}
            <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200/90 dark:border-slate-800 px-4 py-3 flex items-center justify-between gap-3 shadow-xl">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-500">कुल जोड़:</span>
                <span className="text-base font-black font-mono text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 rounded border border-emerald-200 dark:border-emerald-800">
                  ₹{modalCalculations.sum.toLocaleString()}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowFullPageOverlay(false)}
                  className="h-9 rounded-md text-xs font-bold px-4 border-slate-300 cursor-pointer"
                >
                  रद्द करें
                </Button>
                <Button
                  type="submit"
                  disabled={isSaving}
                  className="h-9 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-black px-5 text-xs shadow-sm cursor-pointer gap-1.5 disabled:opacity-60"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{isSaving ? 'सहेजा जा रहा है...' : 'सुरक्षित करें'}</span>
                </Button>
              </div>
            </div>

          </form>
        </div>
      )}

    </div>
  )
}
