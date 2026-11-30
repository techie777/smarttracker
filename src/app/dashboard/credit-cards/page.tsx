'use client'

import { useState, useEffect, useCallback, Suspense, useMemo } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { 
  Plus, 
  Edit, 
  Trash2, 
  CreditCard, 
  AlertCircle, 
  Car, 
  User, 
  Receipt, 
  Calendar, 
  CheckCircle2, 
  TrendingUp, 
  Filter, 
  Sparkles, 
  ExternalLink,
  Fuel,
  Wrench,
  X
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { mergeWithMock, saveMockRecord, deleteMockRecord, getMockRecords } from '@/lib/mock-cache'
import { useSyncRegistry } from '@/hooks/use-sync'
import { format } from 'date-fns'
import { formatDateDDMMYYYY } from '@/lib/date-format'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

interface CreditCardRecord {
  _id: string
  cardName: string
  bankName: string
  statementDate: number
  dueDate: number
  creditLimit: number
  annualCharges?: string
}

interface CardSpendRecord {
  _id?: string
  id?: string
  date: string
  amount: number
  purpose: string
  merchant?: string
  category?: string
  cardName: string
  vehiclePlate?: string
  driverName?: string
  driverId?: string
  receiptUrl?: string
  status?: string
  billingDate?: string
  createdAt?: string
}

export default function CreditCardsPage() {
  return (
    <Suspense fallback={<div className="flex justify-center items-center h-64 text-slate-400 font-bold uppercase tracking-widest animate-pulse">Syncing Cards...</div>}>
      <CreditCardsContent />
    </Suspense>
  )
}

function CreditCardsContent() {
  const [cards, setCards] = useState<CreditCardRecord[]>([])
  const [spends, setSpends] = useState<CardSpendRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [activeMainTab, setActiveMainTab] = useState<'spends' | 'cards'>('spends')
  const [selectedDriverFilter, setSelectedDriverFilter] = useState<'all' | 'vinay' | 'jitendra'>('all')

  // Cards Sheet & Dialog states
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [editingCard, setEditingCard] = useState<CreditCardRecord | null>(null)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  // Spend Modal states
  const [showAddSpendModal, setShowAddSpendModal] = useState(false)
  const [selectedReceipt, setSelectedReceipt] = useState<string | null>(null)
  const [deletingSpendId, setDeletingSpendId] = useState<string | null>(null)

  const [formData, setFormData] = useState({
    cardName: '',
    bankName: '',
    statementDate: '',
    dueDate: '',
    creditLimit: '',
    annualCharges: ''
  })

  const [spendFormData, setSpendFormData] = useState({
    date: format(new Date(), 'yyyy-MM-dd'),
    vehiclePlate: 'MP09DS6685',
    driverName: 'Vinay Dobre',
    driverId: '6b09477b51929ef0a8c2190c',
    merchant: '',
    purpose: '',
    category: 'CNG Fuel',
    cardName: 'Jupiter CSB Bank',
    amount: '',
    receiptUrl: ''
  })

  // 1. Fetch Cards
  const fetchCards = useCallback(async () => {
    try {
      const response = await fetch('/api/credit-cards')
      const data = await response.json()
      const isDemo = response.headers.get('X-Is-Demo-Data') === 'true'
      const merged = mergeWithMock('credit_cards', data, isDemo)
      setCards(merged)
    } catch (error) {
      console.error('Failed to fetch cards:', error)
      setCards(mergeWithMock('credit_cards', []))
    }
  }, [])

  // 2. Fetch Spends
  const fetchSpends = useCallback(async () => {
    try {
      const res = await fetch('/api/credit-cards/spends')
      if (res.ok) {
        const data = await res.json()
        if (Array.isArray(data)) {
          setSpends(data)
        }
      }
    } catch (e) {
      console.error('Failed to fetch card spends:', e)
    }
  }, [])

  // Combined Initial Load
  const fetchAll = useCallback(async () => {
    setLoading(true)
    await Promise.all([fetchCards(), fetchSpends()])
    setLoading(false)
  }, [fetchCards, fetchSpends])

  useEffect(() => {
    fetchAll()
  }, [fetchAll])

  // Real-time synchronization
  useSyncRegistry(fetchAll, ['credit_cards', 'credit-cards', 'credit-card-spends'])

  // Filtered Spends
  const filteredSpends = useMemo(() => {
    return spends.filter(s => {
      if (selectedDriverFilter === 'vinay') {
        const d = (s.driverName || '').toLowerCase()
        const p = (s.vehiclePlate || '').toUpperCase()
        return d.includes('vinay') || p.includes('6685')
      }
      if (selectedDriverFilter === 'jitendra') {
        const d = (s.driverName || '').toLowerCase()
        const p = (s.vehiclePlate || '').toUpperCase()
        return d.includes('jitendra') || d.includes('goswami') || p.includes('7647')
      }
      return true
    })
  }, [spends, selectedDriverFilter])

  // Summary Metrics
  const totalSpendsAmount = useMemo(() => {
    return spends.reduce((sum, s) => sum + (Number(s.amount) || 0), 0)
  }, [spends])

  const vinayTotalAmount = useMemo(() => {
    return spends
      .filter(s => (s.driverName || '').toLowerCase().includes('vinay') || (s.vehiclePlate || '').includes('6685'))
      .reduce((sum, s) => sum + (Number(s.amount) || 0), 0)
  }, [spends])

  const jitendraTotalAmount = useMemo(() => {
    return spends
      .filter(s => (s.driverName || '').toLowerCase().includes('jitendra') || (s.vehiclePlate || '').includes('7647'))
      .reduce((sum, s) => sum + (Number(s.amount) || 0), 0)
  }, [spends])

  // Card Submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const response = await fetch('/api/credit-cards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })
      if (response.ok) {
        const newCard = await response.json()
        setCards(prev => [newCard, ...prev])
        setShowAddDialog(false)
        setFormData({
          cardName: '',
          bankName: '',
          statementDate: '',
          dueDate: '',
          creditLimit: '',
          annualCharges: ''
        })
      }
    } catch (error) {
      console.error('Failed to create card:', error)
    }
  }

  // Edit Card
  const handleEditCard = (card: CreditCardRecord) => {
    setEditingCard(card)
    setShowEditDialog(true)
  }

  const handleUpdateCard = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingCard) return
    try {
      const response = await fetch(`/api/credit-cards/${editingCard._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingCard),
      })
      if (response.ok) {
        const updated = await response.json()
        setCards(prev => prev.map(c => c._id === updated._id ? updated : c))
        setShowEditDialog(false)
        setEditingCard(null)
      }
    } catch (error) {
      console.error('Failed to update card:', error)
    }
  }

  const handleDeleteCard = async () => {
    if (!deletingId) return
    try {
      const response = await fetch(`/api/credit-cards/${deletingId}`, {
        method: 'DELETE',
      })
      if (response.ok) {
        setCards(prev => prev.filter(c => c._id !== deletingId))
        setShowDeleteConfirm(false)
        setDeletingId(null)
      }
    } catch (error) {
      console.error('Failed to delete card:', error)
    }
  }

  // Spend Submit
  const handleSpendSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!spendFormData.amount || !spendFormData.merchant) return

    const tempId = 'csp-' + Date.now()
    const cleanPurpose = spendFormData.purpose || spendFormData.merchant
    const cleanPlate = spendFormData.driverName.includes('Jitendra') ? 'MP09BH7647' : 'MP09DS6685'
    const cleanDriverId = spendFormData.driverName.includes('Jitendra') ? '6b09477b51929ef0a8c2190d' : '6b09477b51929ef0a8c2190c'

    const payload = {
      id: tempId,
      date: spendFormData.date,
      amount: Number(spendFormData.amount),
      merchant: spendFormData.merchant,
      purpose: cleanPurpose,
      category: spendFormData.category,
      cardName: spendFormData.cardName,
      vehiclePlate: cleanPlate,
      driverName: spendFormData.driverName,
      driverId: cleanDriverId,
      receiptUrl: spendFormData.receiptUrl,
      status: 'verified',
      billingDate: '26 Nov 2026'
    }

    setSpends(prev => [payload, ...prev])
    setShowAddSpendModal(false)
    setSpendFormData({
      date: format(new Date(), 'yyyy-MM-dd'),
      vehiclePlate: 'MP09DS6685',
      driverName: 'Vinay Dobre',
      driverId: '6b09477b51929ef0a8c2190c',
      merchant: '',
      purpose: '',
      category: 'CNG Fuel',
      cardName: 'Jupiter CSB Bank',
      amount: '',
      receiptUrl: ''
    })

    try {
      const res = await fetch('/api/credit-cards/spends', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      if (res.ok) {
        const saved = await res.json()
        setSpends(prev => prev.map(s => s.id === tempId ? { ...saved, id: saved._id || saved.id } : s))
      }
    } catch (err) {
      console.error('Failed to save spend:', err)
    }
  }

  const handleDeleteSpend = async (id: string) => {
    setSpends(prev => prev.filter(s => s._id !== id && s.id !== id))
    try {
      await fetch(`/api/credit-cards/spends/${id}`, { method: 'DELETE' })
    } catch (e) {
      console.error('Failed to delete spend:', e)
    }
  }

  const formatCurrency = (amount: any) => {
    const val = Number(amount) || 0
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val)
  }

  const getReminders = (card: CreditCardRecord) => {
    const today = new Date().getDate()
    const getDiff = (target: number, current: number) => {
      let diff = target - current
      if (diff < -15) diff += 30
      return diff
    }
    const reminders = []
    const sDiff = getDiff(card.statementDate, today)
    if (sDiff >= 0 && sDiff <= 3) {
      reminders.push({ type: 'statement', days: sDiff, text: sDiff === 0 ? 'Statement Today' : `Statement in ${sDiff} days`, color: 'bg-blue-50 text-blue-600' })
    }
    const dDiff = getDiff(card.dueDate, today)
    if (dDiff >= 0 && dDiff <= 5) {
      reminders.push({ type: 'due', days: dDiff, text: dDiff === 0 ? 'Due Today!' : `Due in ${dDiff} days`, color: 'bg-error/10 text-error' })
    } else if (dDiff < 0 && dDiff > -5) {
      reminders.push({ type: 'overdue', days: Math.abs(dDiff), text: `Overdue by ${Math.abs(dDiff)} days!`, color: 'bg-error text-white' })
    }
    return reminders
  }

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center h-64 gap-3">
        <CreditCard className="w-8 h-8 text-primary animate-bounce" />
        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">क्रेडिट कार्ड व खर्च लोड हो रहा है...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* 1. Header with Tab Switcher & Quick Action */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Credit Cards & Driver Spends</h1>
            <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-bold">
              Live Sync Active
            </Badge>
          </div>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            चालकों (विनय / जितेंद्र) द्वारा किए गए क्रेडिट कार्ड खर्च व सभी 16 बैंक कार्ड्स का केंद्रीय प्रबंधन
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="flex p-1 bg-slate-100 rounded-xl border border-slate-200/70 shrink-0">
            <button
              onClick={() => setActiveMainTab('spends')}
              className={cn(
                "px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer",
                activeMainTab === 'spends'
                  ? "bg-white text-purple-700 shadow-xs font-extrabold"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>चालक कार्ड खर्च ({spends.length})</span>
            </button>
            <button
              onClick={() => setActiveMainTab('cards')}
              className={cn(
                "px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer",
                activeMainTab === 'cards'
                  ? "bg-white text-purple-700 shadow-xs font-extrabold"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>बैंक कार्ड्स ({cards.length})</span>
            </button>
          </div>

          {activeMainTab === 'spends' ? (
            <Button 
              onClick={() => setShowAddSpendModal(true)} 
              size="sm" 
              className="rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-xs gap-1.5 ml-auto"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>नया खर्च जोड़ें</span>
            </Button>
          ) : (
            <Button 
              onClick={() => setShowAddDialog(true)} 
              size="sm" 
              className="rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-xs shadow-xs gap-1.5 ml-auto"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Card</span>
            </Button>
          )}
        </div>
      </div>

      {/* 2. TAB CONTENT 1: DRIVER & FLEET CARD SPENDS */}
      {activeMainTab === 'spends' && (
        <div className="space-y-5 animate-in fade-in duration-300">
          {/* KPI Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <Card className="rounded-2xl border border-slate-200/80 bg-linear-to-br from-purple-500/5 via-white to-white shadow-xs">
              <CardContent className="p-4">
                <div className="flex items-center justify-between text-slate-500 mb-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-purple-700">कुल कार्ड खर्च</span>
                  <Receipt className="w-4 h-4 text-purple-600" />
                </div>
                <div className="text-xl sm:text-2xl font-black text-slate-900 font-mono">
                  {formatCurrency(totalSpendsAmount)}
                </div>
                <p className="text-[10px] text-slate-400 font-medium mt-1">सभी चालकों के कुल {spends.length} लेन-देन</p>
              </CardContent>
            </Card>

            <Card className="rounded-2xl border border-slate-200/80 bg-linear-to-br from-sky-500/5 via-white to-white shadow-xs">
              <CardContent className="p-4">
                <div className="flex items-center justify-between text-slate-500 mb-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-sky-700">विनय डोबरे</span>
                  <Car className="w-4 h-4 text-sky-600" />
                </div>
                <div className="text-xl sm:text-2xl font-black text-slate-900 font-mono">
                  {formatCurrency(vinayTotalAmount)}
                </div>
                <p className="text-[10px] text-slate-400 font-medium mt-1">Maruti Swift Dzire (MP09DS6685)</p>
              </CardContent>
            </Card>

            <Card className="rounded-2xl border border-slate-200/80 bg-linear-to-br from-emerald-500/5 via-white to-white shadow-xs">
              <CardContent className="p-4">
                <div className="flex items-center justify-between text-slate-500 mb-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">जितेंद्र गोस्वामी</span>
                  <Car className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="text-xl sm:text-2xl font-black text-slate-900 font-mono">
                  {formatCurrency(jitendraTotalAmount)}
                </div>
                <p className="text-[10px] text-slate-400 font-medium mt-1">Hyundai Aura (MP09BH7647)</p>
              </CardContent>
            </Card>

            <Card className="rounded-2xl border border-slate-200/80 bg-linear-to-br from-amber-500/5 via-white to-white shadow-xs">
              <CardContent className="p-4">
                <div className="flex items-center justify-between text-slate-500 mb-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">एक्टिव फ्लीट कार्ड</span>
                  <CreditCard className="w-4 h-4 text-amber-600" />
                </div>
                <div className="text-sm font-black text-slate-900 mt-1 truncate">
                  Jupiter CSB • ICICI 4088
                </div>
                <p className="text-[10px] text-emerald-600 font-bold mt-1">बिल: 26th • देय: 11th</p>
              </CardContent>
            </Card>
          </div>

          {/* Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200/80 shadow-xs">
            <div className="flex items-center gap-1.5 overflow-x-auto py-0.5">
              <span className="text-xs font-bold text-slate-400 flex items-center gap-1 px-1">
                <Filter className="w-3.5 h-3.5" /> फ़िल्टर:
              </span>
              <Button
                variant={selectedDriverFilter === 'all' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setSelectedDriverFilter('all')}
                className={cn(
                  "h-8 rounded-lg text-xs font-bold px-3",
                  selectedDriverFilter === 'all' 
                    ? "bg-purple-600 hover:bg-purple-700 text-white shadow-xs" 
                    : "text-slate-600 hover:bg-slate-100"
                )}
              >
                सभी चालक ({spends.length})
              </Button>
              <Button
                variant={selectedDriverFilter === 'vinay' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setSelectedDriverFilter('vinay')}
                className={cn(
                  "h-8 rounded-lg text-xs font-bold px-3",
                  selectedDriverFilter === 'vinay' 
                    ? "bg-sky-600 hover:bg-sky-700 text-white shadow-xs" 
                    : "text-slate-600 hover:bg-slate-100"
                )}
              >
                🚗 विनय डोबरे (Swift Dzire)
              </Button>
              <Button
                variant={selectedDriverFilter === 'jitendra' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setSelectedDriverFilter('jitendra')}
                className={cn(
                  "h-8 rounded-lg text-xs font-bold px-3",
                  selectedDriverFilter === 'jitendra' 
                    ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs" 
                    : "text-slate-600 hover:bg-slate-100"
                )}
              >
                🚕 जितेंद्र गोस्वामी (Hyundai Aura)
              </Button>
            </div>

            <div className="text-xs font-bold text-slate-500">
              दिखा रहे हैं: <span className="text-slate-900 font-extrabold">{filteredSpends.length}</span> रिकॉर्ड
            </div>
          </div>

          {/* Spends Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    <th className="py-3 px-4">तारीख व बिलिंग</th>
                    <th className="py-3 px-4">चालक व गाड़ी</th>
                    <th className="py-3 px-4">क्रेडिट कार्ड</th>
                    <th className="py-3 px-4">मर्चेंट / खर्च का उद्देश्य</th>
                    <th className="py-3 px-4">श्रेणी</th>
                    <th className="py-3 px-4 text-right">राशि (₹)</th>
                    <th className="py-3 px-4 text-center">स्थिति</th>
                    <th className="py-3 px-4 text-right">कार्रवाई</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredSpends.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="text-center py-12 text-slate-400 font-medium">
                        कोई क्रेडिट कार्ड खर्च रिकॉर्ड नहीं मिला।
                      </td>
                    </tr>
                  ) : (
                    filteredSpends.map((s, idx) => {
                      const isVinay = (s.driverName || '').toLowerCase().includes('vinay')
                      return (
                        <tr key={s._id || s.id || idx} className="hover:bg-slate-50/60 transition-colors">
                          <td className="py-3 px-4">
                            <span className="font-extrabold text-slate-900 font-mono block">
                              {formatDateDDMMYYYY(s.date)}
                            </span>
                            <span className="text-[10px] text-slate-400 font-medium">
                              बिल: {s.billingDate || '26 Nov'}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2">
                              <div className={cn(
                                "w-7 h-7 rounded-lg flex items-center justify-center font-black text-xs shrink-0",
                                isVinay ? "bg-sky-100 text-sky-800" : "bg-emerald-100 text-emerald-800"
                              )}>
                                {isVinay ? 'VD' : 'JG'}
                              </div>
                              <div>
                                <span className="font-bold text-slate-900 block leading-tight">
                                  {s.driverName || (isVinay ? 'Vinay Dobre' : 'Jitendra Goswami')}
                                </span>
                                <Badge variant="outline" className="text-[9px] font-mono px-1.5 py-0 h-4 border-slate-200 mt-0.5">
                                  {s.vehiclePlate || (isVinay ? 'MP09DS6685' : 'MP09BH7647')}
                                </Badge>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-1.5">
                              <CreditCard className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                              <span className="font-bold text-slate-800 truncate max-w-[150px]">
                                {s.cardName || 'Jupiter CSB Bank'}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <p className="font-semibold text-slate-900 max-w-[220px] truncate">
                              {s.purpose || s.merchant || 'कार्ड स्वाइप'}
                            </p>
                            {s.merchant && s.purpose && s.merchant !== s.purpose && (
                              <p className="text-[10px] text-slate-400 truncate">{s.merchant}</p>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            <Badge className="bg-slate-100 text-slate-700 border-slate-200/80 text-[10px] font-bold">
                              {s.category || 'CNG Fuel'}
                            </Badge>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <span className="font-black text-purple-700 text-sm font-mono block">
                              ₹{(Number(s.amount) || 0).toLocaleString('en-IN')}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-bold">
                              ✓ Verified
                            </Badge>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {s.receiptUrl ? (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setSelectedReceipt(s.receiptUrl || null)}
                                  className="h-7 px-2 text-purple-600 hover:bg-purple-50 text-[11px] font-bold"
                                  title="रसीद देखें"
                                >
                                  रसीद
                                </Button>
                              ) : null}
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDeleteSpend(s._id || s.id || '')}
                                className="h-7 w-7 p-0 text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                                title="हटाएं"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 3. TAB CONTENT 2: ALL BANK CREDIT CARDS DIRECTORY */}
      {activeMainTab === 'cards' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          {/* Stats Bar */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="rounded-xl shadow-lumina-card border border-outline/10">
              <CardContent className="p-6">
                <div className="text-sm font-medium text-on-surface-variant">Total Cards</div>
                <div className="text-2xl font-bold text-on-surface mt-2">{cards.length}</div>
              </CardContent>
            </Card>
            <Card className="rounded-xl shadow-lumina-card border border-outline/10">
              <CardContent className="p-6">
                <div className="text-sm font-medium text-on-surface-variant">Total Active Limits</div>
                <div className="text-2xl font-bold text-on-surface mt-2">
                  {formatCurrency(cards.reduce((acc, curr) => acc + (curr.creditLimit || 0), 0))}
                </div>
              </CardContent>
            </Card>
            <Card className="rounded-xl shadow-lumina-card border border-outline/10">
              <CardContent className="p-6">
                <div className="text-sm font-medium text-on-surface-variant">Next Statement Due</div>
                <div className="text-2xl font-bold text-on-surface mt-2">
                  {cards.length > 0 ? `${Math.min(...cards.map(c => c.dueDate))}th of month` : '-'}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Cards Table */}
          <div className="bg-surface rounded-xl shadow-lumina-card border border-outline/10 overflow-hidden">
            <div className="p-6 border-b border-outline/10 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-on-surface">All Credit Cards</h2>
                <p className="text-sm text-on-surface-variant">Your active credit card directory & statement dates</p>
              </div>
            </div>
            <div className="p-0">
              {cards.length === 0 ? (
                <div className="text-center py-12">
                  <CreditCard className="mx-auto h-12 w-12 text-slate-300" />
                  <h3 className="mt-2 text-sm font-medium text-slate-900">No cards</h3>
                  <p className="mt-1 text-sm text-slate-500">Get started by adding your first credit card.</p>
                  <div className="mt-6">
                    <Button variant="outline" size="sm" onClick={() => setShowAddDialog(true)} className="rounded-xl">
                      <Plus className="mr-2 h-4 w-4" />
                      Add Card
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="overflow-x-auto scrollbar-thin scrollbar-thumb-outline/10">
                  <table className="w-full min-w-[1000px] text-sm text-left border-collapse">
                    <thead>
                      <tr className="border-b border-outline/10 bg-surface-container-low/50">
                        <th className="px-6 h-10 text-xs uppercase tracking-wider font-semibold text-on-surface-variant">Card Name</th>
                        <th className="px-6 h-10 text-xs uppercase tracking-wider font-semibold text-on-surface-variant">Bank</th>
                        <th className="px-6 h-10 text-xs uppercase tracking-wider font-semibold text-on-surface-variant text-right">Credit Limit</th>
                        <th className="px-6 h-10 text-xs uppercase tracking-wider font-semibold text-on-surface-variant text-center">Annual Charges</th>
                        <th className="px-6 h-10 text-xs uppercase tracking-wider font-semibold text-on-surface-variant text-center">Statement Date</th>
                        <th className="px-6 h-10 text-xs uppercase tracking-wider font-semibold text-on-surface-variant text-center">Due Date</th>
                        <th className="px-6 h-10 text-xs uppercase tracking-wider font-semibold text-on-surface-variant">Status</th>
                        <th className="px-6 h-10 w-16"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {cards.map((card) => {
                        const reminders = getReminders(card)
                        return (
                          <tr key={card._id} className="h-14 hover:bg-surface-container-low transition-colors group">
                            <td className="px-6 font-medium text-on-surface">
                              <div className="flex items-center gap-2">
                                <CreditCard className="w-4 h-4 text-slate-400" />
                                {card.cardName}
                              </div>
                            </td>
                            <td className="px-6 text-on-surface-variant">{card.bankName}</td>
                            <td className="px-6 font-mono text-on-surface text-right">{card.creditLimit > 0 ? formatCurrency(card.creditLimit) : '-'}</td>
                            <td className="px-6 font-mono text-on-surface text-center">
                              <Badge variant="secondary" className="px-2 py-0.5 rounded-md border-0 bg-primary/5 text-primary">
                                {card.annualCharges || 'LIFETIME FREE'}
                              </Badge>
                            </td>
                            <td className="px-6 font-mono text-on-surface text-center">
                              <Badge variant="outline" className="px-2 py-0.5 rounded-md border-slate-200">
                                {card.statementDate}th
                              </Badge>
                            </td>
                            <td className="px-6 font-mono text-on-surface text-center">
                              <Badge variant="outline" className="px-2 py-0.5 rounded-md border-slate-200 bg-slate-50">
                                {card.dueDate}th
                              </Badge>
                            </td>
                            <td className="px-6">
                              <div className="flex flex-col gap-1 items-start">
                                {reminders.length > 0 ? reminders.map((r, i) => (
                                  <Badge key={i} className={cn("text-[10px] px-2 py-0.5 font-bold tracking-wide rounded-md border-0 shadow-none", r.color)}>
                                    {r.type === 'due' || r.type === 'overdue' ? <AlertCircle className="w-3 h-3 mr-1 inline-block" /> : null}
                                    {r.text}
                                  </Badge>
                                )) : (
                                  <Badge variant="outline" className="text-[10px] px-2 py-0.5 font-medium border-slate-200 text-slate-400">
                                    No immediate dues
                                  </Badge>
                                )}
                              </div>
                            </td>
                            <td className="px-6 text-right">
                              <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <Button variant="ghost" size="icon" onClick={() => handleEditCard(card)} className="h-8 w-8 rounded-lg text-slate-400 hover:text-slate-600">
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <Button variant="ghost" size="icon" onClick={() => { setDeletingId(card._id); setShowDeleteConfirm(true); }} className="h-8 w-8 rounded-lg text-slate-400 hover:text-rose-600">
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: Add Card Spend Dialog */}
      <Dialog open={showAddSpendModal} onOpenChange={setShowAddSpendModal}>
        <DialogContent className="sm:max-w-md rounded-3xl p-6 bg-white shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-black text-slate-900 flex items-center gap-2">
              <Receipt className="h-5 w-5 text-purple-600" />
              <span>क्रेडिट कार्ड खर्च दर्ज करें (Add Card Spend)</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500 font-medium">
              चालक द्वारा किया गया फ्यूल, मेंटेनेंस या टोल खर्च दर्ज करें।
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSpendSubmit} className="space-y-4 pt-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700">चालक चुनें</Label>
                <Select
                  value={spendFormData.driverName}
                  onValueChange={(val) => {
                    const isVinay = val.includes('Vinay')
                    setSpendFormData({
                      ...spendFormData,
                      driverName: val,
                      vehiclePlate: isVinay ? 'MP09DS6685' : 'MP09BH7647',
                      driverId: isVinay ? '6b09477b51929ef0a8c2190c' : '6b09477b51929ef0a8c2190d'
                    })
                  }}
                >
                  <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-slate-200 text-xs font-bold">
                    <SelectValue placeholder="चालक चुनें" />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl bg-white shadow-lg">
                    <SelectItem value="Vinay Dobre">🚗 Vinay Dobre (MP09DS6685)</SelectItem>
                    <SelectItem value="Jitendra Goswami">🚕 Jitendra Goswami (MP09BH7647)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700">क्रेडिट कार्ड</Label>
                <Select
                  value={spendFormData.cardName}
                  onValueChange={(val) => setSpendFormData({ ...spendFormData, cardName: val })}
                >
                  <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-slate-200 text-xs font-bold">
                    <SelectValue placeholder="कार्ड चुनें" />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl bg-white shadow-lg">
                    <SelectItem value="Jupiter CSB Bank">💳 Jupiter CSB Bank (चालक कार्ड)</SelectItem>
                    <SelectItem value="Fleet Fuel Card (ICICI 4088)">💳 Fleet Fuel Card (ICICI 4088)</SelectItem>
                    <SelectItem value="Corporate Expense Card (HDFC 1104)">💳 Corporate Expense Card (HDFC 1104)</SelectItem>
                    <SelectItem value="AMAZON PAY ICICI">💳 Amazon Pay ICICI</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700">खर्च की तारीख</Label>
                <Input
                  type="date"
                  required
                  value={spendFormData.date}
                  onChange={(e) => setSpendFormData({ ...spendFormData, date: e.target.value })}
                  className="h-10 rounded-xl bg-slate-50 border-slate-200 text-xs font-bold"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700">राशि (₹)</Label>
                <Input
                  type="number"
                  required
                  min="1"
                  placeholder="e.g. 750"
                  value={spendFormData.amount}
                  onChange={(e) => setSpendFormData({ ...spendFormData, amount: e.target.value })}
                  className="h-10 rounded-xl bg-slate-50 border-slate-200 text-xs font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700">मर्चेंट / पंप का नाम</Label>
                <Input
                  required
                  placeholder="e.g. Indian Oil CNG Pump"
                  value={spendFormData.merchant}
                  onChange={(e) => setSpendFormData({ ...spendFormData, merchant: e.target.value, purpose: e.target.value })}
                  className="h-10 rounded-xl bg-slate-50 border-slate-200 text-xs font-bold"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700">श्रेणी (Category)</Label>
                <Select
                  value={spendFormData.category}
                  onValueChange={(val) => setSpendFormData({ ...spendFormData, category: val })}
                >
                  <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-slate-200 text-xs font-bold">
                    <SelectValue placeholder="श्रेणी चुनें" />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl bg-white shadow-lg">
                    <SelectItem value="CNG Fuel">⛽ CNG Fuel</SelectItem>
                    <SelectItem value="Tyre Repair / Valve">🔧 Tyre Repair / Valve</SelectItem>
                    <SelectItem value="Toll / Fastag">🛣️ Toll / Fastag</SelectItem>
                    <SelectItem value="Wiper Blades & Bulb">🛠️ Maintenance & Parts</SelectItem>
                    <SelectItem value="General Spend">📦 Other Expense</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowAddSpendModal(false)}
                className="h-10 px-4 rounded-xl text-xs font-bold"
              >
                रद्द करें
              </Button>
              <Button
                type="submit"
                className="h-10 px-5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-xs"
              >
                खर्च सेव करें
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL 2: Receipt Preview */}
      {selectedReceipt && (
        <Dialog open={!!selectedReceipt} onOpenChange={() => setSelectedReceipt(null)}>
          <DialogContent className="max-w-md rounded-2xl p-4 bg-white shadow-2xl">
            <DialogHeader className="flex flex-row items-center justify-between pb-2">
              <DialogTitle className="text-sm font-bold text-slate-900">खर्च रसीद प्रमाण</DialogTitle>
            </DialogHeader>
            <div className="rounded-xl overflow-hidden border border-slate-200">
              <img src={selectedReceipt} alt="Receipt" className="w-full h-auto object-cover max-h-[70vh]" />
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Sheet 1: Add Bank Card */}
      <Sheet open={showAddDialog} onOpenChange={setShowAddDialog}>
        <SheetContent side="right" className="sm:max-w-md border-l bg-surface-container-low shadow-2xl">
          <SheetHeader className="mb-8">
            <SheetTitle className="text-2xl font-bold tracking-tight text-on-surface">Add New Credit Card</SheetTitle>
            <SheetDescription className="text-on-surface-variant">
              Enter your card details to set up automatic reminders.
            </SheetDescription>
          </SheetHeader>
          
          <form onSubmit={handleSubmit} className="space-y-6 pt-2">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="cardName" className="text-xs font-bold uppercase tracking-wider text-slate-400">Card Name</Label>
                <Input
                  id="cardName"
                  placeholder="e.g. Amazon Pay ICICI"
                  value={formData.cardName}
                  onChange={(e) => setFormData({ ...formData, cardName: e.target.value })}
                  required
                  className="rounded-xl h-12 border-slate-200 bg-white"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="bankName" className="text-xs font-bold uppercase tracking-wider text-slate-400">Bank Name</Label>
                <Input
                  id="bankName"
                  placeholder="e.g. ICICI Bank"
                  value={formData.bankName}
                  onChange={(e) => setFormData({ ...formData, bankName: e.target.value })}
                  required
                  className="rounded-xl h-12 border-slate-200 bg-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="statementDate" className="text-xs font-bold uppercase tracking-wider text-slate-400">Statement Date</Label>
                  <Input
                    id="statementDate"
                    type="number"
                    min="1"
                    max="31"
                    placeholder="e.g. 15"
                    value={formData.statementDate}
                    onChange={(e) => setFormData({ ...formData, statementDate: e.target.value })}
                    required
                    className="rounded-xl h-12 border-slate-200 bg-white"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="dueDate" className="text-xs font-bold uppercase tracking-wider text-slate-400">Due Date</Label>
                  <Input
                    id="dueDate"
                    type="number"
                    min="1"
                    max="31"
                    placeholder="e.g. 5"
                    value={formData.dueDate}
                    onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                    required
                    className="rounded-xl h-12 border-slate-200 bg-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="creditLimit" className="text-xs font-bold uppercase tracking-wider text-slate-400">Credit Limit (INR)</Label>
                  <Input
                    id="creditLimit"
                    type="number"
                    placeholder="e.g. 200000"
                    value={formData.creditLimit}
                    onChange={(e) => setFormData({ ...formData, creditLimit: e.target.value })}
                    className="rounded-xl h-12 border-slate-200 bg-white"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="annualCharges" className="text-xs font-bold uppercase tracking-wider text-slate-400">Annual Charges</Label>
                  <Input
                    id="annualCharges"
                    placeholder="e.g. LIFETIME FREE"
                    value={formData.annualCharges}
                    onChange={(e) => setFormData({ ...formData, annualCharges: e.target.value })}
                    className="rounded-xl h-12 border-slate-200 bg-white"
                  />
                </div>
              </div>
            </div>
            
            <div className="flex flex-col gap-3 pt-8 pb-10">
              <Button type="submit" className="h-12 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-base shadow-lg shadow-primary/20">
                Save Card
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>

      {/* Sheet 2: Edit Bank Card */}
      <Sheet open={showEditDialog} onOpenChange={setShowEditDialog}>
        <SheetContent side="right" className="sm:max-w-md border-l bg-surface-container-low shadow-2xl">
          <SheetHeader className="mb-8">
            <SheetTitle className="text-2xl font-bold tracking-tight text-on-surface">Edit Card</SheetTitle>
          </SheetHeader>

          {editingCard && (
            <form onSubmit={handleUpdateCard} className="space-y-6 pt-2">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="editCardName" className="text-xs font-bold uppercase tracking-wider text-slate-400">Card Name</Label>
                  <Input
                    id="editCardName"
                    value={editingCard.cardName}
                    onChange={(e) => setEditingCard({ ...editingCard, cardName: e.target.value })}
                    required
                    className="rounded-xl h-12 border-slate-200 bg-white"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="editBankName" className="text-xs font-bold uppercase tracking-wider text-slate-400">Bank Name</Label>
                  <Input
                    id="editBankName"
                    value={editingCard.bankName}
                    onChange={(e) => setEditingCard({ ...editingCard, bankName: e.target.value })}
                    required
                    className="rounded-xl h-12 border-slate-200 bg-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="editStatementDate" className="text-xs font-bold uppercase tracking-wider text-slate-400">Statement Date</Label>
                    <Input
                      id="editStatementDate"
                      type="number"
                      min="1"
                      max="31"
                      value={editingCard.statementDate}
                      onChange={(e) => setEditingCard({ ...editingCard, statementDate: Number(e.target.value) })}
                      required
                      className="rounded-xl h-12 border-slate-200 bg-white"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="editDueDate" className="text-xs font-bold uppercase tracking-wider text-slate-400">Due Date</Label>
                    <Input
                      id="editDueDate"
                      type="number"
                      min="1"
                      max="31"
                      value={editingCard.dueDate}
                      onChange={(e) => setEditingCard({ ...editingCard, dueDate: Number(e.target.value) })}
                      required
                      className="rounded-xl h-12 border-slate-200 bg-white"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="editCreditLimit" className="text-xs font-bold uppercase tracking-wider text-slate-400">Credit Limit (INR)</Label>
                    <Input
                      id="editCreditLimit"
                      type="number"
                      value={editingCard.creditLimit}
                      onChange={(e) => setEditingCard({ ...editingCard, creditLimit: Number(e.target.value) })}
                      className="rounded-xl h-12 border-slate-200 bg-white"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="editAnnualCharges" className="text-xs font-bold uppercase tracking-wider text-slate-400">Annual Charges</Label>
                    <Input
                      id="editAnnualCharges"
                      value={editingCard.annualCharges || ''}
                      onChange={(e) => setEditingCard({ ...editingCard, annualCharges: e.target.value })}
                      className="rounded-xl h-12 border-slate-200 bg-white"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-3 pt-8 pb-10">
                <Button type="submit" className="h-12 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-base shadow-lg shadow-primary/20">
                  Save Changes
                </Button>
              </div>
            </form>
          )}
        </SheetContent>
      </Sheet>

      {/* Delete Card Confirmation */}
      <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <DialogContent className="sm:max-w-md rounded-2xl p-6 bg-white shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-slate-900">Delete Card</DialogTitle>
            <DialogDescription className="text-sm text-slate-500">
              Are you sure you want to delete this credit card? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex justify-end gap-3 mt-4">
            <Button variant="outline" onClick={() => setShowDeleteConfirm(false)} className="rounded-xl">
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteCard} className="rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold">
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
