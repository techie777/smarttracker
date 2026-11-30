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
  AlertTriangle, 
  CheckCircle, 
  ShieldAlert, 
  PlusCircle, 
  ExternalLink, 
  Search, 
  Filter, 
  Car, 
  Calendar, 
  MapPin, 
  FileText, 
  Eye, 
  Upload, 
  RefreshCw, 
  CreditCard,
  X,
  Clock,
  Download,
  ReceiptText,
  AlertCircle
} from 'lucide-react'
import { ChallanRepository, VehicleRepository } from '@/lib/repository'
import { Challan } from '@/types'
import { format } from 'date-fns'
import { useSyncRegistry } from '@/hooks/use-sync'
import { cn } from '@/lib/utils'

export default function ChallansPage() {
  const [challans, setChallans] = useState<Challan[]>([])
  const [vehicles, setVehicles] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedVehicle, setSelectedVehicle] = useState('all')
  const [selectedStatus, setSelectedStatus] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')

  // Dialog states
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [showPayDialog, setShowPayDialog] = useState(false)
  const [showDetailDialog, setShowDetailDialog] = useState(false)
  const [activeChallan, setActiveChallan] = useState<Challan | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [uploadingDoc, setUploadingDoc] = useState(false)

  // Form states
  const [formData, setFormData] = useState({
    vehiclePlate: 'MP09DS6685',
    vehicleModel: 'Maruti Suzuki Swift Dzire',
    challanNumber: '',
    date: format(new Date(), 'yyyy-MM-dd'),
    violation: 'Red Light Jump (RLVD)',
    location: 'Bhawarkua Square, Indore',
    amount: '500',
    driverName: 'Vinay Dobre',
    challanDocument: '',
    notes: ''
  })

  const [paymentData, setPaymentData] = useState({
    paidAt: format(new Date(), 'yyyy-MM-dd'),
    paymentMode: 'Online Parivahan Portal',
    paymentReceipt: '',
    notes: ''
  })

  const fetchChallans = useCallback(async () => {
    setLoading(true)
    try {
      const [challansData, vehiclesData] = await Promise.all([
        ChallanRepository.getAll(),
        VehicleRepository.getAll()
      ])
      setChallans(challansData || [])
      setVehicles(vehiclesData || [])
    } catch (e) {
      console.error('Failed to fetch challan data:', e)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchChallans()
  }, [fetchChallans])

  useSyncRegistry(fetchChallans, ['challans', 'vehicles'])

  // Filtered list
  const filteredChallans = useMemo(() => {
    return challans.filter(ch => {
      const matchVehicle = selectedVehicle === 'all' || ch.vehiclePlate.toLowerCase() === selectedVehicle.toLowerCase()
      const matchStatus = selectedStatus === 'all' || ch.status === selectedStatus
      const q = searchQuery.toLowerCase().trim()
      const matchSearch = !q || 
        ch.challanNumber.toLowerCase().includes(q) ||
        ch.vehiclePlate.toLowerCase().includes(q) ||
        ch.violation.toLowerCase().includes(q) ||
        ch.location.toLowerCase().includes(q) ||
        (ch.driverName && ch.driverName.toLowerCase().includes(q))
      return matchVehicle && matchStatus && matchSearch
    })
  }, [challans, selectedVehicle, selectedStatus, searchQuery])

  // Statistics
  const stats = useMemo(() => {
    const total = challans.length
    const pendingList = challans.filter(c => c.status === 'pending')
    const paidList = challans.filter(c => c.status === 'paid')
    const disputedList = challans.filter(c => c.status === 'disputed')

    const pendingAmount = pendingList.reduce((sum, c) => sum + (Number(c.amount) || 0), 0)
    const paidAmount = paidList.reduce((sum, c) => sum + (Number(c.amount) || 0), 0)
    const totalAmount = challans.reduce((sum, c) => sum + (Number(c.amount) || 0), 0)

    // Primary vehicles breakdown
    const dzireChallans = challans.filter(c => c.vehiclePlate.includes('6685'))
    const auraChallans = challans.filter(c => c.vehiclePlate.includes('7647'))

    const dzirePending = dzireChallans.filter(c => c.status === 'pending').reduce((s, c) => s + (Number(c.amount) || 0), 0)
    const auraPending = auraChallans.filter(c => c.status === 'pending').reduce((s, c) => s + (Number(c.amount) || 0), 0)

    return {
      total,
      pendingCount: pendingList.length,
      pendingAmount,
      paidCount: paidList.length,
      paidAmount,
      disputedCount: disputedList.length,
      totalAmount,
      dzirePending,
      dzireTotal: dzireChallans.length,
      auraPending,
      auraTotal: auraChallans.length
    }
  }, [challans])

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, targetField: 'challanDocument' | 'paymentReceipt') => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingDoc(true)
    const fd = new FormData()
    fd.append('file', file)
    fd.append('category', 'challans')

    try {
      const res = await fetch('/api/upload', { method: 'POST', body: fd })
      const data = await res.json()
      if (res.ok && data.url) {
        if (targetField === 'challanDocument') {
          setFormData(prev => ({ ...prev, challanDocument: data.url }))
        } else {
          setPaymentData(prev => ({ ...prev, paymentReceipt: data.url }))
        }
      }
    } catch (err) {
      console.error('File upload error:', err)
    } finally {
      setUploadingDoc(false)
    }
  }

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      const payload = {
        ...formData,
        amount: Number(formData.amount) || 0,
        status: 'pending'
      }
      await ChallanRepository.save(payload)
      setShowAddDialog(false)
      fetchChallans()
      setFormData({
        vehiclePlate: 'MP09DS6685',
        vehicleModel: 'Maruti Suzuki Swift Dzire',
        challanNumber: '',
        date: format(new Date(), 'yyyy-MM-dd'),
        violation: 'Red Light Jump (RLVD)',
        location: 'Bhawarkua Square, Indore',
        amount: '500',
        driverName: 'Vinay Dobre',
        challanDocument: '',
        notes: ''
      })
    } catch (e) {
      console.error(e)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handlePaySubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeChallan || !activeChallan._id) return
    setIsSubmitting(true)
    try {
      const payload = {
        ...activeChallan,
        status: 'paid',
        paidAt: paymentData.paidAt,
        paymentMode: paymentData.paymentMode,
        paymentReceipt: paymentData.paymentReceipt,
        notes: paymentData.notes ? `${activeChallan.notes || ''} | ${paymentData.notes}` : activeChallan.notes
      }
      await ChallanRepository.update(activeChallan._id, payload)
      setShowPayDialog(false)
      setActiveChallan(null)
      fetchChallans()
    } catch (e) {
      console.error(e)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* 1. Clean Minimal Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-outline/10">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-on-surface tracking-tight">Traffic Challans</h1>
            {stats.pendingCount > 0 ? (
              <Badge className="bg-rose-500/15 text-rose-600 border border-rose-500/20 text-[10px] font-bold">
                {stats.pendingCount} Pending
              </Badge>
            ) : (
              <Badge className="bg-emerald-500/15 text-emerald-600 border border-emerald-500/20 text-[10px] font-bold">
                All Clear
              </Badge>
            )}
          </div>
          <p className="text-xs text-on-surface-variant font-medium mt-0.5">
            Swift Dzire (MP09DS6685) · Hyundai Aura (MP09BH7647) · RTO E-Challans
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            asChild
            variant="outline"
            className="h-10 px-3.5 rounded-xl border-outline/20 text-xs font-bold hover:bg-surface-container-high gap-1.5"
          >
            <a href="https://echallan.parivahan.gov.in/" target="_blank" rel="noopener noreferrer">
              Parivahan Portal <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
            </a>
          </Button>

          <Button
            onClick={() => setShowAddDialog(true)}
            className="rounded-xl bg-primary hover:bg-primary/90 text-white font-bold h-10 px-4 text-xs shadow-md shadow-primary/20 gap-1.5"
          >
            <PlusCircle className="h-4 w-4" /> Add Challan
          </Button>
        </div>
      </div>

      {/* 2. Sleek 4 KPI Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Total Challans */}
        <div className="bg-surface rounded-2xl p-4 sm:p-5 border border-outline/10 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[11px] font-bold uppercase tracking-wider">Total Notices</span>
            <FileText className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-2">
            <p className="text-2xl sm:text-3xl font-mono font-bold text-on-surface">{stats.total}</p>
            <p className="text-[11px] text-on-surface-variant font-medium mt-0.5">₹{stats.totalAmount.toLocaleString('en-IN')} logged</p>
          </div>
        </div>

        {/* Unpaid / Action Needed */}
        <div className="bg-surface rounded-2xl p-4 sm:p-5 border border-outline/10 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[11px] font-bold uppercase tracking-wider">Unpaid Dues</span>
            <ShieldAlert className="w-4 h-4 text-rose-500" />
          </div>
          <div className="mt-2">
            <p className="text-2xl sm:text-3xl font-mono font-bold text-rose-600">₹{stats.pendingAmount.toLocaleString('en-IN')}</p>
            <p className="text-[11px] text-rose-700/80 font-medium mt-0.5">{stats.pendingCount} Pending Settlement</p>
          </div>
        </div>

        {/* Settled / Paid */}
        <div className="bg-surface rounded-2xl p-4 sm:p-5 border border-outline/10 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[11px] font-bold uppercase tracking-wider">Settled Fines</span>
            <CheckCircle className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2">
            <p className="text-2xl sm:text-3xl font-mono font-bold text-emerald-600">₹{stats.paidAmount.toLocaleString('en-IN')}</p>
            <p className="text-[11px] text-emerald-700/80 font-medium mt-0.5">{stats.paidCount} Receipts Verified</p>
          </div>
        </div>

        {/* Pending by Car */}
        <div className="bg-surface rounded-2xl p-4 sm:p-5 border border-outline/10 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[11px] font-bold uppercase tracking-wider">Primary Cars</span>
            <Car className="w-4 h-4 text-primary" />
          </div>
          <div className="mt-2">
            <p className="text-sm font-mono font-bold text-on-surface">Dzire: ₹{stats.dzirePending} · Aura: ₹{stats.auraPending}</p>
            <p className="text-[11px] text-on-surface-variant font-medium mt-0.5">MP09DS6685 / MP09BH7647</p>
          </div>
        </div>
      </div>

      {/* 3. Compact Search and Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-surface rounded-2xl p-3 px-4 border border-outline/10">
        <div className="relative w-full sm:w-64">
          <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant/50" />
          <Input
            placeholder="Search challan, violation..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-9 rounded-xl bg-surface-container-low border-0 text-xs font-medium"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Select value={selectedVehicle} onValueChange={setSelectedVehicle}>
            <SelectTrigger className="h-9 w-44 rounded-xl bg-surface-container-low border-0 font-bold text-xs">
              <SelectValue placeholder="All Vehicles" />
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              <SelectItem value="all">All Vehicles</SelectItem>
              <SelectItem value="MP09DS6685">Swift Dzire (MP09DS6685)</SelectItem>
              <SelectItem value="MP09BH7647">Hyundai Aura (MP09BH7647)</SelectItem>
              {vehicles.map((v: any) => (
                v.registrationNumber && !['MP09DS6685', 'MP09BH7647'].includes(v.registrationNumber) && (
                  <SelectItem key={v._id || v.registrationNumber} value={v.registrationNumber}>
                    {v.make} {v.model} ({v.registrationNumber})
                  </SelectItem>
                )
              ))}
            </SelectContent>
          </Select>

          <Select value={selectedStatus} onValueChange={setSelectedStatus}>
            <SelectTrigger className="h-9 w-32 rounded-xl bg-surface-container-low border-0 font-bold text-xs">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
              <SelectItem value="disputed">Disputed</SelectItem>
            </SelectContent>
          </Select>

          {(selectedVehicle !== 'all' || selectedStatus !== 'all' || searchQuery) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => { setSelectedVehicle('all'); setSelectedStatus('all'); setSearchQuery(''); }}
              className="h-9 px-3 rounded-xl text-on-surface-variant hover:text-on-surface text-xs font-bold"
            >
              Reset
            </Button>
          )}
        </div>
      </div>

      {/* 4. Main Challans Table */}
      <div className="bg-surface rounded-2xl border border-outline/10 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface-container-low/60 border-b border-outline/10">
              <tr>
                <th className="px-4 py-3 text-[11px] font-bold uppercase text-on-surface-variant/70 tracking-wider">Challan & Date</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase text-on-surface-variant/70 tracking-wider">Vehicle & Driver</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase text-on-surface-variant/70 tracking-wider">Violation & Location</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase text-on-surface-variant/70 tracking-wider">Amount</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase text-on-surface-variant/70 tracking-wider">Status</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase text-on-surface-variant/70 tracking-wider text-right w-44">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline/10 text-xs">
              {filteredChallans.length > 0 ? (
                filteredChallans.map((ch) => (
                  <tr key={ch._id || ch.challanNumber} className="hover:bg-surface-container-low/40 transition-colors">
                    {/* Challan Details */}
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="font-mono font-bold text-sm text-on-surface">{ch.challanNumber}</div>
                      <div className="text-[11px] text-on-surface-variant mt-0.5">
                        {ch.date ? format(new Date(ch.date), 'dd MMM yyyy') : 'N/A'}
                      </div>
                    </td>

                    {/* Vehicle & Driver */}
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="font-mono font-bold text-xs text-primary">{ch.vehiclePlate}</div>
                      <div className="text-[11px] text-on-surface-variant mt-0.5">
                        {ch.driverName || ch.vehicleModel || 'Fleet Cab'}
                      </div>
                    </td>

                    {/* Violation & Location */}
                    <td className="px-4 py-3.5">
                      <div className="font-bold text-xs text-on-surface">{ch.violation}</div>
                      <div className="text-[11px] text-on-surface-variant mt-0.5 flex items-center gap-1">
                        <MapPin className="h-3 w-3 text-on-surface-variant/50 shrink-0" />
                        {ch.location}
                      </div>
                    </td>

                    {/* Amount */}
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="font-mono font-bold text-sm text-on-surface">
                        ₹{(ch.amount || 0).toLocaleString('en-IN')}
                      </div>
                      {ch.paidAt && (
                        <div className="text-[10px] text-emerald-600 font-semibold mt-0.5">
                          Paid {format(new Date(ch.paidAt), 'dd/MM/yy')}
                        </div>
                      )}
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      {ch.status === 'paid' ? (
                        <Badge className="bg-emerald-500/15 text-emerald-700 border-0 text-[10px] font-bold px-2.5 py-0.5">
                          Settled
                        </Badge>
                      ) : ch.status === 'disputed' ? (
                        <Badge className="bg-amber-500/15 text-amber-700 border-0 text-[10px] font-bold px-2.5 py-0.5">
                          Disputed
                        </Badge>
                      ) : (
                        <Badge className="bg-rose-500/15 text-rose-600 border-0 text-[10px] font-bold px-2.5 py-0.5">
                          Unpaid
                        </Badge>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        {ch.status === 'pending' && (
                          <Button
                            size="sm"
                            onClick={() => {
                              setActiveChallan(ch)
                              setPaymentData({
                                paidAt: format(new Date(), 'yyyy-MM-dd'),
                                paymentMode: 'Online Parivahan Portal',
                                paymentReceipt: '',
                                notes: ''
                              })
                              setShowPayDialog(true)
                            }}
                            className="h-8 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm"
                          >
                            Mark Paid
                          </Button>
                        )}

                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => { setActiveChallan(ch); setShowDetailDialog(true); }}
                          className="h-8 px-2.5 rounded-lg text-xs font-bold hover:bg-surface-container-high"
                        >
                          Details
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-on-surface-variant font-medium">
                    No traffic challans found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      {/* Add New Challan Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="rounded-[36px] max-w-xl p-8 bg-white max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black text-slate-900 tracking-tight">Add New Traffic Challan</DialogTitle>
            <DialogDescription className="text-slate-500 font-medium text-xs">
              Record e-challan issued by MP Police or Traffic Department for fleet records.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAddSubmit} className="space-y-4 mt-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Select Vehicle</Label>
                <Select
                  value={formData.vehiclePlate}
                  onValueChange={(val) => {
                    const match = vehicles.find(v => v.registrationNumber === val)
                    const model = val === 'MP09DS6685' ? 'Maruti Suzuki Swift Dzire' : val === 'MP09BH7647' ? 'Hyundai Aura' : `${match?.make || ''} ${match?.model || ''}`.trim()
                    const driver = val === 'MP09DS6685' ? 'Vinay Dobre' : val === 'MP09BH7647' ? 'Jitendra Goswami' : match?.driver?.profile?.name || ''
                    setFormData(prev => ({ ...prev, vehiclePlate: val, vehicleModel: model, driverName: driver }))
                  }}
                >
                  <SelectTrigger className="h-12 rounded-2xl bg-slate-50 border-0 font-bold">
                    <SelectValue placeholder="Choose Vehicle" />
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
                <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Challan Number</Label>
                <Input
                  required
                  placeholder="e.g. MP09-2026-XXXXX"
                  value={formData.challanNumber}
                  onChange={(e) => setFormData({ ...formData, challanNumber: e.target.value })}
                  className="h-12 rounded-2xl bg-slate-50 border-0 font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Violation Date</Label>
                <Input
                  type="date"
                  required
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="h-12 rounded-2xl bg-slate-50 border-0 font-bold"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Challan Amount (₹)</Label>
                <Input
                  type="number"
                  required
                  placeholder="500"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  className="h-12 rounded-2xl bg-slate-50 border-0 font-black text-rose-600 text-lg"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Violation Category</Label>
              <Select
                value={formData.violation}
                onValueChange={(val) => setFormData({ ...formData, violation: val })}
              >
                <SelectTrigger className="h-12 rounded-2xl bg-slate-50 border-0 font-bold">
                  <SelectValue placeholder="Select Violation" />
                </SelectTrigger>
                <SelectContent className="rounded-2xl">
                  <SelectItem value="Red Light Jump (RLVD)">Red Light Jump (RLVD)</SelectItem>
                  <SelectItem value="Over Speeding">Over Speeding</SelectItem>
                  <SelectItem value="Driving Without Seatbelt">Driving Without Seatbelt</SelectItem>
                  <SelectItem value="Improper / No Parking Zone">Improper / No Parking Zone</SelectItem>
                  <SelectItem value="Dangerous / Rash Driving">Dangerous / Rash Driving</SelectItem>
                  <SelectItem value="Without Valid PUC / Fitness">Without Valid PUC / Fitness</SelectItem>
                  <SelectItem value="Mobile Usage While Driving">Mobile Usage While Driving</SelectItem>
                  <SelectItem value="Wrong Side Driving">Wrong Side Driving</SelectItem>
                  <SelectItem value="Other Violation">Other Violation</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Location / Intersection</Label>
                <Input
                  placeholder="e.g. Bhawarkua Square, Indore"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="h-12 rounded-2xl bg-slate-50 border-0 font-bold"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Driver Responsible</Label>
                <Input
                  placeholder="e.g. Vinay Dobre"
                  value={formData.driverName}
                  onChange={(e) => setFormData({ ...formData, driverName: e.target.value })}
                  className="h-12 rounded-2xl bg-slate-50 border-0 font-bold"
                />
              </div>
            </div>

            {/* Upload Notice / Proof */}
            <div className="space-y-2 pt-2">
              <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Challan Copy / Notice Image</Label>
              <div className="flex items-center gap-3">
                <label className="flex-1 flex items-center justify-center gap-2 h-14 border-2 border-dashed border-slate-200 rounded-2xl hover:bg-slate-50 cursor-pointer transition-all text-xs font-bold text-slate-500">
                  <Upload className="h-4 w-4" />
                  {uploadingDoc ? 'Uploading...' : formData.challanDocument ? 'Replace Notice Image' : 'Upload Challan Snapshot / PDF'}
                  <input
                    type="file"
                    className="hidden"
                    accept="image/*,application/pdf"
                    onChange={(e) => handleFileUpload(e, 'challanDocument')}
                  />
                </label>
                {formData.challanDocument && (
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-14 px-4 rounded-2xl bg-emerald-50 text-emerald-600 font-bold text-xs"
                    asChild
                  >
                    <a href={formData.challanDocument} target="_blank" rel="noopener noreferrer">
                      <Eye className="h-4 w-4 mr-1" /> View
                    </a>
                  </Button>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Notes / Remarks</Label>
              <Input
                placeholder="Camera detection, driver explanation, etc."
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="h-12 rounded-2xl bg-slate-50 border-0 font-medium"
              />
            </div>

            <DialogFooter className="pt-4">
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
                disabled={isSubmitting || !formData.challanNumber || !formData.amount}
                className="h-12 px-8 rounded-2xl bg-primary text-white font-black shadow-lg"
              >
                {isSubmitting ? 'Saving...' : 'Add Challan'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Settle / Mark Paid Dialog */}
      <Dialog open={showPayDialog} onOpenChange={setShowPayDialog}>
        <DialogContent className="rounded-[36px] max-w-lg p-8 bg-white">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black text-slate-900 tracking-tight">Settle Traffic Challan</DialogTitle>
            <DialogDescription className="text-slate-500 font-medium text-xs">
              Confirm payment details for challan #{activeChallan?.challanNumber} (₹{activeChallan?.amount})
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handlePaySubmit} className="space-y-4 mt-6">
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex justify-between items-center">
              <div>
                <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Vehicle</p>
                <p className="font-black text-slate-900">{activeChallan?.vehiclePlate}</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Amount Cleared</p>
                <p className="text-xl font-black text-emerald-600">₹{activeChallan?.amount}</p>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Payment Date</Label>
              <Input
                type="date"
                required
                value={paymentData.paidAt}
                onChange={(e) => setPaymentData({ ...paymentData, paidAt: e.target.value })}
                className="h-12 rounded-2xl bg-slate-50 border-0 font-bold"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Payment Channel / Mode</Label>
              <Select
                value={paymentData.paymentMode}
                onValueChange={(val) => setPaymentData({ ...paymentData, paymentMode: val })}
              >
                <SelectTrigger className="h-12 rounded-2xl bg-slate-50 border-0 font-bold">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-2xl">
                  <SelectItem value="Online Parivahan Portal">Online Parivahan Portal</SelectItem>
                  <SelectItem value="MP Police E-Challan Web">MP Police E-Challan Web</SelectItem>
                  <SelectItem value="Lok Adalat Settlement">Lok Adalat Settlement</SelectItem>
                  <SelectItem value="Traffic Police Booth / Cash">Traffic Police Booth / Cash</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Receipt Upload */}
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Payment Receipt Proof</Label>
              <label className="flex items-center justify-center gap-2 h-14 border-2 border-dashed border-slate-200 rounded-2xl hover:bg-slate-50 cursor-pointer transition-all text-xs font-bold text-slate-500">
                <Upload className="h-4 w-4" />
                {uploadingDoc ? 'Uploading...' : paymentData.paymentReceipt ? 'Receipt Uploaded ✓' : 'Upload Receipt Screenshot'}
                <input
                  type="file"
                  className="hidden"
                  accept="image/*,application/pdf"
                  onChange={(e) => handleFileUpload(e, 'paymentReceipt')}
                />
              </label>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Transaction Ref / Notes</Label>
              <Input
                placeholder="e.g. UTR / Receipt Ref Number"
                value={paymentData.notes}
                onChange={(e) => setPaymentData({ ...paymentData, notes: e.target.value })}
                className="h-12 rounded-2xl bg-slate-50 border-0 font-medium"
              />
            </div>

            <DialogFooter className="pt-4">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setShowPayDialog(false)}
                className="h-12 rounded-2xl font-bold"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="h-12 px-8 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black shadow-lg"
              >
                {isSubmitting ? 'Updating...' : 'Confirm Payment'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Challan Detail Sheet / Dialog */}
      {showDetailDialog && activeChallan && (
        <Dialog open={showDetailDialog} onOpenChange={setShowDetailDialog}>
          <DialogContent className="rounded-[36px] max-w-lg p-8 bg-white">
            <DialogHeader>
              <div className="flex items-center justify-between">
                <div>
                  <DialogTitle className="text-2xl font-black text-slate-900 tracking-tight">Challan Details</DialogTitle>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">#{activeChallan.challanNumber}</p>
                </div>
                <Badge className={cn("border-0 text-[10px] font-black uppercase px-3 py-1", activeChallan.status === 'paid' ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600")}>
                  {activeChallan.status}
                </Badge>
              </div>
            </DialogHeader>

            <div className="space-y-6 mt-6">
              <div className="bg-slate-900 rounded-3xl p-6 text-white space-y-4">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-white/40">Vehicle Plate</p>
                    <p className="text-2xl font-black">{activeChallan.vehiclePlate}</p>
                    <p className="text-xs text-white/60 font-medium">{activeChallan.vehicleModel}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-black uppercase tracking-widest text-white/40">Challan Fine</p>
                    <p className="text-3xl font-black text-rose-400">₹{activeChallan.amount}</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-50 p-4 rounded-2xl">
                  <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Violation</p>
                  <p className="text-sm font-black text-slate-900 mt-1">{activeChallan.violation}</p>
                </div>
                <div className="bg-slate-50 p-4 rounded-2xl">
                  <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Date</p>
                  <p className="text-sm font-black text-slate-900 mt-1">{activeChallan.date ? format(new Date(activeChallan.date), 'dd MMMM yyyy') : 'N/A'}</p>
                </div>
              </div>

              <div className="bg-slate-50 p-4 rounded-2xl">
                <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Location</p>
                <p className="text-sm font-bold text-slate-700 mt-1">{activeChallan.location}</p>
              </div>

              {activeChallan.driverName && (
                <div className="bg-slate-50 p-4 rounded-2xl">
                  <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Driver Assigned</p>
                  <p className="text-sm font-bold text-slate-700 mt-1">{activeChallan.driverName}</p>
                </div>
              )}

              {activeChallan.notes && (
                <div className="bg-amber-50/60 border border-amber-100 p-4 rounded-2xl">
                  <p className="text-[10px] font-black uppercase text-amber-600 tracking-widest">Remarks</p>
                  <p className="text-xs font-semibold text-amber-900 mt-1">{activeChallan.notes}</p>
                </div>
              )}

              {/* Document attachments */}
              <div className="flex flex-col gap-2">
                {activeChallan.challanDocument && (
                  <Button variant="outline" className="w-full rounded-2xl h-12 font-bold justify-between" asChild>
                    <a href={activeChallan.challanDocument} target="_blank" rel="noopener noreferrer">
                      <span className="flex items-center gap-2"><FileText className="h-4 w-4" /> View Original Notice</span>
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  </Button>
                )}
                {activeChallan.paymentReceipt && (
                  <Button variant="outline" className="w-full rounded-2xl h-12 font-bold justify-between text-emerald-700 border-emerald-200 bg-emerald-50" asChild>
                    <a href={activeChallan.paymentReceipt} target="_blank" rel="noopener noreferrer">
                      <span className="flex items-center gap-2"><ReceiptText className="h-4 w-4" /> View Payment Receipt</span>
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  </Button>
                )}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
