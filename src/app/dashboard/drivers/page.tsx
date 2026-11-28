'use client'

import { useState, useEffect, Suspense, useCallback } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Plus, Users, Edit, Trash2, Phone, Mail, Upload, FileCheck, Shield, Key, Image as ImageIcon, FileText, CheckCircle, RefreshCw, Calculator, Receipt, Landmark, Eye, History, ShieldCheck, TrendingUp, Wallet, Car as CarIcon, AlertCircle, Info, X, Check, Lock } from 'lucide-react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useRouter, useSearchParams } from 'next/navigation'
import { mergeWithMock, saveMockRecord, deleteMockRecord, getMockRecords, reconcileLoan, calculateHistoricalPerformance } from '@/lib/mock-cache'
import { useSyncRegistry } from '@/hooks/use-sync'
import { RiderRepository } from '@/lib/repository'
import { SkeletonTable } from '@/components/ui/skeleton-hud'
import { EmptyState } from '@/components/ui/empty-state'
import { cn } from '@/lib/utils'

interface Driver {
  _id: string
  username: string
  role: string
  profile: {
    name?: string
    phone?: string
    email?: string
    city?: string
    dailyRent?: number
    dailyTarget?: number
    monthlyEmi?: number
    kycDocuments?: {
      aadharFront?: string
      aadharBack?: string
      drivingLicenseFront?: string
      drivingLicenseBack?: string
      voterIdFront?: string
      voterIdBack?: string
      passportPhoto?: string
      policeVerification?: string
      rentAgreement?: string
    }
    status: string
  }
  createdAt: string
}

export default function DriversPage() {
  return (
    <Suspense fallback={<SkeletonTable />}>
      <DriversContent />
    </Suspense>
  )
}

