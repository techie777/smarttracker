'use client'

import { useState, useEffect, useMemo } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { 
  ArrowLeft, Phone, Mail, Car, Calendar, ShieldCheck, 
  FileText, Gauge, DollarSign, Fuel, TrendingUp, CheckCircle2, 
  Eye, Download, Camera, ExternalLink, AlertCircle, Clock,
  CreditCard, UserCheck, Shield, ChevronRight, PlusCircle
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { format } from 'date-fns'

interface DriverKYCDoc {
  id: string
  name: string
  docNumber: string
  validTill: string
  authority: string
  status: 'valid' | 'expiring'
  frontUrl: string
  backUrl?: string
}

export default function DriverProfilePage() {
  const params = useParams()
  const router = useRouter()
  const driverId = (params?.id as string) || 'vinay'

  const isJitendra = driverId.toLowerCase().includes('jitendra') || driverId.toLowerCase().includes('goswami') || driverId.toLowerCase().includes('aaryan') || driverId.toLowerCase().includes('vernekar') || driverId === '6b09477b51929ef0a8c2190d'
  
  // Driver Details
  const driver = useMemo(() => {
    if (isJitendra) {
      return {
        id: '6b09477b51929ef0a8c2190d',
        username: 'jitendra',
        name: 'Jitendra Goswami',
        phone: '+91 7909565772',
        email: 'jitendra.fleet@smarttracker.in',
        joiningDate: '01 Feb 2024',
        status: 'Active',
        assignedVehicle: {
          make: 'Hyundai',
          model: 'Aura (CNG)',
          plate: 'MP09BH7647',
          type: 'Commercial Cab',
          currentKm: 54305,
          startKm: 54120,
          dailyRent: 700,
          dailyTarget: 2500,
          photoUrl: 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?q=80&w=1200&auto=format&fit=crop'
        },
        todayMetrics: {
          totalKm: 185,
          startKm: 54120,
          endKm: 54305,
          grossRevenue: 3080,
          expenses: 910,
          netProfit: 2170,
          profitPerKm: '11.73',
          rapido: 350,
          ola: 980,
          uber: 1250,
          cash: 500,
          cng: 650,
          puncture: 200,
          toll: 60
        },
        kycDocs: [
          {
            id: 'aaryan-aadhar',
            name: '1. Aadhar Card',
            docNumber: 'XXXX-XXXX-8823',
            validTill: 'Lifetime Valid',
            authority: 'UIDAI Government of India',
            status: 'valid' as const,
            frontUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?q=80&w=1200&auto=format&fit=crop',
            backUrl: 'https://images.unsplash.com/photo-1568219656418-15c329312bf1?q=80&w=1200&auto=format&fit=crop'
          },
          {
            id: 'aaryan-pan',
            name: '2. PAN Card',
            docNumber: 'CVKPV9912L',
            validTill: 'Lifetime Valid',
            authority: 'Income Tax Dept, Govt of India',
            status: 'valid' as const,
            frontUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?q=80&w=1200&auto=format&fit=crop'
          },
          {
            id: 'aaryan-dl',
            name: '3. Commercial Driving License',
            docNumber: 'MP09-2019-0044512',
            validTill: '22 Aug 2039',
            authority: 'Licensing Authority Indore RTO (LMV-Cab)',
            status: 'valid' as const,
            frontUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?q=80&w=1200&auto=format&fit=crop'
          },
          {
            id: 'aaryan-voter',
            name: '4. Voter ID Card',
            docNumber: 'EPIC-MP-09-881249',
            validTill: 'Lifetime Valid',
            authority: 'Election Commission of India',
            status: 'valid' as const,
            frontUrl: 'https://images.unsplash.com/photo-1568219656418-15c329312bf1?q=80&w=1200&auto=format&fit=crop'
          },
          {
            id: 'aaryan-joining',
            name: '5. Joining Duty Form & Agreement',
            docNumber: 'AGR-DUTY-2024-02',
            validTill: 'Active Contract',
            authority: 'Enterprise Fleet Operations',
            status: 'valid' as const,
            frontUrl: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?q=80&w=1200&auto=format&fit=crop'
          },
          {
            id: 'aaryan-police',
            name: '6. Police Verification Certificate',
            docNumber: 'POL-VER-IND-77812',
            validTill: 'Verified Clearance',
            authority: 'Superintendent of Police, Indore',
            status: 'valid' as const,
            frontUrl: 'https://images.unsplash.com/photo-1450133064473-71024230f91b?q=80&w=1200&auto=format&fit=crop'
          }
        ],
        recentShifts: [
          { date: '27 Nov 2026', km: 185, readings: '54,120 → 54,305', gross: 3080, exp: 910, net: 2170, status: 'Target Met ✓', proofs: 2 },
          { date: '26 Nov 2026', km: 178, readings: '53,942 → 54,120', gross: 2950, exp: 880, net: 2070, status: 'Target Met ✓', proofs: 3 },
          { date: '25 Nov 2026', km: 190, readings: '53,752 → 53,942', gross: 3120, exp: 940, net: 2180, status: 'Target Met ✓', proofs: 2 },
          { date: '24 Nov 2026', km: 170, readings: '53,582 → 53,752', gross: 2840, exp: 850, net: 1990, status: 'Target Met ✓', proofs: 1 },
          { date: '23 Nov 2026', km: 182, readings: '53,400 → 53,582', gross: 3010, exp: 910, net: 2100, status: 'Target Met ✓', proofs: 2 }
        ]
      }
    } else {
      return {
        id: 'vinay_id',
        username: 'vinay',
        name: 'Vinay Dobre',
        phone: '+91 8305677557',
        email: 'vinay.fleet@smarttracker.in',
        joiningDate: '01 Jan 2024',
        status: 'Active',
        assignedVehicle: {
          make: 'Maruti Suzuki',
          model: 'Swift Dzire (CNG)',
          plate: 'MP09DS6685',
          type: 'Commercial Cab',
          currentKm: 72642,
          startKm: 72450,
          dailyRent: 700,
          dailyTarget: 2500,
          photoUrl: 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?q=80&w=1200&auto=format&fit=crop'
        },
        todayMetrics: {
          totalKm: 192,
          startKm: 72450,
          endKm: 72642,
          grossRevenue: 3000,
          expenses: 910,
          netProfit: 2090,
          profitPerKm: '10.88',
          rapido: 420,
          ola: 1150,
          uber: 980,
          cash: 450,
          cng: 680,
          puncture: 100,
          toll: 80
        },
        kycDocs: [
          {
            id: 'vinay-aadhar',
            name: '1. Aadhar Card',
            docNumber: 'XXXX-XXXX-4912',
            validTill: 'Lifetime Valid',
            authority: 'UIDAI Government of India',
            status: 'valid' as const,
            frontUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?q=80&w=1200&auto=format&fit=crop',
            backUrl: 'https://images.unsplash.com/photo-1568219656418-15c329312bf1?q=80&w=1200&auto=format&fit=crop'
          },
          {
            id: 'vinay-pan',
            name: '2. PAN Card',
            docNumber: 'BKOPD8821F',
            validTill: 'Lifetime Valid',
            authority: 'Income Tax Dept, Govt of India',
            status: 'valid' as const,
            frontUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?q=80&w=1200&auto=format&fit=crop'
          },
          {
            id: 'vinay-dl',
            name: '3. Commercial Driving License',
            docNumber: 'MP09-2018-0091823',
            validTill: '14 May 2038',
            authority: 'Licensing Authority Indore RTO (LMV-Cab)',
            status: 'valid' as const,
            frontUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?q=80&w=1200&auto=format&fit=crop'
          },
          {
            id: 'vinay-voter',
            name: '4. Voter ID Card',
            docNumber: 'EPIC-MP-09-551921',
            validTill: 'Lifetime Valid',
            authority: 'Election Commission of India',
            status: 'valid' as const,
            frontUrl: 'https://images.unsplash.com/photo-1568219656418-15c329312bf1?q=80&w=1200&auto=format&fit=crop'
          },
          {
            id: 'vinay-joining',
            name: '5. Joining Duty Form & Agreement',
            docNumber: 'AGR-DUTY-2024-01',
            validTill: 'Active Contract',
            authority: 'Enterprise Fleet Operations',
            status: 'valid' as const,
            frontUrl: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?q=80&w=1200&auto=format&fit=crop'
          },
          {
            id: 'vinay-police',
            name: '6. Police Verification Certificate',
            docNumber: 'POL-VER-IND-99182',
            validTill: 'Verified Clearance',
            authority: 'Superintendent of Police, Indore',
            status: 'valid' as const,
            frontUrl: 'https://images.unsplash.com/photo-1450133064473-71024230f91b?q=80&w=1200&auto=format&fit=crop'
          }
        ],
        recentShifts: [
          { date: '27 Nov 2026', km: 192, readings: '72,450 → 72,642', gross: 3000, exp: 910, net: 2090, status: 'Target Met ✓', proofs: 3 },
          { date: '26 Nov 2026', km: 184, readings: '72,266 → 72,450', gross: 2920, exp: 890, net: 2030, status: 'Target Met ✓', proofs: 2 },
          { date: '25 Nov 2026', km: 198, readings: '72,068 → 72,266', gross: 3150, exp: 950, net: 2200, status: 'Target Met ✓', proofs: 3 },
          { date: '24 Nov 2026', km: 175, readings: '71,893 → 72,068', gross: 2850, exp: 870, net: 1980, status: 'Target Met ✓', proofs: 2 },
          { date: '23 Nov 2026', km: 190, readings: '71,703 → 71,893', gross: 3050, exp: 920, net: 2130, status: 'Target Met ✓', proofs: 2 }
        ]
      }
    }
  }, [isJitendra])

  const [selectedDoc, setSelectedDoc] = useState<DriverKYCDoc | null>(null)

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount || 0)
  }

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
              <h1 className="text-2xl font-bold text-on-surface tracking-tight">{driver.name}</h1>
              <Badge className="bg-emerald-500/15 text-emerald-600 border border-emerald-500/20 text-[10px] font-bold">Active Driver</Badge>
            </div>
            <p className="text-xs text-on-surface-variant font-medium mt-0.5">
              Assigned: {driver.assignedVehicle.make} {driver.assignedVehicle.model} ({driver.assignedVehicle.plate})
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/dashboard/daily-logs">
            <Button className="rounded-xl bg-primary hover:bg-primary/90 text-white font-bold h-9 px-4 text-xs shadow-md shadow-primary/20 gap-1.5">
              <PlusCircle className="h-4 w-4" /> Log Shift for Driver
            </Button>
          </Link>
          <a href={`tel:${driver.phone}`}>
            <Button variant="outline" className="rounded-xl h-9 px-3 border-outline/20 text-xs font-bold gap-1.5">
              <Phone className="w-3.5 h-3.5 text-primary" /> Call Driver
            </Button>
          </a>
        </div>
      </div>

      {/* 2. Driver Profile Header Card */}
      <div className="bg-surface rounded-2xl p-5 sm:p-6 border border-outline/10 shadow-sm">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-bold text-2xl shrink-0">
              {driver.name.charAt(0)}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl font-bold text-on-surface">{driver.name}</h2>
                <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-900 text-white font-bold">
                  {driver.assignedVehicle.plate}
                </span>
                <Badge className="bg-emerald-500/15 text-emerald-600 border-0 font-bold text-[10px]">
                  All 6 KYC Verified ✓
                </Badge>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-xs text-on-surface-variant font-medium">
                <span className="flex items-center gap-1.5 text-on-surface font-semibold">
                  <Phone className="w-3.5 h-3.5 text-primary" /> {driver.phone}
                </span>
                <span>·</span>
                <span className="flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-on-surface-variant/50" /> {driver.email}
                </span>
                <span>·</span>
                <span className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-on-surface-variant/50" /> Joined {driver.joiningDate}
                </span>
              </div>
            </div>
          </div>

          {/* Quick Rent & Status Strip */}
          <div className="flex items-center gap-3 bg-surface-container-low p-3 px-4 rounded-xl border border-outline/10 w-full md:w-auto justify-between md:justify-start">
            <div>
              <span className="text-[10px] font-bold uppercase text-on-surface-variant/70">Fixed Daily Rent</span>
              <p className="text-base font-mono font-bold text-emerald-600 mt-0.5">₹{driver.assignedVehicle.dailyRent}/day</p>
            </div>
            <div className="h-8 w-px bg-outline/10 mx-2" />
            <div>
              <span className="text-[10px] font-bold uppercase text-on-surface-variant/70">Daily Target</span>
              <p className="text-base font-mono font-bold text-amber-600 mt-0.5">₹{driver.assignedVehicle.dailyTarget}/day</p>
            </div>
            <div className="h-8 w-px bg-outline/10 mx-2" />
            <div>
              <span className="text-[10px] font-bold uppercase text-on-surface-variant/70">Rent Status</span>
              <p className="text-xs font-bold text-emerald-600 mt-1">Up to Date ✓</p>
            </div>
          </div>
        </div>
      </div>

      {/* 3. 4 Clean Performance Metric Cards (Today's Operations) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Distance Today */}
        <div className="bg-surface rounded-2xl p-4 sm:p-5 border border-outline/10 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[11px] font-bold uppercase tracking-wider">Distance Run Today</span>
            <Gauge className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="mt-2">
            <p className="text-2xl sm:text-3xl font-mono font-bold text-on-surface">{driver.todayMetrics.totalKm} KM</p>
            <p className="text-[11px] text-on-surface-variant font-medium mt-0.5">
              Meter: {driver.todayMetrics.startKm.toLocaleString()} → {driver.todayMetrics.endKm.toLocaleString()}
            </p>
          </div>
        </div>

        {/* Gross Revenue */}
        <div className="bg-surface rounded-2xl p-4 sm:p-5 border border-outline/10 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[11px] font-bold uppercase tracking-wider">Gross Revenue Today</span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2">
            <p className="text-2xl sm:text-3xl font-mono font-bold text-emerald-600">{formatCurrency(driver.todayMetrics.grossRevenue)}</p>
            <p className="text-[11px] text-emerald-700/80 font-medium mt-0.5">
              Ola ₹{driver.todayMetrics.ola} · Uber ₹{driver.todayMetrics.uber} · Rapido ₹{driver.todayMetrics.rapido}
            </p>
          </div>
        </div>

        {/* Expenses */}
        <div className="bg-surface rounded-2xl p-4 sm:p-5 border border-outline/10 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[11px] font-bold uppercase tracking-wider">Day Fuel & Expenses</span>
            <Fuel className="w-4 h-4 text-rose-500" />
          </div>
          <div className="mt-2">
            <p className="text-2xl sm:text-3xl font-mono font-bold text-rose-600">{formatCurrency(driver.todayMetrics.expenses)}</p>
            <p className="text-[11px] text-rose-700/80 font-medium mt-0.5">
              CNG ₹{driver.todayMetrics.cng} · Puncture ₹{driver.todayMetrics.puncture} · Toll ₹{driver.todayMetrics.toll}
            </p>
          </div>
        </div>

        {/* Net Profit */}
        <div className="bg-surface rounded-2xl p-4 sm:p-5 border border-outline/10 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[11px] font-bold uppercase tracking-wider">Net Shift Margin</span>
            <TrendingUp className="w-4 h-4 text-primary" />
          </div>
          <div className="mt-2">
            <p className="text-2xl sm:text-3xl font-mono font-bold text-primary">{formatCurrency(driver.todayMetrics.netProfit)}</p>
            <p className="text-[11px] text-primary/80 font-medium mt-0.5">
              ₹{driver.todayMetrics.profitPerKm}/KM · Target Met ✓
            </p>
          </div>
        </div>
      </div>

      {/* 4. Assigned Commercial Cab Card */}
      <div className="bg-surface rounded-2xl p-5 border border-outline/10 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-on-surface">Assigned Commercial Vehicle Asset</h2>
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
                <h3 className="font-bold text-base text-on-surface">{driver.assignedVehicle.make} {driver.assignedVehicle.model}</h3>
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-900 text-white">
                  {driver.assignedVehicle.plate}
                </span>
              </div>
              <p className="text-xs text-on-surface-variant font-medium mt-0.5">
                Current Odometer: <strong className="text-on-surface font-mono">{driver.assignedVehicle.currentKm.toLocaleString()} KM</strong> · Fuel: CNG · Type: Commercial Taxi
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
                Check Challans
              </Button>
            </Link>
            <Link href="/dashboard/documents">
              <Button size="sm" className="h-8 rounded-lg text-xs font-bold bg-primary text-white">
                Vehicle Documents (8)
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* 5. Driver Documents: All 6 Mandatory KYC Papers */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-on-surface">Driver KYC & Commercial Records (6)</h2>
            <p className="text-xs text-on-surface-variant font-medium">Aadhar, PAN, Commercial Driving License, Voter ID, Duty Form & Police Clearance</p>
          </div>
          <Link href="/dashboard/documents">
            <Button variant="ghost" size="sm" className="text-xs font-bold text-primary hover:bg-surface-container-high">
              Manage in Documents Hub →
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {driver.kycDocs.map((doc) => (
            <div
              key={doc.id}
              className="bg-surface rounded-2xl p-4 border border-outline/10 shadow-sm hover:border-primary/30 transition-all flex flex-col justify-between space-y-3"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                      <CreditCard className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="font-bold text-xs text-on-surface">{doc.name}</h4>
                      <p className="font-mono font-bold text-[11px] text-primary mt-0.5">{doc.docNumber}</p>
                    </div>
                  </div>
                  <Badge className="bg-emerald-500/15 text-emerald-600 border-0 text-[10px] font-bold shrink-0">
                    Verified ✓
                  </Badge>
                </div>

                <div className="mt-3 pt-2 border-t border-outline/10 space-y-1 text-xs">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-on-surface-variant/70">Issuing Body:</span>
                    <span className="font-medium text-on-surface truncate max-w-[150px]">{doc.authority}</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-on-surface-variant/70">Validity:</span>
                    <span className="font-mono font-bold text-emerald-600">{doc.validTill}</span>
                  </div>
                </div>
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
      </div>

      {/* 6. Recent Daily Shifts Table */}
      <div className="bg-surface rounded-2xl border border-outline/10 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-outline/10 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-on-surface">Recent Shift History</h2>
            <p className="text-xs text-on-surface-variant font-medium">Daily kilometer runs, platform revenue & fuel expenses</p>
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
                <th className="px-4 py-3 font-bold uppercase text-[11px] text-on-surface-variant/70 tracking-wider">Distance & Odometer</th>
                <th className="px-4 py-3 font-bold uppercase text-[11px] text-on-surface-variant/70 tracking-wider">Gross Platform Earning</th>
                <th className="px-4 py-3 font-bold uppercase text-[11px] text-on-surface-variant/70 tracking-wider">Day Fuel & Exp</th>
                <th className="px-4 py-3 font-bold uppercase text-[11px] text-on-surface-variant/70 tracking-wider">Net Shift Margin</th>
                <th className="px-4 py-3 font-bold uppercase text-[11px] text-on-surface-variant/70 tracking-wider text-right w-28">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline/10">
              {driver.recentShifts.map((shift, idx) => (
                <tr key={idx} className="hover:bg-surface-container-low/40 transition-colors">
                  <td className="px-4 py-3.5 whitespace-nowrap font-bold text-on-surface text-sm">
                    {shift.date}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <span className="font-mono font-bold text-on-surface text-sm">{shift.km} KM</span>
                    <span className="text-on-surface-variant/60 font-mono text-xs ml-2">({shift.readings})</span>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap font-mono font-bold text-emerald-600 text-sm">
                    {formatCurrency(shift.gross)}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap font-mono font-bold text-rose-600 text-sm">
                    {formatCurrency(shift.exp)}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <span className="font-mono font-bold text-primary text-sm">{formatCurrency(shift.net)}</span>
                    <Badge className="bg-emerald-500/15 text-emerald-600 text-[9px] font-bold border-0 ml-2">
                      {shift.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    <Link href="/dashboard/daily-logs">
                      <Button size="sm" variant="outline" className="h-8 px-2.5 rounded-lg text-xs font-bold gap-1 border-outline/20">
                        <Camera className="w-3.5 h-3.5 text-primary" /> Proofs ({shift.proofs})
                      </Button>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 7. Lightbox Preview Modal */}
      <Dialog open={!!selectedDoc} onOpenChange={(open) => !open && setSelectedDoc(null)}>
        <DialogContent className="max-w-2xl rounded-3xl p-6 bg-surface border border-outline/10 max-h-[90vh] overflow-y-auto">
          {selectedDoc && (
            <div className="space-y-4">
              <DialogHeader>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <CreditCard className="w-5 h-5" />
                  </div>
                  <div>
                    <DialogTitle className="text-xl font-bold text-on-surface">
                      {selectedDoc.name}
                    </DialogTitle>
                    <DialogDescription className="text-xs text-on-surface-variant font-medium">
                      Driver: <strong className="text-on-surface">{driver.name}</strong> · Document No: <strong className="font-mono text-on-surface">{selectedDoc.docNumber}</strong>
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              {/* Meta Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 bg-surface-container-low p-3.5 rounded-2xl text-xs">
                <div>
                  <span className="text-[10px] uppercase font-bold text-on-surface-variant/60">Document No.</span>
                  <p className="font-mono font-bold text-on-surface mt-0.5">{selectedDoc.docNumber}</p>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-on-surface-variant/60">Validity</span>
                  <p className="font-mono font-bold text-emerald-600 mt-0.5">{selectedDoc.validTill}</p>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-on-surface-variant/60">Issuing Authority</span>
                  <p className="font-medium text-on-surface mt-0.5 truncate">{selectedDoc.authority}</p>
                </div>
              </div>

              {/* Document Image Preview */}
              <div className="rounded-2xl border border-outline/10 overflow-hidden bg-slate-950 p-2">
                <img
                  src={selectedDoc.frontUrl}
                  alt={selectedDoc.name}
                  className="w-full h-80 object-contain rounded-xl mx-auto"
                />
              </div>

              {selectedDoc.backUrl && (
                <div>
                  <p className="text-xs font-bold text-on-surface mb-1.5">Back Side</p>
                  <div className="rounded-2xl border border-outline/10 overflow-hidden bg-slate-950 p-2">
                    <img
                      src={selectedDoc.backUrl}
                      alt={`${selectedDoc.name} Back`}
                      className="w-full h-80 object-contain rounded-xl mx-auto"
                    />
                  </div>
                </div>
              )}

              {/* Footer Actions */}
              <div className="flex items-center justify-between pt-3 border-t border-outline/10">
                <Badge className="bg-emerald-500/15 text-emerald-600 border-0 font-bold text-xs py-1 px-2.5">
                  Verified Government Record ✓
                </Badge>

                <div className="flex items-center gap-2">
                  <a href={selectedDoc.frontUrl} target="_blank" rel="noopener noreferrer">
                    <Button variant="outline" size="sm" className="h-9 rounded-xl text-xs font-bold gap-1.5">
                      <Download className="w-3.5 h-3.5 text-primary" /> Open Original
                    </Button>
                  </a>
                  <Button
                    size="sm"
                    onClick={() => setSelectedDoc(null)}
                    className="h-9 rounded-xl bg-primary text-white text-xs font-bold px-4"
                  >
                    Done
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
