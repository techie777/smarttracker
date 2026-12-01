'use client'

import { useState, useEffect, useCallback, Suspense } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Calendar as CalendarIcon, CheckCircle, ChevronLeft, ChevronRight, XCircle, CreditCard } from 'lucide-react'
import { RiderRepository, EarningRepository } from '@/lib/repository'
import { format, getDaysInMonth, startOfMonth, addMonths, subMonths, isSameDay } from 'date-fns'
import { useSyncRegistry } from '@/hooks/use-sync'

function CollectionsContent() {
  const [data, setData] = useState<any>({ riders: [], earnings: [] })
  const [loading, setLoading] = useState(true)
  const [currentDate, setCurrentDate] = useState(new Date())

  const fetchCollectionsData = useCallback(async () => {
    setLoading(true)
    try {
      const [riders, earnings] = await Promise.all([
        RiderRepository.getAll(),
        EarningRepository.getAll()
      ])

      const drivers = riders.filter((u: any) => u.role === 'driver' || u.role === 'cab_vendor')
      setData({ riders: drivers, earnings })
    } catch (error) {
      console.error('Collections Data Fetch Failed:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchCollectionsData() }, [fetchCollectionsData])
  useSyncRegistry(fetchCollectionsData, ['users', 'drivers', 'earnings', 'collections'])

  const handlePrevMonth = () => setCurrentDate(prev => subMonths(prev, 1))
  const handleNextMonth = () => setCurrentDate(prev => addMonths(prev, 1))

  const daysInMonth = getDaysInMonth(currentDate)
  const monthStart = startOfMonth(currentDate)
  const daysArray = Array.from({ length: daysInMonth }, (_, i) => {
    const d = new Date(monthStart)
    d.setDate(i + 1)
    return d
  })

  // Ensure maximum 28 target days per month
  const targetDaysInMonth = Math.min(daysInMonth, 28)

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-96 space-y-4 animate-pulse">
        <div className="h-12 w-12 bg-primary/20 rounded-full flex items-center justify-center">
          <CalendarIcon className="h-6 w-6 text-primary" />
        </div>
        <p className="text-xs font-black uppercase tracking-[0.3em] text-on-surface-variant/40">Loading Daily Collections...</p>
      </div>
    )
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2 mb-1">
            <Badge className="bg-primary/10 text-primary border-0 font-black px-3 py-1 rounded-lg text-[10px] uppercase tracking-widest">Collections</Badge>
          </div>
          <h1 className="text-3xl font-black text-on-surface tracking-tight">Daily Collection Tracker</h1>
          <p className="text-sm text-on-surface-variant font-medium">Monitor daily rent payments across all active riders.</p>
        </div>
        <div className="flex items-center gap-4 bg-surface p-2 rounded-2xl shadow-sm border border-outline/10">
          <Button variant="ghost" size="icon" onClick={handlePrevMonth} className="rounded-xl hover:bg-surface-container-high">
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <div className="font-black text-on-surface min-w-[120px] text-center">
            {format(currentDate, 'MMMM yyyy')}
          </div>
          <Button variant="ghost" size="icon" onClick={handleNextMonth} className="rounded-xl hover:bg-surface-container-high">
            <ChevronRight className="h-5 w-5" />
          </Button>
        </div>
      </div>

      <Card className="rounded-[2.5rem] border-0 bg-surface shadow-2xl overflow-hidden">
        <CardHeader className="p-10 border-b border-outline/5 bg-surface-container-low/50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shadow-inner">
                <CreditCard className="h-6 w-6" />
              </div>
              <div>
                <CardTitle className="text-2xl font-black text-on-surface tracking-tight">Collection Grid</CardTitle>
                <p className="text-xs font-bold text-on-surface-variant/60 uppercase tracking-widest mt-1">Target: 28 Days / Month</p>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-low/30 border-b border-outline/5">
                <th className="p-6 text-[10px] font-black uppercase tracking-[0.2em] text-on-surface-variant/40 sticky left-0 bg-surface z-10 border-r border-outline/5">Rider</th>
                {daysArray.map((day, idx) => (
                   <th key={idx} className="p-4 text-center min-w-[60px] border-r border-outline/5">
                     <div className="text-xs font-black text-on-surface">{format(day, 'dd')}</div>
                     <div className="text-[9px] font-bold text-on-surface-variant/40 uppercase">{format(day, 'EEE')}</div>
                   </th>
                ))}
                <th className="p-6 text-[10px] font-black uppercase tracking-[0.2em] text-on-surface-variant/40 sticky right-0 bg-surface z-10 border-l border-outline/5">Progress</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline/5">
              {data.riders.map((rider: any) => {
                const target = rider.profile?.dailyRent || 0;
                let monthTotalPaid = 0;

                const rowData = daysArray.map(day => {
                  const dayEarnings = data.earnings.filter((e: any) => {
                    if (e.driverId !== rider._id) return false;
                    const eDate = new Date(e.date || e.createdAt);
                    return isSameDay(eDate, day);
                  });
                  const paid = dayEarnings.reduce((sum: number, e: any) => sum + (Number(e.amount) || Number(e.total) || 0), 0);
                  monthTotalPaid += paid;
                  return { date: day, paid, target };
                });

                const targetTotal = target * targetDaysInMonth; // 28 days max
                const progressPct = targetTotal > 0 ? Math.min(100, Math.round((monthTotalPaid / targetTotal) * 100)) : 0;

                return (
                  <tr key={rider._id} className="hover:bg-surface-container-low/50 transition-all">
                    <td className="p-4 font-bold sticky left-0 bg-surface border-r border-outline/5 z-10">
                       <div className="flex flex-col">
                         <span className="text-sm font-black text-on-surface">{rider.profile?.name || rider.username}</span>
                         <span className="text-[10px] text-on-surface-variant uppercase tracking-widest mt-1">₹{target}/day</span>
                       </div>
                    </td>
                    {rowData.map((rd, idx) => (
                      <td key={idx} className="p-2 border-r border-outline/5 text-center relative group">
                         {rd.paid >= rd.target && rd.target > 0 ? (
                            <div className="h-10 w-full bg-emerald-50 text-emerald-600 rounded-lg flex items-center justify-center mx-auto" title={`₹${rd.paid}`}>
                               <CheckCircle className="h-5 w-5" />
                            </div>
                         ) : rd.paid > 0 ? (
                            <div className="h-10 w-full bg-amber-50 text-amber-600 rounded-lg flex items-center justify-center font-black text-xs mx-auto" title={`₹${rd.paid} / ₹${rd.target}`}>
                               ₹{rd.paid}
                            </div>
                         ) : rd.target > 0 && rd.date < new Date() ? (
                            <div className="h-10 w-full bg-error/10 text-error rounded-lg flex items-center justify-center mx-auto" title="Unpaid">
                               <XCircle className="h-5 w-5 opacity-40" />
                            </div>
                         ) : (
                            <div className="h-10 w-full bg-surface-container-low rounded-lg mx-auto opacity-50" />
                         )}
                      </td>
                    ))}
                    <td className="p-4 sticky right-0 bg-surface border-l border-outline/5 z-10 min-w-[150px]">
                       <div className="space-y-2">
                          <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest text-on-surface-variant">
                             <span>₹{monthTotalPaid}</span>
                             <span>₹{targetTotal}</span>
                          </div>
                          <div className="w-full bg-surface-container-highest rounded-full h-2 overflow-hidden">
                             <div className="bg-primary h-full rounded-full transition-all duration-1000" style={{ width: `${progressPct}%` }} />
                          </div>
                       </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  )
}

export default function CollectionsPage() {
  return (
    <Suspense fallback={<div>Loading Collections...</div>}>
      <CollectionsContent />
    </Suspense>
  )
}
