'use client'

import { useState, useEffect, Suspense, useCallback } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { 
  BarChart3, 
  Wallet, 
  ArrowUpRight, 
  ArrowDownRight, 
  Calendar, 
  Users, 
  Calculator,
  Download,
  Filter,
  Search,
  ChevronRight,
  TrendingUp,
  Receipt
} from 'lucide-react'
import { RiderRepository, VehicleRepository, LoanRepository, EarningRepository } from '@/lib/repository'
import { reconcileLoan, reconcileFleetFinances } from '@/lib/mock-cache'
import { format } from 'date-fns'
import { cn } from '@/lib/utils'
import { useSyncRegistry } from '@/hooks/use-sync'

function LedgerContent() {
  const [data, setData] = useState<any>({
    riders: [],
    vehicles: [],
    loans: [],
    earnings: [],
    stats: {
      totalRevenue: 0,
      totalLiability: 0,
      totalArrears: 0,
      collectionRate: 0
    }
  })
  const [loading, setLoading] = useState(true)
  const [filterRider, setFilterRider] = useState('all')

  const fetchLedgerData = useCallback(async () => {
    setLoading(true)
    try {
      const [riders, vehicles, loans, earnings] = await Promise.all([
        RiderRepository.getAll(),
        VehicleRepository.getAll(),
        LoanRepository.getAll(),
        EarningRepository.getAll()
      ])

      const reconciledLoans = loans.map(l => reconcileLoan(l))
      const drivers = riders.filter((u: any) => u.role === 'driver' || u.role === 'cab_vendor')

      // Calculate Global Stats
      let totalRev = earnings.reduce((sum: number, e: any) => sum + (Number(e.amount) || Number(e.total) || 0), 0)
      let totalLiability = reconciledLoans.reduce((sum: number, l: any) => sum + (l.remainingBalance || 0), 0)
      
      // Calculate Total Arrears across all drivers
      let totalArrears = 0
      drivers.forEach((d: any) => {
        const dVehicle = vehicles.find((v: any) => v.driverId === d._id || v.driverId?.toString() === d._id?.toString())
        const dEarnings = earnings.filter((e: any) => e.driverId === d._id || e.driverId?.toString() === d._id?.toString())
        const recon = reconcileFleetFinances(d.profile, dVehicle, dEarnings)
        if ((recon.mainBalance || 0) < 0) totalArrears += Math.abs(recon.mainBalance || 0)
      })

      setData({
        riders: drivers,
        vehicles,
        loans: reconciledLoans,
        earnings,
        stats: {
          totalRevenue: totalRev,
          totalLiability,
          totalArrears,
          collectionRate: Math.round((totalRev / (totalRev + totalArrears || 1)) * 100)
        }
      })
    } catch (error) {
      console.error('Ledger Data Fetch Failed:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchLedgerData()
  }, [fetchLedgerData])

  // SENIOR FIX: Live-Sync Registration
  useSyncRegistry(fetchLedgerData, ['loans', 'vehicles', 'users', 'drivers', 'earnings', 'collections'])

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount || 0)
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-96 space-y-4 animate-pulse">
        <div className="h-12 w-12 bg-primary/20 rounded-full flex items-center justify-center">
          <Calculator className="h-6 w-6 text-primary" />
        </div>
        <p className="text-xs font-black uppercase tracking-[0.3em] text-on-surface-variant/40">Syncing Master Ledger...</p>
      </div>
    )
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 mb-1">
            <Badge className="bg-primary/10 text-primary border-0 font-black px-3 py-1 rounded-lg text-[10px] uppercase tracking-widest">Financial Hub</Badge>
          </div>
          <h1 className="text-3xl font-black text-on-surface tracking-tight">Fleet Master Ledger</h1>
          <p className="text-sm text-on-surface-variant font-medium">Consolidated financial performance and liability tracking</p>
        </div>
        <div className="flex gap-3 w-full sm:w-auto justify-between sm:justify-end">
          <Button variant="outline" className="rounded-2xl border-outline/10 bg-surface h-12 px-6 hover:bg-surface-container-high transition-all">
            <Download className="mr-2 h-4 w-4" /> Export Ledger
          </Button>
          <Button className="rounded-2xl bg-primary text-white shadow-xl h-12 px-8 hover:scale-105 transition-transform active:scale-95">
            <TrendingUp className="mr-2 h-4 w-4" /> Insights
          </Button>
        </div>
      </div>

      {/* Financial Matrix */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="rounded-[2.5rem] border-0 bg-primary text-white shadow-lumina-primary relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:scale-110 transition-transform duration-500">
             <TrendingUp className="h-24 w-24" />
          </div>
          <CardContent className="p-8 space-y-4">
            <div className="flex flex-col">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-60 mb-1">Fleet Revenue</p>
              <p className="text-4xl font-black">{formatCurrency(data.stats.totalRevenue)}</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="bg-white/20 p-1 rounded-lg">
                <ArrowUpRight className="h-3 w-3" />
              </div>
              <span className="text-[10px] font-black uppercase tracking-widest">Verified Income</span>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[2.5rem] border-0 bg-surface shadow-lumina-card relative overflow-hidden group hover:shadow-2xl transition-all">
          <CardContent className="p-8 space-y-4">
            <div className="flex flex-col">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-on-surface-variant mb-1">Asset Liability</p>
              <p className="text-4xl font-black text-on-surface">{formatCurrency(data.stats.totalLiability)}</p>
            </div>
            <div className="flex items-center gap-2 text-on-surface-variant/40">
              <Wallet className="h-4 w-4" />
              <span className="text-[10px] font-black uppercase tracking-widest">{data.loans.length} Active Loans</span>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[2.5rem] border-0 bg-surface shadow-lumina-card relative overflow-hidden group hover:shadow-2xl transition-all">
          <CardContent className="p-8 space-y-4">
            <div className="flex flex-col">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-on-surface-variant mb-1">Fleet Arrears</p>
              <p className="text-4xl font-black text-error">{formatCurrency(data.stats.totalArrears)}</p>
            </div>
            <div className="flex items-center gap-2">
              <ArrowDownRight className="h-4 w-4 text-error" />
              <span className="text-[10px] font-black uppercase tracking-widest text-error/60">Outstanding Dues</span>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[2.5rem] border-0 bg-surface shadow-lumina-card relative overflow-hidden group hover:shadow-2xl transition-all">
          <CardContent className="p-8 space-y-4">
            <div className="flex flex-col">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-on-surface-variant mb-1">Efficiency</p>
              <p className="text-4xl font-black text-emerald-500">{data.stats.collectionRate}%</p>
            </div>
            <div className="flex items-center gap-2">
              <Badge className="bg-emerald-500/10 text-emerald-600 border-0 text-[10px] font-black">Healthy</Badge>
              <span className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant/40">Recovery Ops</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Ledger Table */}
      <Card className="rounded-[2.5rem] border-0 bg-surface shadow-2xl overflow-hidden">
        <CardHeader className="p-10 border-b border-outline/5 bg-surface-container-low/50">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shadow-inner">
                <Receipt className="h-6 w-6" />
              </div>
              <div>
                <CardTitle className="text-2xl font-black text-on-surface tracking-tight">Financial Entries</CardTitle>
                <p className="text-xs font-bold text-on-surface-variant/60 uppercase tracking-widest mt-1">Transaction History & Settlements</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
               <div className="relative group">
                 <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-on-surface-variant/40 group-focus-within:text-primary transition-colors" />
                 <input 
                  type="text" 
                  placeholder="Search ledger..." 
                  className="h-12 w-64 rounded-2xl bg-surface border-outline/10 pl-11 pr-4 text-sm font-medium focus:ring-2 focus:ring-primary/20 outline-none transition-all shadow-inner"
                 />
               </div>
               <Button variant="outline" className="h-12 w-12 rounded-2xl border-outline/10 bg-surface p-0 hover:bg-surface-container-high transition-all">
                 <Filter className="h-5 w-5" />
               </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left">
              <thead>
                <tr className="bg-surface-container-low/30 border-b border-outline/5">
                  <th className="px-10 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-on-surface-variant/40">SR No</th>
                  <th className="px-10 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-on-surface-variant/40">Entity</th>
                  <th className="px-10 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-on-surface-variant/40">Category</th>
                  <th className="px-10 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-on-surface-variant/40 text-center">Amount</th>
                  <th className="px-10 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-on-surface-variant/40">Timestamp</th>
                  <th className="px-10 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-on-surface-variant/40 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline/5">
                {data.earnings.slice(0, 15).map((e: any, idx: number) => (
                  <tr key={e._id} className="hover:bg-surface-container-low/50 transition-all group">
                    <td className="px-10 py-7 text-xs font-black text-on-surface-variant/20 tracking-tighter">#{idx + 1}</td>
                    <td className="px-10 py-7">
                      <div className="flex items-center gap-4">
                        <div className="h-11 w-11 rounded-2xl bg-surface-container-high flex items-center justify-center font-black text-on-surface-variant group-hover:bg-primary group-hover:text-white transition-all shadow-sm">
                          {e.riderName?.charAt(0) || 'R'}
                        </div>
                        <div>
                          <div className="text-sm font-black text-on-surface group-hover:text-primary transition-colors">{e.riderName || 'Rider Payment'}</div>
                          <div className="text-[10px] font-bold text-on-surface-variant/60 uppercase tracking-widest">{e.driverId ? 'Rider Terminal' : 'Admin Manual'}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-10 py-7">
                       <Badge variant="outline" className="rounded-lg border-outline/10 text-[10px] font-black uppercase tracking-widest py-1 px-3">
                         {e.type || 'Fleet Revenue'}
                       </Badge>
                    </td>
                    <td className="px-10 py-7 text-center">
                      <div className="text-base font-black text-on-surface font-mono">
                        {formatCurrency(e.amount)}
                      </div>
                    </td>
                    <td className="px-10 py-7">
                      <div className="flex flex-col">
                        <div className="text-xs font-black text-on-surface">{format(new Date(e.date || e.createdAt), 'dd MMM, yyyy')}</div>
                        <div className="text-[10px] font-bold text-on-surface-variant/40 uppercase tracking-widest">{format(new Date(e.date || e.createdAt), 'hh:mm a')}</div>
                      </div>
                    </td>
                    <td className="px-10 py-7 text-right">
                      <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl hover:bg-primary/10 hover:text-primary transition-all">
                        <ChevronRight className="h-5 w-5" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="p-10 bg-surface-container-low/30 flex items-center justify-between">
            <p className="text-xs font-bold text-on-surface-variant/60 uppercase tracking-widest">Showing last 15 master entries</p>
            <div className="flex gap-2">
               <Button variant="outline" className="rounded-xl h-10 border-outline/10 bg-surface text-xs font-black uppercase tracking-widest">Previous</Button>
               <Button variant="outline" className="rounded-xl h-10 border-outline/10 bg-surface text-xs font-black uppercase tracking-widest">Next Page</Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default function LedgerPage() {
  return (
    <Suspense fallback={
      <div className="flex flex-col items-center justify-center h-screen space-y-4">
        <div className="h-16 w-16 bg-primary/10 rounded-full flex items-center justify-center animate-bounce">
          <Calculator className="h-8 w-8 text-primary" />
        </div>
        <p className="text-xs font-black uppercase tracking-[0.3em] text-on-surface-variant/40 animate-pulse">Initializing Financial Core...</p>
      </div>
    }>
      <LedgerContent />
    </Suspense>
  )
}