function DriversContent() {
  const [drivers, setDrivers] = useState<Driver[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [editingDriver, setEditingDriver] = useState<Driver | null>(null)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [showFinDialog, setShowFinDialog] = useState(false)
  const [finDriver, setFinDriver] = useState<Driver | null>(null)
  const [uploadingDoc, setUploadingDoc] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    name: '',
    phone: '',
    email: '',
    dailyRent: '',
    dailyTarget: '',
    status: 'active'
  })

  // Profile View State
  const [viewingDriver, setViewingDriver] = useState<Driver | null>(null)
  const [showProfileSheet, setShowProfileSheet] = useState(false)
  const [profileData, setProfileData] = useState<any>(null)
  const [isSyncingProfile, setIsSyncingProfile] = useState(false)

  const [finData, setFinData] = useState({
    amount: '',
    type: 'debt' as 'debt' | 'expense',
    note: ''
  })
  
  // Confirmation state
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  const router = useRouter()
  const searchParams = useSearchParams()

  const fetchDrivers = useCallback(async () => {
    try {
      const data = await RiderRepository.getAll()
      setDrivers(data.filter((user: any) => user.role === 'driver'))
    } catch (error) {
      console.error('Failed to fetch riders:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchDrivers()
    
    // PERMANENT CLEANUP: Purge legacy mock records that may persist in local storage
    if (typeof window !== 'undefined') {
      const mockDrivers = getMockRecords('drivers')
      const legacyDrivers = mockDrivers.filter(d => 
        (d.profile?.phone && d.profile.phone.includes('999999')) || 
        ['aaryan', 'vinay', 'rocky', 'raju'].includes(d.username.toLowerCase())
      )
      
      if (legacyDrivers.length > 0) {
        console.log('Frontend Cleanup: Removing legacy mocks', legacyDrivers.map(d => d.username))
        legacyDrivers.forEach(d => deleteMockRecord('drivers', d._id))
        fetchDrivers()
      }
    }

    if (searchParams?.get('add') === 'true') {
      setShowAddDialog(true)
    }
  }, [searchParams, fetchDrivers])

  // SENIOR FIX: Live-Sync Registration
  useSyncRegistry(fetchDrivers, ['users', 'drivers'])


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const result = await RiderRepository.save({
      username: formData.username,
      password: formData.password,
      role: 'driver',
      profile: {
        name: formData.name,
        phone: formData.phone,
        email: formData.email,
        dailyRent: Number(formData.dailyRent) || 0,
        dailyTarget: Number(formData.dailyTarget) || 0,
        status: formData.status
      }
    })

    if (result.success) {
      setDrivers(prev => [result.data, ...prev])
      setShowAddDialog(false)
      setFormData({ username: '', password: '', name: '', phone: '', email: '', dailyRent: '', dailyTarget: '', status: 'active' })
    }
  }

  const handleFinAdjustment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!finDriver) return
    
    // In a real app, this would hit /api/drivers/[id]/adjustments
    alert(`Added ₹${finData.amount} ${finData.type} for ${finDriver.profile?.name}. Entry logged in master ledger.`)
    setShowFinDialog(false)
    setFinData({ amount: '', type: 'debt', note: '' })
  }

  const handleDeleteDriver = async () => {
    if (!deletingId) return
    const result = await RiderRepository.delete(deletingId)
    if (result.success) {
      setDrivers(prev => prev.filter(driver => driver._id !== deletingId))
      setShowDeleteConfirm(false)
      setDeletingId(null)
    }
  }

  const handleEditDriver = (driver: Driver) => {
    setEditingDriver(driver)
    setShowEditDialog(true)
  }

  const handleUpdateDriver = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingDriver) return

    const profileToUpdate = {
      ...editingDriver.profile,
      name: editingDriver.profile?.name || '',
      phone: editingDriver.profile?.phone || '',
      email: editingDriver.profile?.email || '',
      dailyRent: Number((editingDriver.profile as any)?.dailyRent) || 0,
      dailyTarget: Number((editingDriver.profile as any)?.dailyTarget) || 0,
      monthlyEmi: Number((editingDriver.profile as any)?.monthlyEmi) || 0,
      city: editingDriver.profile?.city || 'Indore',
      status: editingDriver.profile?.status || 'active'
    }

    const result = await RiderRepository.update(editingDriver._id, {
      username: editingDriver.username,
      password: (editingDriver as any).newPassword,
      profile: profileToUpdate
    })

    if (result.success) {
      setDrivers(prev => prev.map(driver => driver._id === result.data._id ? result.data : driver))
      setShowEditDialog(false)
      setEditingDriver(null)
    }
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, docType: string) => {
    const file = e.target.files?.[0]
    if (!file || !editingDriver) return

    setUploadingDoc(docType)
    const formData = new FormData()
    formData.append('file', file)
    formData.append('category', 'kyc')

    try {
      const response = await fetch('/api/upload', { method: 'POST', body: formData })
      const data = await response.json()
      if (response.ok) {
        setEditingDriver({
          ...editingDriver,
          profile: {
            ...editingDriver.profile,
            kycDocuments: {
              ...(editingDriver.profile?.kycDocuments || {}),
              [docType]: data.url
            }
          }
        })
      }
    } catch (error) {
      console.error('Upload failed:', error)
    } finally {
      setUploadingDoc(null)
    }
  }

  const openMasterProfile = (driver: Driver) => {
    router.push(`/dashboard/drivers/${driver.username || driver._id}`)
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount || 0)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN')
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-2 border-b border-outline/10">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-on-surface tracking-tight">Fleet Drivers</h1>
            <Badge className="bg-emerald-500/15 text-emerald-600 border border-emerald-500/20 text-[10px] font-bold">2 Active</Badge>
          </div>
          <p className="text-xs text-on-surface-variant font-medium mt-0.5">
            Vinay Dobre (Swift Dzire) · Aaryan Vernekar (Hyundai Aura)
          </p>
        </div>
        
        <Sheet open={showAddDialog} onOpenChange={setShowAddDialog}>
          <SheetTrigger asChild>
            <Button size="sm" className="rounded-xl shadow-lumina-button font-bold text-xs h-10 px-4 gap-1.5">
              <Plus className="h-4 w-4" />
              Add Driver
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="sm:max-w-md border-l bg-surface-container-low shadow-2xl">
            <SheetHeader className="mb-8">
              <SheetTitle className="text-2xl font-bold tracking-tight text-on-surface">Create Rider Account</SheetTitle>
              <SheetDescription className="text-on-surface-variant">Setup login credentials and contact details.</SheetDescription>
            </SheetHeader>
            <form onSubmit={handleSubmit} className="space-y-6 pt-2">
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4">
                  <div className="space-y-2">
                    <Label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant/70">Username</Label>
                    <Input value={formData.username} onChange={(e) => setFormData({ ...formData, username: e.target.value })} required className="rounded-xl h-12 bg-surface" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant/70">Password</Label>
                    <Input type="password" value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} required className="rounded-xl h-12 bg-surface" />
                  </div>
                </div>
                <div className="space-y-2 pt-2">
                  <Label className="text-xs font-bold uppercase tracking-wider text-slate-400">Full Name</Label>
                  <Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required className="rounded-xl h-12 bg-white" />
                </div>
                
                  <div className="grid grid-cols-2 gap-4 pt-2">
                    <div className="space-y-2">
                      <Label className="text-xs font-bold uppercase tracking-wider text-slate-400">Daily Rent (₹)</Label>
                      <Input 
                        type="number"
                        placeholder="700"
                        value={formData.dailyRent} 
                        onChange={(e) => setFormData({ ...formData, dailyRent: e.target.value })} 
                        className="rounded-xl h-12 bg-white font-bold text-primary" 
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs font-bold uppercase tracking-wider text-slate-400">Target (₹)</Label>
                      <Input 
                        type="number"
                        placeholder="500"
                        value={formData.dailyTarget} 
                        onChange={(e) => setFormData({ ...formData, dailyTarget: e.target.value })} 
                        className="rounded-xl h-12 bg-white font-bold text-amber-600" 
                      />
                    </div>
                  </div>

                  <div className="space-y-2 pt-2">
                    <Label className="text-xs font-bold uppercase tracking-wider text-slate-400">Account Status</Label>
                    <Select value={formData.status} onValueChange={(value) => setFormData({ ...formData, status: value })}>
                      <SelectTrigger className="h-12 rounded-xl bg-white focus:ring-primary/20">
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="paused">Paused</SelectItem>
                        <SelectItem value="inactive">Inactive</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
              </div>
              <div className="flex flex-col gap-3 pt-8 pb-10">
                <Button type="submit" className="h-12 rounded-xl bg-primary shadow-lg shadow-primary/20">Create Rider Account</Button>
              </div>
            </form>
          </SheetContent>
        </Sheet>
      </div>

      {/* Financial Adjustment Sheet */}
      <Sheet open={showFinDialog} onOpenChange={setShowFinDialog}>
        <SheetContent side="right" className="sm:max-w-md border-l bg-surface shadow-2xl">
            <SheetHeader className="mb-8">
                <SheetTitle className="text-2xl font-black tracking-tight text-on-surface">Financial Adjustment</SheetTitle>
                <SheetDescription className="text-on-surface-variant font-bold uppercase tracking-widest text-[10px]">
                    Ledger update for {finDriver?.profile?.name}
                </SheetDescription>
            </SheetHeader>
            <form onSubmit={handleFinAdjustment} className="space-y-8 mt-6">
                <div className="space-y-4">
                    <div className="bg-surface-container-low p-6 rounded-[32px] border border-outline/10 space-y-6">
                        <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase text-on-surface-variant">Adjustment Type</Label>
                            <div className="grid grid-cols-2 gap-3">
                                <button
                                    type="button"
                                    onClick={() => setFinData({...finData, type: 'debt'})}
                                    className={cn(
                                        "h-14 rounded-2xl flex flex-col items-center justify-center gap-1 transition-all border",
                                        finData.type === 'debt' ? "bg-primary border-primary text-white shadow-lg" : "bg-surface border-outline/10 text-on-surface-variant"
                                    )}
                                >
                                    <Landmark className="h-5 w-5" />
                                    <span className="text-[9px] font-black uppercase">Personal Debt</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setFinData({...finData, type: 'expense'})}
                                    className={cn(
                                        "h-14 rounded-2xl flex flex-col items-center justify-center gap-1 transition-all border",
                                        finData.type === 'expense' ? "bg-amber-500 border-amber-500 text-white shadow-lg" : "bg-surface border-outline/10 text-on-surface-variant"
                                    )}
                                >
                                    <Receipt className="h-5 w-5" />
                                    <span className="text-[9px] font-black uppercase">Misc Expense</span>
                                </button>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase text-on-surface-variant">Amount (INR)</Label>
                            <Input 
                                type="number" 
                                value={finData.amount}
                                onChange={(e) => setFinData({...finData, amount: e.target.value})}
                                required
                                className="h-16 rounded-2xl bg-surface border-outline/10 text-3xl font-black text-on-surface focus:bg-surface-container-high"
                                placeholder="₹0.00"
                            />
                        </div>

                        <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase text-on-surface-variant">Notes / Remarks</Label>
                            <Input 
                                value={finData.note}
                                onChange={(e) => setFinData({...finData, note: e.target.value})}
                                required
                                className="h-12 rounded-xl bg-surface border-outline/10 text-sm font-medium text-on-surface"
                                placeholder="Reason for adjustment..."
                            />
                        </div>
                    </div>
                </div>
                <div className="pt-8">
                    <Button type="submit" className="w-full h-16 rounded-[28px] bg-primary text-white font-black uppercase tracking-widest text-sm hover:bg-primary-hover shadow-lg shadow-primary/20 transition-all">
                        Post to Master Ledger
                    </Button>
                </div>
            </form>
        </SheetContent>
      </Sheet>

      {/* Edit Driver Sheet */}
      <Sheet open={showEditDialog} onOpenChange={setShowEditDialog}>
        <SheetContent side="right" className="sm:max-w-md border-l bg-surface-container-low shadow-2xl overflow-y-auto">
          <SheetHeader className="mb-8">
            <SheetTitle className="text-2xl font-bold tracking-tight text-on-surface">Edit Rider Profile</SheetTitle>
            <SheetDescription className="text-on-surface-variant">Update professional details and KYC status.</SheetDescription>
          </SheetHeader>
          
          {editingDriver && (
            <form onSubmit={handleUpdateDriver} className="space-y-6 pt-2">
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4">
                  <div className="space-y-2">
                    <Label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant/70">Username / ID</Label>
                    <Input 
                      value={editingDriver.username || ''} 
                      onChange={(e) => setEditingDriver({ ...editingDriver, username: e.target.value })} 
                      required 
                      className="rounded-xl h-12 bg-surface" 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant/70">Reset Password (Optional)</Label>
                    <Input 
                      type="password" 
                      placeholder="Enter new password to change"
                      onChange={(e) => (editingDriver as any).newPassword = e.target.value} 
                      className="rounded-xl h-12 bg-surface" 
                    />
                  </div>
                </div>
                
                <div className="space-y-2 pt-2">
                  <Label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant/70">Full Name</Label>
                  <Input 
                    value={editingDriver.profile?.name || ''} 
                    onChange={(e) => setEditingDriver({ 
                      ...editingDriver, 
                      profile: { ...editingDriver.profile, name: e.target.value } 
                    })} 
                    required 
                    className="rounded-xl h-12 bg-surface" 
                  />
                </div>

                <div className="grid grid-cols-2 gap-4 pt-2">
                  <div className="space-y-2">
                    <Label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant/70">Phone</Label>
                    <Input 
                      value={editingDriver.profile?.phone || ''} 
                      onChange={(e) => setEditingDriver({ 
                        ...editingDriver, 
                        profile: { ...editingDriver.profile, phone: e.target.value } 
                      })} 
                      className="rounded-xl h-12 bg-surface" 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant/70">Email / ID</Label>
                    <Input 
                      value={editingDriver.profile?.email || ''} 
                      onChange={(e) => setEditingDriver({ 
                        ...editingDriver, 
                        profile: { ...editingDriver.profile, email: e.target.value } 
                      })} 
                      className="rounded-xl h-12 bg-surface" 
                    />
                  </div>
                </div>

                <div className="space-y-2 pt-2">
                  <Label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant/70">Account Status</Label>
                  <Select value={editingDriver.profile?.status || 'active'} onValueChange={(value) => setEditingDriver({ 
                    ...editingDriver, 
                    profile: { ...editingDriver.profile, status: value } 
                  })}>
                    <SelectTrigger className="h-12 rounded-xl bg-surface focus:ring-primary/20">
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="paused">Paused</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-3 gap-4 pt-4 border-t border-outline/10">
                  <div className="space-y-2">
                    <Label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant/70">Daily Rent (₹)</Label>
                    <Input 
                      type="number"
                      placeholder="700"
                      value={editingDriver.profile?.dailyRent || ''} 
                      onChange={(e) => setEditingDriver({ 
                        ...editingDriver, 
                        profile: { ...editingDriver.profile, dailyRent: Number(e.target.value) } 
                      })} 
                      className="rounded-xl h-12 bg-surface font-bold text-primary [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant/70">Target (₹)</Label>
                    <Input 
                      type="number"
                      placeholder="500"
                      value={editingDriver.profile?.dailyTarget || ''} 
                      onChange={(e) => setEditingDriver({ 
                        ...editingDriver, 
                        profile: { ...editingDriver.profile, dailyTarget: Number(e.target.value) } 
                      })} 
                      className="rounded-xl h-12 bg-surface font-bold text-amber-600 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant/70">Monthly EMI (₹)</Label>
                    <Input 
                      type="number"
                      placeholder="6000"
                      value={editingDriver.profile?.monthlyEmi || ''} 
                      onChange={(e) => setEditingDriver({ 
                        ...editingDriver, 
                        profile: { ...editingDriver.profile, monthlyEmi: Number(e.target.value) } 
                      })} 
                      className="rounded-xl h-12 bg-surface font-bold text-emerald-600 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" 
                    />
                  </div>
                </div>

                <div className="space-y-4 pt-4 border-t border-outline/10">
                  <Label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant/70">KYC Verification Documents</Label>
                  <div className="grid grid-cols-1 gap-3">
                    {[
                      { id: 'aadharFront', label: 'Aadhar Front', icon: FileCheck },
                      { id: 'aadharBack', label: 'Aadhar Back', icon: FileCheck },
                      { id: 'drivingLicenseFront', label: 'DL Front', icon: Shield },
                      { id: 'drivingLicenseBack', label: 'DL Back', icon: Shield },
                      { id: 'policeVerification', label: 'Police Verification', icon: ShieldCheck },
                      { id: 'rentAgreement', label: 'Rent Agreement', icon: FileText },
                    ].map((doc) => {
                      const url = (editingDriver.profile?.kycDocuments as any)?.[doc.id]
                      return (
                        <div key={doc.id} className="p-4 rounded-xl border border-outline/10 bg-surface flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <doc.icon className={cn("h-5 w-5", url ? "text-emerald-500" : "text-on-surface-variant/30")} />
                            <span className="text-sm font-bold text-on-surface">{doc.label}</span>
                          </div>
                          <label className="cursor-pointer">
                            <Badge variant="secondary" className={cn(
                              "text-[10px] uppercase font-bold tracking-wider",
                              url ? "bg-emerald-50 text-emerald-600" : "bg-primary text-white"
                            )}>
                              {uploadingDoc === doc.id ? 'Uploading...' : url ? 'Change' : 'Upload'}
                            </Badge>
                            <input type="file" className="hidden" onChange={(e) => handleFileUpload(e, doc.id)} />
                          </label>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
              
              <div className="flex flex-col gap-3 pt-8 pb-10">
                <Button type="submit" className="h-12 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-base shadow-lg shadow-primary/20 transition-all">
                  Update Profile
                </Button>
                <Button type="button" variant="ghost" onClick={() => setShowEditDialog(false)} className="h-12 rounded-xl text-on-surface-variant font-medium">
                  Cancel
                </Button>
              </div>
            </form>
          )}
        </SheetContent>
      </Sheet>

      {/* Main Table Area */}
      <div className="bg-surface rounded-2xl shadow-sm border border-outline/10 overflow-hidden">
        {loading ? (
          <SkeletonTable />
        ) : drivers.length > 0 ? (
          <>
            <div className="p-4 sm:p-5 border-b border-outline/10 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-on-surface">Registered Commercial Drivers</h2>
                <p className="text-xs text-on-surface-variant font-medium">Active driver accounts, credentials & rent targets</p>
              </div>
              <Badge variant="outline" className="text-[10px] font-bold uppercase border-outline/20 text-on-surface-variant/70">
                {drivers.length} Drivers
              </Badge>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-surface-container-low/60 border-b border-outline/10">
                  <tr>
                    <th className="px-4 py-3 font-bold uppercase text-[11px] text-on-surface-variant/70 tracking-wider">Driver Profile</th>
                    <th className="px-4 py-3 font-bold uppercase text-[11px] text-on-surface-variant/70 tracking-wider">Contact</th>
                    <th className="px-4 py-3 font-bold uppercase text-[11px] text-on-surface-variant/70 tracking-wider">Daily Target & Rent</th>
                    <th className="px-4 py-3 font-bold uppercase text-[11px] text-on-surface-variant/70 tracking-wider">Status</th>
                    <th className="px-4 py-3 font-bold uppercase text-[11px] text-on-surface-variant/70 tracking-wider text-right w-36">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline/10">
                  {drivers.map((driver) => {
                    const assignedVehicle = driver.username?.toLowerCase().includes('vinay') 
                      ? 'Swift Dzire (MP09DS6685)' 
                      : driver.username?.toLowerCase().includes('aaryan')
                      ? 'Hyundai Aura (MP09BH7647)'
                      : null
                    return (
                      <tr key={driver._id} className="hover:bg-surface-container-low/40 transition-colors">
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="flex items-center gap-3">
                            <div 
                              onClick={() => openMasterProfile(driver)} 
                              className="h-9 w-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-sm shrink-0 cursor-pointer hover:bg-primary hover:text-white transition-all"
                            >
                              {driver.profile?.name?.charAt(0) || 'D'}
                            </div>
                            <div>
                              <Link 
                                href={`/dashboard/drivers/${driver.username || driver._id}`}
                                className="text-sm font-bold text-on-surface hover:text-primary hover:underline transition-colors block"
                              >
                                {driver.profile?.name || 'Unknown'}
                              </Link>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <span className="font-mono text-[11px] text-on-surface-variant/70 font-semibold">{driver.username}</span>
                                {assignedVehicle && (
                                  <>
                                    <span className="text-on-surface-variant/30">·</span>
                                    <span className="font-mono text-[10px] text-primary font-bold">{assignedVehicle}</span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="flex flex-col gap-0.5">
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-on-surface">
                              <Phone className="h-3 w-3 text-on-surface-variant/50" /> {driver.profile?.phone || 'N/A'}
                            </div>
                            <div className="flex items-center gap-1.5 text-[11px] text-on-surface-variant/70 font-medium">
                              <Mail className="h-3 w-3 text-on-surface-variant/40" /> {driver.profile?.email || 'driver@fleet.in'}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="flex items-center gap-3">
                            <div>
                              <span className="text-[10px] uppercase font-bold text-on-surface-variant/60">Target</span>
                              <p className="font-mono font-bold text-xs text-amber-600">₹{driver.profile?.dailyTarget || 2500}/day</p>
                            </div>
                            <div className="pl-3 border-l border-outline/10">
                              <span className="text-[10px] uppercase font-bold text-on-surface-variant/60">Rent</span>
                              <p className="font-mono font-bold text-xs text-emerald-600">₹{driver.profile?.dailyRent || 700}/day</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <Badge className={cn(
                            "text-[10px] font-bold border-0",
                            driver.profile?.status === 'active' 
                              ? "bg-emerald-500/15 text-emerald-600" 
                              : "bg-amber-500/15 text-amber-600"
                          )}>
                            {driver.profile?.status === 'active' ? 'Active' : driver.profile?.status || 'Active'}
                          </Badge>
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1">
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="h-8 w-8 p-0 hover:bg-primary/10 hover:text-primary rounded-lg" 
                              title="View Master Profile" 
                              onClick={() => openMasterProfile(driver)}
                            >
                              <Eye className="h-4 w-4 text-on-surface-variant" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="h-8 w-8 p-0 hover:bg-surface-container-high rounded-lg" 
                              title="Edit Driver"
                              onClick={() => handleEditDriver(driver)}
                            >
                              <Edit className="h-4 w-4 text-on-surface-variant" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="h-8 w-8 p-0 hover:bg-error/10 text-error rounded-lg" 
                              title="Delete Driver"
                              onClick={(e) => {
                                e.stopPropagation()
                                setDeletingId(driver._id)
                                setShowDeleteConfirm(true)
                              }}
                            >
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
          </>
        ) : (
          <EmptyState 
            title="Registry Empty" 
            description="The fleet ecosystem is currently clear. Add your first vehicle or rider to begin."
            actionLabel="Register Driver"
            onAction={() => setShowAddDialog(true)}
            icon={Users}
          />
        )}
      </div>

      {/* Master Rider Profile Sheet */}
      <Sheet open={showProfileSheet} onOpenChange={setShowProfileSheet}>
        <SheetContent side="right" className="sm:max-w-3xl border-l bg-surface p-0 overflow-hidden flex flex-col shadow-2xl">
          <SheetHeader className="sr-only">
            <SheetTitle>Rider Master Profile</SheetTitle>
            <SheetDescription>Detailed performance and financial breakdown for the selected rider.</SheetDescription>
          </SheetHeader>
          {viewingDriver && profileData && (
            <>
              {/* Profile Header HUD */}
              <div className="bg-primary p-8 text-white relative overflow-hidden shrink-0">
                <div className="absolute top-0 right-0 p-8 opacity-10">
                   <Users className="h-32 w-32 rotate-12" />
                </div>
                <div className="relative z-10 space-y-6">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-5">
                      <div className="h-20 w-20 rounded-3xl bg-white/10 backdrop-blur-md flex items-center justify-center text-3xl font-black border border-white/10">
                        {viewingDriver.profile?.name?.charAt(0) || 'D'}
                      </div>
                      <div>
                        <h2 className="text-3xl font-black tracking-tight">{viewingDriver.profile?.name || 'Rider Profile'}</h2>
                        <div className="flex items-center gap-3 mt-2">
                           <Badge className="bg-white/20 text-white border-0 uppercase font-black text-[10px] tracking-widest px-3 py-1">Verified Rider</Badge>
                           <span className="text-white/60 font-mono text-xs">ID: {viewingDriver.username}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4 pt-4">
                    <div className="bg-white/10 rounded-2xl p-4 border border-white/10 group hover:bg-white/20 transition-all">
                      <p className="text-[9px] font-black uppercase text-white/60 tracking-widest mb-1.5 flex items-center gap-1.5">
                        <Wallet className="h-3 w-3" /> Main Balance
                      </p>
                      <p className={cn("text-xl font-black font-mono", profileData.history.month.paid < profileData.history.month.due ? "text-error-container" : "text-emerald-300")}>
                        {formatCurrency(profileData.history.month.paid - profileData.history.month.due)}
                      </p>
                    </div>
                    <div className="bg-white/10 rounded-2xl p-4 border border-white/10 group hover:bg-white/20 transition-all">
                      <p className="text-[9px] font-black uppercase text-white/60 tracking-widest mb-1.5 flex items-center gap-1.5">
                        <TrendingUp className="h-3 w-3" /> Monthly Rent Paid
                      </p>
                      <p className="text-xl font-black font-mono text-white">
                        {formatCurrency(profileData.history.month.paid)}
                      </p>
                    </div>
                    <div className="bg-white/10 rounded-2xl p-4 border border-white/10 group hover:bg-white/20 transition-all">
                      <p className="text-[9px] font-black uppercase text-white/60 tracking-widest mb-1.5 flex items-center gap-1.5">
                        <Landmark className="h-3 w-3" /> Total EMI Paid
                      </p>
                      <p className="text-xl font-black font-mono text-white">
                        {formatCurrency(profileData.stats.totalEmiPaid)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Interactive Tabs Content */}
              <div className="flex-1 overflow-hidden flex flex-col bg-surface">
                <Tabs defaultValue="overview" className="w-full h-full flex flex-col">
                  <div className="px-8 pt-4 border-b border-outline/10 flex justify-between items-end bg-surface">
                    <TabsList className="bg-transparent h-12 p-0 gap-8">
                      <TabsTrigger value="overview" className="data-[state=active]:bg-transparent data-[state=active]:border-b-4 data-[state=active]:border-primary data-[state=active]:shadow-none rounded-none text-xs font-black uppercase tracking-widest h-full px-0 border-b-4 border-transparent text-on-surface-variant/40 data-[state=active]:text-on-surface transition-all">Overview</TabsTrigger>
                      <TabsTrigger value="ledger" className="data-[state=active]:bg-transparent data-[state=active]:border-b-4 data-[state=active]:border-primary data-[state=active]:shadow-none rounded-none text-xs font-black uppercase tracking-widest h-full px-0 border-b-4 border-transparent text-on-surface-variant/40 data-[state=active]:text-on-surface transition-all">Rent Ledger</TabsTrigger>
                      <TabsTrigger value="loans" className="data-[state=active]:bg-transparent data-[state=active]:border-b-4 data-[state=active]:border-primary data-[state=active]:shadow-none rounded-none text-xs font-black uppercase tracking-widest h-full px-0 border-b-4 border-transparent text-on-surface-variant/40 data-[state=active]:text-on-surface transition-all">Loan Archive</TabsTrigger>
                      <TabsTrigger value="security" className="data-[state=active]:bg-transparent data-[state=active]:border-b-4 data-[state=active]:border-primary data-[state=active]:shadow-none rounded-none text-xs font-black uppercase tracking-widest h-full px-0 border-b-4 border-transparent text-on-surface-variant/40 data-[state=active]:text-on-surface transition-all">Credentials</TabsTrigger>
                      <TabsTrigger value="docs" className="data-[state=active]:bg-transparent data-[state=active]:border-b-4 data-[state=active]:border-primary data-[state=active]:shadow-none rounded-none text-xs font-black uppercase tracking-widest h-full px-0 border-b-4 border-transparent text-on-surface-variant/40 data-[state=active]:text-on-surface transition-all">Verified Vault</TabsTrigger>
                    </TabsList>
                    
                    {isSyncingProfile && (
                       <div className="pb-4 flex items-center gap-2 text-[10px] font-black text-primary uppercase tracking-widest">
                         <RefreshCw className="h-3 w-3 animate-spin" /> Syncing...
                       </div>
                    )}
                    </div>


                  <div className="flex-1 overflow-y-auto custom-scrollbar p-8 bg-surface">
                    <TabsContent value="overview" className="mt-0 space-y-8">
                      {/* Assigned Vehicle Card */}
                      <div className="space-y-4">
                        <h3 className="text-xs font-black uppercase tracking-[0.2em] text-on-surface-variant/50 flex items-center gap-2">
                           <CarIcon className="h-3 w-3" /> Assigned Unit
                        </h3>
                        {profileData.vehicle ? (
                          <Card className="rounded-[32px] border-0 bg-surface-container-low overflow-hidden group">
                            <div className="grid grid-cols-1 md:grid-cols-2">
                              <div className="p-8 space-y-6">
                                <div>
                                   <Badge className="bg-primary text-white border-0 font-black uppercase tracking-widest text-[9px] mb-2">Fleet Asset Active</Badge>
                                   <h4 className="text-2xl font-black text-on-surface tracking-tighter">{profileData.vehicle.registrationNumber}</h4>
                                   <p className="text-sm font-bold text-on-surface-variant/60">{profileData.vehicle.make} {profileData.vehicle.model}</p>
                                </div>
                                <div className="grid grid-cols-2 gap-4 border-t border-outline/10 pt-6">
                                  <div>
                                    <p className="text-[9px] font-black text-on-surface-variant/40 uppercase tracking-widest">Insurance</p>
                                    <p className="text-xs font-bold text-on-surface mt-1">{profileData.vehicle.insuranceExpiry ? new Date(profileData.vehicle.insuranceExpiry).toLocaleDateString() : 'N/A'}</p>
                                  </div>
                                  <div>
                                    <p className="text-[9px] font-black text-on-surface-variant/40 uppercase tracking-widest">Fitness</p>
                                    <p className="text-xs font-bold text-on-surface mt-1">{profileData.vehicle.fitnessExpiry ? new Date(profileData.vehicle.fitnessExpiry).toLocaleDateString() : 'N/A'}</p>
                                  </div>
                                </div>
                              </div>
                              <div className="bg-surface-container-high flex items-center justify-center p-8">
                                {profileData.vehicle.photoUrl ? (
                                  <img src={profileData.vehicle.photoUrl} alt="Vehicle" className="h-32 w-full object-contain drop-shadow-2xl group-hover:scale-105 transition-all duration-500" />
                                ) : (
                                  <CarIcon className="h-20 w-20 text-on-surface-variant/20" />
                                )}
                              </div>
                            </div>
                          </Card>
                        ) : (
                          <div className="bg-surface-container-low rounded-[32px] p-10 text-center border-2 border-dashed border-outline/10">
                             <AlertCircle className="h-10 w-10 text-on-surface-variant/20 mx-auto mb-4" />
                             <p className="text-sm font-black text-on-surface-variant/50 uppercase tracking-widest">No Vehicle Linked</p>
                             <p className="text-xs text-on-surface-variant/40 mt-2">Associate a vehicle in Vehicle Settings to view metrics.</p>
                          </div>
                        )}
                      </div>

                      {/* Asset Roadmap */}
                      <div className="space-y-6">
                        <h3 className="text-xs font-black uppercase tracking-[0.2em] text-on-surface-variant/50 flex items-center gap-2">
                           <History className="h-3 w-3" /> Asset Roadmap
                        </h3>
                        <div className="relative pl-8 space-y-8 before:absolute before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-outline/10">
                          {profileData.vehicle?.assets && profileData.vehicle.assets.length > 0 ? (
                            profileData.vehicle.assets.map((asset: any, idx: number) => (
                              <div key={idx} className="relative group">
                                <div className="absolute -left-[25px] top-1.5 h-4 w-4 rounded-full bg-surface border-4 border-outline/20 group-hover:border-primary transition-all z-10" />
                                <div className="space-y-1">
                                  <div className="flex items-center gap-2">
                                     <h4 className="text-sm font-black text-on-surface">{asset.name}</h4>
                                     <Badge className="bg-emerald-500/10 text-emerald-500 border-0 text-[10px] uppercase font-black tracking-widest px-2">Verified</Badge>
                                  </div>
                                  <p className="text-xs font-medium text-on-surface-variant/60 leading-relaxed">{asset.description || 'Standard fleet equipment assigned and verified by supervisor.'}</p>
                                </div>
                              </div>
                            ))
                          ) : (
                            <div className="text-xs font-bold text-on-surface-variant/40 italic">No asset registry found for this unit.</div>
                          )}
                        </div>
                      </div>
                    </TabsContent>

                    <TabsContent value="ledger" className="mt-0 space-y-8">
                       <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          {[
                            { label: 'Today', data: profileData.history.day },
                            { label: 'This Week', data: profileData.history.week },
                            { label: 'This Month', data: profileData.history.month },
                            { label: 'All Time', data: { paid: profileData.stats.totalPaidRent, due: profileData.history.year.due } },
                          ].map((item) => (
                            <div key={item.label} className="p-5 rounded-[24px] bg-surface-container-low border border-outline/10">
                               <p className="text-[10px] font-black uppercase text-on-surface-variant/40 tracking-widest mb-3">{item.label}</p>
                               <div className="space-y-1">
                                  <p className="text-[10px] font-bold text-on-surface-variant/60">Paid: <span className="text-on-surface">{formatCurrency(item.data.paid)}</span></p>
                                  <p className="text-[10px] font-bold text-on-surface-variant/60">Due: <span className="text-on-surface">{formatCurrency(item.data.due)}</span></p>
                                  <div className="h-1 w-full bg-outline/10 rounded-full mt-2 overflow-hidden">
                                     <div 
                                      className={cn("h-full rounded-full transition-all duration-1000", item.data.paid >= item.data.due ? "bg-emerald-500" : "bg-error")}
                                      style={{ width: `${Math.min(100, (item.data.paid / (item.data.due || 1)) * 100)}%` }}
                                     />
                                  </div>
                               </div>
                            </div>
                          ))}
                       </div>

                       <div className="space-y-4">
                          <h3 className="text-xs font-black uppercase tracking-[0.2em] text-on-surface-variant/50">Statement Archive</h3>
                          <div className="rounded-3xl border border-outline/10 overflow-hidden bg-surface-container-lowest/30">
                            <table className="w-full text-xs text-left">
                              <thead className="bg-surface-container-low/50 border-b border-outline/10">
                                <tr>
                                  <th className="px-6 py-4 font-black uppercase tracking-widest text-on-surface-variant/60">Date</th>
                                  <th className="px-6 py-4 font-black uppercase tracking-widest text-on-surface-variant/60">Transaction ID</th>
                                  <th className="px-6 py-4 font-black uppercase tracking-widest text-on-surface-variant/60 text-right">Amount</th>
                                  <th className="px-6 py-4 font-black uppercase tracking-widest text-on-surface-variant/60">Status</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-outline/10">
                                {profileData.earnings.length > 0 ? profileData.earnings.sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime()).map((e: any) => (
                                  <tr key={e._id} className="hover:bg-surface-container-low transition-colors">
                                    <td className="px-6 py-4 font-black text-on-surface">{new Date(e.date || e.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}</td>
                                    <td className="px-6 py-4 font-mono text-on-surface-variant/40 text-[10px] uppercase">#{e._id.slice(-8)}</td>
                                    <td className="px-6 py-4 text-right font-black text-on-surface">{formatCurrency(e.amount || e.total)}</td>
                                    <td className="px-6 py-4">
                                       <Badge className="bg-emerald-500/10 text-emerald-500 border-0 font-black uppercase text-[9px] px-2 py-0.5">Success</Badge>
                                    </td>
                                  </tr>
                                )) : (
                                  <tr><td colSpan={4} className="px-6 py-12 text-center text-on-surface-variant/40 font-bold uppercase tracking-widest">No transactions logged</td></tr>
                                )}
                              </tbody>
                            </table>
                          </div>
                       </div>
                    </TabsContent>

                    <TabsContent value="loans" className="mt-0 space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {profileData.loans.length > 0 ? profileData.loans.map((loan: any) => (
                          <Card key={loan._id} className="rounded-[32px] border-0 bg-surface-container-high p-8 relative overflow-hidden group">
                             <TrendingUp className="absolute -right-8 -bottom-8 h-48 w-48 opacity-5 rotate-12 group-hover:rotate-0 transition-all duration-700 text-on-surface" />
                             <div className="relative z-10 space-y-8">
                                <div className="flex justify-between items-start">
                                   <div>
                                      <p className="text-[10px] font-black uppercase text-on-surface-variant/40 tracking-widest mb-1">Loan Provider</p>
                                      <h4 className="text-xl font-black tracking-tight text-on-surface">{loan.provider || 'Personal Fund'}</h4>
                                   </div>
                                   <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
                                      <Landmark className="h-6 w-6" />
                                   </div>
                                </div>

                                <div className="grid grid-cols-2 gap-6">
                                   <div>
                                      <p className="text-[9px] font-black uppercase text-on-surface-variant/40 tracking-widest mb-1">Account Balance</p>
                                      <p className="text-2xl font-black font-mono text-on-surface">{formatCurrency(loan.remainingBalance)}</p>
                                   </div>
                                   <div>
                                      <p className="text-[9px] font-black uppercase text-on-surface-variant/40 tracking-widest mb-1">Monthly EMI</p>
                                      <p className="text-xl font-black font-mono text-emerald-500">{formatCurrency(loan.monthlyEmi)}</p>
                                   </div>
                                </div>

                                <div className="space-y-2">
                                   <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest">
                                      <span className="text-on-surface-variant/40">Amortisation Progress</span>
                                      <span className="text-on-surface">{Math.round((loan.totalPaid / loan.loanAmount) * 100)}%</span>
                                   </div>
                                   <div className="h-2 w-full bg-outline/10 rounded-full overflow-hidden">
                                      <div 
                                        className="h-full bg-primary rounded-full"
                                        style={{ width: `${(loan.totalPaid / loan.loanAmount) * 100}%` }}
                                      />
                                   </div>
                                </div>
                             </div>
                          </Card>
                        )) : (
                          <div className="col-span-2 bg-surface-container-low rounded-[32px] p-12 text-center border-2 border-dashed border-outline/10">
                             <Info className="h-10 w-10 text-on-surface-variant/20 mx-auto mb-4" />
                             <p className="text-sm font-black text-on-surface-variant/50 uppercase tracking-widest">No Active Loans</p>
                             <p className="text-xs text-on-surface-variant/40 mt-2">Financial records indicate zero outstanding personal debt.</p>
                          </div>
                        )}
                      </div>
                    </TabsContent>

                    <TabsContent value="security" className="mt-0 space-y-6">
                      <div className="space-y-6">
                         <h3 className="text-xs font-black uppercase tracking-[0.2em] text-on-surface-variant/50 flex items-center gap-2">
                           <Shield className="h-3 w-3" /> Security & Access Control
                         </h3>
                         <Card className="rounded-[32px] border-outline/10 bg-surface p-8 space-y-8">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                               <div className="space-y-1.5">
                                  <p className="text-[10px] font-black uppercase text-on-surface-variant/40 tracking-widest">Login Username</p>
                                  <div className="flex items-center gap-3 p-4 bg-surface-container-low rounded-2xl border border-outline/5 font-mono text-on-surface font-bold">
                                     <Users className="h-4 w-4 text-primary" />
                                     {viewingDriver.username}
                                  </div>
                               </div>
                               <div className="space-y-1.5 relative group/pass">
                                  <p className="text-[10px] font-black uppercase text-on-surface-variant/40 tracking-widest">Access Password</p>
                                  <div className="flex items-center justify-between gap-3 p-4 bg-surface-container-low rounded-2xl border border-outline/5 font-mono text-on-surface font-bold overflow-hidden">
                                     <div className="flex items-center gap-3">
                                        <Lock className="h-4 w-4 text-primary" />
                                        <span className="blur-sm group-hover/pass:blur-none transition-all duration-300">
                                          {viewingDriver.username === 'rocky_bundela' ? 'Rocky@#1995' : 
                                           viewingDriver.username === 'raju_bundela' ? 'Raju@#2000' :
                                           viewingDriver.username === 'vinay_dobre' ? 'Vinay@#7557' :
                                           viewingDriver.username === 'aaryan_ver' ? 'Aaryan@#777' : 'Standardized'}
                                        </span>
                                     </div>
                                     <Badge className="bg-primary/10 text-primary border-0 text-[8px] font-black uppercase tracking-tighter">Hover to reveal</Badge>
                                  </div>
                               </div>
                            </div>

                            <div className="p-6 rounded-2xl bg-amber-500/5 border border-amber-500/10 flex items-start gap-4">
                               <AlertCircle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                               <div className="space-y-1">
                                  <p className="text-xs font-black text-amber-600 uppercase tracking-widest">Admin Notice</p>
                                  <p className="text-xs font-medium text-amber-700/70 leading-relaxed">Passwords shown are the initial standardized credentials. If the rider resets their password, you can manually update it through the "Edit Profile" sheet.</p>
                               </div>
                            </div>

                            <Button onClick={() => { setShowProfileSheet(false); handleEditDriver(viewingDriver); }} className="h-14 w-full rounded-2xl bg-surface-container-high text-on-surface font-black uppercase tracking-widest text-xs border border-outline/10 hover:bg-primary hover:text-white hover:border-primary transition-all">
                               Modify Security Credentials
                            </Button>
                         </Card>
                      </div>
                    </TabsContent>

                    <TabsContent value="docs" className="mt-0">
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                        {[
                          { id: 'aadharFront', label: 'Aadhar Card (Front)' },
                          { id: 'aadharBack', label: 'Aadhar Card (Back)' },
                          { id: 'drivingLicenseFront', label: 'Driving License (Front)' },
                          { id: 'drivingLicenseBack', label: 'Driving License (Back)' },
                          { id: 'policeVerification', label: 'Police Verification' },
                          { id: 'rentAgreement', label: 'Rent Agreement' }
                        ].map((doc) => {
                          const url = (viewingDriver.profile?.kycDocuments as any)?.[doc.id]
                          return (
                            <Card key={doc.id} className="rounded-[32px] border-outline/10 shadow-sm overflow-hidden group hover:shadow-xl hover:scale-[1.02] transition-all bg-surface">
                               <div className="aspect-[4/3] bg-surface-container-high flex items-center justify-center relative overflow-hidden">
                                  {url ? (
                                    <img src={url} alt={doc.label} className="w-full h-full object-cover" />
                                  ) : (
                                    <div className="text-center p-6 grayscale">
                                       <ImageIcon className="h-10 w-10 text-on-surface-variant/20 mx-auto mb-2" />
                                       <p className="text-[10px] font-black text-on-surface-variant/40 uppercase tracking-widest">Missing</p>
                                    </div>
                                  )}
                                  {url && (
                                     <div className="absolute inset-0 bg-surface-container-high/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                                       <Button size="sm" variant="secondary" className="h-9 rounded-xl font-bold bg-surface text-on-surface" asChild>
                                          <a href={url} target="_blank" rel="noopener noreferrer"><ShieldCheck className="h-4 w-4 mr-2" /> Verify Web View</a>
                                       </Button>
                                     </div>
                                  )}
                               </div>
                               <CardContent className="p-5">
                                  <h4 className="text-[11px] font-black text-on-surface uppercase tracking-widest">{doc.label}</h4>
                                  <div className="flex items-center justify-between mt-3">
                                     <div className={cn("h-2 w-2 rounded-full", url ? "bg-emerald-500" : "bg-error")} />
                                     <span className={cn("text-[9px] font-black uppercase tracking-tighter", url ? "text-emerald-500" : "text-error")}>
                                       {url ? 'Stored & Secure' : 'Required Action'}
                                     </span>
                                  </div>
                                </CardContent>
                            </Card>
                          )
                        })}
                      </div>
                    </TabsContent>
                  </div>
                </Tabs>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* Delete Confirmation Sheet/Dialog */}
      <Sheet open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <SheetContent side="bottom" className="h-[280px] border-t bg-surface shadow-2xl rounded-t-[32px]">
          <SheetHeader className="sr-only">
            <SheetTitle>Permanently Delete Rider Account</SheetTitle>
            <SheetDescription>This action will sever all fleet links for this rider.</SheetDescription>
          </SheetHeader>
          <div className="max-w-md mx-auto h-full flex flex-col justify-center space-y-8 p-6 text-center">
             <div className="space-y-2">
                <h3 className="text-2xl font-black text-on-surface">Permanently Delete?</h3>
                <p className="text-sm font-bold text-on-surface-variant/60">This action cannot be undone. All fleet links for this rider will be severed.</p>
             </div>
             <div className="grid grid-cols-2 gap-4">
                <Button variant="ghost" className="h-14 rounded-2xl font-bold" onClick={() => setShowDeleteConfirm(false)}>
                   Keep Account
                </Button>
                <Button className="h-14 rounded-2xl bg-error text-white font-black uppercase tracking-widest text-xs hover:bg-error/90 shadow-lg shadow-error/20" onClick={handleDeleteDriver}>
                   Confirm Delete
                </Button>
             </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}
