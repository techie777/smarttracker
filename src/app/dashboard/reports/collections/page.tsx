'use client'

import { useState, useEffect, useCallback } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { 
  Users, 
  Calendar, 
  TrendingUp, 
  Download, 
  Search, 
  ChevronLeft, 
  ChevronRight,
  Filter,
  ArrowUpRight,
  ArrowDownRight,
  Wallet
} from 'lucide-react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { RiderRepository, CollectionRepository } from '@/lib/repository'
import { mergeWithMock, reconcileFleetFinances } from '@/lib/mock-cache'
import { useSyncRegistry } from '@/hooks/use-sync'
import { format, startOfWeek, endOfWeek, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay } from 'date-fns'
import { VehicleRepository } from '@/lib/repository'

interface Collection {
  _id: string
  riderId: string
  riderName: string
  amount: number
  date: string
  status: 'paid' | 'pending'
}

export default function CollectionReports() {
  const [collections, setCollections] = useState<Collection[]>([])
  const [riders, setRiders] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [timeRange, setTimeRange] = useState<'day' | 'week' | 'month' | 'year'>('month')
  const [selectedRider, setSelectedRider] = useState<string>('all')
  const [currentDate, setCurrentDate] = useState(new Date())
  const [vehicles, setVehicles] = useState<any[]>([])

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const [ridersData, allCollectionsData, vehiclesData] = await Promise.all([
        RiderRepository.getAll(),
        CollectionRepository.getAll(`timeRange=year&riderId=${selectedRider}`), // Fetch more data for accurate all-time balance
        VehicleRepository.getAll()
      ])
      
      const fetchedRiders = Array.isArray(ridersData) ? ridersData.filter((u: any) => u.role === 'driver' || u.role === 'cab_vendor') : []
      setRiders(fetchedRiders)
      setVehicles(Array.isArray(vehiclesData) ? vehiclesData : [])
      
      const allCollections = Array.isArray(allCollectionsData) ? allCollectionsData : []
      
      // Filter for the current view
      let start = new Date(currentDate)
      let end = new Date(currentDate)

      if (timeRange === 'day') {
        start.setHours(0, 0, 0, 0)
        end.setHours(23, 59, 59, 999)
      } else if (timeRange === 'week') {
        const day = start.getDay()
        start.setDate(start.getDate() - day)
        start.setHours(0,0,0,0)
        end.setDate(start.getDate() + 6)
        end.setHours(23, 59, 59, 999)
      } else if (timeRange === 'month') {
        start.setDate(1)
        start.setHours(0,0,0,0)
        end = new Date(start.getFullYear(), start.getMonth() + 1, 0)
        end.setHours(23, 59, 59, 999)
      } else if (timeRange === 'year') {
        start.setMonth(0, 1)
        start.setHours(0,0,0,0)
        end.setMonth(11, 31)
        end.setHours(23, 59, 59, 999)
      }

      const filteredCollections = allCollections.filter((c: any) => {
        const d = new Date(c.date)
        return d >= start && d <= end && (selectedRider === 'all' || c.riderId === selectedRider)
      })

      // Group collections to create an aggregate view instead of transaction ledger
      // Attach all-time collections to each rider for `reconcileFleetFinances`
      const aggregated = fetchedRiders.filter(r => selectedRider === 'all' || r._id === selectedRider).map(rider => {
        const riderVehicles = Array.isArray(vehiclesData) ? vehiclesData : []
        const vehicle = riderVehicles.find((v: any) => v.driverId === rider._id || v.driverId?.toString() === rider._id?.toString())
        
        const riderAllCollections = allCollections.filter((c: any) => c.riderId === rider._id || c.riderId?.toString() === rider._id?.toString())
        const riderCurrentCollections = filteredCollections.filter((c: any) => c.riderId === rider._id || c.riderId?.toString() === rider._id?.toString())
        
        const finance = reconcileFleetFinances(rider, vehicle, riderAllCollections)
        
        // Month stats
        const monthPaid = riderCurrentCollections.filter((c: any) => c.status === 'paid').reduce((sum: number, c: any) => sum + (Number(c.amount) || 0), 0)
        const monthTotalAmount = finance.dues // The expected rent for this month (up to today)
        const monthDue = Math.max(0, monthTotalAmount - monthPaid)

        return {
          rider,
          vehicle,
          finance,
          monthTotalAmount,
          monthPaid,
          monthDue,
          overallDue: Math.max(0, -(finance?.mainBalance || 0)), // mainBalance is (payments - expected), so negative means due
          collections: riderCurrentCollections
        }
      })

      setCollections(aggregated as any) // We'll update the render to use this new structure
    } catch (error) {
      console.error('Failed to fetch report data:', error)
    } finally {
      setLoading(false)
    }
  }, [timeRange, selectedRider, currentDate])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  // SENIOR FIX: Live-Sync Registration for Admin Reports
  useSyncRegistry(fetchData, ['collections', 'earnings', 'users'])

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount || 0)
  }

  const totalCollected = collections.reduce((sum, agg: any) => sum + agg.monthPaid, 0)
  const totalPending = collections.reduce((sum, agg: any) => sum + agg.monthDue, 0)
  const ridersAwaiting = collections.filter((agg: any) => agg.monthDue > 0).length

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-black text-on-surface tracking-tight">Collection Insights</h1>
          <p className="text-sm text-on-surface-variant font-medium">Performance and auditing for daily rent</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="rounded-xl border-outline/10 bg-surface">
            <Download className="mr-2 h-4 w-4" /> Export PDF
          </Button>
          <Button className="rounded-xl bg-primary text-white shadow-lg">
            <TrendingUp className="mr-2 h-4 w-4" /> Forecast
          </Button>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        <Card className="rounded-3xl border-0 bg-primary text-white shadow-xl overflow-hidden relative">
          <div className="absolute -right-4 -bottom-4 opacity-10">
            <TrendingUp className="h-32 w-32" />
          </div>
          <CardContent className="p-8 space-y-2">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-60">Total Collected</p>
            <p className="text-4xl font-black">{formatCurrency(totalCollected)}</p>
            <div className="flex items-center gap-2 pt-2">
              <Badge className="bg-white/20 text-white border-0 text-[10px] font-black">+12.5%</Badge>
              <span className="text-[10px] font-bold text-white/60 uppercase tracking-widest">vs last period</span>
            </div>
          </CardContent>
        </Card>
        
        <Card className="rounded-3xl border-0 bg-surface shadow-xl overflow-hidden group hover:shadow-2xl transition-all">
          <CardContent className="p-8 space-y-2">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-on-surface-variant">Pending Dues</p>
            <p className="text-4xl font-black text-error">{formatCurrency(totalPending)}</p>
            <div className="flex items-center gap-2 pt-2">
              <ArrowDownRight className="h-4 w-4 text-error" />
              <span className="text-[10px] font-bold text-on-surface-variant/60 uppercase tracking-widest">{ridersAwaiting} Rider{ridersAwaiting !== 1 ? 's' : ''} Awaiting</span>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-3xl border-0 bg-surface shadow-xl overflow-hidden">
          <CardContent className="p-8 space-y-2">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-on-surface-variant">Collection Rate</p>
            <p className="text-4xl font-black text-emerald-500">
              {Math.round((totalCollected / (totalCollected + totalPending || 1)) * 100)}%
            </p>
            <div className="flex items-center gap-2 pt-2">
              <ArrowUpRight className="h-4 w-4 text-emerald-500" />
              <span className="text-[10px] font-bold text-on-surface-variant/60 uppercase tracking-widest">Efficiency Optimized</span>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-3xl border-0 bg-surface shadow-xl overflow-hidden group hover:shadow-2xl transition-all">
          <CardContent className="p-8 space-y-2">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-on-surface-variant">Monthly Collection</p>
            <p className="text-4xl font-black text-primary">{formatCurrency(totalCollected)}</p>
            <div className="flex items-center gap-2 pt-2">
              <Calendar className="h-4 w-4 text-primary" />
              <span className="text-[10px] font-bold text-on-surface-variant/60 uppercase tracking-widest">{format(currentDate, 'MMMM yyyy')}</span>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-3xl border-0 bg-surface shadow-xl overflow-hidden group hover:shadow-2xl transition-all">
          <CardContent className="p-8 space-y-2">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-on-surface-variant">Days Collected</p>
            <p className="text-4xl font-black text-on-surface">
              {new Set(collections.flatMap((agg: any) => agg.collections).filter((c: any) => c.status === 'paid').map((c: any) => format(new Date(c.date), 'yyyy-MM-dd'))).size}
            </p>
            <div className="flex items-center gap-2 pt-2">
              <ArrowUpRight className="h-4 w-4 text-emerald-500" />
              <span className="text-[10px] font-bold text-on-surface-variant/60 uppercase tracking-widest">Active Days This Period</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters HUD */}
      <div className="bg-surface rounded-3xl p-6 shadow-xl border border-outline/5 flex flex-wrap items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="flex bg-surface-container-low p-1 rounded-xl">
            {(['day', 'week', 'month', 'year'] as const).map((r) => (
              <button
                key={r}
                onClick={() => setTimeRange(r)}
                className={`px-6 py-2 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all ${
                  timeRange === r ? 'bg-primary text-white shadow-lg' : 'text-on-surface-variant/40 hover:text-on-surface-variant'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
          
          <div className="h-8 w-px bg-outline/10" />
          
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => {
              const d = new Date(currentDate)
              if (timeRange === 'day') d.setDate(d.getDate() - 1)
              if (timeRange === 'week') d.setDate(d.getDate() - 7)
              if (timeRange === 'month') d.setMonth(d.getMonth() - 1)
              if (timeRange === 'year') d.setFullYear(d.getFullYear() - 1)
              setCurrentDate(d)
            }} className="h-10 w-10 rounded-xl bg-surface-container-low">
              <ChevronLeft className="h-5 w-5" />
            </Button>
            <div className="text-sm font-black text-on-surface uppercase tracking-widest min-w-[120px] text-center">
              {timeRange === 'day' ? format(currentDate, 'dd MMM yyyy') : 
               timeRange === 'month' ? format(currentDate, 'MMMM yyyy') : 
               timeRange === 'year' ? format(currentDate, 'yyyy') : 
               `${format(startOfWeek(currentDate), 'dd MMM')} - ${format(endOfWeek(currentDate), 'dd MMM')}`}
            </div>
            <Button variant="ghost" size="icon" onClick={() => {
              const d = new Date(currentDate)
              if (timeRange === 'day') d.setDate(d.getDate() + 1)
              if (timeRange === 'week') d.setDate(d.getDate() + 7)
              if (timeRange === 'month') d.setMonth(d.getMonth() + 1)
              if (timeRange === 'year') d.setFullYear(d.getFullYear() + 1)
              setCurrentDate(d)
            }} className="h-10 w-10 rounded-xl bg-surface-container-low">
              <ChevronRight className="h-5 w-5" />
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <Select value={selectedRider} onValueChange={setSelectedRider}>
            <SelectTrigger className="w-[200px] h-12 rounded-xl bg-surface-container-low border-0 text-xs font-bold">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-primary" />
                <SelectValue placeholder="All Riders" />
              </div>
            </SelectTrigger>
            <SelectContent className="rounded-xl border-outline/10 shadow-2xl">
              <SelectItem value="all">All Fleet Personnel</SelectItem>
              {riders.map(r => (
                <SelectItem key={r._id} value={r._id}>{r.profile?.name || r.username}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Detailed Ledger */}
      <div className="bg-surface rounded-3xl shadow-2xl border border-outline/5 overflow-hidden">
        <div className="p-8 border-b border-outline/10 flex items-center justify-between bg-surface-container-low/50">
          <div className="flex items-center gap-3">
             <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                <Wallet className="h-5 w-5" />
             </div>
             <h2 className="text-xl font-black text-on-surface tracking-tight">Financial Ledger</h2>
          </div>
          <Badge className="bg-primary/10 text-primary border-0 font-black px-4 py-1.5 uppercase text-[10px] tracking-widest">
            Audit Ready
          </Badge>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-surface-container-low/30 border-b border-outline/5">
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-on-surface-variant/40">Rider Profile</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-on-surface-variant/40">Vehicle Details</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-on-surface-variant/40 text-center">Month Total</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-on-surface-variant/40 text-center">Total Paid</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-on-surface-variant/40 text-center">Total Due</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-on-surface-variant/40 text-right">Overall Due</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline/5">
              {collections.map((agg: any) => (
                <tr key={agg.rider._id} className="hover:bg-surface-container-low/50 transition-colors group">
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-4">
                      <div className="h-10 w-10 rounded-xl bg-surface-container-high flex items-center justify-center font-black text-on-surface-variant group-hover:bg-primary group-hover:text-white transition-all">
                        {(agg.rider.profile?.name || agg.rider.username || '?').charAt(0)}
                      </div>
                      <div>
                        <div className="text-sm font-black text-on-surface">{agg.rider.profile?.name || agg.rider.username}</div>
                        <div className="text-[10px] font-bold text-on-surface-variant/60 uppercase tracking-widest">{agg.rider.phone || 'No Phone'}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    {agg.vehicle ? (
                      <div>
                        <div className="text-sm font-black text-on-surface">{agg.vehicle.registrationNumber || 'Unregistered'}</div>
                        <div className="text-[10px] font-bold text-on-surface-variant/60">
                          {agg.vehicle.insuranceExpiry ? `Ins. Next: ${format(new Date(agg.vehicle.insuranceExpiry), 'dd MMM yyyy')} ` : 'Ins: N/A '}
                          | Service @10K: {agg.vehicle.mileage ? Math.ceil(agg.vehicle.mileage / 10000) * 10000 : 10000}km
                        </div>
                      </div>
                    ) : (
                      <span className="text-xs text-on-surface-variant/50 font-medium italic">No Vehicle Assigned</span>
                    )}
                  </td>
                  <td className="px-8 py-6 text-center">
                    <span className="text-sm font-black text-on-surface font-mono">
                      {formatCurrency(agg.monthTotalAmount)}
                    </span>
                  </td>
                  <td className="px-8 py-6 text-center">
                    <span className="text-sm font-black text-emerald-500 font-mono">
                      {formatCurrency(agg.monthPaid)}
                    </span>
                  </td>
                  <td className="px-8 py-6 text-center">
                    <span className={`text-sm font-black font-mono ${agg.monthDue > 0 ? 'text-rose-500' : 'text-on-surface-variant/50'}`}>
                      {formatCurrency(agg.monthDue)}
                    </span>
                  </td>
                  <td className="px-8 py-6 text-right">
                     <Badge className={agg.overallDue > 0 ? 'bg-error/10 text-error border-0 font-black' : 'bg-surface-container-high text-on-surface-variant border-0 font-black'}>
                      {formatCurrency(agg.overallDue)}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
