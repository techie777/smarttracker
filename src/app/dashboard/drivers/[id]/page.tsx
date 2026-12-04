'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { 
  ArrowLeft, Phone, Mail, Car, Calendar, 
  FileText, Gauge, DollarSign, Fuel, TrendingUp,
  Eye, Download, Camera, CreditCard, PlusCircle, RefreshCw
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useSyncRegistry } from '@/hooks/use-sync'
import { formatDateDDMMYYYY, formatWorkingHours } from '@/lib/date-format'

interface DriverKYCDoc {
  id: string
  name: string
  frontUrl: string
}

export default function DriverProfilePage() {
  const params = useParams()
  const driverParam = decodeURIComponent((params?.id as string) || '')

  const [driverUser, setDriverUser] = useState<any>(null)
  const [assignedVehicle, setAssignedVehicle] = useState<any>(null)
  const [dailyLogs, setDailyLogs] = useState<any[]>([])
  const [challans, setChallans] = useState<any[]>([])
  const [collections, setCollections] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedDoc, setSelectedDoc] = useState<DriverKYCDoc | null>(null)

  const fetchProfileData = useCallback(async () => {
    setLoading(true)
    try {
      const [usersRes, vehiclesRes, logsRes, challansRes, colRes] = await Promise.all([
        fetch('/api/users').then(r => r.ok ? r.json() : []).catch(() => []),
        fetch('/api/vehicles').then(r => r.ok ? r.json() : []).catch(() => []),
        fetch('/api/daily-logs').then(r => r.ok ? r.json() : []).catch(() => []),
        fetch('/api/challans').then(r => r.ok ? r.json() : []).catch(() => []),
        fetch('/api/collections?timeRange=year').then(r => r.ok ? r.json() : []).catch(() => []),
      ])

      const usersList = Array.isArray(usersRes) ? usersRes : []
      const foundDriver = usersList.find((u: any) =>
        u._id?.toString() === driverParam ||
        u.username?.toLowerCase() === driverParam.toLowerCase() ||
        u.profile?.name?.toLowerCase().includes(driverParam.toLowerCase())
      )

      setDriverUser(foundDriver || null)

      const dId = foundDriver?._id?.toString()
      const dUsername = foundDriver?.username?.toLowerCase()
      const vehiclesList = Array.isArray(vehiclesRes) ? vehiclesRes : []
      const veh = vehiclesList.find((v: any) =>
        (dId && (v.driverId?.toString() === dId || v.driver?._id?.toString() === dId)) ||
        (foundDriver?.profile?.assignedVehicleReg && v.registrationNumber === foundDriver.profile.assignedVehicleReg)
      )
      setAssignedVehicle(veh || null)

      const plate = veh?.registrationNumber || foundDriver?.profile?.assignedVehicleReg || ''
      const logsList = Array.isArray(logsRes) ? logsRes : []
      const driverLogs = logsList.filter((l: any) =>
        (dId && l.driverId?.toString() === dId) ||
        (plate && l.vehiclePlate?.toUpperCase() === plate.toUpperCase()) ||
        (dUsername && l.driverName?.toLowerCase().includes(dUsername))
      )
      setDailyLogs(driverLogs)

      const challansList = Array.isArray(challansRes) ? challansRes : []
      setChallans(challansList.filter((c: any) => plate && c.vehiclePlate?.toUpperCase() === plate.toUpperCase()))

      const colList = Array.isArray(colRes) ? colRes : []
      setCollections(colList.filter((c: any) => dId && c.riderId?.toString() === dId))
    } catch (e) {
      console.error('Failed to fetch driver profile:', e)
    } finally {
      setLoading(false)
    }
  }, [driverParam])

  useEffect(() => {
    fetchProfileData()
  }, [fetchProfileData])

  useSyncRegistry(fetchProfileData, ['users', 'drivers', 'vehicles', 'daily-logs', 'daily_logs', 'challans', 'collections'])

  const latestLog = dailyLogs[0] || null

  const kycDocs: DriverKYCDoc[] = useMemo(() => {
    const kyc = driverUser?.profile?.kycDocuments || {}
    const entries: DriverKYCDoc[] = []
    if (kyc.aadhar) entries.push({ id: 'aadhar', name: 'Aadhar Card', frontUrl: kyc.aadhar })
    if (kyc.pan) entries.push({ id: 'pan', name: 'PAN Card', frontUrl: kyc.pan })
    if (kyc.dl || kyc.license) entries.push({ id: 'dl', name: 'Driving License', frontUrl: kyc.dl || kyc.license })
    if (kyc.voterId) entries.push({ id: 'voterId', name: 'Voter ID Card', frontUrl: kyc.voterId })
    if (kyc.policeVerification) entries.push({ id: 'police', name: 'Police Verification', frontUrl: kyc.policeVerification })
    return entries
  }, [driverUser])

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount || 0)
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-96 space-y-3 animate-pulse">
        <RefreshCw className="w-7 h-7 text-primary animate-spin" />
        <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Loading Live Driver Profile...</p>
      </div>
    )
  }

  if (!driverUser) {
    return (
      <div className="max-w-3xl mx-auto py-16 text-center space-y-4">
        <h2 className="text-xl font-black text-on-surface">चालक प्रोफ़ाइल नहीं मिली (Driver Not Found)</h2>
        <p className="text-xs text-on-surface-variant">रिकॉर्ड उपलब्ध नहीं है या हटा दिया गया है।</p>
        <Link href="/dashboard/drivers">
          <Button variant="outline" className="rounded-xl">
            <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to Drivers
          </Button>
        </Link>
      </div>
    )
  }

  const name = driverUser.profile?.name || driverUser.username
  const phone = driverUser.profile?.phone || 'N/A'
  const email = driverUser.email || driverUser.profile?.email || 'N/A'
  const plate = assignedVehicle?.registrationNumber || driverUser.profile?.assignedVehicleReg || 'Unassigned'
  const vehicleLabel = assignedVehicle
    ? `${assignedVehicle.make || ''} ${assignedVehicle.model || ''}`.trim()
    : (driverUser.profile?.assignedVehicle || 'कोई वाहन आवंटित नहीं')
  const rawRent = Number(assignedVehicle?.dailyRent) || Number(driverUser.profile?.dailyRent) || 465
  const dailyRent = rawRent === 700 ? 465 : rawRent
  const dailyTarget = Number(driverUser.profile?.dailyTarget) || 2000

  const totalCollected = collections.filter(c => c.status === 'paid').reduce((s, c) => s + (Number(c.amount) || 0), 0)
  const latestGross = Number(latestLog?.earnings?.total || 0)
  const latestExpenses = Number(latestLog?.expenses?.total || 0)
  const latestNet = Number(latestLog?.netProfit || 0)
  const latestKm = Number(latestLog?.totalKm || 0)
  const profitPerKm = latestKm > 0 ? (latestNet / latestKm).toFixed(2) : '0.00'

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* 1. Top Navigation Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-outline/10">
        <div className="flex items-center gap-3">
          <Link href="/dashboard/drivers">
            <Button variant="outline" size="sm" className="h-9 px-3 rounded-xl border-outline/20 font-bold text-xs gap-1.5 hover:bg-surface-container-high">
              <ArrowLeft className="w-4 h-4" /> Back to Drivers
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-on-surface tracking-tight">{name}</h1>
              <Badge className="bg-emerald-500/15 text-emerald-600 border border-emerald-500/20 text-[10px] font-bold">
                {driverUser.profile?.status || 'active'}
              </Badge>
            </div>
            <p className="text-xs text-on-surface-variant font-medium mt-0.5">
              Assigned: {vehicleLabel} ({plate})
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/dashboard/daily-logs">
            <Button className="rounded-xl bg-primary hover:bg-primary/90 text-white font-bold h-9 px-4 text-xs shadow-md shadow-primary/20 gap-1.5">
              <PlusCircle className="h-4 w-4" /> Shift Logs
            </Button>
          </Link>
          {phone !== 'N/A' && (
            <a href={`tel:${phone}`}>
              <Button variant="outline" className="rounded-xl h-9 px-3 border-outline/20 text-xs font-bold gap-1.5">
                <Phone className="w-3.5 h-3.5 text-primary" /> Call Driver
              </Button>
            </a>
          )}
        </div>
      </div>

      {/* 2. Driver Profile Header Card */}
      <div className="bg-surface rounded-2xl p-5 sm:p-6 border border-outline/10 shadow-sm">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            {driverUser.profile?.photoUrl ? (
              <img src={driverUser.profile.photoUrl} alt={name} className="w-16 h-16 rounded-2xl object-cover border border-outline/10 shrink-0" />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-bold text-2xl shrink-0">
                {name.charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl font-bold text-on-surface">{name}</h2>
                <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-900 text-white font-bold">
                  {plate}
                </span>
                <Badge className="bg-sky-500/15 text-sky-700 border-0 font-bold text-[10px]">
                  Live Atlas Data
                </Badge>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-xs text-on-surface-variant font-medium">
                <span className="flex items-center gap-1.5 text-on-surface font-semibold">
                  <Phone className="w-3.5 h-3.5 text-primary" /> {phone}
                </span>
                <span>·</span>
                <span className="flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-on-surface-variant/50" /> {email}
                </span>
                {driverUser.createdAt && (
                  <>
                    <span>·</span>
                    <span className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-on-surface-variant/50" /> Joined {formatDateDDMMYYYY(driverUser.createdAt)}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 bg-surface-container-low p-3 px-4 rounded-xl border border-outline/10 w-full md:w-auto justify-between md:justify-start">
            <div>
              <span className="text-[10px] font-bold uppercase text-on-surface-variant/70">Daily Car EMI</span>
              <p className="text-base font-mono font-bold text-emerald-600 mt-0.5">₹{dailyRent}/day</p>
            </div>
            <div className="h-8 w-px bg-outline/10 mx-2" />
            <div>
              <span className="text-[10px] font-bold uppercase text-on-surface-variant/70">Daily Target</span>
              <p className="text-base font-mono font-bold text-amber-600 mt-0.5">₹{dailyTarget.toLocaleString('en-IN')}/day</p>
            </div>
            <div className="h-8 w-px bg-outline/10 mx-2" />
            <div>
              <span className="text-[10px] font-bold uppercase text-on-surface-variant/70">Total Logged</span>
              <p className="text-xs font-bold text-primary mt-1 font-mono">{formatCurrency(totalCollected)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Latest Shift Performance Metric Cards (Real Logged Data Only) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-surface rounded-2xl p-4 sm:p-5 border border-outline/10 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[11px] font-bold uppercase tracking-wider">Latest Run</span>
            <Gauge className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="mt-2">
            <p className="text-2xl sm:text-3xl font-mono font-bold text-on-surface">{latestKm} KM</p>
            <p className="text-[11px] text-on-surface-variant font-medium mt-0.5">
              {latestLog ? `${formatDateDDMMYYYY(latestLog.date)} · ${(latestLog.startKm || 0).toLocaleString()} → ${(latestLog.endKm || 0).toLocaleString()}` : 'कोई शिफ्ट दर्ज नहीं'}
            </p>
          </div>
        </div>

        <div className="bg-surface rounded-2xl p-4 sm:p-5 border border-outline/10 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[11px] font-bold uppercase tracking-wider">Latest Earnings</span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2">
            <p className="text-2xl sm:text-3xl font-mono font-bold text-emerald-600">{formatCurrency(latestGross)}</p>
            <p className="text-[11px] text-emerald-700/80 font-medium mt-0.5">
              {latestLog ? `Ola ₹${latestLog.earnings?.ola || 0} · Uber ₹${latestLog.earnings?.uber || 0} · Cash ₹${latestLog.earnings?.offline || 0}` : '0 Shifts Logged'}
            </p>
          </div>
        </div>

        <div className="bg-surface rounded-2xl p-4 sm:p-5 border border-outline/10 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[11px] font-bold uppercase tracking-wider">Latest Expenses</span>
            <Fuel className="w-4 h-4 text-rose-500" />
          </div>
          <div className="mt-2">
            <p className="text-2xl sm:text-3xl font-mono font-bold text-rose-600">{formatCurrency(latestExpenses)}</p>
            <p className="text-[11px] text-rose-700/80 font-medium mt-0.5">
              {latestLog ? `CNG ₹${latestLog.expenses?.cng || 0} · Toll ₹${latestLog.expenses?.toll || 0}` : 'No expenses logged'}
            </p>
          </div>
        </div>

        <div className="bg-surface rounded-2xl p-4 sm:p-5 border border-outline/10 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[11px] font-bold uppercase tracking-wider">Net Profit</span>
            <TrendingUp className="w-4 h-4 text-primary" />
          </div>
          <div className="mt-2">
            <p className="text-2xl sm:text-3xl font-mono font-bold text-primary">{formatCurrency(latestNet)}</p>
            <p className="text-[11px] text-primary/80 font-medium mt-0.5">
              ₹{profitPerKm}/KM · {challans.filter(c => c.status === 'pending').length} Pending Challans
            </p>
          </div>
        </div>
      </div>

      {/* 4. Assigned Commercial Cab Card */}
      <div className="bg-surface rounded-2xl p-5 border border-outline/10 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-on-surface">Assigned Vehicle</h2>
          <Link href="/dashboard/vehicles" className="text-xs font-bold text-primary hover:underline">
            View Fleet Asset →
          </Link>
        </div>

        <div className="bg-surface-container-low/60 rounded-xl p-4 border border-outline/10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Car className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base text-on-surface">{vehicleLabel}</h3>
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-900 text-white">
                  {plate}
                </span>
              </div>
              <p className="text-xs text-on-surface-variant font-medium mt-0.5">
                Base Odometer: <strong className="text-on-surface font-mono">{Number(assignedVehicle?.baseReading || 0).toLocaleString()} KM</strong> · Daily EMI: ₹{dailyRent}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto">
            <Link href="/dashboard/daily-logs">
              <Button size="sm" variant="outline" className="h-8 rounded-lg text-xs font-bold border-outline/20">
                Shift Logs
              </Button>
            </Link>
            <Link href="/dashboard/challans">
              <Button size="sm" variant="outline" className="h-8 rounded-lg text-xs font-bold border-outline/20">
                Challans ({challans.length})
              </Button>
            </Link>
            <Link href="/dashboard/documents">
              <Button size="sm" className="h-8 rounded-lg text-xs font-bold bg-primary text-white">
                Documents
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* 5. Uploaded KYC Documents (Real only) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-on-surface">Driver KYC Documents ({kycDocs.length})</h2>
            <p className="text-xs text-on-surface-variant font-medium">Real documents uploaded by driver</p>
          </div>
        </div>

        {kycDocs.length === 0 ? (
          <div className="bg-surface rounded-2xl p-6 border border-outline/10 text-center text-xs text-on-surface-variant font-medium">
            चालक द्वारा अभी तक कोई KYC दस्तावेज़ अपलोड नहीं किया गया है।
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {kycDocs.map((doc) => (
              <div
                key={doc.id}
                className="bg-surface rounded-2xl p-4 border border-outline/10 shadow-sm flex flex-col justify-between space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                      <CreditCard className="w-4 h-4" />
                    </div>
                    <h4 className="font-bold text-xs text-on-surface">{doc.name}</h4>
                  </div>
                  <Badge className="bg-emerald-500/15 text-emerald-600 border-0 text-[10px] font-bold">Uploaded ✓</Badge>
                </div>

                <div className="pt-2 border-t border-outline/10 flex items-center justify-between gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setSelectedDoc(doc)}
                    className="h-8 px-3 rounded-lg text-xs font-bold border-outline/20 gap-1 hover:bg-primary/5 hover:text-primary flex-1"
                  >
                    <Eye className="w-3.5 h-3.5 text-primary" /> View Document
                  </Button>
                  <a href={doc.frontUrl} target="_blank" rel="noopener noreferrer">
                    <Button size="sm" variant="ghost" className="h-8 w-8 p-0 rounded-lg text-on-surface-variant hover:text-primary">
                      <Download className="w-3.5 h-3.5" />
                    </Button>
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 6. Real Shift History Table */}
      <div className="bg-surface rounded-2xl border border-outline/10 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-outline/10 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-on-surface">Daily Earning & Shift History ({dailyLogs.length})</h2>
            <p className="text-xs text-on-surface-variant font-medium">Real entries updated by the driver</p>
          </div>
          <Link href="/dashboard/daily-logs">
            <Button variant="ghost" size="sm" className="text-xs font-bold text-primary hover:bg-surface-container-high">
              Full Shift Logs →
            </Button>
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-surface-container-low/60 border-b border-outline/10">
              <tr>
                <th className="px-4 py-3 font-bold uppercase text-[11px] text-on-surface-variant/70 tracking-wider">Date</th>
                <th className="px-4 py-3 font-bold uppercase text-[11px] text-on-surface-variant/70 tracking-wider">Distance</th>
                <th className="px-4 py-3 font-bold uppercase text-[11px] text-on-surface-variant/70 tracking-wider">Daily Earning</th>
                <th className="px-4 py-3 font-bold uppercase text-[11px] text-on-surface-variant/70 tracking-wider">Expenses</th>
                <th className="px-4 py-3 font-bold uppercase text-[11px] text-on-surface-variant/70 tracking-wider">Net Margin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline/10">
              {dailyLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-10 text-on-surface-variant font-medium">
                    चालक द्वारा अभी तक कोई दैनिक कमाई या शिफ्ट डेटा दर्ज नहीं किया गया है।
                  </td>
                </tr>
              ) : (
                dailyLogs.map((shift: any, idx: number) => (
                  <tr key={shift._id || idx} className="hover:bg-surface-container-low/40 transition-colors">
                    <td className="px-4 py-3.5 whitespace-nowrap font-bold text-on-surface text-sm">
                      {formatDateDDMMYYYY(shift.date)}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="font-mono font-bold text-on-surface text-sm">{shift.totalKm || 0} KM</span>
                      {shift.endKm > 0 && (
                        <span className="text-on-surface-variant/60 font-mono text-xs ml-2">({shift.startKm} → {shift.endKm})</span>
                      )}
                      {(Number(shift.workingSeconds) > 0 || Number(shift.workingMinutes) > 0) && (
                        <div className="mt-1">
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200/80 px-1.5 py-0.5 rounded">
                            ⏱️ {formatWorkingHours(Number(shift.workingSeconds) > 0 ? shift.workingSeconds : shift.workingMinutes, !(Number(shift.workingSeconds) > 0))} ड्यूटी
                          </span>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap font-mono font-bold text-emerald-600 text-sm">
                      {formatCurrency(shift.earnings?.total || 0)}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap font-mono font-bold text-rose-600 text-sm">
                      {formatCurrency(shift.expenses?.total || 0)}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="font-mono font-bold text-primary text-sm">{formatCurrency(shift.netProfit || 0)}</span>
                      {shift.targetAchieved && (
                        <Badge className="bg-emerald-500/15 text-emerald-600 text-[9px] font-bold border-0 ml-2">
                          Target Met ✓
                        </Badge>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Lightbox Preview Modal */}
      <Dialog open={!!selectedDoc} onOpenChange={(open) => !open && setSelectedDoc(null)}>
        <DialogContent className="max-w-2xl rounded-3xl p-6 bg-surface border border-outline/10 max-h-[90vh] overflow-y-auto">
          {selectedDoc && (
            <div className="space-y-4">
              <DialogHeader>
                <DialogTitle className="text-xl font-bold text-on-surface">{selectedDoc.name}</DialogTitle>
                <DialogDescription className="text-xs text-on-surface-variant font-medium">
                  Driver: <strong className="text-on-surface">{name}</strong>
                </DialogDescription>
              </DialogHeader>
              <div className="rounded-2xl border border-outline/10 overflow-hidden bg-slate-950 p-2">
                <img
                  src={selectedDoc.frontUrl}
                  alt={selectedDoc.name}
                  className="w-full h-80 object-contain rounded-xl mx-auto"
                />
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
