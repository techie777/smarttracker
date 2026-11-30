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
  RefreshCw
} from 'lucide-react'
import { DailyLogRepository, VehicleRepository, RiderRepository } from '@/lib/repository'
import { DailyLog } from '@/types'
import { format } from 'date-fns'
import { useSyncRegistry } from '@/hooks/use-sync'
import { cn } from '@/lib/utils'

export default function DailyLogsPage() {
  const [logs, setLogs] = useState<DailyLog[]>([])
  const [vehicles, setVehicles] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedVehicle, setSelectedVehicle] = useState('all')
  const [selectedDateFilter, setSelectedDateFilter] = useState('')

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
    dailyTarget: '2500',
    dailyRent: '700',
    screenshotRapido: '',
    screenshotOla: '',
    screenshotUber: '',
    notes: ''
  })

  const fetchLogs = useCallback(async () => {
    setLoading(true)
    try {
      const [logsData, vehiclesData] = await Promise.all([
        DailyLogRepository.getAll(),
        VehicleRepository.getAll()
      ])
      setLogs(logsData || [])
      setVehicles(vehiclesData || [])
    } catch (e) {
      console.error('Failed to fetch daily logs:', e)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchLogs()
  }, [fetchLogs])

  useSyncRegistry(fetchLogs, ['daily-logs', 'vehicles'])

  // Filtered logs
  const filteredLogs = useMemo(() => {
    return logs.filter(l => {
      const matchVehicle = selectedVehicle === 'all' || l.vehiclePlate.toLowerCase() === selectedVehicle.toLowerCase()
      const matchDate = !selectedDateFilter || l.date === selectedDateFilter
      return matchVehicle && matchDate
    })
  }, [logs, selectedVehicle, selectedDateFilter])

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
        dailyTarget: Number(formData.dailyTarget) || 2500,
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
        dailyTarget: '2500',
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
    const target = Number(formData.dailyTarget) || 2500

    return { km, totEarn, totExp, net, netAfterRent, targetAchieved: totEarn >= target }
  }, [formData])

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* 1. Clean Minimal Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-outline/10">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-on-surface tracking-tight">Daily Runs & Revenue</h1>
            <Badge className="bg-emerald-500/15 text-emerald-600 border border-emerald-500/20 text-[10px] font-bold">Live</Badge>
          </div>
          <p className="text-xs text-on-surface-variant font-medium mt-0.5">
            Swift Dzire (MP09DS6685) · Hyundai Aura (MP09BH7647)
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            onClick={() => setShowAddDialog(true)}
            className="rounded-xl bg-primary hover:bg-primary/90 text-white font-bold h-10 px-4 text-xs shadow-md shadow-primary/20 gap-1.5"
          >
            <PlusCircle className="h-4 w-4" /> Add Day Shift
          </Button>
        </div>
      </div>

      {/* 2. Sleek 4 KPI Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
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

      {/* 3. Compact Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-surface rounded-2xl p-3 px-4 border border-outline/10">
        <div className="flex flex-wrap items-center gap-2.5">
          <Select value={selectedVehicle} onValueChange={setSelectedVehicle}>
            <SelectTrigger className="h-9 w-48 rounded-xl bg-surface-container-low border-0 font-bold text-xs">
              <SelectValue placeholder="All Vehicles" />
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              <SelectItem value="all">All Vehicles</SelectItem>
              <SelectItem value="MP09DS6685">Swift Dzire (MP09DS6685)</SelectItem>
              <SelectItem value="MP09BH7647">Hyundai Aura (MP09BH7647)</SelectItem>
              {vehicles.filter(v => !['MP09DS6685', 'MP09BH7647'].includes(v.registrationNumber)).map(v => (
                <SelectItem key={v._id || v.registrationNumber} value={v.registrationNumber}>
                  {v.make} {v.model} ({v.registrationNumber})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Input
            type="date"
            value={selectedDateFilter}
            onChange={(e) => setSelectedDateFilter(e.target.value)}
            className="h-9 w-40 rounded-xl bg-surface-container-low border-0 font-bold text-xs"
          />

          {(selectedVehicle !== 'all' || selectedDateFilter) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => { setSelectedVehicle('all'); setSelectedDateFilter(''); }}
              className="h-9 px-3 rounded-xl text-on-surface-variant hover:text-on-surface text-xs font-bold"
            >
              Reset
            </Button>
          )}
        </div>

        <span className="text-xs text-on-surface-variant font-medium">
          {filteredLogs.length} Shifts
        </span>
      </div>

      {/* 4. Main Table (Clean, Uncluttered, No Overflow) */}
      <div className="bg-surface rounded-2xl border border-outline/10 overflow-hidden shadow-sm">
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
                          {log.date ? format(new Date(log.date), 'dd MMM yyyy') : 'N/A'}
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="font-mono font-bold text-xs text-primary">{log.vehiclePlate}</span>
                          <span className="text-on-surface-variant/40">·</span>
                          <span className="text-on-surface-variant font-medium text-xs">{log.driverName}</span>
                        </div>
                      </td>

                      {/* Distance */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="font-mono font-bold text-sm text-on-surface">{log.totalKm} KM</div>
                        <div className="text-[11px] font-mono text-on-surface-variant/70 mt-0.5">
                          {log.startKm?.toLocaleString()} → {log.endKm?.toLocaleString()}
                        </div>
                      </td>

                      {/* Earnings */}
                      <td className="px-4 py-3.5">
                        <div className="font-mono font-bold text-sm text-emerald-600">
                          ₹{(log.earnings?.total || 0).toLocaleString('en-IN')}
                        </div>
                        <div className="flex flex-wrap gap-x-2 gap-y-0.5 text-[11px] text-on-surface-variant/80 mt-0.5">
                          {log.earnings?.ola ? <span>Ola ₹{log.earnings.ola}</span> : null}
                          {log.earnings?.uber ? <span>Uber ₹{log.earnings.uber}</span> : null}
                          {log.earnings?.rapido ? <span>Rapido ₹{log.earnings.rapido}</span> : null}
                          {log.earnings?.offline ? <span>Cash ₹{log.earnings.offline}</span> : null}
                        </div>
                      </td>

                      {/* Expenses */}
                      <td className="px-4 py-3.5">
                        <div className="font-mono font-bold text-sm text-rose-600">
                          ₹{(log.expenses?.total || 0).toLocaleString('en-IN')}
                        </div>
                        <div className="flex flex-wrap gap-x-2 gap-y-0.5 text-[11px] text-on-surface-variant/80 mt-0.5">
                          {log.expenses?.cng ? <span>CNG ₹{log.expenses.cng}</span> : null}
                          {log.expenses?.puncture ? <span className="text-rose-600 font-semibold">Puncture ₹{log.expenses.puncture}</span> : null}
                          {log.expenses?.maintenance ? <span>Maint ₹{log.expenses.maintenance}</span> : null}
                          {log.expenses?.toll ? <span>Toll ₹{log.expenses.toll}</span> : null}
                        </div>
                      </td>

                      {/* Net Profit */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="font-mono font-bold text-sm text-primary">
                          ₹{(log.netProfit || 0).toLocaleString('en-IN')}
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-[11px] font-mono text-on-surface-variant/70">₹{log.profitPerKm || 0}/KM</span>
                          {log.targetAchieved ? (
                            <Badge className="bg-emerald-500/15 text-emerald-600 text-[9px] font-bold border-0 px-1.5 py-0">
                              Met ✓
                            </Badge>
                          ) : (
                            <Badge className="bg-rose-500/15 text-rose-500 text-[9px] font-bold border-0 px-1.5 py-0">
                              Shortfall
                            </Badge>
                          )}
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {proofCount > 0 && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setActiveLog(log)
                                setSelectedProofUrl(log.screenshots?.ola || log.screenshots?.uber || log.screenshots?.rapido || log.screenshots?.general?.[0] || null)
                                setShowProofModal(true)
                              }}
                              className="h-8 px-2.5 rounded-lg border-outline/20 font-bold text-xs gap-1 hover:bg-primary/5 hover:text-primary"
                            >
                              <ImageIcon className="h-3.5 w-3.5 text-primary" />
                              Proofs ({proofCount})
                            </Button>
                          )}

                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => { setActiveLog(log); setShowDetailDialog(true); }}
                            className="h-8 px-2.5 rounded-lg text-xs font-bold hover:bg-surface-container-high"
                          >
                            Details
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              ) : (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-on-surface-variant font-medium">
                    No daily shift logs recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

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
                    const driver = val === 'MP09DS6685' ? 'Vinay Dobre' : val === 'MP09BH7647' ? 'Aaryan Vernekar' : match?.driver?.profile?.name || ''
                    const driverId = val === 'MP09DS6685' ? 'vinay_id' : val === 'MP09BH7647' ? 'aaryan_id' : match?.driverId || ''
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
