'use client'

import { useState, useEffect, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Users, Settings2, Truck, Bike, Upload, FileText, CheckCircle, AlertTriangle, RefreshCw, Trash2 } from 'lucide-react'
import { mergeWithMock, saveMockRecord, deleteMockRecord, reconcileLoan } from '@/lib/mock-cache'
import { useSyncRegistry } from '@/hooks/use-sync'
import { RiderRepository } from '@/lib/repository'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

interface Driver {
  _id: string
  username: string
  role: string
  profile: any
  createdAt: string
}

interface DriverSettings {
  driverType: 'cab' | 'bike'
  earningsMode: 'rent' | 'settlement'
  rentAmount: number
  uberEarning: number
  olaEarning: number
  rapidoEarning: number
  totalCash: number
  totalOnline: number
  walletAmount: number
  passExpense: number
  otherEarning: number
  startReadingPhotoUrl?: string | null
  endReadingPhotoUrl?: string | null
}

interface LoanDetails {
  agreementNumber: string
  provider: string
  loanAmount: number
  remainingBalance: number
  emiAmount: number
  remarks: string
}

const defaultSettings: DriverSettings = {
  driverType: 'cab',
  earningsMode: 'rent',
  rentAmount: 700,
  uberEarning: 0,
  olaEarning: 0,
  rapidoEarning: 0,
  totalCash: 0,
  totalOnline: 0,
  walletAmount: 0,
  passExpense: 0,
  otherEarning: 0,
  startReadingPhotoUrl: null,
  endReadingPhotoUrl: null,
}

const defaultLoanDetails: LoanDetails = {
  agreementNumber: '',
  provider: '',
  loanAmount: 0,
  remainingBalance: 0,
  emiAmount: 0,
  remarks: '',
}

