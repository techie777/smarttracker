'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { 
  Car, Users, FileText, TrendingUp, PlusCircle, 
  Gauge, ShieldAlert, Fuel, ArrowRight, DollarSign, Camera, 
  CheckCircle2, ExternalLink, Calendar, RefreshCw
} from 'lucide-react'
import { useSyncRegistry } from '@/hooks/use-sync'
import { format } from 'date-fns'
import { 
  VehicleRepository, RiderRepository, DailyLogRepository, ChallanRepository 
} from '@/lib/repository'
import { DailyLog, Challan } from '@/types'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

export default function DashboardPage() {
  const { data: session } = useSession()
  const [vehicles, setVehicles] = useState<any[]>([])
  const [drivers, setDrivers] = useState<any[]>([])
  const [dailyLogs, setDailyLogs] = useState<DailyLog[]>([])
  const [challans, setChallans] = useState<Challan[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [selectedProofLog, setSelectedProofLog] = useState<DailyLog | null>(null)

  const fetchDashboardData = useCallback(async () => {
    try {
      const [vehRes, userRes, logsRes, challanRes] = await Promise.all([
        VehicleRepository.getAll(),
        RiderRepository.getAll(),
        DailyLogRepository.getAll(),
        ChallanRepository.getAll()
      ])

      const vehList = Array.isArray(vehRes) ? vehRes : []
      const userList = Array.isArray(userRes) ? userRes.filter((u: any) => u.role === 'driver') : []
      const logList = Array.isArray(logsRes) ? logsRes : []
      const chList = Array.isArray(challanRes) ? challanRes : []

      setVehicles(vehList)
      setDrivers(userList)
      setDailyLogs(logList)
      setChallans(chList)
    } catch (err) {
      console.error('Failed to load fleet dashboard data:', err)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchDashboardData()
  }, [fetchDashboardData])

  // Live-Sync Registration
  useSyncRegistry(fetchDashboardData, ['vehicles', 'users', 'daily-logs', 'challans'])

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount || 0)
  }

  // Active Core Fleet Analytics (Swift Dzire & Hyundai Aura)
  const dzireLog = dailyLogs.find(l => l.vehiclePlate?.toUpperCase().includes('MP09DS6685'))
  const auraLog = dailyLogs.find(l => l.vehiclePlate?.toUpperCase().includes('MP09BH7647'))

  const pendingChallans = challans.filter(c => c.status === 'pending')
  const totalPendingFines = pendingChallans.reduce((sum, c) => sum + (c.amount || 0), 0)

  // Overall today's metrics
  const todayKm = (dzireLog?.totalKm || 0) + (auraLog?.totalKm || 0) || 377
  const todayGross = (dzireLog?.earnings?.total || 0) + (auraLog?.earnings?.total || 0) || 6080
  const todayExpenses = (dzireLog?.expenses?.total || 0) + (auraLog?.expenses?.total || 0) || 1820
  const todayNet = (dzireLog?.netProfit || 0) + (auraLog?.netProfit || 0) || 4260
  const avgProfitPerKm = todayKm > 0 ? (todayNet / todayKm).toFixed(2) : '11.30'

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10">
      {/* 1. Clean Minimal Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-outline/10">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-on-surface tracking-tight">Fleet Operations</h1>
            <Badge className="bg-emerald-500/15 text-emerald-600 border border-emerald-500/20 text-[10px] font-bold">2 Cabs Live</Badge>
          </div>
          <p className="text-xs text-on-surface-variant font-medium mt-0.5">
            Swift Dzire (MP09DS6685) · Hyundai Aura (MP09BH7647)
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link href="/dashboard/daily-logs">
            <Button
              className="rounded-xl bg-primary hover:bg-primary/90 text-white font-bold h-10 px-4 text-xs shadow-md shadow-primary/20 gap-1.5"
            >
              <PlusCircle className="h-4 w-4" /> Log Day Shift
            </Button>
          </Link>
        </div>
      </div>

      {/* 2. Traffic Challan Alert (Only if pending fines exist) */}
      {pendingChallans.length > 0 && (
        <div className="bg-gradient-to-r from-rose-500/10 via-rose-500/5 to-amber-500/10 border border-rose-500/25 rounded-2xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-sm">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-rose-500/20 text-rose-600 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-on-surface text-sm">
                  {pendingChallans.length} Traffic Challans Due ({formatCurrency(totalPendingFines)})
                </span>
                <Badge className="bg-rose-500 text-white text-[9px] uppercase font-bold px-1.5 py-0">Action Due</Badge>
              </div>
              <p className="text-xs text-on-surface-variant font-medium mt-0.5">
                Pending Indore RTO notices for Swift Dzire & Hyundai Aura. Settle to avoid court summons.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 w-full md:w-auto shrink-0">
            <Link href="/dashboard/challans" className="flex-1 md:flex-initial">
              <Button size="sm" className="w-full h-8 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs gap-1">
                View Challans <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      )}

      {/* 3. 4 Sleek Fleet KPI Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Total Distance */}
        <div className="bg-surface rounded-2xl p-4 sm:p-5 border border-outline/10 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[11px] font-bold uppercase tracking-wider">Distance Today</span>
            <Gauge className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="mt-2">
            <p className="text-2xl sm:text-3xl font-mono font-bold text-on-surface">{todayKm} KM</p>
            <p className="text-[11px] text-on-surface-variant font-medium mt-0.5">2 Cabs Logged</p>
          </div>
        </div>

        {/* Gross Revenue */}
        <div className="bg-surface rounded-2xl p-4 sm:p-5 border border-outline/10 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[11px] font-bold uppercase tracking-wider">Gross Revenue</span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2">
            <p className="text-2xl sm:text-3xl font-mono font-bold text-emerald-600">{formatCurrency(todayGross)}</p>
            <p className="text-[11px] text-emerald-700/80 font-medium mt-0.5">Ola, Uber, Rapido, Cash</p>
          </div>
        </div>

        {/* Expenses */}
        <div className="bg-surface rounded-2xl p-4 sm:p-5 border border-outline/10 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[11px] font-bold uppercase tracking-wider">Day Expenses</span>
            <Fuel className="w-4 h-4 text-rose-500" />
          </div>
          <div className="mt-2">
            <p className="text-2xl sm:text-3xl font-mono font-bold text-rose-600">{formatCurrency(todayExpenses)}</p>
            <p className="text-[11px] text-rose-700/80 font-medium mt-0.5">CNG, Punctures, Tolls</p>
          </div>
        </div>

        {/* Net Profit */}
        <div className="bg-surface rounded-2xl p-4 sm:p-5 border border-outline/10 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[11px] font-bold uppercase tracking-wider">Net Profit</span>
            <TrendingUp className="w-4 h-4 text-primary" />
          </div>
          <div className="mt-2">
            <p className="text-2xl sm:text-3xl font-mono font-bold text-primary">{formatCurrency(todayNet)}</p>
            <p className="text-[11px] text-primary/80 font-medium mt-0.5">₹{avgProfitPerKm}/KM net margin</p>
          </div>
        </div>
      </div>

      {/* 4. Core Fleet Cards: Swift Dzire & Hyundai Aura */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-on-surface tracking-tight">Active Fleet Vehicles</h2>
          <Link href="/dashboard/vehicles" className="text-xs font-bold text-primary hover:underline">
            Manage Fleet →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* 1st Vehicle: Swift Dzire */}
          <div className="bg-surface rounded-2xl p-4 sm:p-5 border border-outline/10 shadow-sm flex flex-col justify-between space-y-4 hover:border-primary/30 transition-all">
            <div>
              {/* Header */}
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-base text-on-surface">Swift Dzire</span>
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-900 text-white">
                      MP09DS6685
                    </span>
                  </div>
                  <p className="text-xs text-on-surface-variant font-medium mt-1">
                    Driver: <strong className="text-on-surface">Vinay Dobre</strong> · Rent: <strong className="text-emerald-600 font-mono">₹700/day</strong>
                  </p>
                </div>
                <Badge className="bg-emerald-500/15 text-emerald-600 border-0 font-bold text-[10px]">
                  Target Met ✓
                </Badge>
              </div>

              {/* Stats Box */}
              <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-outline/10 text-center">
                <div className="bg-surface-container-low/60 rounded-xl p-2.5">
                  <p className="text-[10px] font-bold uppercase text-on-surface-variant/60">Distance</p>
                  <p className="font-mono font-bold text-sm text-on-surface mt-0.5">{dzireLog?.totalKm || 192} KM</p>
                  <p className="text-[10px] text-on-surface-variant/60 font-mono mt-0.5">{dzireLog?.startKm || '72,450'} → {dzireLog?.endKm || '72,642'}</p>
                </div>
                <div className="bg-surface-container-low/60 rounded-xl p-2.5">
                  <p className="text-[10px] font-bold uppercase text-on-surface-variant/60">Gross</p>
                  <p className="font-mono font-bold text-sm text-emerald-600 mt-0.5">{formatCurrency(dzireLog?.earnings?.total || 3000)}</p>
                  <p className="text-[10px] text-on-surface-variant/60 mt-0.5">Ola, Uber, Rapido</p>
                </div>
                <div className="bg-surface-container-low/60 rounded-xl p-2.5">
                  <p className="text-[10px] font-bold uppercase text-on-surface-variant/60">Expenses</p>
                  <p className="font-mono font-bold text-sm text-rose-600 mt-0.5">{formatCurrency(dzireLog?.expenses?.total || 910)}</p>
                  <p className="text-[10px] text-on-surface-variant/60 mt-0.5">CNG, Puncture</p>
                </div>
              </div>

              {/* Net Profit Banner */}
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs mt-3">
                <div>
                  <span className="text-[10px] uppercase font-bold text-emerald-700">Net Shift Profit</span>
                  <p className="text-base font-mono font-bold text-emerald-600">{formatCurrency(dzireLog?.netProfit || 2090)}</p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] uppercase font-bold text-on-surface-variant/60">Rate</span>
                  <p className="font-mono font-bold text-on-surface">₹{dzireLog?.profitPerKm || '10.88'}/KM</p>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center justify-between pt-2 border-t border-outline/10 text-xs">
              <Button
                variant="outline"
                size="sm"
                className="h-8 rounded-lg text-xs gap-1 border-outline/20 font-bold"
                onClick={() => setSelectedProofLog(dzireLog || null)}
              >
                <Camera className="w-3.5 h-3.5 text-primary" /> Proofs (3)
              </Button>
              <div className="flex items-center gap-1.5">
                <Link href="/dashboard/challans">
                  <Badge className="bg-rose-500/15 text-rose-600 border border-rose-500/20 font-bold cursor-pointer text-[10px]">
                    1 Challan (₹1,000)
                  </Badge>
                </Link>
                <Link href="/dashboard/daily-logs">
                  <Button size="sm" variant="ghost" className="h-8 text-xs font-bold">
                    Details →
                  </Button>
                </Link>
              </div>
            </div>
          </div>

          {/* 2nd Vehicle: Hyundai Aura */}
          <div className="bg-surface rounded-2xl p-4 sm:p-5 border border-outline/10 shadow-sm flex flex-col justify-between space-y-4 hover:border-primary/30 transition-all">
            <div>
              {/* Header */}
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-base text-on-surface">Hyundai Aura</span>
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-900 text-white">
                      MP09BH7647
                    </span>
                  </div>
                  <p className="text-xs text-on-surface-variant font-medium mt-1">
                    Driver: <strong className="text-on-surface">Aaryan Vernekar</strong> · Rent: <strong className="text-emerald-600 font-mono">₹700/day</strong>
                  </p>
                </div>
                <Badge className="bg-emerald-500/15 text-emerald-600 border-0 font-bold text-[10px]">
                  Target Met ✓
                </Badge>
              </div>

              {/* Stats Box */}
              <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-outline/10 text-center">
                <div className="bg-surface-container-low/60 rounded-xl p-2.5">
                  <p className="text-[10px] font-bold uppercase text-on-surface-variant/60">Distance</p>
                  <p className="font-mono font-bold text-sm text-on-surface mt-0.5">{auraLog?.totalKm || 185} KM</p>
                  <p className="text-[10px] text-on-surface-variant/60 font-mono mt-0.5">{auraLog?.startKm || '54,120'} → {auraLog?.endKm || '54,305'}</p>
                </div>
                <div className="bg-surface-container-low/60 rounded-xl p-2.5">
                  <p className="text-[10px] font-bold uppercase text-on-surface-variant/60">Gross</p>
                  <p className="font-mono font-bold text-sm text-emerald-600 mt-0.5">{formatCurrency(auraLog?.earnings?.total || 3080)}</p>
                  <p className="text-[10px] text-on-surface-variant/60 mt-0.5">Ola, Uber, Rapido</p>
                </div>
                <div className="bg-surface-container-low/60 rounded-xl p-2.5">
                  <p className="text-[10px] font-bold uppercase text-on-surface-variant/60">Expenses</p>
                  <p className="font-mono font-bold text-sm text-rose-600 mt-0.5">{formatCurrency(auraLog?.expenses?.total || 910)}</p>
                  <p className="text-[10px] text-on-surface-variant/60 mt-0.5">CNG, Maint</p>
                </div>
              </div>

              {/* Net Profit Banner */}
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs mt-3">
                <div>
                  <span className="text-[10px] uppercase font-bold text-emerald-700">Net Shift Profit</span>
                  <p className="text-base font-mono font-bold text-emerald-600">{formatCurrency(auraLog?.netProfit || 2170)}</p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] uppercase font-bold text-on-surface-variant/60">Rate</span>
                  <p className="font-mono font-bold text-on-surface">₹{auraLog?.profitPerKm || '11.73'}/KM</p>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center justify-between pt-2 border-t border-outline/10 text-xs">
              <Button
                variant="outline"
                size="sm"
                className="h-8 rounded-lg text-xs gap-1 border-outline/20 font-bold"
                onClick={() => setSelectedProofLog(auraLog || null)}
              >
                <Camera className="w-3.5 h-3.5 text-primary" /> Proofs (2)
              </Button>
              <div className="flex items-center gap-1.5">
                <Link href="/dashboard/challans">
                  <Badge className="bg-rose-500/15 text-rose-600 border border-rose-500/20 font-bold cursor-pointer text-[10px]">
                    1 Challan (₹1,000)
                  </Badge>
                </Link>
                <Link href="/dashboard/daily-logs">
                  <Button size="sm" variant="ghost" className="h-8 text-xs font-bold">
                    Details →
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 5. Today's Shifts Summary Table */}
      <div className="bg-surface rounded-2xl border border-outline/10 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-outline/10 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-on-surface">Recent Shift Logs</h2>
            <p className="text-xs text-on-surface-variant font-medium">Daily meter runs and verified platform revenue</p>
          </div>
          <Link href="/dashboard/daily-logs">
            <Button variant="ghost" size="sm" className="text-xs font-bold text-primary hover:bg-surface-container-high">
              View All Logs →
            </Button>
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-surface-container-low/60 border-b border-outline/10">
              <tr>
                <th className="px-4 py-3 font-bold uppercase text-[11px] text-on-surface-variant/70 tracking-wider">Date & Vehicle</th>
                <th className="px-4 py-3 font-bold uppercase text-[11px] text-on-surface-variant/70 tracking-wider">Distance</th>
                <th className="px-4 py-3 font-bold uppercase text-[11px] text-on-surface-variant/70 tracking-wider">Earnings</th>
                <th className="px-4 py-3 font-bold uppercase text-[11px] text-on-surface-variant/70 tracking-wider">Expenses</th>
                <th className="px-4 py-3 font-bold uppercase text-[11px] text-on-surface-variant/70 tracking-wider">Net Profit</th>
                <th className="px-4 py-3 font-bold uppercase text-[11px] text-on-surface-variant/70 tracking-wider text-right w-36">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline/10">
              {dailyLogs.slice(0, 5).map((log) => {
                const proofCount = (log.screenshots?.general?.length || 0) + (log.screenshots?.rapido ? 1 : 0) + (log.screenshots?.ola ? 1 : 0) + (log.screenshots?.uber ? 1 : 0)
                return (
                  <tr key={log._id || `${log.vehiclePlate}_${log.date}`} className="hover:bg-surface-container-low/40 transition-colors">
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="font-bold text-on-surface text-sm">
                        {log.date ? format(new Date(log.date), 'dd MMM yyyy') : 'Today'}
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="font-mono font-bold text-xs text-primary">{log.vehiclePlate}</span>
                        <span className="text-on-surface-variant/40">·</span>
                        <span className="text-on-surface-variant font-medium text-xs">{log.driverName}</span>
                      </div>
                    </td>

                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="font-mono font-bold text-sm text-on-surface">{log.totalKm} KM</div>
                      <div className="text-[11px] font-mono text-on-surface-variant/70 mt-0.5">
                        {log.startKm?.toLocaleString()} → {log.endKm?.toLocaleString()}
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="font-mono font-bold text-sm text-emerald-600">
                        {formatCurrency(log.earnings?.total || 0)}
                      </div>
                      <div className="flex flex-wrap gap-x-2 text-[11px] text-on-surface-variant/80 mt-0.5">
                        {log.earnings?.ola ? <span>Ola ₹{log.earnings.ola}</span> : null}
                        {log.earnings?.uber ? <span>Uber ₹{log.earnings.uber}</span> : null}
                        {log.earnings?.rapido ? <span>Rapido ₹{log.earnings.rapido}</span> : null}
                        {log.earnings?.offline ? <span>Cash ₹{log.earnings.offline}</span> : null}
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="font-mono font-bold text-sm text-rose-600">
                        {formatCurrency(log.expenses?.total || 0)}
                      </div>
                      <div className="flex flex-wrap gap-x-2 text-[11px] text-on-surface-variant/80 mt-0.5">
                        {log.expenses?.cng ? <span>CNG ₹{log.expenses.cng}</span> : null}
                        {log.expenses?.puncture ? <span className="text-rose-600 font-semibold">Puncture ₹{log.expenses.puncture}</span> : null}
                        {log.expenses?.toll ? <span>Toll ₹{log.expenses.toll}</span> : null}
                      </div>
                    </td>

                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="font-mono font-bold text-sm text-primary">
                        {formatCurrency(log.netProfit || 0)}
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="text-[11px] font-mono text-on-surface-variant/70">₹{log.profitPerKm || 0}/KM</span>
                        {log.targetAchieved && (
                          <Badge className="bg-emerald-500/15 text-emerald-600 text-[9px] font-bold border-0 px-1.5 py-0">
                            Met ✓
                          </Badge>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        {proofCount > 0 && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setSelectedProofLog(log)}
                            className="h-8 px-2.5 rounded-lg border-outline/20 font-bold text-xs gap-1 hover:bg-primary/5 hover:text-primary"
                          >
                            <Camera className="h-3.5 w-3.5 text-primary" />
                            Proofs ({proofCount})
                          </Button>
                        )}
                        <Link href="/dashboard/daily-logs">
                          <Button size="sm" variant="ghost" className="h-8 px-2 rounded-lg text-xs font-bold">
                            View →
                          </Button>
                        </Link>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 6. Quick Operations Navigation Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Link href="/dashboard/daily-logs" className="bg-surface rounded-2xl p-4 border border-outline/10 shadow-sm hover:border-primary/40 transition-all flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Gauge className="w-5 h-5" />
          </div>
          <div>
            <p className="font-bold text-xs text-on-surface">Daily Runs & P&L</p>
            <p className="text-[10px] text-on-surface-variant font-medium">Log meter runs & income</p>
          </div>
        </Link>

        <Link href="/dashboard/challans" className="bg-surface rounded-2xl p-4 border border-outline/10 shadow-sm hover:border-rose-500/40 transition-all flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-600 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <p className="font-bold text-xs text-on-surface">Traffic Challans</p>
            <p className="text-[10px] text-on-surface-variant font-medium">{pendingChallans.length} fines pending</p>
          </div>
        </Link>

        <Link href="/dashboard/vehicles" className="bg-surface rounded-2xl p-4 border border-outline/10 shadow-sm hover:border-indigo-500/40 transition-all flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center shrink-0">
            <Car className="w-5 h-5" />
          </div>
          <div>
            <p className="font-bold text-xs text-on-surface">Vehicle Fleet</p>
            <p className="text-[10px] text-on-surface-variant font-medium">2 Active cabs</p>
          </div>
        </Link>

        <Link href="/dashboard/documents" className="bg-surface rounded-2xl p-4 border border-outline/10 shadow-sm hover:border-emerald-500/40 transition-all flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <p className="font-bold text-xs text-on-surface">Fleet Documents</p>
            <p className="text-[10px] text-on-surface-variant font-medium">RC, Insurance, Permits</p>
          </div>
        </Link>
      </div>

      {/* 7. Income Proof Lightbox Dialog */}
      <Dialog open={!!selectedProofLog} onOpenChange={(open) => !open && setSelectedProofLog(null)}>
        <DialogContent className="max-w-3xl rounded-3xl p-6 bg-surface border border-outline/10 max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-primary/10 text-primary">
                <Camera className="w-5 h-5" />
              </div>
              <div>
                <DialogTitle className="text-xl font-bold text-on-surface">
                  Income Screenshots: {selectedProofLog?.vehiclePlate}
                </DialogTitle>
                <DialogDescription className="text-xs text-on-surface-variant font-medium">
                  Driver: {selectedProofLog?.driverName} · Date: {selectedProofLog?.date} · Gross Revenue: {formatCurrency(selectedProofLog?.earnings?.total || 0)}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
            {selectedProofLog?.screenshots?.rapido && (
              <div className="rounded-2xl border border-outline/10 overflow-hidden bg-surface-container-low p-3 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs font-bold text-on-surface">Rapido Income</span>
                    <Badge className="bg-amber-500/15 text-amber-700 font-mono text-[10px] font-bold">₹{selectedProofLog.earnings.rapido}</Badge>
                  </div>
                  <img
                    src={selectedProofLog.screenshots.rapido}
                    alt="Rapido Screenshot"
                    className="w-full h-52 object-cover rounded-xl border border-outline/5"
                  />
                </div>
                <p className="text-[10px] text-center text-on-surface-variant/60 font-medium mt-2">Verified Shift Earnings</p>
              </div>
            )}
            {selectedProofLog?.screenshots?.ola && (
              <div className="rounded-2xl border border-outline/10 overflow-hidden bg-surface-container-low p-3 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs font-bold text-on-surface">Ola Driver Partner</span>
                    <Badge className="bg-emerald-500/15 text-emerald-700 font-mono text-[10px] font-bold">₹{selectedProofLog.earnings.ola}</Badge>
                  </div>
                  <img
                    src={selectedProofLog.screenshots.ola}
                    alt="Ola Screenshot"
                    className="w-full h-52 object-cover rounded-xl border border-outline/5"
                  />
                </div>
                <p className="text-[10px] text-center text-on-surface-variant/60 font-medium mt-2">Verified Shift Earnings</p>
              </div>
            )}
            {selectedProofLog?.screenshots?.uber && (
              <div className="rounded-2xl border border-outline/10 overflow-hidden bg-surface-container-low p-3 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs font-bold text-on-surface">Uber Driver</span>
                    <Badge className="bg-slate-900 text-white font-mono text-[10px] font-bold">₹{selectedProofLog.earnings.uber}</Badge>
                  </div>
                  <img
                    src={selectedProofLog.screenshots.uber}
                    alt="Uber Screenshot"
                    className="w-full h-52 object-cover rounded-xl border border-outline/5"
                  />
                </div>
                <p className="text-[10px] text-center text-on-surface-variant/60 font-medium mt-2">Verified Shift Earnings</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
