'use client'

import { useState, useEffect, useCallback, Suspense } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Plus, FileText, Download, Eye, Trash2, Upload, User, UserPlus, Image as ImageIcon, ChevronRight, FileCheck, Users, Car, Edit, ShieldCheck, FileSearch, Ruler, Wallet, CheckCircle, PlusCircle, X, RefreshCw, Gauge, ArrowLeft, Phone, CheckCircle2 } from 'lucide-react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { mergeWithMock, saveMockRecord, deleteMockRecord, getMockRecords } from '@/lib/mock-cache'
import { useSyncRegistry } from '@/hooks/use-sync'

interface VehicleAsset {
  name: string
  description?: string
}

interface Vehicle {
  _id: string
  type: string
  registrationNumber: string
  manufacturer?: string
  make: string
  model: string
  driverId?: string
  driver?: any
  documents: Array<{
    type: string
    url: string
    expiryDate: string
  }>
  earningModel: string
  assets?: VehicleAsset[]
  insuranceDoc?: string
  permitDoc?: string
  rcDocFront?: string
  rcDocBack?: string
  fitnessDoc?: string
  pucDoc?: string
  taxDoc?: string
  hiddenDocs?: string[]
  baseReading?: number
  currentReading?: number
  dailyRent?: number
  photoUrl?: string
  status: string
  createdAt: string
}

export default function VehiclesPage() {
  return (
    <Suspense fallback={<div className="flex justify-center items-center h-64">Syncing Fleet Registry...</div>}>
      <VehiclesContent />
    </Suspense>
  )
}