export default function SettingsPage() {
  const [drivers, setDrivers] = useState<Driver[]>([])
  const [vehicles, setVehicles] = useState<any[]>([])
  const [selectedDriver, setSelectedDriver] = useState<Driver | null>(null)
  const [settings, setSettings] = useState<DriverSettings>(defaultSettings)
  const [loanDetails, setLoanDetails] = useState<LoanDetails>(defaultLoanDetails)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [startReadingFile, setStartReadingFile] = useState<File | null>(null)
  const [endReadingFile, setEndReadingFile] = useState<File | null>(null)
  const [resetting, setResetting] = useState(false)
  const [showResetConfirm, setShowResetConfirm] = useState(false)
  const [resetConfirmText, setResetConfirmText] = useState('')

  const fetchDrivers = useCallback(async () => {
    setLoading(true)
    try {
      const [usersRes, vehiclesRes] = await Promise.all([
        fetch('/api/users'),
        fetch('/api/vehicles')
      ])
      
      const usersData = await usersRes.json()
      const vehiclesData = await vehiclesRes.json()
      
      const isUsersDemo = usersRes.headers.get('X-Is-Demo-Data') === 'true'
      const isVehiclesDemo = vehiclesRes.headers.get('X-Is-Demo-Data') === 'true'
      
      const serverDrivers = Array.isArray(usersData) ? usersData.filter((user: any) => user.role === 'driver' || user.role === 'cab_vendor') : []
      const mergedDrivers = mergeWithMock('drivers', serverDrivers, isUsersDemo)
      const mergedVehicles = mergeWithMock('vehicles', vehiclesData, isVehiclesDemo)
      
      setDrivers(mergedDrivers)
      setVehicles(mergedVehicles)
      
      // Auto-select first driver on mount if nothing selected
      setSelectedDriver(prev => prev || (mergedDrivers.length > 0 ? mergedDrivers[0] : null))
    } catch (error) {
      console.error('Failed to fetch data:', error)
      setDrivers(mergeWithMock('drivers', []))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchDrivers()
  }, [fetchDrivers])

  // SENIOR FIX: Live-Sync Registration
  useSyncRegistry(fetchDrivers, ['users', 'drivers', 'vehicles'])


  // SENIOR FIX: Sync settings whenever selectedDriver changes
  useEffect(() => {
    if (!selectedDriver) return

    const driver = selectedDriver
    const driverSettings = driver.profile?.driverSettings || {}
    const selectedSettings: DriverSettings = {
      ...defaultSettings,
      driverType: driver.profile?.driverType || driverSettings.driverType || 'cab',
      earningsMode: driverSettings.earningsMode || 'rent',
      rentAmount: driver.profile?.dailyRent ?? driverSettings.rentAmount ?? 465,
      uberEarning: driverSettings.uberEarning ?? 0,
      olaEarning: driverSettings.olaEarning ?? 0,
      rapidoEarning: driverSettings.rapidoEarning ?? 0,
      totalCash: driverSettings.totalCash ?? 0,
      totalOnline: driverSettings.totalOnline ?? 0,
      walletAmount: driverSettings.walletAmount ?? 0,
      passExpense: driverSettings.passExpense ?? 0,
      otherEarning: driverSettings.otherEarning ?? 0,
      startReadingPhotoUrl: driverSettings.startReadingPhotoUrl ?? null,
      endReadingPhotoUrl: driverSettings.endReadingPhotoUrl ?? null,
    }

    setSettings(selectedSettings)

    const loan = driver.profile?.loanDetails || {}
    setLoanDetails({
      ...defaultLoanDetails,
      agreementNumber: loan.agreementNumber || '',
      provider: loan.provider || '',
      loanAmount: loan.loanAmount ?? 0,
      remainingBalance: loan.remainingBalance ?? 0,
      emiAmount: loan.emiAmount ?? 0,
      remarks: loan.remarks || '',
    })
  }, [selectedDriver])

  const selectDriver = useCallback((driver: Driver) => {
    setSelectedDriver(driver)
  }, [])

  const uploadImage = async (file: File, category: string) => {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('category', category)

    const response = await fetch('/api/upload', {
      method: 'POST',
      body: formData,
    })

    if (!response.ok) {
      throw new Error('Upload failed')
    }

    const data = await response.json()
    return data.url
  }

  const handleSave = async () => {
    if (!selectedDriver) return

    setSaving(true)
    setMessage(null)

    try {
      let startUrl = settings.startReadingPhotoUrl
      let endUrl = settings.endReadingPhotoUrl

      if (startReadingFile) {
        startUrl = await uploadImage(startReadingFile, 'driver-reports')
      }
      if (endReadingFile) {
        endUrl = await uploadImage(endReadingFile, 'driver-reports')
      }

      const updatedProfile = {
        ...selectedDriver.profile,
        driverType: settings.driverType,
        dailyRent: Number(settings.rentAmount) || 0,
        driverSettings: {
          ...settings,
          startReadingPhotoUrl: startUrl,
          endReadingPhotoUrl: endUrl,
          rentAmount: Number(settings.rentAmount) || 0
        },
        loanDetails,
      }

      const updatedData = {
        ...selectedDriver,
        profile: updatedProfile
      }

      // SENIOR FIX: Use the repository to handle optimistic local persistence
      const result = await RiderRepository.update(selectedDriver._id, updatedData)

      if (result.success) {
        const updatedDriver = result.data || updatedData
        setSelectedDriver(updatedDriver)
        setDrivers(prev => prev.map(d => d._id === updatedDriver._id ? updatedDriver : d))
        setStartReadingFile(null)
        setEndReadingFile(null)
        setMessage('Driver settings saved successfully.')
      } else {
        throw new Error(result.error || 'Save failed')
      }
    } catch (error) {
      console.error('Failed to save driver settings:', error)
      setMessage((error as Error).message)
    } finally {
      setSaving(false)
    }
  }

  const handleResetData = async () => {
    if (resetConfirmText !== 'RESET_ALL_DATA') {
      alert('Please type RESET_ALL_DATA exactly to confirm.')
      return
    }
    
    setResetting(true)
    try {
      // 1. Clear LocalStorage Mock Cache
      const keys = ['loans', 'vehicles', 'documents', 'persons', 'drivers', 'collections', 'earnings']
      keys.forEach(key => localStorage.removeItem(`mock_${key}`))
      
      // 2. Enable 'Hide Demo Data' to ensure a true 'Start from scratch' experience
      localStorage.setItem('hide_demo_data', 'true')
      
      // 3. Call API to clear Database
      const response = await fetch('/api/system/reset', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ confirm: 'RESET_ALL_DATA' }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Server reset failed with status ${response.status}`);
      }

      alert('Platform data has been successfully purged. The system will now reload.')
      window.location.href = '/dashboard'
    } catch (error) {
      console.error('Reset failed:', error)
      alert(`An error occurred during reset: ${(error as Error).message}. Please try manually clearing your browser cache.`);
      window.location.reload()
    } finally {
      setResetting(false)
      setShowResetConfirm(false)
    }
  }

  if (loading) {
    return <div className="flex justify-center items-center h-64">Loading driver settings...</div>
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2 text-sm font-semibold text-primary shadow-sm">
            <Settings2 className="h-4 w-4" /> Rider Settings
          </div>
          <h1 className="mt-3 text-2xl font-bold text-on-surface tracking-tight">Rider earnings & loan settings</h1>
          <p className="text-sm text-on-surface-variant/60 max-w-2xl">Configure cab and bike settlement modes, daily report fields, and attach loan details to rider accounts.</p>
        </div>
        <Badge variant="secondary" className="bg-surface-container-high text-on-surface border-0 px-3 py-2 text-sm shrink-0">{drivers.length} Riders</Badge>
      </div>

      <div className="grid gap-6 xl:grid-cols-[320px_1fr]">
        <Card className="overflow-hidden bg-surface border-outline/10 shadow-sm">
          <CardContent className="space-y-4 p-6">
            <div className="flex items-center gap-3">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-on-surface">Select rider</p>
                <p className="text-xs text-on-surface-variant/60">Choose the account to configure.</p>
              </div>
            </div>

            <div className="space-y-2">
              {drivers.map(driver => (
                <button
                  key={driver._id}
                  onClick={() => selectDriver(driver)}
                  className={
                    `w-full rounded-2xl border px-4 py-3 text-left transition ${selectedDriver?._id === driver._id ? 'border-primary bg-primary/5 shadow-sm' : 'border-outline/10 bg-surface hover:border-outline/20 hover:bg-surface-container-low'} `
                  }
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-on-surface">{driver.profile?.name || driver.username}</p>
                      <p className="text-xs text-on-surface-variant/60">{driver.username}</p>
                    </div>
                    <Badge variant="secondary" className="bg-surface-container-high text-on-surface border-0 text-[11px] uppercase tracking-[.2em]">
                      Rider
                    </Badge>
                  </div>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          {selectedDriver ? (
            <Card className="overflow-hidden bg-surface shadow-xl rounded-3xl border border-outline/10">
              <CardContent className="p-8 space-y-8">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                    <div className="h-16 w-16 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                      <Users className="h-8 w-8" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-black text-on-surface tracking-tight">{selectedDriver.profile?.name || selectedDriver.username}</h2>
                      <p className="text-sm font-bold text-on-surface-variant/40 uppercase tracking-widest mt-1">Rider Profile Overview</p>
                    </div>
                  </div>
                  <Badge className="bg-emerald-500/10 text-emerald-500 border-0 px-4 py-1.5 rounded-full font-black text-xs uppercase tracking-wider shrink-0">
                    {selectedDriver.profile?.status || 'Active'}
                  </Badge>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="bg-surface-container-low p-6 rounded-[28px] border border-outline/10">
                    <p className="text-[10px] font-black text-on-surface-variant/40 uppercase tracking-widest mb-3">Vehicle Assigned</p>
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-surface shadow-sm flex items-center justify-center text-on-surface-variant/40">
                        <Truck className="h-5 w-5" />
                      </div>
                      <span className="text-lg font-black text-on-surface">
                        {vehicles.find(v => v.driverId === selectedDriver._id || v.driverId?.toString() === selectedDriver._id)?.registrationNumber || 'No Assignment'}
                      </span>
                    </div>
                  </div>

                  <div className="bg-surface-container-low p-6 rounded-[28px] border border-outline/10">
                    <p className="text-[10px] font-black text-on-surface-variant/40 uppercase tracking-widest mb-3">Joined Since</p>
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-surface shadow-sm flex items-center justify-center text-on-surface-variant/40">
                        <CheckCircle className="h-5 w-5" />
                      </div>
                      <span className="text-lg font-black text-on-surface">
                        {selectedDriver.createdAt && !isNaN(new Date(selectedDriver.createdAt).getTime())
                          ? new Date(selectedDriver.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
                          : 'Not Registered'}
                      </span>
                    </div>
                  </div>

                  <div className="bg-primary/5 p-6 rounded-[28px] border border-primary/10 md:col-span-2">
                    <p className="text-[10px] font-black text-primary uppercase tracking-widest mb-3">Daily Rent Settings</p>
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-end justify-between gap-4">
                      <div className="space-y-4 flex-1">
                        <div className="space-y-2">
                          <Label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant/50">Fixed Daily Rent (INR)</Label>
                          <Input
                            type="number"
                            value={settings.rentAmount}
                            onChange={(e) => setSettings({ ...settings, rentAmount: Number(e.target.value) })}
                            className="rounded-2xl h-14 bg-surface border border-outline/10 text-xl font-black text-on-surface shadow-inner w-full"
                          />
                        </div>
                      </div>
                      <Button
                        onClick={handleSave}
                        disabled={saving}
                        className="h-14 px-8 rounded-2xl bg-primary hover:bg-primary-hover text-white font-black uppercase tracking-widest text-xs shadow-lg shadow-primary/20 transition-all shrink-0"
                      >
                        {saving ? <RefreshCw className="h-4 w-4 animate-spin" /> : 'Update Data'}
                      </Button>
                    </div>
                  </div>
                </div>

                {message && (
                  <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/20 p-4 flex items-center gap-3 text-emerald-500 text-xs font-bold animate-in slide-in-from-top-2">
                    <CheckCircle className="h-4 w-4 shrink-0" />
                    {message}
                  </div>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="rounded-3xl border border-outline/10 bg-surface p-8 text-center text-on-surface-variant/60">
              Select a rider from the left panel to configure earnings, settlement, and loan details.
            </div>
          )}
        </div>
      </div>
      
      <div className="pt-12 border-t border-outline/10">
        <div className="bg-error/5 rounded-3xl p-6 sm:p-8 border border-error/10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-2xl bg-error/10 text-error flex items-center justify-center shrink-0">
              <AlertTriangle className="h-7 w-7" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-on-surface">System Reset</h3>
              <p className="text-sm text-on-surface-variant/60 max-w-md">Danger Zone: This action will permanently remove all records from the database and local cache. Use with caution.</p>
            </div>
          </div>
          <Button 
            variant="destructive" 
            onClick={() => setShowResetConfirm(true)}
            disabled={resetting}
            className="h-12 px-8 rounded-xl font-bold flex items-center gap-2 shadow-lg shadow-error/20 bg-error text-white hover:bg-error/90 border-0 transition-all"
          >
            {resetting ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="h-4 w-4" />
            )}
            {resetting ? 'Resetting...' : 'Reset All System Data'}
          </Button>
        </div>
      </div>

      {/* Robust Reset Confirmation Dialog */}
      <Dialog open={showResetConfirm} onOpenChange={setShowResetConfirm}>
        <DialogContent className="rounded-[40px] border border-outline/10 p-10 shadow-2xl bg-surface max-w-lg">
            <DialogHeader className="flex flex-col items-center gap-6">
                <div className="h-20 w-20 bg-error/10 text-error rounded-3xl flex items-center justify-center animate-pulse">
                    <Trash2 className="h-10 w-10" />
                </div>
                <div className="text-center space-y-2">
                  <DialogTitle className="text-2xl font-black text-on-surface tracking-tight">Nuclear Platform Reset</DialogTitle>
                  <DialogDescription className="text-on-surface-variant/60 font-medium text-center">
                      You are about to delete <span className="text-error font-bold">ALL records</span> across the entire platform. This action is atomic and irreversible.
                  </DialogDescription>
                </div>
            </DialogHeader>
            
            <div className="space-y-4 mt-8 bg-surface-container-low p-6 rounded-3xl border border-outline/10">
              <Label className="text-[10px] font-black uppercase tracking-[0.2em] text-on-surface-variant/50">Type "RESET_ALL_DATA" to continue</Label>
              <Input 
                value={resetConfirmText}
                onChange={(e) => setResetConfirmText(e.target.value)}
                placeholder="RESET_ALL_DATA"
                className="h-14 rounded-2xl bg-surface border-error/20 text-center font-black tracking-widest text-error uppercase focus:ring-error/20"
              />
            </div>

            <DialogFooter className="grid grid-cols-2 gap-4 mt-10">
                <Button variant="outline" onClick={() => setShowResetConfirm(false)} className="rounded-2xl h-14 bg-surface text-on-surface border-outline/10 hover:bg-surface-container-high transition-all font-bold">Cancel</Button>
                <Button 
                  variant="destructive" 
                  disabled={resetConfirmText !== 'RESET_ALL_DATA' || resetting}
                  onClick={handleResetData} 
                  className="rounded-2xl h-14 font-black uppercase tracking-widest text-[11px] shadow-lg shadow-error/20 bg-error text-white hover:bg-error/90 border-0 transition-all flex items-center gap-2"
                >
                  {resetting ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                  Purge Everything
                </Button>
            </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
