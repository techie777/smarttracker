'use client'

import { useState, useEffect, useCallback, Suspense } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Plus, Edit, Trash2, Calculator, Eye } from 'lucide-react'
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { useRouter, useSearchParams } from 'next/navigation'
import { mergeWithMock, saveMockRecord, deleteMockRecord, getMockRecords, reconcileLoan } from '@/lib/mock-cache'
import { useSyncRegistry } from '@/hooks/use-sync'

interface Driver {
  _id: string
  username: string
  profile?: {
    name?: string
    phone?: string
    email?: string
  }
}

interface Loan {
  _id: string
  loanAmount: number
  agreementNumber: string
  loanProvider?: string | null
  disbursementDate?: string | Date | null
  startDate: string | Date
  firstEmiDate: string | Date
  lastEmiDate: string | Date
  monthlyEmi: number
  foreclosureCharges?: number | null
  partPaymentOption: boolean
  totalPaid: number
  remainingBalance: number
  driverId?: string | null
  driver?: Driver | null
  totalEmi?: number
  paidEmis?: number
  remainingEmis?: number
  roi?: number | null
  processingFee?: number | null
  totalRepaymentAmount?: number | null
  createdAt: string
  updatedAt?: string
}

export default function LoansPage() {
  return (
    <Suspense fallback={<div className="flex justify-center items-center h-64 text-slate-400 font-bold uppercase tracking-widest animate-pulse">Syncing Loan Ledger...</div>}>
      <LoansContent />
    </Suspense>
  )
}