function VehiclesContent() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [drivers, setDrivers] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [formData, setFormData] = useState({
    type: 'cab',
    registrationNumber: '',
    manufacturer: '',
    make: '',
    model: '',
    driverId: 'unassigned',
    earningModel: 'rental',
    assets: [{ name: '', description: '' }],
    insuranceDoc: '',
    permitDoc: '',
    rcDocFront: '',
    rcDocBack: '',
    fitnessDoc: '',
    pucDoc: '',
    taxDoc: '',
    hiddenDocs: [] as string[],
    baseReading: '',
    dailyRent: '',
    status: 'active'
  })
  const [uploadingDoc, setUploadingDoc] = useState<string | null>(null)
  const [showRoadmapSheet, setShowRoadmapSheet] = useState(false)
  const [roadmapVehicle, setRoadmapVehicle] = useState<Vehicle | null>(null)
  
  // Profile View State
  const [viewingVehicle, setViewingVehicle] = useState<Vehicle | null>(null)
  const [showProfileSheet, setShowProfileSheet] = useState(false)
  const [isSyncingProfile, setIsSyncingProfile] = useState(false)
  const [vehicleStats, setVehicleStats] = useState<any>(null)
  const [isAssigningDriver, setIsAssigningDriver] = useState(false)
  const [assignMessage, setAssignMessage] = useState('')
  
  // Confirmation state
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  const searchParams = useSearchParams()

  const fetchVehicles = useCallback(async () => {
    try {
      const response = await fetch('/api/vehicles')
      const data = await response.json()
      const isDemo = response.headers.get('X-Is-Demo-Data') === 'true'
      setVehicles(mergeWithMock('vehicles', data, isDemo))
    } catch (error) {
      console.error('Failed to fetch vehicles:', error)
      setVehicles(mergeWithMock('vehicles', []))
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
      setDrivers(mergeWithMock('drivers', []))
    }
  }, [])

  useEffect(() => {
    fetchVehicles()
    fetchDrivers()

    // HARD CLEANUP: Purge ALL mock vehicle records to ensure only DB data is shown
    if (typeof window !== 'undefined') {
      const mockVehicles = getMockRecords('vehicles')
      if (mockVehicles.length > 0) {
        console.log('Frontend Cleanup: Purging all mock vehicles to sync with DB')
        mockVehicles.forEach(v => deleteMockRecord('vehicles', v._id))
        fetchVehicles()
      }
    }


    if (searchParams?.get('add') === 'true') {
      setShowAddDialog(true)
    }
  }, [searchParams, fetchVehicles, fetchDrivers])

  useEffect(() => {
    const idParam = searchParams?.get('id')
    if (idParam && vehicles.length > 0 && !showProfileSheet) {
      const target = vehicles.find(v => v._id === idParam || v.registrationNumber === idParam)
      if (target) {
        openVehicleProfile(target)
      }
    }
  }, [searchParams, vehicles, showProfileSheet])

  const syncAll = useCallback(() => {
    fetchVehicles()
    fetchDrivers()
  }, [fetchVehicles, fetchDrivers])

  // SENIOR FIX: Live-Sync Registration
  useSyncRegistry(syncAll, ['vehicles', 'drivers', 'users'])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Auto-status logic
    const finalStatus = formData.driverId === 'unassigned' ? 'inactive' : 'active'
    
    try {
      const response = await fetch('/api/vehicles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          status: finalStatus,
          driverId: formData.driverId === 'unassigned' ? '' : formData.driverId
        }),
      })

      if (response.ok) {
        const newVehicle = await response.json()
        
        // Save to mock cache
        saveMockRecord('vehicles', { ...newVehicle, status: finalStatus })
        
        // Optimistic update
        setVehicles(prev => [newVehicle, ...prev])
        
        setShowAddDialog(false)
        setFormData({
          type: 'cab',
          registrationNumber: '',
          manufacturer: '',
          make: '',
          model: '',
          driverId: 'unassigned',
          earningModel: 'rental',
          assets: [{ name: '', description: '' }],
          insuranceDoc: '',
          permitDoc: '',
          rcDocFront: '',
          rcDocBack: '',
          fitnessDoc: '',
          pucDoc: '',
          taxDoc: '',
          hiddenDocs: [],
          baseReading: '',
          dailyRent: '',
          status: 'inactive'
        })
      }
    } catch (error) {
      console.error('Failed to create vehicle:', error)
    }
  }

  const handleDeleteVehicle = async () => {
    if (!deletingId) return

    try {
      const response = await fetch(`/api/vehicles/${deletingId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        deleteMockRecord('vehicles', deletingId)
        setVehicles(prev => prev.filter(v => v._id !== deletingId))
        setShowDeleteConfirm(false)
        setDeletingId(null)
      }
    } catch (error) {
      console.error('Failed to delete vehicle:', error)
    }
  }

  const handleEditVehicle = (vehicle: Vehicle) => {
    setEditingVehicle({
      ...vehicle,
      driverId: vehicle.driverId ? vehicle.driverId.toString() : 'unassigned',
      assets: vehicle.assets && vehicle.assets.length > 0 ? vehicle.assets : [{ name: '', description: '' }]
    })
    setShowEditDialog(true)
  }

  const handleUpdateVehicle = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingVehicle) return

    // Auto-status logic
    const finalStatus = editingVehicle.driverId === 'unassigned' ? 'inactive' : 'active'
    const updatedVehicleData = { 
      ...editingVehicle, 
      status: finalStatus,
      driverId: editingVehicle.driverId === 'unassigned' ? '' : editingVehicle.driverId
    }

    try {
      const response = await fetch(`/api/vehicles/${editingVehicle._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updatedVehicleData),
      })

      if (response.ok) {
        const updatedVehicle = await response.json()
        
        // Populate driver info locally for instant reflection
        const matchedDriver = drivers.find((d: any) => d._id?.toString() === updatedVehicle.driverId?.toString())
        if (matchedDriver) {
          updatedVehicle.driver = matchedDriver
        }
        
        // Save to mock cache to ensure persistence across refreshes
        saveMockRecord('vehicles', updatedVehicle)
        
        setVehicles(prev => prev.map(vehicle => vehicle._id === updatedVehicle._id ? updatedVehicle : vehicle))
        setShowEditDialog(false)
        setEditingVehicle(null)
      }
    } catch (error) {
      console.error('Failed to update vehicle:', error)
    }
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, field: string, isEdit: boolean = false) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploadingDoc(field)
    const formDataUpload = new FormData()
    formDataUpload.append('file', file)
    formDataUpload.append('category', 'vehicle_docs')

    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formDataUpload
      })
      const data = await response.json()
      
      if (response.ok) {
        if (isEdit && editingVehicle) {
          setEditingVehicle({ ...editingVehicle, [field]: data.url })
        } else {
          setFormData({ ...formData, [field]: data.url } as any)
        }
      }
    } catch (error) {
      console.error('Upload failed:', error)
    } finally {
      setUploadingDoc(null)
    }
  }

  const openVehicleProfile = async (vehicle: Vehicle) => {
    setViewingVehicle(vehicle)
    setShowProfileSheet(true)
    setIsSyncingProfile(true)
    
    try {
      // Fetch latest earnings to calculate running total/mileage
      const earningsRes = await fetch('/api/earnings')
      const earningsRaw = await earningsRes.json()
      const isEarningsDemo = earningsRes.headers.get('X-Is-Demo-Data') === 'true'
      const earnings = mergeWithMock('earnings', earningsRaw, isEarningsDemo)

      // Filter earnings for this specific vehicle
      const vehicleEarnings = earnings.filter(e => 
        e.vehicleNumber === vehicle.registrationNumber || 
        e.registrationNumber === vehicle.registrationNumber
      )

      // Calculate total running (KM)
      // This assumes drivers report endKm in their daily earnings
      const latestEarning = vehicleEarnings.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0]
      const currentOdometer = latestEarning?.kms?.end || vehicle.baseReading || 0
      const totalRunning = Math.max(0, currentOdometer - (vehicle.baseReading || 0))

      // Identify active driver
      const activeDriver = (vehicle.driver as any) || drivers.find(d => d._id?.toString() === vehicle.driverId?.toString())

      setVehicleStats({
        currentOdometer,
        totalRunning,
        activeDriver,
        maintenanceStatus: vehicle.status === 'active' ? 'Operational' : 'Maintenance Required',
        docCount: [vehicle.rcDocFront, vehicle.rcDocBack, vehicle.insuranceDoc, vehicle.permitDoc, vehicle.fitnessDoc].filter(Boolean).length
      })
    } catch (error) {
      console.error('Failed to sync vehicle profile:', error)
    } finally {
      setIsSyncingProfile(false)
    }
  }

  const handleQuickAssignDriver = async (vehicleId: string, newDriverId: string) => {
    setIsAssigningDriver(true)
    try {
      const res = await fetch(`/api/vehicles/${vehicleId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          driverId: newDriverId === 'unassigned' ? '' : newDriverId
        })
      })

      if (res.ok) {
        const updatedVehicle = await res.json()
        setVehicles(prev => prev.map(v => v._id === vehicleId ? { ...v, driverId: updatedVehicle.driverId, driver: updatedVehicle.driver } : v))
        const newActiveDriver = drivers.find(d => d._id?.toString() === updatedVehicle.driverId?.toString()) || updatedVehicle.driver
        if (viewingVehicle && viewingVehicle._id === vehicleId) {
          setViewingVehicle(prev => prev ? { ...prev, driverId: updatedVehicle.driverId, driver: updatedVehicle.driver } : null)
          setVehicleStats((prev: any) => prev ? { ...prev, activeDriver: newActiveDriver } : null)
        }
        setAssignMessage(newDriverId === 'unassigned' ? 'वाहन ड्राइवर से हटा दिया गया है (Unassigned)' : 'ड्राइवर सफलतापूर्वक असाइन किया गया!')
        setTimeout(() => setAssignMessage(''), 4000)
        fetchVehicles()
        fetchDrivers()
      }
    } catch (err) {
      console.error('Failed to assign driver:', err)
    } finally {
      setIsAssigningDriver(false)
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount || 0)
  }

  const formatDate = (dateString: string) => {
    if (!dateString) return 'N/A'
    return new Date(dateString).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
  }

  if (loading) {
    return <div className="flex justify-center items-center h-64">Loading...</div>
  }

  return (
    <div className="space-y-6">
      {/* FULL PAGE VEHICLE DETAIL VIEW */}
      {viewingVehicle && showProfileSheet && vehicleStats ? (
        <div className="space-y-6 animate-in fade-in duration-300 pb-12 max-w-7xl mx-auto">
          {/* Top Bar Navigation */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-outline/10 bg-surface/50 backdrop-blur-sm sticky top-0 z-30 pt-1">
            <div className="flex items-center gap-3 flex-wrap">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setViewingVehicle(null)
                  setShowProfileSheet(false)
                }}
                className="h-9 px-3 rounded-xl border-outline/20 font-bold text-xs gap-1.5 hover:bg-surface-container-high transition-all shadow-xs cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>वापस फ्लीट सूची (Back)</span>
              </Button>
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="px-2.5 py-1 rounded-lg bg-slate-900 text-white font-mono font-black text-sm tracking-wider shadow-xs border border-slate-700">
                  {viewingVehicle.registrationNumber}
                </span>
                <span className="font-black text-base sm:text-lg text-on-surface">
                  {viewingVehicle.make} {viewingVehicle.model}
                </span>
                <Badge className={cn(
                  "border-0 font-bold text-xs px-2.5 py-0.5",
                  viewingVehicle.status === 'active' ? "bg-emerald-500/15 text-emerald-600" : "bg-amber-500/15 text-amber-600"
                )}>
                  {viewingVehicle.status === 'active' ? 'Active Fleet' : viewingVehicle.status || 'Active'}
                </Badge>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <Button asChild size="sm" className="h-9 px-3 rounded-xl bg-primary text-white font-bold text-xs shadow-xs">
                <Link href="/dashboard/daily-logs">
                  शिफ्ट रन
                </Link>
              </Button>
              <Button asChild size="sm" variant="outline" className="h-9 px-3 rounded-xl font-bold text-xs border-outline/20 shadow-xs">
                <Link href="/dashboard/challans">
                  चालान
                </Link>
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleEditVehicle(viewingVehicle)}
                className="h-9 px-3 rounded-xl font-bold text-xs border-outline/20 hover:text-primary shadow-xs cursor-pointer"
              >
                <Edit className="h-3.5 w-3.5 mr-1.5" />
                एडिट
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setDeletingId(viewingVehicle._id)
                  setShowDeleteConfirm(true)
                }}
                className="h-9 px-2.5 rounded-xl text-rose-500 hover:text-rose-600 hover:bg-rose-50 font-bold text-xs cursor-pointer"
                title="Decommission Vehicle"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Real-time sync feedback banner */}
          {assignMessage && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold rounded-xl flex items-center gap-2.5 animate-in fade-in slide-in-from-top-1 shadow-xs">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>{assignMessage}</span>
            </div>
          )}

          {/* 4 Metric Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-surface rounded-2xl p-4 sm:p-5 border border-outline/10 shadow-xs">
              <p className="text-[10px] font-black uppercase text-on-surface-variant/60 tracking-wider mb-1 flex items-center gap-1.5">
                <Ruler className="h-3.5 w-3.5 text-primary" /> कुल रनिंग (Total Running)
              </p>
              <p className="text-xl sm:text-2xl font-black font-mono text-primary">
                {vehicleStats.totalRunning.toLocaleString()} <span className="text-xs text-on-surface-variant/50">KM</span>
              </p>
              <p className="text-[11px] text-on-surface-variant/60 font-medium mt-1">
                बेस रीडिंग: {viewingVehicle.baseReading ? Number(viewingVehicle.baseReading).toLocaleString() : 0} KM
              </p>
            </div>

            <div className="bg-surface rounded-2xl p-4 sm:p-5 border border-outline/10 shadow-xs">
              <p className="text-[10px] font-black uppercase text-on-surface-variant/60 tracking-wider mb-1 flex items-center gap-1.5">
                <Gauge className="h-3.5 w-3.5 text-emerald-600" /> वर्तमान ओडोमीटर (Current)
              </p>
              <p className="text-xl sm:text-2xl font-black font-mono text-on-surface">
                {vehicleStats.currentOdometer.toLocaleString()} <span className="text-xs text-on-surface-variant/50">KM</span>
              </p>
              <p className="text-[11px] text-emerald-600 font-semibold mt-1 flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" /> लाइव मीटर ऑडिटेड
              </p>
            </div>

            <div className="bg-surface rounded-2xl p-4 sm:p-5 border border-outline/10 shadow-xs">
              <p className="text-[10px] font-black uppercase text-on-surface-variant/60 tracking-wider mb-1 flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-indigo-600" /> सक्रिय चालक (Active Driver)
              </p>
              <p className="text-base sm:text-lg font-black text-on-surface truncate mt-0.5">
                {vehicleStats.activeDriver?.profile?.name || (viewingVehicle.driver as any)?.profile?.name || 'Unassigned'}
              </p>
              <p className="text-[11px] text-on-surface-variant/60 font-medium mt-1 font-mono truncate">
                {vehicleStats.activeDriver?.profile?.phone || (viewingVehicle.driver as any)?.profile?.phone || 'ड्राइवर असाइन नहीं'}
              </p>
            </div>

            <div className="bg-surface rounded-2xl p-4 sm:p-5 border border-outline/10 shadow-xs">
              <p className="text-[10px] font-black uppercase text-on-surface-variant/60 tracking-wider mb-1 flex items-center gap-1.5">
                <Wallet className="h-3.5 w-3.5 text-amber-600" /> दैनिक किराया (Daily Rent)
              </p>
              <p className="text-xl sm:text-2xl font-black font-mono text-emerald-600">
                {formatCurrency(viewingVehicle.dailyRent || 465)} <span className="text-xs text-on-surface-variant/50">/दिन</span>
              </p>
              <p className="text-[11px] text-amber-600 font-semibold mt-1">
                दैनिक ग्रॉस लक्ष्य: ₹2,000/दिन
              </p>
            </div>
          </div>

          {/* Main 2-Column Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {/* Left Column: Driver Assignment & Specs */}
            <div className="space-y-6">
              {/* Card 1: Live Driver Assignment Card */}
              <div className="bg-surface rounded-2xl p-5 border border-outline/10 shadow-xs space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-outline/10">
                  <div className="flex items-center gap-2.5">
                    <div className="h-9 w-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
                      <Users className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-on-surface">चालक असाइनमेंट व लाइव सिंक</h3>
                      <p className="text-[11px] text-on-surface-variant/70 font-medium">ड्राइवर असाइन करें, बदलें या हटाएं</p>
                    </div>
                  </div>
                  {vehicleStats.activeDriver ? (
                    <Badge className="bg-emerald-500/15 text-emerald-600 border-0 font-bold text-xs">
                      असाइंड (Live)
                    </Badge>
                  ) : (
                    <Badge className="bg-amber-500/15 text-amber-600 border-0 font-bold text-xs">
                      अनअसाइंड (खाली)
                    </Badge>
                  )}
                </div>

                {/* Current Driver Info Box */}
                <div className="p-4 rounded-xl bg-surface-container-low border border-outline/10 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="h-11 w-11 rounded-2xl bg-gradient-to-tr from-purple-600 to-primary text-white font-black text-sm flex items-center justify-center shadow-xs shrink-0">
                      {vehicleStats.activeDriver?.profile?.name ? vehicleStats.activeDriver.profile.name.substring(0, 2).toUpperCase() : 'NA'}
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-on-surface">
                        {vehicleStats.activeDriver?.profile?.name || (viewingVehicle.driver as any)?.profile?.name || 'कोई ड्राइवर असाइन नहीं है'}
                      </h4>
                      <div className="flex items-center gap-2 text-xs text-on-surface-variant/70 font-medium mt-0.5 flex-wrap">
                        <span>यूजर: <strong className="text-on-surface font-mono">{vehicleStats.activeDriver?.username || (viewingVehicle.driver as any)?.username || 'N/A'}</strong></span>
                        {(vehicleStats.activeDriver?.profile?.phone || (viewingVehicle.driver as any)?.profile?.phone) && (
                          <>
                            <span>•</span>
                            <span className="flex items-center gap-1 font-mono font-semibold text-on-surface">
                              <Phone className="h-3 w-3 text-on-surface-variant/50" />
                              {vehicleStats.activeDriver?.profile?.phone || (viewingVehicle.driver as any)?.profile?.phone}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Assignment Controls */}
                <div className="space-y-2 pt-1">
                  <Label className="text-xs font-bold text-on-surface uppercase tracking-wider">
                    ड्राइवर चुनें या बदलें (Live Assignment)
                  </Label>
                  <div className="flex items-center gap-2">
                    <Select
                      value={viewingVehicle.driverId ? viewingVehicle.driverId.toString() : 'unassigned'}
                      onValueChange={(val) => handleQuickAssignDriver(viewingVehicle._id, val)}
                      disabled={isAssigningDriver}
                    >
                      <SelectTrigger className="h-11 rounded-xl bg-surface border-outline/20 font-semibold text-xs text-on-surface">
                        <SelectValue placeholder="ड्राइवर चुनें..." />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl">
                        <SelectItem value="unassigned" className="text-rose-600 font-bold">
                          -- वाहन खाली रखें (Remove / Unassign) --
                        </SelectItem>
                        {drivers.map((d: any) => (
                          <SelectItem key={d._id} value={d._id?.toString() || d.id?.toString()}>
                            {d.profile?.name || d.username} ({d.username}) {d.profile?.phone ? `· ${d.profile.phone}` : ''}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {viewingVehicle.driverId && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isAssigningDriver}
                        onClick={() => handleQuickAssignDriver(viewingVehicle._id, 'unassigned')}
                        className="h-11 px-3 rounded-xl border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-bold shrink-0 cursor-pointer"
                        title="वाहन से ड्राइवर हटाएं"
                      >
                        हटाएं
                      </Button>
                    )}
                  </div>
                  <p className="text-[11px] text-on-surface-variant/60 font-medium">
                    ⚡ यहाँ से बदला गया ड्राइवर तुरंत ड्राइवर पोर्टल व सिस्टम के सभी पेजों पर लाइव सिंक होगा।
                  </p>
                </div>
              </div>

              {/* Card 2: Technical Specifications */}
              <div className="bg-surface rounded-2xl p-5 border border-outline/10 shadow-xs space-y-4">
                <div className="flex items-center gap-2.5 pb-3 border-b border-outline/10">
                  <div className="h-9 w-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
                    <FileSearch className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-on-surface">तकनीकी विवरण (Technical Specifications)</h3>
                    <p className="text-[11px] text-on-surface-variant/70 font-medium">गाड़ी का रजिस्ट्रेशन व मॉडल विनिर्देश</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: 'निर्माता (Manufacturer)', value: viewingVehicle.manufacturer || viewingVehicle.make },
                    { label: 'मेक (Make)', value: viewingVehicle.make },
                    { label: 'मॉडल (Model)', value: viewingVehicle.model },
                    { label: 'गाड़ी नंबर (Number)', value: viewingVehicle.registrationNumber },
                    { label: 'श्रेणी (Type)', value: viewingVehicle.type === 'cab' ? 'Commercial Cab (CNG)' : 'Electric Bike' },
                    { label: 'किराया मॉडल (Model)', value: viewingVehicle.earningModel || 'Rental (किराया)' },
                    { label: 'दैनिक किराया (Rent)', value: formatCurrency(viewingVehicle.dailyRent || 465) },
                    { label: 'बेस रीडिंग (Base Odo)', value: `${viewingVehicle.baseReading ? Number(viewingVehicle.baseReading).toLocaleString() : 0} KM` },
                  ].map((item, i) => (
                    <div key={i} className="p-3.5 rounded-xl bg-surface-container-low border border-outline/5">
                      <p className="text-[9px] font-black uppercase text-on-surface-variant/60 tracking-wider mb-0.5">{item.label}</p>
                      <p className="text-xs sm:text-sm font-bold text-on-surface font-mono">{item.value}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Card 3: Asset Inventory */}
              <div className="bg-surface rounded-2xl p-5 border border-outline/10 shadow-xs space-y-4">
                <div className="flex items-center gap-2.5 pb-3 border-b border-outline/10">
                  <div className="h-9 w-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
                    <PlusCircle className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-on-surface">एसेट इन्वेंटरी (Vehicle Assets)</h3>
                    <p className="text-[11px] text-on-surface-variant/70 font-medium">गाड़ी में उपलब्ध ऑनबोर्ड सामग्री व उपकरण</p>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {viewingVehicle.assets && viewingVehicle.assets.length > 0 ? viewingVehicle.assets.map((asset, idx) => (
                    <div key={idx} className="p-3 rounded-xl bg-surface-container-low border border-outline/5 flex items-center gap-3">
                      <div className="h-8 w-8 rounded-lg bg-surface border border-outline/10 flex items-center justify-center text-primary shadow-xs shrink-0">
                        <CheckCircle className="h-4 w-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-on-surface">{asset.name}</h4>
                        <p className="text-[10px] text-on-surface-variant/60">{asset.description || 'Verified on-board asset.'}</p>
                      </div>
                    </div>
                  )) : (
                    <div className="p-4 text-center bg-surface-container-low rounded-xl border border-dashed border-outline/20 text-xs text-on-surface-variant/60 font-medium">
                      मूल उपकरण (स्टेपनी, टूलकिट व जैक) ऑन-बोर्ड सत्यापित हैं।
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right Column: Compliance Vault & Quick Links */}
            <div className="space-y-6">
              {/* Card 4: Compliance & Documents Vault */}
              <div className="bg-surface rounded-2xl p-5 border border-outline/10 shadow-xs space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-outline/10">
                  <div className="flex items-center gap-2.5">
                    <div className="h-9 w-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
                      <ShieldCheck className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-on-surface">फ्लीट दस्तावेज वॉल्ट (Compliance Vault)</h3>
                      <p className="text-[11px] text-on-surface-variant/70 font-medium">आरसी, बीमा, परमिट व फिटनेस पेपर्स</p>
                    </div>
                  </div>
                  <Badge variant="outline" className="border-outline/20 text-[10px] font-bold">
                    {vehicleStats.docCount || 0}/6 उपलब्ध
                  </Badge>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {[
                    { id: 'rcDocFront', label: 'RC Registration (Front)', icon: FileCheck },
                    { id: 'rcDocBack', label: 'RC (Back)', icon: FileCheck },
                    { id: 'insuranceDoc', label: 'Insurance Policy', icon: ShieldCheck },
                    { id: 'permitDoc', label: 'State Commercial Permit', icon: FileSearch },
                    { id: 'fitnessDoc', label: 'Fitness Certificate', icon: Ruler },
                    { id: 'pucDoc', label: 'PUC Certificate', icon: ShieldCheck },
                    { id: 'taxDoc', label: 'Road Tax Receipt', icon: Wallet },
                  ].map((doc) => {
                    const url = (viewingVehicle as any)[doc.id]
                    const isHidden = viewingVehicle.hiddenDocs?.includes(doc.id)

                    return (
                      <div key={doc.id} className="p-3.5 rounded-xl border border-outline/10 bg-surface-container-low flex flex-col justify-between gap-3 group hover:border-primary/30 transition-all shadow-xs">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <div className={cn(
                              "h-8 w-8 rounded-lg flex items-center justify-center shrink-0",
                              url ? "bg-emerald-500/15 text-emerald-600" : "bg-surface-container-high text-on-surface-variant/40"
                            )}>
                              <doc.icon className="h-4 w-4" />
                            </div>
                            <div>
                              <span className="text-xs font-bold text-on-surface leading-tight block">{doc.label}</span>
                              <span className={cn(
                                "text-[10px] font-semibold block mt-0.5",
                                url ? "text-emerald-600" : "text-on-surface-variant/50"
                              )}>
                                {url ? "सत्यापित / मौजूद ✓" : "अपलोड बाकी"}
                              </span>
                            </div>
                          </div>

                          {url && (
                            <div className="flex items-center gap-1 shrink-0">
                              <Button
                                size="icon"
                                variant="ghost"
                                className={cn("h-7 w-7 rounded-lg", isHidden ? "text-amber-500 bg-amber-50" : "text-on-surface-variant/40 hover:text-on-surface")}
                                onClick={async () => {
                                  const newHiddenDocs = isHidden
                                    ? (viewingVehicle.hiddenDocs || []).filter(id => id !== doc.id)
                                    : [...(viewingVehicle.hiddenDocs || []), doc.id]

                                  const updated = { ...viewingVehicle, hiddenDocs: newHiddenDocs }
                                  const res = await fetch(`/api/vehicles/${viewingVehicle._id}`, {
                                    method: 'PUT',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify(updated)
                                  })
                                  if (res.ok) {
                                    setViewingVehicle(updated)
                                    setVehicles(prev => prev.map(v => v._id === updated._id ? updated : v))
                                  }
                                }}
                                title={isHidden ? "Show to Driver" : "Hide from Driver"}
                              >
                                {isHidden ? <X className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-7 w-7 rounded-lg text-rose-400 hover:text-rose-600 hover:bg-rose-50"
                                onClick={async () => {
                                  const updated = { ...viewingVehicle, [doc.id]: '' }
                                  const res = await fetch(`/api/vehicles/${viewingVehicle._id}`, {
                                    method: 'PUT',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify(updated)
                                  })
                                  if (res.ok) {
                                    setViewingVehicle(updated)
                                    setVehicles(prev => prev.map(v => v._id === updated._id ? updated : v))
                                  }
                                }}
                                title="दस्तावेज़ हटाएं"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          )}
                        </div>

                        {url ? (
                          <Button size="sm" variant="secondary" className="h-8 w-full rounded-lg font-bold bg-surface border border-outline/10 text-on-surface hover:text-primary text-[11px] gap-1.5" asChild>
                            <a href={url} target="_blank" rel="noopener noreferrer">
                              <Eye className="h-3 w-3" /> दस्तावेज़ देखें
                            </a>
                          </Button>
                        ) : (
                          <label className="cursor-pointer">
                            <div className="h-8 w-full rounded-lg border-2 border-dashed border-outline/20 flex items-center justify-center gap-1.5 hover:bg-primary/5 hover:border-primary/40 transition-all text-[11px] font-bold text-on-surface-variant/60 hover:text-primary">
                              <Upload className="h-3 w-3" />
                              <span>अपलोड करें</span>
                            </div>
                            <input type="file" className="hidden" onChange={(e) => handleFileUpload(e, doc.id, true)} />
                          </label>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Card 5: Quick Operations Links */}
              <div className="bg-surface rounded-2xl p-5 border border-outline/10 shadow-xs space-y-3.5">
                <h3 className="font-bold text-sm text-on-surface">फ्लीट ऑपरेशन्स लिंक्स (Direct Portal Access)</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Button asChild className="h-12 rounded-xl bg-primary text-white font-bold text-xs shadow-xs justify-start px-4">
                    <Link href="/dashboard/daily-logs" className="flex items-center gap-2">
                      <Gauge className="h-4 w-4" />
                      <span>शिफ्ट रन व दैनिक कमाई</span>
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="h-12 rounded-xl border-outline/20 font-bold text-xs justify-start px-4">
                    <Link href="/dashboard/challans" className="flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-rose-500" />
                      <span>ट्रैफिक चालान रिकॉर्ड्स</span>
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-outline/10">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-on-surface tracking-tight">Vehicle Fleet</h1>
            <Badge className="bg-primary/10 text-primary border-0 text-[10px] font-bold">2 Cabs Active</Badge>
          </div>
          <p className="text-xs text-on-surface-variant font-medium mt-0.5">
            Swift Dzire (MP09DS6685) · Hyundai Aura (MP09BH7647)
          </p>
        </div>
        
        <Sheet open={showAddDialog} onOpenChange={setShowAddDialog}>
          <SheetTrigger asChild>
            <Button size="sm" className="rounded-xl shadow-lumina-button font-bold text-xs h-10 px-4 gap-1.5">
              <Plus className="h-4 w-4" />
              Add Vehicle
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="sm:max-w-md border-l bg-surface-container-low shadow-2xl">
            <SheetHeader className="mb-8">
              <SheetTitle className="text-2xl font-bold tracking-tight text-on-surface">Add New Vehicle</SheetTitle>
              <SheetDescription className="text-on-surface-variant">
                Register a new cab or bike in your asset fleet.
              </SheetDescription>
            </SheetHeader>
            
            <form onSubmit={handleSubmit} className="space-y-6 pt-2">
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="type" className="text-xs font-bold uppercase tracking-wider text-slate-400">Vehicle Type</Label>
                    <Select value={formData.type} onValueChange={(value) => setFormData({ ...formData, type: value })}>
                      <SelectTrigger className="h-12 rounded-xl bg-white">
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="cab">Cab</SelectItem>
                        <SelectItem value="bike">Bike</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="registrationNumber" className="text-xs font-bold uppercase tracking-wider text-on-surface-variant/70">Registration No.</Label>
                    <Input
                      id="registrationNumber"
                      placeholder="KA-01-AB-1234"
                      value={formData.registrationNumber}
                      onChange={(e) => setFormData({ ...formData, registrationNumber: e.target.value })}
                      required
                      className="rounded-xl h-12 bg-surface"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="manufacturer" className="text-xs font-bold uppercase tracking-wider text-slate-400">Manufacturer</Label>
                  <Input
                    id="manufacturer"
                    placeholder="e.g. Maruti Suzuki, Tata Motors"
                    value={formData.manufacturer}
                    onChange={(e) => setFormData({ ...formData, manufacturer: e.target.value })}
                    className="rounded-xl h-12 bg-white"
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="make" className="text-xs font-bold uppercase tracking-wider text-slate-400">Make</Label>
                    <Input
                      id="make"
                      placeholder="e.g. Maruti"
                      value={formData.make}
                      onChange={(e) => setFormData({ ...formData, make: e.target.value })}
                      required
                      className="rounded-xl h-12 bg-white"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="model" className="text-xs font-bold uppercase tracking-wider text-slate-400">Model</Label>
                    <Input
                      id="model"
                      placeholder="e.g. Swift Dzire"
                      value={formData.model}
                      onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                      required
                      className="rounded-xl h-12 bg-white"
                    />
                  </div>
                </div>
                
                <div className="space-y-2 pt-2">
                  <Label htmlFor="driverId" className="text-xs font-bold uppercase tracking-wider text-slate-400">Assign Rider</Label>
                  <Select value={formData.driverId} onValueChange={(value) => setFormData({ ...formData, driverId: value })}>
                    <SelectTrigger className="h-12 rounded-xl bg-white">
                      <SelectValue placeholder="Select rider" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="unassigned">Unassigned</SelectItem>
                      {drivers.filter((d: any) => d._id).map((driver: any) => (
                        <SelectItem key={driver._id} value={driver._id}>
                          {driver.profile?.name || driver.username}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2 pt-2">
                  <Label htmlFor="earningModel" className="text-xs font-bold uppercase tracking-wider text-slate-400">Earning Model</Label>
                  <Select value={formData.earningModel} onValueChange={(value) => setFormData({ ...formData, earningModel: value })}>
                    <SelectTrigger className="h-12 rounded-xl bg-white">
                      <SelectValue placeholder="Select model" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="rental">Rental</SelectItem>
                      <SelectItem value="salary">Salary</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-2">
                  <div className="space-y-2">
                    <Label className="text-xs font-bold uppercase tracking-wider text-slate-400">Base Reading (KM)</Label>
                    <Input
                      type="number"
                      placeholder="Total Odometer"
                      value={formData.baseReading}
                      onChange={(e) => setFormData({ ...formData, baseReading: e.target.value } as any)}
                      className="rounded-xl h-12 bg-white"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs font-bold uppercase tracking-wider text-slate-400">Daily Rent (₹)</Label>
                    <Input
                      type="number"
                      placeholder="Rent amount"
                      value={formData.dailyRent}
                      onChange={(e) => setFormData({ ...formData, dailyRent: e.target.value } as any)}
                      className="rounded-xl h-12 bg-white"
                    />
                  </div>
                </div>

                <div className="space-y-2 pt-2">
                  <Label htmlFor="status" className="text-xs font-bold uppercase tracking-wider text-slate-400">Vehicle Status</Label>
                  <Select value={formData.status} onValueChange={(value) => setFormData({ ...formData, status: value })}>
                    <SelectTrigger className="h-12 rounded-xl bg-white">
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-4 pt-4 border-t border-outline/10">
                   <Label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">Vehicle Documentation</Label>
                   <div className="grid grid-cols-1 gap-3">
                      {[
                        { id: 'rcDocFront', label: 'RC Card (Front)', icon: FileCheck },
                        { id: 'rcDocBack', label: 'RC Card (Back)', icon: FileCheck },
                        { id: 'insuranceDoc', label: 'Insurance Policy', icon: ShieldCheck },
                        { id: 'permitDoc', label: 'Vehicle Permit', icon: FileSearch },
                        { id: 'fitnessDoc', label: 'Fitness Certificate', icon: Ruler },
                        { id: 'pucDoc', label: 'PUC Certificate', icon: ShieldCheck },
                        { id: 'taxDoc', label: 'Road Tax Receipt', icon: Wallet },
                      ].map((doc) => {
                        const url = (formData as any)[doc.id]

                        return (
                          <div key={doc.id} className="p-4 rounded-xl border border-outline/10 bg-surface flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <doc.icon className={cn("h-5 w-5", url ? "text-emerald-500" : "text-on-surface-variant/30")} />
                              <span className="text-sm font-bold text-on-surface">{doc.label}</span>
                            </div>
                            <label className="cursor-pointer">
                              {url ? (
                                <Badge variant="secondary" className="bg-emerald-50 text-emerald-600 text-[10px] uppercase font-bold tracking-wider">Replace</Badge>
                              ) : (
                                <div className="h-8 w-8 rounded-full bg-primary/10 text-primary flex items-center justify-center hover:bg-primary/20 transition-all">
                                  {uploadingDoc === doc.id ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                                </div>
                              )}
                              <input type="file" className="hidden" onChange={(e) => handleFileUpload(e, doc.id as any)} disabled={uploadingDoc === doc.id} />
                            </label>
                          </div>
                        )
                      })}
                   </div>
                </div>

                <div className="space-y-4 pt-4 border-t border-slate-100">
                  <div className="flex items-center justify-between gap-3">
                    <Label className="text-xs font-bold uppercase tracking-wider text-slate-400">Vehicle Assets (Roadmap)</Label>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-primary font-bold"
                      onClick={() => setFormData({
                        ...formData,
                        assets: [...(formData.assets || []), { name: '', description: '' }]
                      })}
                    >
                      + Add asset
                    </Button>
                  </div>
                  <div className="space-y-3">
                    {(formData.assets || []).map((asset, index) => (
                      <div key={index} className="grid gap-3 md:grid-cols-[1fr_auto]">
                        <div className="grid gap-2">
                          <Input
                            placeholder="Asset (e.g. Toolkit, Helmet)"
                            value={asset.name || ''}
                            onChange={(e) => {
                              const nextAssets = [...(formData.assets || [])]
                              nextAssets[index] = { ...nextAssets[index], name: e.target.value }
                              setFormData({ ...formData, assets: nextAssets })
                            }}
                            className="rounded-xl h-11 bg-white"
                          />
                          <Input
                            placeholder="Brief description"
                            value={asset.description || ''}
                            onChange={(e) => {
                              const nextAssets = [...(formData.assets || [])]
                              nextAssets[index] = { ...nextAssets[index], description: e.target.value }
                              setFormData({ ...formData, assets: nextAssets })
                            }}
                            className="rounded-xl h-10 text-xs bg-white/50"
                          />
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-11 w-11 rounded-xl text-red-400 hover:text-red-500 hover:bg-red-50"
                          onClick={() => {
                            const nextAssets = (formData.assets || []).filter((_, i) => i !== index)
                            setFormData({ ...formData, assets: nextAssets.length ? nextAssets : [{ name: '', description: '' }] })
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              
              <div className="flex flex-col gap-3 pt-8 pb-10">
                <Button type="submit" className="h-12 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-base shadow-lg shadow-primary/20 transition-all">
                  Register Vehicle
                </Button>
                <Button type="button" variant="ghost" onClick={() => setShowAddDialog(false)} className="h-12 rounded-xl text-on-surface-variant font-medium">
                  Cancel
                </Button>
              </div>
            </form>
          </SheetContent>
        </Sheet>

        <Sheet open={showEditDialog} onOpenChange={(open) => {
          if (!open) {
            setEditingVehicle(null)
          }
          setShowEditDialog(open)
        }}>
          <SheetContent side="right" className="sm:max-w-md border-l bg-surface-container-low shadow-2xl">
            <SheetHeader className="mb-8">
              <SheetTitle className="text-2xl font-bold tracking-tight text-on-surface">Edit Vehicle</SheetTitle>
              <SheetDescription className="text-on-surface-variant">
                Update vehicle details and assets.
              </SheetDescription>
            </SheetHeader>

            {editingVehicle ? (
              <form onSubmit={handleUpdateVehicle} className="space-y-6 pt-2">
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="editType" className="text-xs font-bold uppercase tracking-wider text-slate-400">Vehicle Type</Label>
                      <Select value={editingVehicle.type || 'cab'} onValueChange={(value) => setEditingVehicle({ ...editingVehicle, type: value })}>
                        <SelectTrigger className="h-12 rounded-xl bg-white">
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="cab">Cab</SelectItem>
                          <SelectItem value="bike">Bike</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="editRegistrationNumber" className="text-xs font-bold uppercase tracking-wider text-slate-400">Registration No.</Label>
                      <Input
                        id="editRegistrationNumber"
                        value={editingVehicle.registrationNumber || ''}
                        onChange={(e) => setEditingVehicle({ ...editingVehicle, registrationNumber: e.target.value })}
                        required
                        className="rounded-xl h-12 bg-white"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="editManufacturer" className="text-xs font-bold uppercase tracking-wider text-slate-400">Manufacturer</Label>
                    <Input
                      id="editManufacturer"
                      value={editingVehicle.manufacturer || ''}
                      onChange={(e) => setEditingVehicle({ ...editingVehicle, manufacturer: e.target.value })}
                      className="rounded-xl h-12 bg-white"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="editMake" className="text-xs font-bold uppercase tracking-wider text-slate-400">Make</Label>
                      <Input
                        id="editMake"
                        value={editingVehicle.make || ''}
                        onChange={(e) => setEditingVehicle({ ...editingVehicle, make: e.target.value })}
                        required
                        className="rounded-xl h-12 bg-white"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="editModel" className="text-xs font-bold uppercase tracking-wider text-slate-400">Model</Label>
                      <Input
                        id="editModel"
                        value={editingVehicle.model || ''}
                        onChange={(e) => setEditingVehicle({ ...editingVehicle, model: e.target.value })}
                        required
                        className="rounded-xl h-12 bg-white"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="editDriverId" className="text-xs font-bold uppercase tracking-wider text-slate-400">Assign Rider</Label>
                    <Select value={editingVehicle.driverId || 'unassigned'} onValueChange={(value) => setEditingVehicle({ ...editingVehicle, driverId: value })}>
                      <SelectTrigger className="h-12 rounded-xl bg-white">
                        <SelectValue placeholder="Select rider" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="unassigned">Unassigned</SelectItem>
                        {drivers.filter((d: any) => d._id).map((driver: any) => (
                          <SelectItem key={driver._id} value={driver._id}>
                            {driver.profile?.name || driver.username}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="editEarningModel" className="text-xs font-bold uppercase tracking-wider text-slate-400">Earning Model</Label>
                    <Select value={editingVehicle.earningModel || 'rental'} onValueChange={(value) => setEditingVehicle({ ...editingVehicle, earningModel: value })}>
                      <SelectTrigger className="h-12 rounded-xl bg-white">
                        <SelectValue placeholder="Select model" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="rental">Rental</SelectItem>
                        <SelectItem value="salary">Salary</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid grid-cols-2 gap-4 pt-2">
                    <div className="space-y-2">
                      <Label className="text-xs font-bold uppercase tracking-wider text-slate-400">Base Reading (KM)</Label>
                      <Input
                        type="number"
                        placeholder="Total Odometer"
                        value={editingVehicle.baseReading || ''}
                        onChange={(e) => setEditingVehicle({ ...editingVehicle, baseReading: Number(e.target.value) })}
                        className="rounded-xl h-12 bg-white"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs font-bold uppercase tracking-wider text-slate-400">Daily Rent (₹)</Label>
                      <Input
                        type="number"
                        placeholder="Rent amount"
                        value={editingVehicle.dailyRent || ''}
                        onChange={(e) => setEditingVehicle({ ...editingVehicle, dailyRent: Number(e.target.value) })}
                        className="rounded-xl h-12 bg-white"
                      />
                    </div>
                  </div>

                  <div className="space-y-2 pt-2">
                    <Label htmlFor="editStatus" className="text-xs font-bold uppercase tracking-wider text-slate-400">Vehicle Status</Label>
                    <Select value={editingVehicle.status || 'active'} onValueChange={(value) => setEditingVehicle({ ...editingVehicle, status: value })}>
                      <SelectTrigger className="h-12 rounded-xl bg-white">
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="inactive">Inactive</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-4 pt-4 border-t border-outline/10">
                    <Label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">Vehicle Documentation</Label>
                    <div className="grid grid-cols-1 gap-3">
                        {[
                          { id: 'rcDocFront', label: 'RC Card (Front)', icon: FileCheck },
                          { id: 'rcDocBack', label: 'RC Card (Back)', icon: FileCheck },
                          { id: 'insuranceDoc', label: 'Insurance Policy', icon: ShieldCheck },
                          { id: 'permitDoc', label: 'Vehicle Permit', icon: FileSearch },
                          { id: 'fitnessDoc', label: 'Fitness Certificate', icon: Ruler },
                        ].map((doc) => {
                          const url = (editingVehicle as any)[doc.id]
                          return (
                            <div key={doc.id} className="p-4 rounded-xl border border-outline/10 bg-surface flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <doc.icon className={cn("h-5 w-5", url ? "text-emerald-500" : "text-on-surface-variant/30")} />
                                <span className="text-sm font-bold text-on-surface">{doc.label}</span>
                              </div>
                              <label className="cursor-pointer">
                                {url ? (
                                  <Badge variant="secondary" className="bg-emerald-50 text-emerald-600 text-[10px] uppercase font-bold tracking-wider">Replace</Badge>
                                ) : (
                                  <div className="h-8 w-8 rounded-full bg-primary/10 text-primary flex items-center justify-center hover:bg-primary/20 transition-all">
                                    {uploadingDoc === doc.id ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                                  </div>
                                )}
                                <input type="file" className="hidden" onChange={(e) => handleFileUpload(e, doc.id as any, true)} disabled={uploadingDoc === doc.id} />
                              </label>
                            </div>
                          )
                        })}
                    </div>
                  </div>

                  <div className="space-y-4 pt-4 border-t border-slate-100">
                    <div className="flex items-center justify-between gap-3">
                      <Label className="text-xs font-bold uppercase tracking-wider text-slate-400">Vehicle Assets</Label>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-primary"
                        onClick={() => setEditingVehicle({
                          ...editingVehicle,
                          assets: [...(editingVehicle.assets || []), { name: '', description: '' }]
                        })}
                      >
                        + Add asset
                      </Button>
                    </div>
                    <div className="space-y-3">
                      {(editingVehicle.assets || []).map((asset, index) => (
                        <div key={index} className="grid gap-3 md:grid-cols-[1fr_auto]">
                          <div className="grid gap-3">
                            <Input
                              placeholder="Asset name (e.g. Vacuum cleaner)"
                              value={asset.name || ''}
                              onChange={(e) => {
                                const nextAssets = [...(editingVehicle.assets || [])]
                                nextAssets[index] = { ...nextAssets[index], name: e.target.value }
                                setEditingVehicle({ ...editingVehicle, assets: nextAssets })
                              }}
                              className="rounded-xl h-12 border-slate-200 bg-white"
                            />
                            <Input
                              placeholder="Description (optional)"
                              value={asset.description || ''}
                              onChange={(e) => {
                                const nextAssets = [...(editingVehicle.assets || [])]
                                nextAssets[index] = { ...nextAssets[index], description: e.target.value }
                                setEditingVehicle({ ...editingVehicle, assets: nextAssets })
                              }}
                              className="rounded-xl h-12 border-slate-200 bg-white"
                            />
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-12 w-full rounded-xl text-red-500"
                            onClick={() => {
                              const nextAssets = (editingVehicle.assets || []).filter((_, i) => i !== index)
                              setEditingVehicle({ ...editingVehicle, assets: nextAssets.length ? nextAssets : [{ name: '', description: '' }] })
                            }}
                          >
                            Remove
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-3 pt-8 pb-10">
                  <Button type="submit" className="h-12 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-base shadow-lg shadow-primary/20 transition-all">
                    Save Changes
                  </Button>
                  <Button type="button" variant="ghost" onClick={() => {
                    setShowEditDialog(false)
                    setEditingVehicle(null)
                  }} className="h-12 rounded-xl text-on-surface-variant font-medium">
                    Cancel
                  </Button>
                </div>
              </form>
            ) : (
              <div className="p-6 text-slate-500">Select a vehicle to edit.</div>
            )}
          </SheetContent>
        </Sheet>
        
        {/* Assets Roadmap Sheet */}
        <Sheet open={showRoadmapSheet} onOpenChange={setShowRoadmapSheet}>
            <SheetContent side="right" className="sm:max-w-md border-l bg-surface shadow-2xl p-0 overflow-y-auto">
                {roadmapVehicle && (
                    <div className="relative min-h-full">
                        <div className="bg-slate-900 p-10 text-white">
                            <h2 className="text-3xl font-black tracking-tight">Asset Roadmap</h2>
                            <p className="text-primary font-black uppercase text-[10px] tracking-widest mt-2">
                                {roadmapVehicle.registrationNumber} • {roadmapVehicle.make} {roadmapVehicle.model}
                            </p>
                        </div>
                        <div className="p-10 space-y-10">
                            <div className="space-y-0 pl-2">
                                {roadmapVehicle.assets && roadmapVehicle.assets.length > 0 ? (
                                    roadmapVehicle.assets.map((asset, idx) => (
                                        <div key={idx} className="flex gap-8 relative group">
                                            {idx !== roadmapVehicle.assets!.length - 1 && (
                                                <div className="absolute left-[23px] top-12 bottom-0 w-[3px] bg-slate-200" />
                                            )}
                                            <div className="h-12 w-12 rounded-2xl bg-white border-2 border-slate-200 text-slate-300 flex items-center justify-center shrink-0 z-10 shadow-sm transition-all duration-300">
                                                <CheckCircle className={cn("h-6 w-6", idx === 0 ? "text-primary" : "text-slate-200")} />
                                            </div>
                                            <div className="pt-1 pb-12">
                                                <h4 className="font-black text-slate-900 text-lg leading-none tracking-tight mb-2">{asset.name}</h4>
                                                <p className="text-sm text-slate-500 font-medium leading-relaxed">
                                                    {asset.description || 'Verified hardware asset assigned to this vehicle registry.'}
                                                </p>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="py-20 text-center bg-white rounded-[32px] border-2 border-dashed border-slate-200">
                                        <PlusCircle className="h-12 w-12 text-slate-200 mx-auto mb-4" />
                                        <p className="text-sm font-black text-slate-400 uppercase tracking-widest">No assets assigned</p>
                                        <p className="text-xs text-slate-300 mt-2 px-10">Use the Edit Vehicle panel to add physical assets like helmets or chargers.</p>
                                    </div>
                                )}
                            </div>
                            <Button variant="outline" className="w-full h-14 rounded-2xl border-slate-200 text-slate-500 font-bold" onClick={() => setShowRoadmapSheet(false)}>
                                Dismiss View
                            </Button>
                        </div>
                    </div>
                )}
            </SheetContent>
        </Sheet>
      </div>

      {/* 1. Sleek 3 KPI Cards (Minimal & Text-Free) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-surface p-4 rounded-xl shadow-xs border border-outline/10 flex flex-col justify-between">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Active Fleet</span>
            <Car className="h-4 w-4 text-primary" />
          </div>
          <div className="mt-1">
            <p className="text-2xl font-mono font-black text-on-surface">{vehicles.length} Cabs</p>
            <p className="text-[11px] text-emerald-600 font-bold font-mono mt-0.5">MP09DS6685 · MP09BH7647</p>
          </div>
        </div>

        <div className="bg-surface p-4 rounded-xl shadow-xs border border-outline/10 flex flex-col justify-between">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Daily Target</span>
            <Wallet className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-1">
            <p className="text-2xl font-mono font-black text-emerald-600">₹930 <span className="text-xs font-bold text-slate-400">/ दिन</span></p>
            <p className="text-[11px] text-slate-400 font-bold font-mono mt-0.5">₹465 / Cab Fixed</p>
          </div>
        </div>

        <div className="bg-surface p-4 rounded-xl shadow-xs border border-outline/10 flex flex-col justify-between">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Fleet Status</span>
            <ShieldCheck className="h-4 w-4 text-indigo-500" />
          </div>
          <div className="mt-1">
            <p className="text-2xl font-mono font-black text-on-surface">100% Active</p>
            <p className="text-[11px] text-emerald-600 font-bold mt-0.5">All Papers Verified</p>
          </div>
        </div>
      </div>

      {/* 2. Core Fleet Vehicles Spotlight: Swift Dzire & Hyundai Aura */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-black text-on-surface tracking-tight">Core Fleet Vehicles</h2>
            <p className="text-[11px] text-slate-400 font-medium">व्यावसायिक कैब परिसंपत्तियां (2 Live)</p>
          </div>
          <div className="flex items-center gap-1.5">
            <Button asChild size="sm" variant="outline" className="h-7 rounded-lg font-bold text-xs gap-1 border-outline/20 hover:bg-surface-container-high">
              <Link href="/dashboard/daily-logs">
                <Gauge className="h-3 w-3 text-primary" /> रन व P&L
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline" className="h-7 rounded-lg font-bold text-xs gap-1 border-outline/20 hover:bg-surface-container-high">
              <Link href="/dashboard/challans">
                <ShieldCheck className="h-3 w-3 text-rose-500" /> चालान
              </Link>
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {/* 1st Vehicle: Swift Dzire MP09DS6685 */}
          <div className="bg-surface rounded-xl p-4 border border-outline/10 shadow-xs hover:border-primary/30 transition-all flex flex-col justify-between space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <Car className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-black text-sm sm:text-base text-on-surface">Swift Dzire (CNG)</span>
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-slate-900 text-white font-mono font-bold text-xs">
                      MP09DS6685
                    </span>
                  </div>
                  {(() => {
                    const dzireVehicle = vehicles.find(v => v.registrationNumber?.includes('6685'));
                    const dzireDriver = (dzireVehicle?.driver as any)?.profile?.name || drivers.find(d => d._id?.toString() === dzireVehicle?.driverId?.toString())?.profile?.name || 'विनय डोबरे';
                    return (
                      <p className="text-xs text-slate-400 font-medium mt-0.5">
                        ड्राइवर: <strong className="text-on-surface font-semibold">{dzireDriver}</strong> · किराया: <strong className="text-emerald-600 font-mono">₹{dzireVehicle?.dailyRent || 465}/दिन</strong>
                      </p>
                    );
                  })()}
                </div>
              </div>
              <Badge className="bg-emerald-500/15 text-emerald-600 border-0 font-bold text-[10px]">
                Active
              </Badge>
            </div>

            <div className="pt-2.5 border-t border-outline/10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Button asChild size="sm" className="h-7 px-2.5 rounded bg-primary text-white font-bold text-xs">
                  <Link href="/dashboard/daily-logs">
                    शिफ्ट रन
                  </Link>
                </Button>
                <Button asChild size="sm" variant="outline" className="h-7 px-2.5 rounded font-bold text-xs border-outline/20">
                  <Link href="/dashboard/challans">
                    चालान
                  </Link>
                </Button>
              </div>
              {(() => {
                const dzireVehicle = vehicles.find(v => v.registrationNumber?.includes('6685'));
                return (
                  <div className="flex items-center gap-1">
                    {dzireVehicle && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => openVehicleProfile(dzireVehicle)}
                        className="h-7 px-2 rounded font-bold text-xs text-on-surface-variant hover:text-primary"
                      >
                        दस्तावेज़
                      </Button>
                    )}
                    {dzireVehicle && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleEditVehicle(dzireVehicle)}
                        className="h-7 w-7 p-0 rounded text-on-surface-variant hover:text-primary"
                        title="Edit Vehicle"
                      >
                        <Edit className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>

          {/* 2nd Vehicle: Hyundai Aura MP09BH7647 */}
          <div className="bg-surface rounded-xl p-4 border border-outline/10 shadow-xs hover:border-primary/30 transition-all flex flex-col justify-between space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-teal-500/10 text-teal-600 flex items-center justify-center shrink-0">
                  <Car className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-black text-sm sm:text-base text-on-surface">Hyundai Aura (CNG)</span>
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-slate-900 text-white font-mono font-bold text-xs">
                      MP09BH7647
                    </span>
                  </div>
                  {(() => {
                    const auraVehicle = vehicles.find(v => v.registrationNumber?.includes('7647'));
                    const auraDriver = (auraVehicle?.driver as any)?.profile?.name || drivers.find(d => d._id?.toString() === auraVehicle?.driverId?.toString())?.profile?.name || 'जितेंद्र गोस्वामी';
                    return (
                      <p className="text-xs text-slate-400 font-medium mt-0.5">
                        ड्राइवर: <strong className="text-on-surface font-semibold">{auraDriver}</strong> · किराया: <strong className="text-emerald-600 font-mono">₹{auraVehicle?.dailyRent || 465}/दिन</strong>
                      </p>
                    );
                  })()}
                </div>
              </div>
              <Badge className="bg-emerald-500/15 text-emerald-600 border-0 font-bold text-[10px]">
                Active
              </Badge>
            </div>

            <div className="pt-2.5 border-t border-outline/10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Button asChild size="sm" className="h-7 px-2.5 rounded bg-primary text-white font-bold text-xs">
                  <Link href="/dashboard/daily-logs">
                    शिफ्ट रन
                  </Link>
                </Button>
                <Button asChild size="sm" variant="outline" className="h-7 px-2.5 rounded font-bold text-xs border-outline/20">
                  <Link href="/dashboard/challans">
                    चालान
                  </Link>
                </Button>
              </div>
              {(() => {
                const auraVehicle = vehicles.find(v => v.registrationNumber?.includes('7647'));
                return (
                  <div className="flex items-center gap-1">
                    {auraVehicle && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => openVehicleProfile(auraVehicle)}
                        className="h-7 px-2 rounded font-bold text-xs text-on-surface-variant hover:text-primary"
                      >
                        दस्तावेज़
                      </Button>
                    )}
                    {auraVehicle && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleEditVehicle(auraVehicle)}
                        className="h-7 w-7 p-0 rounded text-on-surface-variant hover:text-primary"
                        title="Edit Vehicle"
                      >
                        <Edit className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      </div>

      {/* 3. All Registered Vehicles Table (Fits 100% width, No Cut-Off) */}
      <div className="bg-surface rounded-2xl border border-outline/10 shadow-sm overflow-hidden">
        <div className="p-3.5 sm:p-4 border-b border-outline/10 flex items-center justify-between">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-on-surface">Fleet Register ({vehicles.length})</h2>
            <p className="text-[11px] text-slate-400 font-medium">समस्त रजिस्टर्ड वाहन व स्थिति</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          {vehicles.length === 0 ? (
            <div className="text-center py-12">
              <Car className="mx-auto h-10 w-10 text-on-surface-variant/30" />
              <p className="mt-2 text-sm font-medium text-on-surface">No vehicles registered</p>
              <Button variant="outline" size="sm" onClick={() => setShowAddDialog(true)} className="rounded-xl mt-4">
                <Plus className="mr-2 h-4 w-4" /> Add Vehicle
              </Button>
            </div>
          ) : (
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-surface-container-low/60 border-b border-outline/10">
                <tr>
                  <th className="px-4 py-3 font-bold uppercase text-[11px] text-on-surface-variant/70 tracking-wider">Vehicle & Plate</th>
                  <th className="px-4 py-3 font-bold uppercase text-[11px] text-on-surface-variant/70 tracking-wider">Assigned Driver</th>
                  <th className="px-4 py-3 font-bold uppercase text-[11px] text-on-surface-variant/70 tracking-wider">Daily Rent</th>
                  <th className="px-4 py-3 font-bold uppercase text-[11px] text-on-surface-variant/70 tracking-wider">Status</th>
                  <th className="px-4 py-3 font-bold uppercase text-[11px] text-on-surface-variant/70 tracking-wider">Documents</th>
                  <th className="px-4 py-3 font-bold uppercase text-[11px] text-on-surface-variant/70 tracking-wider text-right w-28">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline/10">
                {vehicles.map((vehicle) => {
                  const driver = vehicle.driver || drivers.find((d: any) => d._id?.toString() === vehicle.driverId?.toString());
                  const docCount = [vehicle.rcDocFront, vehicle.rcDocBack, vehicle.insuranceDoc, vehicle.permitDoc, vehicle.fitnessDoc].filter(Boolean).length;
                  return (
                    <tr key={vehicle._id} className="hover:bg-surface-container-low/40 transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="font-bold text-on-surface text-sm">{vehicle.make} {vehicle.model}</div>
                        <span className="font-mono font-bold text-xs text-primary">{vehicle.registrationNumber}</span>
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="font-bold text-on-surface">
                          {driver?.profile?.name || driver?.username || 'Unassigned'}
                        </div>
                        <div className="text-[11px] text-on-surface-variant/70">
                          {driver?.profile?.phone || 'Commercial Driver'}
                        </div>
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap font-mono font-bold text-sm text-emerald-600">
                        {formatCurrency(vehicle.dailyRent || 465)} / day
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        <Badge className="bg-emerald-500/15 text-emerald-600 border-0 text-[10px] font-bold">
                          {vehicle.status || 'Active'}
                        </Badge>
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        <button
                          onClick={() => openVehicleProfile(vehicle)}
                          className="flex items-center gap-1.5 text-xs text-primary font-bold hover:underline"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          <span>{docCount} Verified Docs</span>
                        </button>
                      </td>

                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 hover:bg-surface-container-high rounded-lg"
                            onClick={() => openVehicleProfile(vehicle)}
                            title="View Profile"
                          >
                            <Eye className="h-4 w-4 text-on-surface-variant" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 hover:bg-surface-container-high rounded-lg"
                            onClick={() => handleEditVehicle(vehicle)}
                            title="Edit Vehicle"
                          >
                            <Edit className="h-4 w-4 text-on-surface-variant" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 hover:bg-error/10 text-error rounded-lg"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeletingId(vehicle._id);
                              setShowDeleteConfirm(true);
                            }}
                            title="Delete Vehicle"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
              </div>
      )}

      {/* Delete Confirmation Sheet */}
      <Sheet open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <SheetContent side="bottom" className="h-[280px] border-t bg-surface shadow-2xl rounded-t-[32px]">
          <SheetHeader className="sr-only">
            <SheetTitle>Decommission Fleet Asset</SheetTitle>
            <SheetDescription>Permanently remove this vehicle from the active registry.</SheetDescription>
          </SheetHeader>
          <div className="max-w-md mx-auto h-full flex flex-col justify-center space-y-8 p-6 text-center">
             <div className="space-y-2">
                <h3 className="text-2xl font-black text-on-surface">Decommission Asset?</h3>
                <p className="text-sm font-bold text-on-surface-variant/60">This will remove the vehicle and its history from the live fleet registry.</p>
             </div>
             <div className="grid grid-cols-2 gap-4">
                <Button variant="ghost" className="h-14 rounded-2xl font-bold" onClick={() => setShowDeleteConfirm(false)}>
                   Retain Asset
                </Button>
                <Button className="h-14 rounded-2xl bg-error text-white font-black uppercase tracking-widest text-xs hover:bg-error/90 shadow-lg shadow-error/20" onClick={handleDeleteVehicle}>
                   Confirm Removal
                </Button>
             </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}