function LoansContent() {
  const [loans, setLoans] = useState<Loan[]>([])
  const [drivers, setDrivers] = useState<Driver[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [selectedLoan, setSelectedLoan] = useState<Loan | null>(null)
  const [showLoanDetail, setShowLoanDetail] = useState(false)
  const [editingLoan, setEditingLoan] = useState<Loan | null>(null)
  const [showEditDialog, setShowEditDialog] = useState(false)
  
  // Confirmation state
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  
  const searchParams = useSearchParams()

  const [formData, setFormData] = useState({
    loanAmount: '',
    agreementNumber: '',
    loanProvider: '',
    disbursementDate: '',
    startDate: '',
    firstEmiDate: '',
    lastEmiDate: '',
    monthlyEmi: '',
    foreclosureCharges: '',
    partPaymentOption: false,
    driverId: ''
  })

  const fetchLoans = useCallback(async () => {
    try {
      const response = await fetch('/api/loans')
      const data = await response.json()
      const isDemo = response.headers.get('X-Is-Demo-Data') === 'true'
      // Merge server results with any locally created mock records
      const rawLoans = mergeWithMock('loans', data, isDemo)
      
      // SENIOR FIX: Global Data Reconciliation
      const reconciledLoans = rawLoans.map(loan => reconcileLoan(loan))

      setLoans(reconciledLoans)
    } catch (error) {
      console.error('Failed to fetch loans:', error)
      setLoans(mergeWithMock('loans', []))
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchDrivers = useCallback(async () => {
    try {
      const response = await fetch('/api/users')
      const data = await response.json()
      const isDemo = response.headers.get('X-Is-Demo-Data') === 'true'
      const serverDrivers = data.filter((user: any) => user.role === 'driver' || user.role === 'cab_vendor')
      setDrivers(mergeWithMock('drivers', serverDrivers, isDemo))
    } catch (error) {
      console.error('Failed to fetch drivers:', error)
      setDrivers([])
    }
  }, [])

  const syncAll = useCallback(() => {
    fetchLoans()
    fetchDrivers()
  }, [fetchLoans, fetchDrivers])

  useEffect(() => {
    fetchLoans()
    fetchDrivers()
    
    // PERMANENT CLEANUP: Purge all mock loans to ensure only synced DB data is shown
    if (typeof window !== 'undefined') {
      const mockLoans = getMockRecords('loans')
      if (mockLoans.length > 0) {
        console.log('Frontend Cleanup: Purging mock loans to sync with DB')
        mockLoans.forEach(l => deleteMockRecord('loans', l._id))
        fetchLoans()
      }
    }

    if (searchParams?.get('add') === 'true') {
      setShowAddDialog(true)
    }
  }, [searchParams, fetchLoans, fetchDrivers])

  // SENIOR FIX: Live-Sync Registration
  useSyncRegistry(syncAll, ['loans', 'users', 'drivers'])


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      const response = await fetch('/api/loans', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      })

      if (response.ok) {
        const newLoan = await response.json()
        const cleanedLoan = reconcileLoan(newLoan) as Loan
        
        // Save to local mock cache to ensure visibility even if re-fetch is empty
        saveMockRecord('loans', cleanedLoan)
        
        // Optimistically update local state for instant visibility
        setLoans(prev => [cleanedLoan, ...prev])
        
        setShowAddDialog(false)
        setFormData({
          loanAmount: '',
          agreementNumber: '',
          loanProvider: '',
          disbursementDate: '',
          startDate: '',
          firstEmiDate: '',
          lastEmiDate: '',
          monthlyEmi: '',
          foreclosureCharges: '',
          partPaymentOption: false,
          driverId: ''
        })
      }
    } catch (error) {
      console.error('Failed to create loan:', error)
    }
  }

  const handleDeleteLoan = async () => {
    if (!deletingId) return

    try {
      const response = await fetch(`/api/loans/${deletingId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        deleteMockRecord('loans', deletingId)
        setLoans(prev => prev.filter(loan => loan._id !== deletingId))
        setShowDeleteConfirm(false)
        setDeletingId(null)
      }
    } catch (error) {
      console.error('Failed to delete loan:', error)
    }
  }

  const handleViewLoan = (loan: Loan) => {
    setSelectedLoan(loan)
    setShowLoanDetail(true)
  }

  const handlePayEMI = async () => {
    if (!selectedLoan) return

    try {
      const response = await fetch('/api/loans', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          loanId: selectedLoan._id,
          amount: selectedLoan.monthlyEmi,
          type: 'emi'
        }),
      })

      if (response.ok) {
        const updatedLoan = await response.json()
        setSelectedLoan(updatedLoan)
        
        // Update the loan in the main list
        setLoans(prev => prev.map(loan => 
          loan._id === updatedLoan._id ? updatedLoan : loan
        ))
      }
    } catch (error) {
      console.error('Failed to update loan:', error)
    }
  }

  const handleEditLoan = (loan: Loan) => {
    setEditingLoan(loan)
    setShowEditDialog(true)
  }

  const handleUpdateLoan = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingLoan) return

    try {
      const response = await fetch(`/api/loans/${editingLoan._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(editingLoan),
      })

      if (response.ok) {
        const updatedLoanFromDb = await response.json()
        let cleanedLoan = reconcileLoan(updatedLoanFromDb) as Loan
        
        // Populate driver locally if server didn't (e.g. in demo/mock mode)
        if (!cleanedLoan.driver && cleanedLoan.driverId) {
          const matchedDriver = drivers.find(d => d._id === cleanedLoan.driverId)
          if (matchedDriver) {
            cleanedLoan = { ...cleanedLoan, driver: matchedDriver }
          }
        }
        
        // Persist to local mock cache for demo mode reliability
        saveMockRecord('loans', cleanedLoan)
        
        setLoans(prev => prev.map(loan => 
          loan._id === cleanedLoan._id ? cleanedLoan : loan
        ))
        setShowEditDialog(false)
        setEditingLoan(null)
      }
    } catch (error) {
      console.error('Failed to update loan:', error)
    }
  }

  const formatInputDate = (value?: string | Date | null) => {
    if (!value) return ''
    return new Date(value).toISOString().substring(0, 10)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN')
  }

  const formatCurrency = (amount: any) => {
    const val = Number(amount?.toString().replace(/[^0-9.]/g, '')) || 0
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
    }).format(isNaN(val) ? 0 : val)
  }

  if (loading) {
    return <div className="flex justify-center items-center h-64">Loading...</div>
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h1 className="text-2xl font-bold text-on-surface tracking-tight">Loan Tracker</h1>
          <p className="text-sm text-on-surface-variant">Manage your personal loans and EMI schedules</p>
        </div>
        
        <Sheet open={showAddDialog} onOpenChange={setShowAddDialog}>
          <SheetTrigger asChild>
            <Button size="sm" className="rounded-xl shadow-lumina-button">
              <Plus className="mr-2 h-4 w-4" />
              Add Loan
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="sm:max-w-md border-l bg-surface-container-low shadow-2xl">
            <SheetHeader className="mb-8">
              <SheetTitle className="text-2xl font-bold tracking-tight text-on-surface">Add New Loan</SheetTitle>
              <SheetDescription className="text-on-surface-variant">
                Enter the loan agreement details to begin tracking EMI schedules.
              </SheetDescription>
            </SheetHeader>
            
            <form onSubmit={handleSubmit} className="space-y-6 pt-2">
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="loanAmount" className="text-xs font-bold uppercase tracking-wider text-slate-400">Loan Amount</Label>
                    <Input
                      id="loanAmount"
                      type="number"
                      placeholder="e.g. 500000"
                      value={formData.loanAmount}
                      onChange={(e) => setFormData({ ...formData, loanAmount: e.target.value })}
                      required
                      className="rounded-xl h-12 border-slate-200 focus:border-primary focus:ring-primary/20 bg-white"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="agreementNumber" className="text-xs font-bold uppercase tracking-wider text-slate-400">Agreement No.</Label>
                    <Input
                      id="agreementNumber"
                      placeholder="KKBK12345678"
                      value={formData.agreementNumber}
                      onChange={(e) => setFormData({ ...formData, agreementNumber: e.target.value })}
                      required
                      className="rounded-xl h-12 border-slate-200 focus:border-primary focus:ring-primary/20 bg-white"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="loanProvider" className="text-xs font-bold uppercase tracking-wider text-slate-400">Bank Name</Label>
                    <Input
                      id="loanProvider"
                      placeholder="e.g. State Bank of India"
                      value={formData.loanProvider}
                      onChange={(e) => setFormData({ ...formData, loanProvider: e.target.value })}
                      className="rounded-xl h-12 border-slate-200 focus:border-primary focus:ring-primary/20 bg-white"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="driverId" className="text-xs font-bold uppercase tracking-wider text-slate-400">Assign Rider</Label>
                    <Select value={formData.driverId} onValueChange={(v) => setFormData({ ...formData, driverId: v })}>
                      <SelectTrigger className="h-12 rounded-xl bg-white focus:ring-primary/20">
                        <SelectValue placeholder="Unassigned" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="unassigned">Unassigned</SelectItem>
                        {drivers.map(driver => (
                          <SelectItem key={driver._id} value={driver._id}>
                            {driver.profile?.name || driver.username}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="disbursementDate" className="text-xs font-bold uppercase tracking-wider text-slate-400">Date of Disbursement</Label>
                    <Input
                      id="disbursementDate"
                      type="date"
                      value={formData.disbursementDate}
                      onChange={(e) => setFormData({ ...formData, disbursementDate: e.target.value })}
                      className="rounded-xl h-12 border-slate-200 bg-white"
                    />
                  </div>
                </div>
                
                <div className="space-y-4 pt-2">
                  <div className="space-y-2">
                    <Label htmlFor="startDate" className="text-xs font-bold uppercase tracking-wider text-slate-400">Loan Start Date</Label>
                    <Input
                      id="startDate"
                      type="date"
                      value={formData.startDate}
                      onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                      required
                      className="rounded-xl h-12 border-slate-200 bg-white"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="firstEmiDate" className="text-xs font-bold uppercase tracking-wider text-slate-400">First EMI</Label>
                      <Input
                        id="firstEmiDate"
                        type="date"
                        value={formData.firstEmiDate}
                        onChange={(e) => setFormData({ ...formData, firstEmiDate: e.target.value })}
                        required
                        className="rounded-xl h-12 border-slate-200 bg-white"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="lastEmiDate" className="text-xs font-bold uppercase tracking-wider text-slate-400">Last EMI</Label>
                      <Input
                        id="lastEmiDate"
                        type="date"
                        value={formData.lastEmiDate}
                        onChange={(e) => setFormData({ ...formData, lastEmiDate: e.target.value })}
                        required
                        className="rounded-xl h-12 border-slate-200 bg-white"
                      />
                    </div>
                  </div>
                </div>
                
                <div className="space-y-2 pt-2">
                  <Label htmlFor="monthlyEmi" className="text-xs font-bold uppercase tracking-wider text-slate-400">Monthly EMI (INR)</Label>
                  <Input
                    id="monthlyEmi"
                    type="number"
                    placeholder="e.g. 15000"
                    value={formData.monthlyEmi}
                    onChange={(e) => setFormData({ ...formData, monthlyEmi: e.target.value })}
                    required
                    className="rounded-xl h-12 border-slate-200 focus:border-primary focus:ring-primary/20 bg-white"
                  />
                </div>
                
                <div className="space-y-4 pt-2">
                  <div className="space-y-2">
                    <Label htmlFor="foreclosureCharges" className="text-xs font-bold uppercase tracking-wider text-slate-400">Foreclosure Charges (INR)</Label>
                    <Input
                      id="foreclosureCharges"
                      type="number"
                      placeholder="e.g. 5000"
                      value={formData.foreclosureCharges}
                      onChange={(e) => setFormData({ ...formData, foreclosureCharges: e.target.value })}
                      className="rounded-xl h-12 border-slate-200 focus:border-primary focus:ring-primary/20 bg-white"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label className="text-xs font-bold uppercase tracking-wider text-slate-400">Part Payment Option</Label>
                    <div className="flex items-center space-x-4">
                      <label className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="radio"
                          name="partPaymentOption"
                          checked={formData.partPaymentOption === true}
                          onChange={() => setFormData({ ...formData, partPaymentOption: true })}
                          className="w-4 h-4 text-primary focus:ring-primary border-slate-300"
                        />
                        <span className="text-sm text-slate-700">Yes</span>
                      </label>
                      <label className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="radio"
                          name="partPaymentOption"
                          checked={formData.partPaymentOption === false}
                          onChange={() => setFormData({ ...formData, partPaymentOption: false })}
                          className="w-4 h-4 text-primary focus:ring-primary border-slate-300"
                        />
                        <span className="text-sm text-slate-700">No</span>
                      </label>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="flex flex-col gap-3 pt-8 pb-10">
                <Button type="submit" className="h-12 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-base shadow-lg shadow-primary/20 transition-all">
                  Create Loan Record
                </Button>
                <Button type="button" variant="ghost" onClick={() => setShowAddDialog(false)} className="h-12 rounded-xl text-on-surface-variant font-medium">
                  Discard Changes
                </Button>
              </div>
            </form>
          </SheetContent>
        </Sheet>

        {/* Loan Detail Sheet */}
        <Sheet open={showLoanDetail} onOpenChange={setShowLoanDetail}>
          <SheetContent side="right" className="sm:max-w-2xl border-l bg-surface-container-low shadow-2xl overflow-y-auto">
            <SheetHeader className="mb-8">
              <SheetTitle className="text-2xl font-bold tracking-tight text-on-surface">Loan Details</SheetTitle>
              <SheetDescription className="text-on-surface-variant">
                Comprehensive view of your loan information and payment progress.
              </SheetDescription>
            </SheetHeader>
            
            {selectedLoan && (
              <div className="space-y-8">
                {/* Loan Summary Card */}
                <div className="bg-primary/5 p-6 rounded-xl border border-primary/20">
                  <h3 className="text-lg font-bold text-on-surface mb-4">Loan Summary</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-on-surface-variant">Agreement No.</p>
                      <p className="font-semibold text-on-surface">{selectedLoan.agreementNumber}</p>
                    </div>
                    <div>
                      <p className="text-sm text-on-surface-variant">Loan Amount</p>
                      <p className="font-semibold text-on-surface">{formatCurrency(selectedLoan.loanAmount)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-on-surface-variant">Monthly EMI</p>
                      <p className="font-semibold text-on-surface">{formatCurrency(selectedLoan.monthlyEmi)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-on-surface-variant">Status</p>
                      <Badge 
                        variant="secondary"
                        className={cn(
                          "text-[10px] px-2 py-0.5 font-bold uppercase tracking-wider rounded-md border-0",
                          selectedLoan.remainingBalance === 0 
                            ? "bg-emerald-50 text-emerald-600" 
                            : "bg-primary/5 text-primary"
                        )}
                      >
                        {selectedLoan.remainingBalance === 0 ? "Completed" : "Active"}
                      </Badge>
                    </div>
                  </div>
                </div>

                {/* Loan Provider Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-bold text-on-surface">Loan Provider Information</h3>
                  <div className="grid grid-cols-1 gap-4">
                    <div>
                      <p className="text-sm text-on-surface-variant">Bank Name</p>
                      <p className="font-semibold text-on-surface">
                        {selectedLoan.loanProvider || 'Not specified'}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-on-surface-variant">Date of Disbursement</p>
                      <p className="font-semibold text-on-surface">
                        {selectedLoan.disbursementDate ? formatDate(selectedLoan.disbursementDate.toString()) : 'Not specified'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* EMI Schedule */}
                <div className="space-y-4">
                  <h3 className="text-lg font-bold text-on-surface">EMI Schedule</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-on-surface-variant">Date of First EMI</p>
                      <p className="font-semibold text-on-surface">{selectedLoan.firstEmiDate ? formatDate(selectedLoan.firstEmiDate.toString()) : 'Not specified'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-on-surface-variant">Date of Last EMI</p>
                      <p className="font-semibold text-on-surface">{selectedLoan.lastEmiDate ? formatDate(selectedLoan.lastEmiDate.toString()) : 'Not specified'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-on-surface-variant">Total EMI</p>
                      <p className="font-semibold text-on-surface">
                        {selectedLoan.totalEmi}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-on-surface-variant">Paid EMIs</p>
                      <p className="font-semibold text-on-surface">
                        {selectedLoan.paidEmis}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-on-surface-variant">Remaining EMIs</p>
                      <p className="font-semibold text-on-surface">
                        {selectedLoan.remainingEmis}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-on-surface-variant">Total Remaining to Pay</p>
                      <p className="font-semibold text-on-surface">{formatCurrency(selectedLoan.remainingBalance)}</p>
                    </div>
                  </div>
                </div>

                {/* Additional Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-bold text-on-surface">Additional Information</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-on-surface-variant">Foreclosure Charges</p>
                      <p className="font-semibold text-on-surface">
                        {selectedLoan.foreclosureCharges !== undefined && selectedLoan.foreclosureCharges !== null ? formatCurrency(selectedLoan.foreclosureCharges) : 'Not specified'}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-on-surface-variant">Part Payment Option</p>
                      <p className="font-semibold text-on-surface">
                        {selectedLoan.partPaymentOption !== undefined ? (selectedLoan.partPaymentOption ? 'Yes' : 'No') : 'Not specified'}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-on-surface-variant">Rate of Interest (ROI)</p>
                      <p className="font-semibold text-on-surface">
                        {selectedLoan.roi ? `${selectedLoan.roi}%` : 'Not specified'}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-on-surface-variant">Processing Fee</p>
                      <p className="font-semibold text-on-surface">
                        {selectedLoan.processingFee !== undefined && selectedLoan.processingFee !== null ? formatCurrency(selectedLoan.processingFee) : 'Not specified'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Payment Progress */}
                <div className="space-y-4">
                  <h3 className="text-lg font-bold text-on-surface">Payment Progress</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-on-surface-variant">Progress</span>
                      <span className="font-semibold text-on-surface">
                        {Math.round((selectedLoan.totalPaid / selectedLoan.loanAmount) * 100)}%
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
                      <div 
                        className="bg-primary h-3 rounded-full transition-all duration-500 ease-out"
                        style={{ width: `${Math.min((selectedLoan.totalPaid / selectedLoan.loanAmount) * 100, 100)}%` }}
                      />
                    </div>
                  </div>
                  
                  {/* Pie Chart */}
                  <div className="bg-surface-container p-6 rounded-2xl border border-outline/5 shadow-inner">
                    <div className="h-[250px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={[
                              { name: 'Paid Amount', value: selectedLoan.totalPaid },
                              { name: 'Remaining Balance', value: selectedLoan.remainingBalance }
                            ]}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={80}
                            paddingAngle={5}
                            dataKey="value"
                            stroke="none"
                          >
                            <Cell fill="var(--primary)" />
                            <Cell fill="rgba(var(--primary-rgb), 0.1)" />
                          </Pie>
                          <Tooltip 
                            contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                            formatter={(value: any) => formatCurrency(Number(value))} 
                          />
                          <Legend verticalAlign="bottom" height={36}/>
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 mt-4">
                    <div className="bg-primary/5 p-4 rounded-xl border border-primary/10">
                      <p className="text-xs text-on-surface-variant font-bold uppercase tracking-wider mb-1">Total Paid</p>
                      <p className="text-xl font-bold text-primary">{formatCurrency(selectedLoan.totalPaid)}</p>
                    </div>
                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                      <p className="text-xs text-on-surface-variant font-bold uppercase tracking-wider mb-1">Remaining</p>
                      <p className="text-xl font-bold text-on-surface">{formatCurrency(selectedLoan.remainingBalance)}</p>
                    </div>
                  </div>
                  
                  {selectedLoan.remainingBalance > 0 && (
                    <div className="mt-8 pt-8 border-t border-outline/10">
                      <Button 
                        onClick={handlePayEMI}
                        className="w-full h-14 rounded-2xl bg-primary hover:bg-primary-hover text-white font-bold text-lg shadow-xl shadow-primary/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
                      >
                        Pay EMI - {formatCurrency(selectedLoan.monthlyEmi)}
                      </Button>
                      <p className="text-xs text-on-surface-variant text-center mt-3 font-medium">
                        Clicking this will record the next monthly installment
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </SheetContent>
        </Sheet>

        <Sheet open={showEditDialog} onOpenChange={setShowEditDialog}>
          <SheetContent side="right" className="sm:max-w-md border-l bg-surface-container-low shadow-2xl">
            <SheetHeader className="mb-8">
              <SheetTitle className="text-2xl font-bold tracking-tight text-on-surface">Edit Loan</SheetTitle>
              <SheetDescription className="text-on-surface-variant">
                Update loan details and save changes.
              </SheetDescription>
            </SheetHeader>

            {editingLoan ? (
              <form onSubmit={handleUpdateLoan} className="space-y-6 pt-2">
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="editAgreementNumber" className="text-xs font-bold uppercase tracking-wider text-slate-400">Agreement No.</Label>
                      <Input
                        id="editAgreementNumber"
                        value={editingLoan.agreementNumber}
                        onChange={(e) => setEditingLoan({ ...editingLoan, agreementNumber: e.target.value })}
                        required
                        className="rounded-xl h-12 border-slate-200 focus:border-primary focus:ring-primary/20 bg-white"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="editLoanAmount" className="text-xs font-bold uppercase tracking-wider text-slate-400">Loan Amount</Label>
                      <Input
                        id="editLoanAmount"
                        type="number"
                        value={editingLoan.loanAmount}
                        onChange={(e) => setEditingLoan({ ...editingLoan, loanAmount: Number(e.target.value) })}
                        required
                        className="rounded-xl h-12 border-slate-200 focus:border-primary focus:ring-primary/20 bg-white"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="editLoanProvider" className="text-xs font-bold uppercase tracking-wider text-slate-400">Bank Name</Label>
                      <Input
                        id="editLoanProvider"
                        value={editingLoan.loanProvider || ''}
                        onChange={(e) => setEditingLoan({ ...editingLoan, loanProvider: e.target.value })}
                        className="rounded-xl h-12 border-slate-200 focus:border-primary focus:ring-primary/20 bg-white"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="editDriverId" className="text-xs font-bold uppercase tracking-wider text-slate-400">Assign Rider</Label>
                      <Select value={editingLoan.driverId || 'unassigned'} onValueChange={(v) => setEditingLoan({ ...editingLoan, driverId: v === 'unassigned' ? '' : v })}>
                        <SelectTrigger className="h-12 rounded-xl bg-white focus:ring-primary/20">
                          <SelectValue placeholder="Unassigned" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="unassigned">Unassigned</SelectItem>
                          {drivers.map(driver => (
                            <SelectItem key={driver._id} value={driver._id}>
                              {driver.profile?.name || driver.username}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="editDisbursementDate" className="text-xs font-bold uppercase tracking-wider text-slate-400">Date of Disbursement</Label>
                      <Input
                        id="editDisbursementDate"
                        type="date"
                        value={formatInputDate(editingLoan.disbursementDate)}
                        onChange={(e) => setEditingLoan({ ...editingLoan, disbursementDate: e.target.value ? new Date(e.target.value) : undefined })}
                        className="rounded-xl h-12 border-slate-200 bg-white"
                      />
                    </div>
                  </div>

                  <div className="space-y-4 pt-2">
                    <div className="space-y-2">
                      <Label htmlFor="editStartDate" className="text-xs font-bold uppercase tracking-wider text-slate-400">Loan Start Date</Label>
                      <Input
                        id="editStartDate"
                        type="date"
                        value={formatInputDate(editingLoan.startDate)}
                        onChange={(e) => setEditingLoan({ ...editingLoan, startDate: new Date(e.target.value) })}
                        required
                        className="rounded-xl h-12 border-slate-200 bg-white"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="editFirstEmiDate" className="text-xs font-bold uppercase tracking-wider text-slate-400">First EMI</Label>
                        <Input
                          id="editFirstEmiDate"
                          type="date"
                          value={formatInputDate(editingLoan.firstEmiDate)}
                          onChange={(e) => setEditingLoan({ ...editingLoan, firstEmiDate: new Date(e.target.value) })}
                          required
                          className="rounded-xl h-12 border-slate-200 bg-white"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="editLastEmiDate" className="text-xs font-bold uppercase tracking-wider text-slate-400">Last EMI</Label>
                        <Input
                          id="editLastEmiDate"
                          type="date"
                          value={formatInputDate(editingLoan.lastEmiDate)}
                          onChange={(e) => setEditingLoan({ ...editingLoan, lastEmiDate: new Date(e.target.value) })}
                          required
                          className="rounded-xl h-12 border-slate-200 bg-white"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2 pt-2">
                    <Label htmlFor="editMonthlyEmi" className="text-xs font-bold uppercase tracking-wider text-slate-400">Monthly EMI (INR)</Label>
                    <Input
                      id="editMonthlyEmi"
                      type="number"
                      value={editingLoan.monthlyEmi}
                      onChange={(e) => setEditingLoan({ ...editingLoan, monthlyEmi: Number(e.target.value) })}
                      required
                      className="rounded-xl h-12 border-slate-200 focus:border-primary focus:ring-primary/20 bg-white"
                    />
                  </div>

                  <div className="space-y-4 pt-2">
                    <div className="space-y-2">
                      <Label htmlFor="editForeclosureCharges" className="text-xs font-bold uppercase tracking-wider text-slate-400">Foreclosure Charges (INR)</Label>
                      <Input
                        id="editForeclosureCharges"
                        type="number"
                        value={editingLoan.foreclosureCharges ?? ''}
                        onChange={(e) => setEditingLoan({ ...editingLoan, foreclosureCharges: e.target.value ? Number(e.target.value) : undefined })}
                        className="rounded-xl h-12 border-slate-200 focus:border-primary focus:ring-primary/20 bg-white"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label className="text-xs font-bold uppercase tracking-wider text-slate-400">Part Payment Option</Label>
                      <div className="flex items-center space-x-4">
                        <label className="flex items-center space-x-2 cursor-pointer">
                          <input
                            type="radio"
                            name="editPartPaymentOption"
                            checked={editingLoan.partPaymentOption === true}
                            onChange={() => setEditingLoan({ ...editingLoan, partPaymentOption: true })}
                            className="w-4 h-4 text-primary focus:ring-primary border-slate-300"
                          />
                          <span className="text-sm text-slate-700">Yes</span>
                        </label>
                        <label className="flex items-center space-x-2 cursor-pointer">
                          <input
                            type="radio"
                            name="editPartPaymentOption"
                            checked={editingLoan.partPaymentOption === false}
                            onChange={() => setEditingLoan({ ...editingLoan, partPaymentOption: false })}
                            className="w-4 h-4 text-primary focus:ring-primary border-slate-300"
                          />
                          <span className="text-sm text-slate-700">No</span>
                        </label>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-3 pt-8 pb-10">
                  <Button type="submit" className="h-12 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-base shadow-lg shadow-primary/20 transition-all">
                    Save Changes
                  </Button>
                  <Button type="button" variant="ghost" onClick={() => {
                    setShowEditDialog(false)
                    setEditingLoan(null)
                  }} className="h-12 rounded-xl text-slate-500 font-medium">
                    Cancel
                  </Button>
                </div>
              </form>
            ) : (
              <div className="p-6 text-slate-500">Select a loan to edit.</div>
            )}
          </SheetContent>
        </Sheet>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
        <div className="bg-surface p-6 rounded-xl shadow-lumina-card border border-outline/10 group hover:shadow-xl transition-all">
          <div className="flex justify-between items-start mb-4">
            <div className="bg-primary/10 text-primary w-10 h-10 rounded-xl flex items-center justify-center shrink-0">
              <Calculator className="h-5 w-5" />
            </div>
          </div>
          <div className="text-on-surface-variant font-medium text-sm mb-1">Total Loans</div>
          <div className="text-3xl font-bold text-on-surface font-mono tracking-tight">{loans.length}</div>
        </div>
        
        <div className="bg-surface p-6 rounded-xl shadow-lumina-card border border-outline/10 group hover:shadow-xl transition-all">
          <div className="flex justify-between items-start mb-4">
            <div className="bg-error/10 text-error w-10 h-10 rounded-xl flex items-center justify-center shrink-0">
              <Calculator className="h-5 w-5" />
            </div>
          </div>
          <div className="text-on-surface-variant font-medium text-sm mb-1">Total Outstanding</div>
          <div className="text-3xl font-bold text-on-surface font-mono tracking-tight">
            {formatCurrency(loans.reduce((acc, curr) => {
              const val = Number(curr.remainingBalance?.toString().replace(/[^0-9.]/g, '')) || 0
              return acc + (isNaN(val) ? 0 : val)
            }, 0))}
          </div>
        </div>
        
        <div className="bg-surface p-6 rounded-xl shadow-lumina-card border border-outline/10 group hover:shadow-xl transition-all">
          <div className="flex justify-between items-start mb-4">
            <div className="bg-emerald-50 text-emerald-600 w-10 h-10 rounded-xl flex items-center justify-center shrink-0">
              <Calculator className="h-5 w-5" />
            </div>
          </div>
          <div className="text-on-surface-variant font-medium text-sm mb-1">Total Paid</div>
          <div className="text-3xl font-bold text-on-surface font-mono tracking-tight">
            {formatCurrency(loans.reduce((acc, curr) => {
              const val = Number(curr.totalPaid?.toString().replace(/[^0-9.]/g, '')) || 0
              return acc + (isNaN(val) ? 0 : val)
            }, 0))}
          </div>
        </div>
      </div>

      <div className="bg-surface rounded-xl shadow-lumina-card border border-outline/10 overflow-hidden">
        <div className="p-6 border-b border-outline/10 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-on-surface">All Loans</h2>
            <p className="text-sm text-on-surface-variant">Track your loan progress and EMI payments</p>
          </div>
        </div>
        <div className="p-0">
          {loans.length === 0 ? (
            <div className="text-center py-12">
              <Calculator className="mx-auto h-12 w-12 text-slate-300" />
              <h3 className="mt-2 text-sm font-medium text-slate-900">No loans</h3>
              <p className="mt-1 text-sm text-slate-500">
                Get started by adding your first loan.
              </p>
              <div className="mt-6">
                <Button variant="outline" size="sm" onClick={() => setShowAddDialog(true)} className="rounded-xl">
                  <Plus className="mr-2 h-4 w-4" />
                  Add Loan
                </Button>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto scrollbar-thin scrollbar-thumb-outline/10">
              <table className="w-full min-w-[1000px] text-sm text-left border-collapse">

                <thead>
                  <tr className="border-b border-outline/10 bg-surface-container-low/50">
                    <th className="px-6 h-10 text-xs uppercase tracking-wider font-semibold text-on-surface-variant">Agreement No.</th>
                    <th className="px-6 h-10 text-xs uppercase tracking-wider font-semibold text-on-surface-variant">Driver</th>
                    <th className="px-6 h-10 text-xs uppercase tracking-wider font-semibold text-on-surface-variant text-right">Loan Amount</th>
                    <th className="px-6 h-10 text-xs uppercase tracking-wider font-semibold text-on-surface-variant text-right">Monthly EMI</th>
                    <th className="px-6 h-10 text-xs uppercase tracking-wider font-semibold text-on-surface-variant text-right">Total Paid</th>
                    <th className="px-6 h-10 text-xs uppercase tracking-wider font-semibold text-on-surface-variant text-right">Remaining</th>
                    <th className="px-6 h-10 text-xs uppercase tracking-wider font-semibold text-on-surface-variant">Status</th>
                    <th className="px-6 h-10 w-16"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loans.map((loan) => (
                    <tr key={loan._id} className="h-12 hover:bg-surface-container-low transition-colors group">
                      <td className="px-6 font-medium text-on-surface">{loan.agreementNumber}</td>
                      <td className="px-6 text-on-surface-variant">
                        {loan.driver ? loan.driver.profile?.name || loan.driver.username : 'Unassigned'}
                      </td>
                      <td className="px-6 font-mono text-on-surface text-right">{formatCurrency(loan.loanAmount)}</td>
                      <td className="px-6 font-mono text-on-surface text-right">{formatCurrency(loan.monthlyEmi)}</td>
                      <td className="px-6 font-mono text-emerald-600 text-right">{formatCurrency(loan.totalPaid)}</td>
                      <td className="px-6 font-mono text-red-600 text-right">{formatCurrency(loan.remainingBalance)}</td>
                      <td className="px-6">
                        <Badge 
                          variant="secondary"
                          className={cn(
                            "text-[10px] px-2 py-0.5 font-bold uppercase tracking-wider rounded-md border-0",
                            loan.remainingBalance === 0 
                              ? "bg-emerald-50 text-emerald-600" 
                              : "bg-primary/5 text-primary"
                          )}
                        >
                          {loan.remainingBalance === 0 ? "Completed" : "Active"}
                        </Badge>
                      </td>
                      <td className="px-6">
                        <div className="flex items-center justify-end gap-2">
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => handleViewLoan(loan)}
                            className="h-8 w-8 p-0 hover:bg-blue-50 rounded-lg group"
                          >
                            <Eye className="h-4 w-4 text-slate-400 group-hover:text-blue-500" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => handleEditLoan(loan)}
                            className="h-8 w-8 p-0 hover:bg-slate-100 rounded-lg"
                          >
                            <Edit className="h-4 w-4 text-slate-400" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="h-8 w-8 p-0 hover:bg-error/10 text-error rounded-lg" 
                            onClick={(e) => {
                              e.stopPropagation()
                              setDeletingId(loan._id)
                              setShowDeleteConfirm(true)
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Delete Confirmation Sheet */}
      <Sheet open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <SheetContent side="bottom" className="h-[280px] border-t bg-surface shadow-2xl rounded-t-[32px]">
          <SheetHeader className="sr-only">
            <SheetTitle>Terminate Loan Record</SheetTitle>
            <SheetDescription>Permanently remove this financial record from the ledger.</SheetDescription>
          </SheetHeader>
          <div className="max-w-md mx-auto h-full flex flex-col justify-center space-y-8 p-6 text-center">
             <div className="space-y-2">
                <h3 className="text-2xl font-black text-on-surface">Delete Loan Record?</h3>
                <p className="text-sm font-bold text-on-surface-variant/60">This will remove the loan and its entire payment history from the master ledger.</p>
             </div>
             <div className="grid grid-cols-2 gap-4">
                <Button variant="ghost" className="h-14 rounded-2xl font-bold" onClick={() => setShowDeleteConfirm(false)}>
                   Keep Record
                </Button>
                <Button className="h-14 rounded-2xl bg-error text-white font-black uppercase tracking-widest text-xs hover:bg-error/90 shadow-lg shadow-error/20" onClick={handleDeleteLoan}>
                   Confirm Delete
                </Button>
             </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}
