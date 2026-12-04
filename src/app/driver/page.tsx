'use client'

import { useState, useEffect, useCallback, useRef, useMemo, memo } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { performFullLogout } from '@/lib/logout'
import { prepareUploadFile } from '@/lib/image-upload'
// SENIOR FIX: Removed missing sonner dependency to fix build crash
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { 
  Car, DollarSign, Calendar, TrendingUp, User, FileText, Settings, ShieldCheck, FileCheck,
  Wallet, ChevronRight, ChevronLeft, AlertCircle, CheckCircle, History, LogOut, Calculator,
  Camera, Landmark, Info, FileSearch, Ruler, RefreshCw, PlusCircle, 
  CreditCard, Upload, Download, Eye, X, FileMinus, Fingerprint, LucideIcon, Phone, Mail,
  Gauge, ShieldAlert, AlertTriangle, ExternalLink, Fuel, Wrench, Image as ImageIcon,
    Menu, Award, Sparkles, ArrowLeft, Trash2, Plus, Clock, Minus, Type, Pencil, RotateCcw,
  CheckCircle2, Smartphone, Target, Play, Square, Timer
} from 'lucide-react'
import { EarningRepository, CollectionRepository, DailyLogRepository, ChallanRepository } from '@/lib/repository'
import { getMockRecords, mergeWithMock, saveMockRecord, reconcileLoan, reconcileFleetFinances } from '@/lib/mock-cache'
import { useSyncRegistry } from '@/hooks/use-sync'
import { usePwaInstall, PwaInstallModal } from '@/hooks/use-pwa-install'
import { formatDateDDMMYYYY, formatFullDayDateTime, formatWorkingHours, formatStopwatch, formatTime12hIST } from '@/lib/date-format'
import { cn } from '@/lib/utils'
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isAfter, startOfDay, subDays, addDays, parseISO } from 'date-fns'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
  } from "@/components/ui/select"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"

const HeroDigitalWatch = memo(function HeroDigitalWatch() {
  const [tick, setTick] = useState<Date>(() => new Date())

  useEffect(() => {
    const update = () => {
      if (typeof document !== 'undefined' && document.hidden) return
      setTick(new Date())
    }
    const id = setInterval(update, 1000)
    document.addEventListener('visibilitychange', update)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', update)
    }
  }, [])

  return (
    <div
      className="inline-flex items-center gap-1.5 bg-slate-950/40 backdrop-blur-xs border border-white/25 px-2.5 py-1 rounded-md shadow-inner shrink-0"
      title="लाइव समय (Live 12h Watch)"
    >
      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
      <span
        suppressHydrationWarning
        className="font-mono tabular-nums text-[11px] sm:text-xs font-black tracking-wider text-white leading-none select-none whitespace-nowrap"
      >
        {format(tick, 'hh')}
        <span className="text-amber-300 animate-pulse">:</span>
        {format(tick, 'mm')}{' '}
        <span className="text-[10px] font-bold text-indigo-200">{format(tick, 'a')}</span>
      </span>
    </div>
  )
})

const HeroShiftTimer = memo(function HeroShiftTimer({
  activeTimer,
  todayWorkingSeconds,
  isToggling,
  onStart,
  onStop,
  onAutoStop
}: {
  activeTimer: any
  todayWorkingSeconds: number
  isToggling: boolean
  onStart: () => void
  onStop: () => void
  onAutoStop: (shiftDate: string) => void
}) {
  const isRunning = Boolean(activeTimer?.isRunning && activeTimer?.startedAt)
  const [elapsedSec, setElapsedSec] = useState<number>(0)
  const autoStopFiredForRef = useRef<string | null>(null)
  const onAutoStopRef = useRef(onAutoStop)
  onAutoStopRef.current = onAutoStop

  useEffect(() => {
    if (!isRunning || !activeTimer?.startedAt) {
      setElapsedSec(0)
      return
    }
    const startMs = new Date(activeTimer.startedAt).getTime()
    const shiftDateStr = activeTimer.date || new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
    const cutoffMs = new Date(`${shiftDateStr.slice(0, 10)}T23:59:00.000+05:30`).getTime()

    const compute = () => {
      const nowMs = Date.now()
      // Same-day 11:59 PM IST automatic shift-end validation
      if (nowMs >= cutoffMs) {
        if (autoStopFiredForRef.current !== activeTimer.startedAt) {
          autoStopFiredForRef.current = activeTimer.startedAt
          onAutoStopRef.current(shiftDateStr)
        }
        const cappedDelta = Math.max(1, Math.floor((cutoffMs - startMs) / 1000))
        setElapsedSec((Number(todayWorkingSeconds) || 0) + cappedDelta)
        return
      }
      if (typeof document !== 'undefined' && document.hidden) return
      const runningDelta = Math.max(0, Math.floor((nowMs - startMs) / 1000))
      setElapsedSec((Number(todayWorkingSeconds) || 0) + runningDelta)
    }
    compute()
    const id = setInterval(compute, 1000)
    document.addEventListener('visibilitychange', compute)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', compute)
    }
  }, [isRunning, activeTimer?.startedAt, activeTimer?.date, todayWorkingSeconds])

  if (isRunning) {
    return (
      <div className="inline-flex items-center gap-2 bg-slate-950/50 backdrop-blur-xs border border-emerald-400/50 rounded-lg px-2.5 py-1 shadow-sm">
        <span className="h-2 w-2 rounded-full bg-rose-400 animate-ping shrink-0" />
        <div className="flex flex-col leading-none">
          <span className="text-[9px] font-bold text-emerald-300 uppercase tracking-wider">ड्यूटी चालू (11:59 कटऑफ़)</span>
          <span
            suppressHydrationWarning
            className="font-mono tabular-nums text-xs sm:text-sm font-black text-white tracking-wider mt-0.5"
          >
            {formatStopwatch(elapsedSec)}
          </span>
        </div>
        <button
          type="button"
          disabled={isToggling}
          onClick={onStop}
          className="ml-1 h-7 px-2.5 rounded-md bg-rose-500 hover:bg-rose-600 text-white font-black text-[11px] inline-flex items-center gap-1 shadow-xs cursor-pointer active:scale-95 transition-all disabled:opacity-60"
          title="शिफ्ट खत्म होने पर ड्यूटी स्टॉप करें (भूलने पर 11:59 PM पर ऑटो-एंड होगी)"
        >
          <Square className="w-3 h-3 fill-current" />
          <span>{isToggling ? '...' : 'Stop'}</span>
        </button>
      </div>
    )
  }

  return (
    <div className="inline-flex items-center gap-1.5 flex-wrap">
      <button
        type="button"
        disabled={isToggling}
        onClick={onStart}
        className="h-8 px-3 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-emerald-950 font-black text-xs inline-flex items-center gap-1.5 shadow-sm cursor-pointer active:scale-95 transition-all disabled:opacity-60"
        title="काम शुरू करते ही स्टार्ट करें (रात 11:59 PM पर ऑटो-एंड नियम लागू)"
      >
        <Play className="w-3.5 h-3.5 fill-current" />
        <span>{isToggling ? 'शुरू...' : (todayWorkingSeconds > 0 ? 'फिर शुरू करें' : 'ड्यूटी शुरू करें')}</span>
      </button>
      {todayWorkingSeconds > 0 && (
        <span className="inline-flex items-center gap-1 bg-slate-950/35 border border-white/25 text-white text-[11px] font-bold px-2 py-1 rounded-md">
          <Timer className="w-3 h-3 text-emerald-300" />
          <span>{formatWorkingHours(todayWorkingSeconds)}</span>
        </span>
      )}
    </div>
  )
})

const LedgerRow = memo(({ day, onPay, onOpenEdit, onOpenDelete }: any) => {
    const initialAmount = day.dayEarned > 0 ? day.dayEarned.toString() : (day.paid > 0 ? day.paid.toString() : '');
    const [amount, setAmount] = useState(initialAmount);
    const [file, setFile] = useState<File | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

   useEffect(() => {
      setAmount(day.dayEarned > 0 ? day.dayEarned.toString() : (day.paid > 0 ? day.paid.toString() : ''));
   }, [day.dayEarned, day.paid]);

   const renderTargetBadge = () => {
      if (day.isFuture) {
         return <span className="text-[11px] font-medium text-slate-400 italic">आगामी (Pending)</span>
      }
      if (day.isOffDuty) {
         return (
            <Badge className="bg-amber-100 text-amber-800 border border-amber-200 text-[10px] font-bold px-2 py-0.5">
               🏖️ वर्क ऑफ (Off Duty)
            </Badge>
         )
      }
      if (day.isTargetMet) {
         return (
            <div className="flex flex-col items-start gap-0.5">
               <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-black px-2 py-0.5 flex items-center gap-1 shadow-2xs">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                  <span>✓ OK {day.targetDifference > 0 ? `(+₹${day.targetDifference.toLocaleString('en-IN')})` : ''}</span>
               </Badge>
               <span className="text-[10px] font-semibold text-slate-500 pl-0.5">
                  कमाई: ₹{day.dayEarned.toLocaleString('en-IN')} / ₹2,000
               </span>
            </div>
         )
      }
      return (
         <div className="flex flex-col items-start gap-0.5">
            <Badge className="bg-rose-50 text-rose-700 border border-rose-200 text-xs font-black px-2 py-0.5 shadow-2xs">
               -₹{Math.abs(day.targetDifference).toLocaleString('en-IN')}
            </Badge>
            <span className="text-[10px] font-semibold text-slate-500 pl-0.5">
               {day.dayEarned > 0 ? `कमाई: ₹${day.dayEarned.toLocaleString('en-IN')} / ₹2,000` : `काम दर्ज नहीं (0/₹2,000)`}
            </span>
         </div>
      )
   }

   if (day.isFuture) {
      return (
         <tr className="opacity-50">
           <td className="px-4 py-3 font-bold text-slate-400 text-xs sm:text-sm">{formatDateDDMMYYYY(day.date)}</td>
           <td className="px-4 py-3 text-xs text-slate-400 italic">आगामी (Pending)</td>
           <td className="px-4 py-3 text-center text-slate-400 text-xs">-</td>
           <td className="px-4 py-3 text-right"><span className="text-[10px] font-extrabold text-slate-400 uppercase">Upcoming</span></td>
         </tr>
      )
   }

   if (day.dayEarned > 0 || day.paid > 0 || day.isOffDuty) {
      const displayAmount = day.dayEarned > 0 ? day.dayEarned : day.paid;
      return (
         <tr className="hover:bg-slate-50/80 transition-colors group">
            <td className="px-4 py-3.5 font-bold text-slate-800 text-xs sm:text-sm whitespace-nowrap">
                <div className="flex items-center gap-1.5">
                  <span>{formatDateDDMMYYYY(day.date)}</span>
                  {day.isToday && <Badge className="bg-primary text-white border-0 text-[9px] px-2 py-0">TODAY</Badge>}
                </div>
                {(day.workingSeconds > 0 || day.workingMinutes > 0) && (
                  <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200/80 px-1.5 py-0.5 rounded">
                    ⏱️ {formatWorkingHours(day.workingSeconds > 0 ? day.workingSeconds : day.workingMinutes, day.workingSeconds <= 0)} ड्यूटी
                  </span>
                )}
            </td>
            <td className="px-4 py-3.5 whitespace-nowrap">
                {renderTargetBadge()}
            </td>
            <td className="px-4 py-3.5 text-center">
                <div className="flex items-center justify-center gap-1.5">
                    <Badge className={cn(
                        "border font-extrabold text-xs sm:text-sm px-2.5 py-1 shadow-2xs",
                        day.isOffDuty ? "bg-amber-50 border-amber-200 text-amber-800" : "bg-emerald-50 border-emerald-200 text-emerald-800"
                    )}>
                        {day.isOffDuty ? 'छुट्टी (₹0)' : `₹${Number(displayAmount).toLocaleString('en-IN')}`}
                    </Badge>
                    <Button 
                        size="sm" 
                        variant="outline" 
                        onClick={() => onOpenEdit(day)}
                        className="h-8 px-2.5 rounded-lg border-indigo-200 text-indigo-700 bg-indigo-50 hover:bg-indigo-100 text-xs font-bold transition-all shadow-2xs gap-1 cursor-pointer shrink-0"
                        title="डायलॉग में कमाई बदलें या रीसेट करें"
                    >
                        <Pencil className="h-3.5 w-3.5 text-indigo-600" />
                        <span>बदलें (Edit)</span>
                    </Button>
                    <Button
                        size="icon"
                        variant="outline"
                        onClick={() => onOpenDelete(day)}
                        className="h-8 w-8 rounded-lg border-rose-200 text-rose-600 bg-rose-50 hover:bg-rose-100 transition-all shadow-2xs cursor-pointer shrink-0"
                        title="इस दिन का डेटा डिलीट करें"
                    >
                        <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                </div>
            </td>
            <td className="px-4 py-3.5 text-right">
                <div className="flex items-center justify-end gap-1.5 text-emerald-600">
                    <CheckCircle className="h-4 w-4 shrink-0" />
                    <span className="text-xs font-extrabold uppercase">दर्ज</span>
                </div>
            </td>
         </tr>
      )
   }

   return (
      <tr className="hover:bg-slate-50/80 transition-colors group">
         <td className="px-4 py-3.5 font-bold text-slate-800 text-xs sm:text-sm whitespace-nowrap">
             <div>
               {formatDateDDMMYYYY(day.date)}
               {day.isToday && <Badge className="ml-1.5 bg-primary text-white border-0 text-[9px] px-2 py-0">TODAY</Badge>}
               {!day.isToday && day.dayEarned === 0 && <Badge className="ml-1.5 bg-rose-100 text-rose-700 border-0 text-[9px] px-1.5 py-0 font-bold">DUE</Badge>}
             </div>
             {(day.workingSeconds > 0 || day.workingMinutes > 0) && (
               <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200/80 px-1.5 py-0.5 rounded">
                 ⏱️ {formatWorkingHours(day.workingSeconds > 0 ? day.workingSeconds : day.workingMinutes, day.workingSeconds <= 0)} ड्यूटी
               </span>
             )}
         </td>
         <td className="px-4 py-3.5 whitespace-nowrap">
             {renderTargetBadge()}
         </td>
         <td className="px-4 py-3.5">
             <div className="flex items-center justify-center gap-1.5">
                 <div className="relative">
                     <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500">₹</span>
                     <Input 
                         type="number" 
                         value={amount} 
                         placeholder="2000"
                         onChange={(e) => setAmount(e.target.value)} 
                         className="w-24 sm:w-28 h-9 pl-6 pr-2 text-center font-extrabold text-slate-900 placeholder:text-slate-400 bg-white rounded-xl shadow-xs border border-slate-300 focus:border-primary focus:ring-1 focus:ring-primary [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none text-sm" 
                     />
                 </div>
                 <label className="cursor-pointer h-9 w-9 shrink-0 rounded-xl bg-slate-100 flex items-center justify-center hover:bg-primary hover:text-white transition-all shadow-xs text-slate-500 relative border border-slate-200" title="Upload screenshot (Optional)">
                     <Upload className="h-4 w-4" />
                     {file && <span className="absolute -top-1 -right-1 h-3 w-3 bg-emerald-500 rounded-full border-2 border-white" />}
                     <input type="file" className="hidden" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] || null)} />
                 </label>
             </div>
         </td>
         <td className="px-4 py-3.5 text-right">
             <div className="flex justify-end gap-1.5">
                 <Button 
                    size="sm"
                    variant="default"
                    onClick={async () => {
                        const numericAmount = Number(amount);
                        if (isSubmitting || isNaN(numericAmount) || numericAmount < 0) return;
                        setIsSubmitting(true);
                        try {
                           await onPay(day.date, amount, file);
                        } finally {
                           setIsSubmitting(false);
                        }
                    }} 
                    disabled={isSubmitting || amount === '' || isNaN(Number(amount))}
                    className="h-9 px-3 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 font-bold transition-all shadow-xs disabled:opacity-40 text-xs gap-1 cursor-pointer"
                    title="दैनिक कमाई सेव करें"
                 >
                    {isSubmitting ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle className="h-3.5 w-3.5" />}
                    <span>Save</span>
                 </Button>
                 <Button 
                    size="icon" 
                    variant="ghost" 
                    onClick={() => { setAmount(''); setFile(null); }}
                    className="h-9 w-9 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-500 hover:text-white transition-all shadow-xs cursor-pointer"
                    title="खाली करें (Clear)"
                 >
                    <X className="h-4 w-4" />
                 </Button>
             </div>
         </td>
      </tr>
   )
})

const LedgerRowMobile = memo(({ day, onPay, onOpenEdit, onOpenDelete }: any) => {
    const initialAmount = day.dayEarned > 0 ? day.dayEarned.toString() : (day.paid > 0 ? day.paid.toString() : '');
    const [amount, setAmount] = useState(initialAmount);
    const [file, setFile] = useState<File | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

   useEffect(() => {
      setAmount(day.dayEarned > 0 ? day.dayEarned.toString() : (day.paid > 0 ? day.paid.toString() : ''));
   }, [day.dayEarned, day.paid]);

   if (day.isFuture) {
      return (
         <div className="px-3.5 py-2.5 flex items-center justify-between gap-2 opacity-50">
           <span className="text-xs font-bold text-slate-400">{formatDateDDMMYYYY(day.date)}</span>
           <span className="text-[11px] font-medium text-slate-400 italic">आगामी (Pending)</span>
         </div>
      )
   }

   if (day.dayEarned > 0 || day.paid > 0 || day.isOffDuty) {
      const displayAmount = day.dayEarned > 0 ? day.dayEarned : day.paid;
      return (
         <div className="p-3.5 space-y-2 hover:bg-slate-50/70 transition-colors">
            <div className="flex items-center justify-between gap-2">
               <div className="flex items-center gap-1.5 min-w-0">
                  <span className="font-extrabold text-slate-900 text-xs">{formatDateDDMMYYYY(day.date)}</span>
                  {day.isToday && <Badge className="bg-primary text-white border-0 text-[9px] px-1.5 py-0">TODAY</Badge>}
               </div>
               <div className="flex items-center gap-1.5 shrink-0">
                  <Badge className={cn(
                      "border font-black text-xs px-2 py-0.5 shadow-2xs",
                      day.isOffDuty ? "bg-amber-50 border-amber-200 text-amber-800" : "bg-emerald-50 border-emerald-200 text-emerald-800"
                  )}>
                      {day.isOffDuty ? 'छुट्टी' : `₹${Number(displayAmount).toLocaleString('en-IN')}`}
                  </Badge>
                  <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onOpenEdit(day)}
                      className="h-7 px-2 rounded-md border-indigo-200 text-indigo-700 bg-indigo-50 hover:bg-indigo-100 text-[11px] font-bold gap-1 cursor-pointer"
                  >
                      <Pencil className="h-3 w-3" />
                      <span>Edit</span>
                  </Button>
                  <Button
                      size="icon"
                      variant="outline"
                      onClick={() => onOpenDelete(day)}
                      className="h-7 w-7 rounded-md border-rose-200 text-rose-600 bg-rose-50 hover:bg-rose-100 cursor-pointer"
                      title="डेटा हटाएं"
                  >
                      <Trash2 className="h-3 w-3" />
                  </Button>
               </div>
            </div>
            <div className="flex items-center justify-between gap-2 text-[11px]">
               {day.isOffDuty ? (
                  <span className="font-bold text-amber-700">🏖️ वर्क ऑफ (Off Duty)</span>
               ) : day.isTargetMet ? (
                  <span className="font-bold text-emerald-700 flex items-center gap-1">
                     <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                     लक्ष्य पूरा (+₹{day.targetDifference.toLocaleString('en-IN')})
                  </span>
               ) : (
                  <span className="font-bold text-rose-600">
                     लक्ष्य अंतर: -₹{Math.abs(day.targetDifference).toLocaleString('en-IN')} ({day.dayEarned.toLocaleString('en-IN')}/₹2,000)
                  </span>
               )}
               <div className="flex items-center gap-1.5 shrink-0">
                  {(day.workingSeconds > 0 || day.workingMinutes > 0) && (
                    <span className="font-bold text-indigo-700 bg-indigo-50 border border-indigo-200/80 px-1.5 py-0.5 rounded text-[10px]">
                      ⏱️ {formatWorkingHours(day.workingSeconds > 0 ? day.workingSeconds : day.workingMinutes, day.workingSeconds <= 0)}
                    </span>
                  )}
                  <span className="font-extrabold text-emerald-600 flex items-center gap-1">
                    <CheckCircle className="h-3 w-3" /> दर्ज
                  </span>
               </div>
            </div>
         </div>
      )
   }

   return (
      <div className="p-3.5 space-y-2 hover:bg-slate-50/70 transition-colors">
         <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
               <span className="font-extrabold text-slate-900 text-xs">{formatDateDDMMYYYY(day.date)}</span>
               {day.isToday && <Badge className="bg-primary text-white border-0 text-[9px] px-1.5 py-0">TODAY</Badge>}
               {!day.isToday && <Badge className="bg-rose-100 text-rose-700 border-0 text-[9px] px-1.5 py-0 font-bold">DUE</Badge>}
               {(day.workingSeconds > 0 || day.workingMinutes > 0) && (
                 <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200/80 px-1.5 py-0.5 rounded">
                   ⏱️ {formatWorkingHours(day.workingSeconds > 0 ? day.workingSeconds : day.workingMinutes, day.workingSeconds <= 0)}
                 </span>
               )}
            </div>
            <span className="text-[11px] font-bold text-rose-600 shrink-0">काम दर्ज नहीं</span>
         </div>
         <div className="flex items-center gap-1.5 w-full">
            <div className="relative flex-1 min-w-0">
               <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500">₹</span>
               <Input 
                   type="number" 
                   value={amount} 
                   placeholder="कमाई दर्ज करें (उदा: 2000)"
                   onChange={(e) => setAmount(e.target.value)} 
                   className="w-full h-9 pl-6 pr-2 font-extrabold text-slate-900 placeholder:text-slate-400 bg-white rounded-lg shadow-xs border border-slate-300 focus:border-primary focus:ring-1 focus:ring-primary [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none text-xs" 
               />
            </div>
            <label className="cursor-pointer h-9 w-9 shrink-0 rounded-lg bg-slate-100 flex items-center justify-center hover:bg-primary hover:text-white transition-all shadow-xs text-slate-500 relative border border-slate-200" title="Upload screenshot (Optional)">
                <Upload className="h-4 w-4" />
                {file && <span className="absolute -top-1 -right-1 h-3 w-3 bg-emerald-500 rounded-full border-2 border-white" />}
                <input type="file" className="hidden" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] || null)} />
            </label>
            <Button 
               size="sm"
               variant="default"
               onClick={async () => {
                   const numericAmount = Number(amount);
                   if (isSubmitting || isNaN(numericAmount) || numericAmount < 0) return;
                   setIsSubmitting(true);
                   try {
                      await onPay(day.date, amount, file);
                   } finally {
                      setIsSubmitting(false);
                   }
               }} 
               disabled={isSubmitting || amount === '' || isNaN(Number(amount))}
               className="h-9 px-3 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 font-bold transition-all shadow-xs disabled:opacity-40 text-xs gap-1 cursor-pointer shrink-0"
            >
               {isSubmitting ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle className="h-3.5 w-3.5" />}
               <span>Save</span>
            </Button>
         </div>
      </div>
   )
})

const DRIVER_SNAPSHOT_KEY = 'smarttracker_driver_portal_cache_v1'

function stripHeavyFieldsForCache(obj: any): any {
  if (!obj || typeof obj !== 'object') return obj
  if (Array.isArray(obj)) return obj.map(stripHeavyFieldsForCache)
  const out: any = {}
  for (const key of Object.keys(obj)) {
    const val = obj[key]
    // Avoid bloating localStorage with large inline base64 data URIs while keeping normal URLs
    if (typeof val === 'string' && val.startsWith('data:image/') && val.length > 2000) {
      continue
    }
    out[key] = stripHeavyFieldsForCache(val)
  }
  return out
}

export default function DriverPage() {
  const router = useRouter()
  const { data: session } = useSession()
  const sessionRef = useRef(session)
  sessionRef.current = session
  const { isInstallable, isInstalled, isIOS, showGuideModal, setShowGuideModal, promptInstall } = usePwaInstall()
  const [activeTab, setActiveTab] = useState<'overview' | 'dailyRun' | 'challans' | 'ledger' | 'vehicle' | 'loan' | 'documents' | 'serviceBook' | 'creditCard' | 'recentLogins'>('overview')
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [ledgerTab, setLedgerTab] = useState<'daily' | 'monthly'>('daily')
  const [driverData, setDriverData] = useState<any>(null)
  const [viewDate, setViewDate] = useState<Date>(new Date())

  // Vehicle Service Book Records (Real DB data only, zero dummy records)
  const [serviceRecords, setServiceRecords] = useState<any[]>([])
  const [showAddServiceModal, setShowAddServiceModal] = useState(false)
  const [newServiceForm, setNewServiceForm] = useState({
    date: format(new Date(), 'yyyy-MM-dd'),
    serviceKm: '',
    workDone: '',
    nextServiceKm: '',
    nextServiceDate: '',
    serviceStationName: '',
    serviceStationPhone: '',
    cost: '',
    notes: ''
  })

  // Credit Card Spends Tracker (Live DB state only - Zero local dummy fallback)
  const [cardSpends, setCardSpends] = useState<any[]>([])

  // Clear legacy local mock card cache keys on mount so only live DB records appear
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem('smarttracker_driver_card_spends_v2')
        localStorage.removeItem('mock_earnings')
        localStorage.removeItem('mock_collections')
        localStorage.removeItem('mock_daily-logs')
        localStorage.removeItem('mock_loans')
        localStorage.removeItem('mock_vehicles')
      } catch {}
    }
  }, [])

  // Driver Profile Picture State & Upload
  const [driverPhoto, setDriverPhoto] = useState<string | null>(null)
  const [showProfilePhotoModal, setShowProfilePhotoModal] = useState(false)
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false)
  const [photoUploadSuccess, setPhotoUploadSuccess] = useState('')

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const userKey = session?.user?.username || session?.user?.name || 'default_driver'
      const savedPhoto = localStorage.getItem(`smarttracker_driver_photo_${userKey}`)
      if (savedPhoto) {
        if (savedPhoto.includes('unsplash') || savedPhoto.includes('photo-1626266061368')) {
          localStorage.removeItem(`smarttracker_driver_photo_${userKey}`)
          setDriverPhoto(null)
        } else {
          setDriverPhoto(savedPhoto)
        }
      } else if (driverData?.profile?.photoUrl) {
        if (driverData.profile.photoUrl.includes('unsplash') || driverData.profile.photoUrl.includes('photo-1626266061368')) {
          setDriverPhoto(null)
        } else {
          setDriverPhoto(driverData.profile.photoUrl)
        }
      } else if ((session?.user as any)?.image) {
        setDriverPhoto((session?.user as any).image)
      }
    }
  }, [session?.user, driverData])

  const driverName = session?.user?.name || driverData?.profile?.name || driverData?.name || 'Vinay Dobre'
  const driverInitials = driverName
    .split(' ')
    .filter(Boolean)
    .map((part: string) => part[0])
    .join('')
    .substring(0, 2)
    .toUpperCase() || 'VD'

  // Vehicle Service Readings State (Current KM & Last Service KM - Editable)
  const [serviceStats, setServiceStats] = useState(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('smarttracker_service_stats_v2')
        if (saved) {
          const parsed = JSON.parse(saved)
          // Clear old dummy default 72640 / 70000 if untouched
          if (parsed.currentReading !== 72640 || parsed.lastServiceKm !== 70000) {
            return parsed
          }
        }
      } catch {}
    }
    return {
      currentReading: 0,
      lastServiceKm: 0,
      serviceInterval: 10000
    }
  })

  // Sync serviceStats to localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('smarttracker_service_stats_v2', JSON.stringify(serviceStats))
    }
  }, [serviceStats])

  const [showEditServiceStatsModal, setShowEditServiceStatsModal] = useState(false)
  const [statsEditForm, setStatsEditForm] = useState({
    currentReading: '72640',
    lastServiceKm: '70000',
    serviceInterval: '10000'
  })

  const nextServiceKm = (Number(serviceStats.lastServiceKm) || 70000) + (Number(serviceStats.serviceInterval) || 10000)
  const remainingServiceKm = Math.max(0, nextServiceKm - (Number(serviceStats.currentReading) || 0))

  // Clean all legacy November dummy mock earnings from localStorage so November has all due pending
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const mockE = getMockRecords('earnings')
        if (mockE && mockE.length > 0) {
          const filtered = mockE.filter((e: any) => {
            try {
              const d = e.date instanceof Date ? e.date : new Date(e.date)
              return !(d.getFullYear() === 2026 && d.getMonth() === 10)
            } catch { return false }
          })
          localStorage.setItem('mock_earnings', JSON.stringify(filtered))
        }
        const mockC = getMockRecords('collections')
        if (mockC && mockC.length > 0) {
          const filteredC = mockC.filter((c: any) => {
            try {
              const d = c.date instanceof Date ? c.date : new Date(c.date)
              return !(d.getFullYear() === 2026 && d.getMonth() === 10)
            } catch { return false }
          })
          localStorage.setItem('mock_collections', JSON.stringify(filteredC))
        }
      } catch (err) {
        console.error('Failed to purge legacy Nov earnings:', err)
      }
    }
  }, [])

  const [showAddSpendModal, setShowAddSpendModal] = useState(false)
  const [newSpendForm, setNewSpendForm] = useState({
    date: format(new Date(), 'yyyy-MM-dd'),
    amount: '',
    purpose: '',
    cardName: 'Jupiter CSB Bank'
  })
  const [loading, setLoading] = useState(true)
  const [isSyncingBg, setIsSyncingBg] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [showSyncLog, setShowSyncLog] = useState(false)
  const [showPaymentFlow, setShowPaymentFlow] = useState(false)
  const [uploadingDoc, setUploadingDoc] = useState<string | null>(null)
  const [selectedLoan, setSelectedLoan] = useState<any>(null)
  const [showLoanDetail, setShowLoanDetail] = useState(false)
  
  // Daily Shift Form States
  const [dailyShiftForm, setDailyShiftForm] = useState({
    date: format(new Date(), 'yyyy-MM-dd'),
    startKm: '',
    endKm: '',
    rapido: '',
    ola: '',
    uber: '',
    offline: '',
    cng: '',
    puncture: '',
    maintenance: '',
    toll: '',
    driverPass: '',
    other: '',
    otherNote: '',
    screenshotRapido: '',
    screenshotOla: '',
    screenshotUber: '',
    notes: '',
    isOffDuty: false,
    offDutyReason: 'निजी अवकाश (Personal Leave)'
  })
  const [uploadingScreen, setUploadingScreen] = useState<string | null>(null)
  const [showProofView, setShowProofView] = useState(false)
  const [activeProofUrl, setActiveProofUrl] = useState<string | null>(null)
  const [activeLogProof, setActiveLogProof] = useState<any>(null)

  // Filtering & Automatic Midnight/Hourly Calendar Sync (Watch ticks independently without full-page re-render)
  const [currentTime, setCurrentTime] = useState<Date>(() => new Date())
  const prevTodayStrRef = useRef<string>(format(new Date(), 'yyyy-MM-dd'))
  const prevHourRef = useRef<number>(new Date().getHours())
  const [selectedMonth, setSelectedMonth] = useState(() => new Date().getMonth())
  const [selectedYear, setSelectedYear] = useState(() => new Date().getFullYear())
  const [rentChangedAlert, setRentChangedAlert] = useState(false)

  // Automatic midnight/day-change & greeting-hour rollover without 1-second full-page re-renders
  useEffect(() => {
    const syncClockAndCalendar = () => {
      if (typeof document !== 'undefined' && document.hidden) return
      const fresh = new Date()
      const freshStr = format(fresh, 'yyyy-MM-dd')
      const freshHour = fresh.getHours()
      const prevStr = prevTodayStrRef.current
      if (freshStr !== prevStr) {
        const prevDateObj = parseISO(prevStr)
        prevTodayStrRef.current = freshStr
        prevHourRef.current = freshHour
        setCurrentTime(fresh)
        setViewDate(prev => (isSameDay(prev, prevDateObj) ? fresh : prev))
        setSelectedMonth(prev => (prev === prevDateObj.getMonth() ? fresh.getMonth() : prev))
        setSelectedYear(prev => (prev === prevDateObj.getFullYear() ? fresh.getFullYear() : prev))
        setDailyShiftForm(prev => (prev.date === prevStr ? { ...prev, date: freshStr } : prev))
        setNewSpendForm(prev => (prev.date === prevStr ? { ...prev, date: freshStr } : prev))
        setNewServiceForm(prev => (prev.date === prevStr ? { ...prev, date: freshStr } : prev))
      } else if (freshHour !== prevHourRef.current) {
        prevHourRef.current = freshHour
        setCurrentTime(fresh)
      }
    }

    syncClockAndCalendar()
    const intervalId = setInterval(syncClockAndCalendar, 15000)
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') syncClockAndCalendar()
    }
    window.addEventListener('focus', syncClockAndCalendar)
    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      clearInterval(intervalId)
      window.removeEventListener('focus', syncClockAndCalendar)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [])

  // Form States
  const [paymentData, setPaymentData] = useState({ method: '', otherName: '', screenshot: null as File | null, status: 'paid' as 'paid' | 'unpaid', amount: '' })
  const [formData, setFormData] = useState({ uber: '', ola: '', rapido: '', other: '', expense: '', expenseNote: '' })
  const [editDate, setEditDate] = useState<Date | null>(null)
  // Monthly Ledger Edit / Delete Popup States
  const [ledgerEditDay, setLedgerEditDay] = useState<any | null>(null)
  const [ledgerEditAmount, setLedgerEditAmount] = useState('')
  const [ledgerEditFile, setLedgerEditFile] = useState<File | null>(null)
  const [confirmDeleteDay, setConfirmDeleteDay] = useState(false)
  const [isDeletingDay, setIsDeletingDay] = useState(false)
  const [isSavingLedgerEdit, setIsSavingLedgerEdit] = useState(false)
  const [confirmShiftDelete, setConfirmShiftDelete] = useState(false)
  const [isTogglingTimer, setIsTogglingTimer] = useState(false)
  const [showStopDutyConfirm, setShowStopDutyConfirm] = useState(false)

  // Font scale (default 110%)
  const [fontScale, setFontScale] = useState<number>(110)

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('smarttracker_font_scale')
      if (saved) {
        const parsed = parseInt(saved, 10)
        if (parsed >= 80 && parsed <= 140) {
          setFontScale(parsed)
          const px = Math.round(16 * (parsed / 100) * 10) / 10
          document.documentElement.style.setProperty('--app-font-size', `${px}px`)
        }
      } else {
        document.documentElement.style.setProperty('--app-font-size', '17.6px')
      }
    }
  }, [])

  const adjustFontScale = (delta: number) => {
    setFontScale(prev => {
      const next = Math.min(135, Math.max(90, prev + delta))
      if (typeof window !== 'undefined') {
        localStorage.setItem('smarttracker_font_scale', next.toString())
        const px = Math.round(16 * (next / 100) * 10) / 10
        document.documentElement.style.setProperty('--app-font-size', `${px}px`)
      }
      return next
    })
  }

  const resetFontScale = () => {
    setFontScale(110)
    if (typeof window !== 'undefined') {
      localStorage.setItem('smarttracker_font_scale', '110')
      document.documentElement.style.setProperty('--app-font-size', '17.6px')
    }
  }

  const driverDataRef = useRef<any>(null)
  driverDataRef.current = driverData

  const fetchDriverData = useCallback(async (silent = false) => {
    const hasExisting = Boolean(driverDataRef.current)
    if (!silent && !hasExisting) {
      setLoading(true)
    } else {
      setIsSyncingBg(true)
    }
    setLoadError(null)

    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 12000)

    try {
      const response = await fetch('/api/driver/me', {
        cache: 'no-store',
        signal: controller.signal
      })

      if (response.status === 401) {
        try { localStorage.removeItem(DRIVER_SNAPSHOT_KEY) } catch {}
        router.replace('/login')
        return
      }
      if (!response.ok) {
        setLoadError('डेटा सर्वर से जुड़ने में समय लग रहा है।')
        return
      }

      let data = await response.json()
      const isDemo = response.headers.get('X-Is-Demo-Data') === 'true'
      const curSessionUser = sessionRef.current?.user as any
      const userId = data.profile?._id?.toString?.() || data.profile?._id || curSessionUser?.id
      const username = data.profile?.username || curSessionUser?.username

      // SENIOR FIX: Profile & Identity Merging
      const allDrivers = mergeWithMock('drivers', data.profile ? [data.profile] : [], isDemo)
      const currentDriver = allDrivers.find(d => d._id === userId || d.username === username)
      if (currentDriver) {
        data.profile = currentDriver
      }
      const serverLoans = data.loans || []

      const allLoans = mergeWithMock('loans', serverLoans, isDemo).filter(l => {
        if (!userId) return false;
        return l.driverId === userId || 
               l.driverId?.toString() === userId.toString() ||
               l.driver?._id === userId ||
               l.driver?._id?.toString() === userId.toString() ||
               (l.driver && l.driver.username === username)
      })

      if (allLoans.length > 0) {
        const reconciled = allLoans.map(l => reconcileLoan(l))
        data.loans = reconciled
        data.loan = reconciled[0]
        data.masterLoanTotal = reconciled.reduce((sum, l) => sum + (Number(l.loanAmount) || 0), 0)
        data.masterLoanRemaining = reconciled.reduce((sum, l) => sum + (Number(l.remainingBalance) || 0), 0)
        data.masterLoanPaid = reconciled.reduce((sum, l) => sum + (Number(l.totalPaid) || 0), 0)
      } else {
        data.masterLoanTotal = 0
        data.masterLoanRemaining = 0
        data.masterLoanPaid = 0
      }

      // SENIOR FIX: Vehicle Identity Handshake
      const serverVehicles = data.vehicles || []
      const allVehicles = mergeWithMock('vehicles', serverVehicles, isDemo).filter(v => {
        if (!userId) return false;
        return v.driverId === userId || 
               v.driverId?.toString() === userId.toString() ||
               v.driver?._id === userId ||
               v.driver?._id?.toString() === userId.toString() ||
               (v.driver && v.driver.username === username)
      })

      if (allVehicles.length > 0) {
        data.vehicles = allVehicles
        data.vehicle = allVehicles[0]
      }

      // SENIOR FIX: Earnings Ledger Reconciliation
      const serverEarnings = data.earnings || []
      const mergedEarnings = mergeWithMock('earnings', serverEarnings, isDemo).filter(e => {
        if (!userId) return false;
        return e.driverId === userId || 
               e.driverId?.toString() === userId.toString() ||
               (e.driver && e.driver._id === userId)
      })

      // SENIOR FIX: De-duplicate records by date (keep only the latest)
      const uniqueEarnings = mergedEarnings.reduce((acc: any[], current: any) => {
          const cDate = current.date instanceof Date ? current.date : new Date(current.date)
          const cDateStr = format(cDate, 'yyyy-MM-dd')
          const existing = acc.findIndex(e => {
              const eDate = e.date instanceof Date ? e.date : new Date(e.date)
              return format(eDate, 'yyyy-MM-dd') === cDateStr
          })
          
          if (existing !== -1) {
              const eTime = new Date(acc[existing].createdAt || acc[existing].date).getTime()
              const cTime = new Date(current.createdAt || current.date).getTime()
              if (cTime > eTime) acc[existing] = current
          } else {
              acc.push(current)
          }
          return acc
      }, [])

      data.earnings = uniqueEarnings;

      // Live Daily Logs & Challans Synchronization
      const serverLogs = data.dailyLogs || []
      const vPlate = data.vehicle?.registrationNumber
      const myLogs = serverLogs.filter((l: any) => 
        l.driverId === userId || 
        (vPlate && l.vehiclePlate?.toUpperCase() === vPlate?.toUpperCase())
      )
      data.dailyLogs = myLogs

      const serverChallans = data.challans || []
      const myChallans = serverChallans.filter((c: any) => 
        !vPlate || c.vehiclePlate?.toUpperCase() === vPlate?.toUpperCase()
      )
      data.challans = myChallans

      // Update bundled cardSpends & serviceRecords from /api/driver/me (avoids extra round-trips on boot)
      if (Array.isArray(data.cardSpends)) {
        setCardSpends(data.cardSpends)
      }
      if (Array.isArray(data.serviceRecords)) {
        setServiceRecords(data.serviceRecords)
      }

      setDriverData(data)

      // Persist instant-boot snapshot in localStorage so subsequent app opens render immediately
      if (typeof window !== 'undefined') {
        try {
          const snapshot = stripHeavyFieldsForCache({
            userId,
            username,
            driverData: data,
            cardSpends: Array.isArray(data.cardSpends) ? data.cardSpends : undefined,
            serviceRecords: Array.isArray(data.serviceRecords) ? data.serviceRecords : undefined,
            savedAt: Date.now()
          })
          localStorage.setItem(DRIVER_SNAPSHOT_KEY, JSON.stringify(snapshot))
        } catch {
          // Ignore storage quota errors gracefully
        }
      }
    } catch (e: any) {
      if (e?.name === 'AbortError') {
        setLoadError('नेटवर्क धीमा है — कृपया पुनः प्रयास करें।')
      } else {
        console.error(e)
        setLoadError('डेटा लोड करने में समस्या आई।')
      }
    } finally {
      clearTimeout(timeoutId)
      setLoading(false)
      setIsSyncingBg(false)
    }
  }, [router])

  // Instant Boot: hydrate cached dashboard immediately on mount (<50ms) and refresh live data in parallel
  useEffect(() => {
    let hydrated = false
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem(DRIVER_SNAPSHOT_KEY)
        if (raw) {
          const cached = JSON.parse(raw)
          if (cached?.driverData) {
            setDriverData(cached.driverData)
            if (Array.isArray(cached.cardSpends)) setCardSpends(cached.cardSpends)
            if (Array.isArray(cached.serviceRecords)) setServiceRecords(cached.serviceRecords)
            setLoading(false)
            hydrated = true
          }
        }
      } catch {
        // Corrupt cache ignored safely
      }
    }
    fetchDriverData(hydrated)
  }, [fetchDriverData])

  // Fetch Card Spends & Service Records (used after card/service mutations)
  const fetchCardSpends = useCallback(async () => {
    try {
      const res = await fetch('/api/credit-cards/spends', { cache: 'no-store' })
      if (res.ok) {
        const data = await res.json()
        if (Array.isArray(data)) {
          const curUser = sessionRef.current?.user as any
          const isJitendra = (curUser?.username || driverDataRef.current?.profile?.username) === 'jitendra'
          const myName = isJitendra ? 'Jitendra' : 'Vinay'
          const uid = curUser?.id || driverDataRef.current?.profile?._id
          const mySpends = data.filter((s: any) => 
            s.driverId === uid ||
            (s.driverName && s.driverName.toLowerCase().includes(myName.toLowerCase()))
          )
          setCardSpends(mySpends)
        }
      }
    } catch (e) {
      console.error('Failed to fetch card spends:', e)
    }
  }, [])

  const fetchServiceRecords = useCallback(async () => {
    try {
      const res = await fetch('/api/service-records', { cache: 'no-store' })
      if (res.ok) {
        const data = await res.json()
        if (Array.isArray(data)) {
          const curUser = sessionRef.current?.user as any
          const uid = curUser?.id || driverDataRef.current?.profile?._id
          const vPlate = driverDataRef.current?.vehicle?.registrationNumber || curUser?.assignedVehicleReg
          const myRecords = data.filter((r: any) =>
            r.driverId === uid ||
            (vPlate && r.vehiclePlate?.toUpperCase() === vPlate.toUpperCase())
          )
          setServiceRecords(myRecords)
        }
      }
    } catch (e) {
      console.error('Failed to fetch service records:', e)
    }
  }, [])

  const handleLiveSync = useCallback(() => {
    fetchDriverData(true)
  }, [fetchDriverData])

  // SENIOR FIX: Live-Sync Registration
  useSyncRegistry(handleLiveSync, ['vehicles', 'loans', 'users', 'drivers', 'earnings', 'daily-logs', 'challans', 'credit-card-spends', 'credit-cards'])
  
  // SENIOR FIX: Phantom Backdrop Force-Reset
  useEffect(() => {
    setShowPaymentFlow(false)
    setShowSyncLog(false)
    setShowLogoutConfirm(false)
    setShowLoanDetail(false)
    setUploadingDoc(null)
    setEditDate(null)
    // Manually force clear body scroll locks if Radix gets stuck
    document.body.style.pointerEvents = ''
    document.body.style.overflow = ''
    document.body.removeAttribute('data-scroll-locked')
    
    // Also clear from HTML element
    document.documentElement.style.pointerEvents = ''
    document.documentElement.removeAttribute('data-scroll-locked')
    
    // SENIOR FIX: Aggressively purge orphaned Radix portals (ghost dialogs)
    setTimeout(() => {
      document.querySelectorAll('[data-radix-portal]').forEach(el => {
        // If it's an overlay (has fixed inset-0), nuke it
        if (el.innerHTML.includes('fixed') && el.innerHTML.includes('inset-0')) {
          el.remove()
        }
      })
    }, 100)
  }, [])

  // Prevent background page scrolling when Hamburger Drawer is open
  useEffect(() => {
    if (isMenuOpen || showSyncLog) {
      const originalBodyOverflow = document.body.style.overflow;
      const originalHtmlOverflow = document.documentElement.style.overflow;
      const originalTouchAction = document.body.style.touchAction;
      
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
      document.body.style.touchAction = 'none';

      return () => {
        document.body.style.overflow = originalBodyOverflow;
        document.documentElement.style.overflow = originalHtmlOverflow;
        document.body.style.touchAction = originalTouchAction;
      };
    }
  }, [isMenuOpen, showSyncLog]);

  // SENIOR FIX: Fare Change Notification Alert
  useEffect(() => {
    if (driverData?.vehicle?.dailyRent) {
      const currentRent = driverData.vehicle.dailyRent;
      const lastRent = localStorage.getItem('last_seen_rent');
      if (lastRent && Number(lastRent) !== currentRent) {
        setRentChangedAlert(true);
      } else if (!lastRent) {
        localStorage.setItem('last_seen_rent', currentRent.toString());
      }
    }
  }, [driverData?.vehicle?.dailyRent]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, docType: string) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingDoc(docType)
    try {
      const optimized = await prepareUploadFile(file)
      const fd = new FormData(); fd.append('file', optimized); fd.append('category', 'kyc')
      const res = await fetch('/api/upload', { method: 'POST', body: fd })
      const data = await res.json()
      if (res.ok && data.url) {
        await fetch('/api/driver/update-kyc', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ [docType]: data.url }) })
        fetchDriverData()
      } else {
        alert(data?.error || 'डॉक्यूमेंट अपलोड नहीं हो सका, कृपया पुनः प्रयास करें।')
      }
    } catch (e) {
      console.error(e)
      alert('डॉक्यूमेंट अपलोड में समस्या आई। कृपया पुनः प्रयास करें।')
    } finally { setUploadingDoc(null) }
  }

  const openDailyShiftModal = (targetDateStr?: string | React.MouseEvent | any, fallbackDay?: any) => {
    const chosenDateStr = (typeof targetDateStr === 'string' && targetDateStr) ? targetDateStr : format(viewDate, 'yyyy-MM-dd')
    // Robustly sort all logs to find the most recent shift with endKm
    const allLogs = [...(driverData?.dailyLogs || [])].sort((a: any, b: any) => {
      const timeB = new Date(b.date || b.createdAt || 0).getTime()
      const timeA = new Date(a.date || a.createdAt || 0).getTime()
      return timeB - timeA
    })
    const latestWithEnd = allLogs.find((l: any) => Number(l.endKm) > 0)
    const defaultStart = latestWithEnd?.endKm 
      ? String(latestWithEnd.endKm) 
      : (driverData?.vehicle?.currentOdometer 
          ? String(driverData.vehicle.currentOdometer) 
          : (driverData?.vehicle?.baseReading ? String(driverData.vehicle.baseReading) : ''))

    const existingLog = (driverData?.dailyLogs || []).find((l: any) => {
      if (!l.date) return false
      return l.date === chosenDateStr || l.date.startsWith(chosenDateStr)
    })

    const numOrBlank = (v: any) => (Number(v) > 0 ? String(v) : '')
    const fallbackOffline = (fallbackDay && (Number(fallbackDay.dayEarned) > 0 || Number(fallbackDay.paid) > 0))
      ? String(fallbackDay.dayEarned || fallbackDay.paid)
      : ''

    if (existingLog) {
      const hasExistingEarnings = Number(existingLog.earnings?.total) > 0
      setDailyShiftForm({
        date: chosenDateStr,
        startKm: Number(existingLog.startKm) > 0 ? String(existingLog.startKm) : defaultStart,
        endKm: numOrBlank(existingLog.endKm),
        rapido: numOrBlank(existingLog.earnings?.rapido),
        ola: numOrBlank(existingLog.earnings?.ola),
        uber: numOrBlank(existingLog.earnings?.uber),
        offline: hasExistingEarnings ? numOrBlank(existingLog.earnings?.offline) : fallbackOffline,
        cng: numOrBlank(existingLog.expenses?.cng),
        puncture: numOrBlank(existingLog.expenses?.puncture),
        maintenance: numOrBlank(existingLog.expenses?.maintenance),
        toll: numOrBlank(existingLog.expenses?.toll),
        driverPass: numOrBlank(existingLog.expenses?.driverPass),
        other: numOrBlank(existingLog.expenses?.other),
        otherNote: existingLog.expenses?.otherNote || '',
        screenshotRapido: existingLog.screenshots?.rapido || '',
        screenshotOla: existingLog.screenshots?.ola || '',
        screenshotUber: existingLog.screenshots?.uber || '',
        notes: existingLog.notes || '',
        isOffDuty: Boolean(existingLog.isOffDuty || fallbackDay?.isOffDuty),
        offDutyReason: existingLog.offDutyReason || 'निजी अवकाश (Personal Leave)'
      })
    } else {
      setDailyShiftForm({
        date: chosenDateStr,
        startKm: defaultStart,
        endKm: '',
        rapido: '',
        ola: '',
        uber: '',
        offline: fallbackOffline,
        cng: '',
        puncture: '',
        maintenance: '',
        toll: '',
        driverPass: '',
        other: '',
        otherNote: '',
        screenshotRapido: '',
        screenshotOla: '',
        screenshotUber: '',
        notes: '',
        isOffDuty: Boolean(fallbackDay?.isOffDuty),
        offDutyReason: 'निजी अवकाश (Personal Leave)'
      })
    }
    setConfirmShiftDelete(false)
    setShowSyncLog(true)
  }

  const handleScreenshotUpload = async (e: React.ChangeEvent<HTMLInputElement>, platform: 'rapido' | 'ola' | 'uber') => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingScreen(platform)
    try {
      const optimized = await prepareUploadFile(file)
      const fd = new FormData()
      fd.append('file', optimized)
      fd.append('category', 'daily-earnings')
      const res = await fetch('/api/upload', { method: 'POST', body: fd })
      const data = await res.json()
      if (res.ok && data.url) {
        if (platform === 'rapido') setDailyShiftForm(prev => ({ ...prev, screenshotRapido: data.url }))
        if (platform === 'ola') setDailyShiftForm(prev => ({ ...prev, screenshotOla: data.url }))
        if (platform === 'uber') setDailyShiftForm(prev => ({ ...prev, screenshotUber: data.url }))
      } else {
        alert(data?.error || 'स्क्रीनशॉट अपलोड नहीं हो सका, कृपया पुनः प्रयास करें।')
      }
    } catch (err) {
      console.error(err)
      alert('स्क्रीनशॉट अपलोड में समस्या आई। कृपया पुनः प्रयास करें।')
    } finally {
      setUploadingScreen(null)
    }
  }

  const handleDailyShiftSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      const vPlate = driverData?.vehicle?.registrationNumber || 'MP09DS6685'
      const vModel = driverData?.vehicle?.model ? `${driverData.vehicle.make || ''} ${driverData.vehicle.model}`.trim() : 'Swift Dzire'
      const dName = driverData?.profile?.name || session?.user?.name || 'Driver'
      const shiftTarget = Number(driverData?.profile?.profile?.dailyTarget || driverData?.profile?.dailyTarget || 2000)
      const isOffDuty = Boolean(dailyShiftForm.isOffDuty)

      const payload = {
        vehiclePlate: vPlate,
        vehicleModel: vModel,
        vehicleId: driverData?.vehicle?._id || '',
        driverId: session?.user?.id || 'vinay_id',
        driverName: dName,
        date: dailyShiftForm.date,
        isOffDuty,
        offDutyReason: isOffDuty ? (dailyShiftForm.offDutyReason || 'निजी अवकाश (Personal Leave)') : '',
        status: isOffDuty ? 'holiday' : 'submitted',
        startKm: isOffDuty ? 0 : (Number(dailyShiftForm.startKm) || 0),
        endKm: isOffDuty ? 0 : (Number(dailyShiftForm.endKm) || 0),
        earnings: {
          rapido: isOffDuty ? 0 : (Number(dailyShiftForm.rapido) || 0),
          ola: isOffDuty ? 0 : (Number(dailyShiftForm.ola) || 0),
          uber: isOffDuty ? 0 : (Number(dailyShiftForm.uber) || 0),
          offline: isOffDuty ? 0 : (Number(dailyShiftForm.offline) || 0)
        },
        screenshots: {
          rapido: dailyShiftForm.screenshotRapido,
          ola: dailyShiftForm.screenshotOla,
          uber: dailyShiftForm.screenshotUber,
          general: []
        },
        expenses: {
          cng: isOffDuty ? 0 : (Number(dailyShiftForm.cng) || 0),
          puncture: isOffDuty ? 0 : (Number(dailyShiftForm.puncture) || 0),
          maintenance: isOffDuty ? 0 : (Number(dailyShiftForm.maintenance) || 0),
          toll: isOffDuty ? 0 : (Number(dailyShiftForm.toll) || 0),
          driverPass: isOffDuty ? 0 : (Number(dailyShiftForm.driverPass) || 0),
          other: isOffDuty ? 0 : (Number(dailyShiftForm.other) || 0),
          otherNote: dailyShiftForm.otherNote
        },
        dailyTarget: shiftTarget,
        dailyRent: 465,
        notes: dailyShiftForm.notes
      }

      await DailyLogRepository.save(payload)
      setShowSyncLog(false)
      await fetchDriverData(true)
    } catch (e) {
      console.error(e)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSyncSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setIsSubmitting(true)
    try {
      const res = await fetch('/api/earnings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...formData, total: (Number(formData.uber)||0)+(Number(formData.ola)||0)+(Number(formData.rapido)||0)+(Number(formData.other)||0), date: format(new Date(), 'yyyy-MM-dd') }) })
      if (res.ok) { setShowSyncLog(false); fetchDriverData(); setFormData({ uber: '', ola: '', rapido: '', other: '', expense: '', expenseNote: '' }) }
    } catch (e) { console.error(e) } finally { setIsSubmitting(false) }
  }

  const handlePaymentSubmit = async () => {
    setIsSubmitting(true)
    try {
        const amount = paymentData.status === 'paid' ? (paymentData.amount ? Number(paymentData.amount) : (driverData?.vehicle?.dailyRent || 500)) : 0
        const paymentDate = editDate ? format(editDate, 'yyyy-MM-dd') : format(new Date(), 'yyyy-MM-dd')
        const res = await fetch('/api/driver/daily-payment', { 
            method: 'POST', 
            headers: { 'Content-Type': 'application/json' }, 
            body: JSON.stringify({ 
                date: paymentDate, 
                ...paymentData, 
                amount,
                method: paymentData.method === 'Other' ? paymentData.otherName : paymentData.method 
            }) 
        })
        if (res.ok) { 
            const data = await res.json()
            saveMockRecord('earnings', data.data)
            setShowPaymentFlow(false)
            setEditDate(null)
            fetchDriverData()
            setPaymentData({ method: '', otherName: '', screenshot: null, status: 'paid', amount: '' }) 
        }
    } catch (e) { console.error(e) } finally { setIsSubmitting(false) }
  }

  const handleInlinePayment = async (date: Date, amount: string, file: File | null) => {
      try {
        const paymentDate = format(date, 'yyyy-MM-dd');
        let screenshotUrl = '';
        if (file) {
           const optimized = await prepareUploadFile(file);
           const fd = new FormData(); 
           fd.append('file', optimized); 
           fd.append('category', 'receipts');
           const uploadRes = await fetch('/api/upload', { method: 'POST', body: fd });
           if (uploadRes.ok) {
              const uData = await uploadRes.json();
              screenshotUrl = uData.url;
           }
        }

        const numAmount = Number(amount);
        const shiftTarget = 2000;

        // Optimistic UI update while backend persists atomically across earnings, collections & daily_logs
        const existingLogs = [...(driverData?.dailyLogs || [])];
        const logIdx = existingLogs.findIndex((l: any) => l.date === paymentDate || (l.date && l.date.startsWith(paymentDate)));
        if (logIdx !== -1) {
          existingLogs[logIdx] = {
            ...existingLogs[logIdx],
            earnings: { ...(existingLogs[logIdx].earnings || {}), total: numAmount, offline: numAmount },
            dailyTarget: shiftTarget,
            targetAchieved: numAmount >= shiftTarget
          };
        } else {
          existingLogs.push({
            _id: 'shift_' + paymentDate,
            vehiclePlate: driverData?.vehicle?.registrationNumber || 'MP09DS6685',
            vehicleModel: driverData?.vehicle?.model ? `${driverData.vehicle.make || ''} ${driverData.vehicle.model}`.trim() : 'Swift Dzire',
            driverId: session?.user?.id || '',
            driverName: driverData?.profile?.profile?.name || driverData?.profile?.name || session?.user?.name || 'Driver',
            date: paymentDate,
            startKm: 0,
            endKm: 0,
            totalKm: 0,
            isOffDuty: false,
            earnings: { total: numAmount, offline: numAmount },
            expenses: { total: 0 },
            netProfit: numAmount,
            dailyTarget: shiftTarget,
            targetAchieved: numAmount >= shiftTarget,
            status: 'submitted'
          });
        }

        const mockData = {
          _id: 'local_' + paymentDate,
          driverId: session?.user?.id || '',
          date: new Date(`${paymentDate}T00:00:00.000Z`),
          amount: numAmount,
          status: 'paid',
          type: 'daily_earning'
        };

        setDriverData((prev: any) => {
          if (!prev) return prev;
          const newEarnings = [...(prev.earnings || [])];
          const existingIdx = newEarnings.findIndex(e => {
            const eDate = e.date instanceof Date ? e.date : new Date(e.date);
            return format(eDate, 'yyyy-MM-dd') === paymentDate;
          });
          if (existingIdx !== -1) {
            newEarnings[existingIdx] = { ...newEarnings[existingIdx], ...mockData };
          } else {
            newEarnings.push(mockData);
          }
          return { ...prev, earnings: newEarnings, dailyLogs: existingLogs };
        });

        const res = await fetch('/api/driver/daily-payment', { 
            method: 'POST', 
            headers: { 'Content-Type': 'application/json' }, 
            body: JSON.stringify({ 
                date: paymentDate, 
                amount: numAmount,
                method: 'Daily_Earning_Update',
                screenshot: screenshotUrl || null,
                status: 'paid'
            }) 
        })

        if (res.ok) { 
            await fetchDriverData()
        } else {
            console.warn("Server sync failed for inline daily earning.");
        }
    } catch (e) { 
        console.error("Local sync active", e);
    }
  }

  const openLedgerEditModal = (day: any, openInDeleteMode: boolean = false) => {
    const existingAmt = day.dayEarned > 0 ? day.dayEarned : (day.paid > 0 ? day.paid : 0)
    setLedgerEditDay(day)
    setLedgerEditAmount(existingAmt > 0 ? String(existingAmt) : '')
    setLedgerEditFile(null)
    setConfirmDeleteDay(openInDeleteMode)
  }

  const handleDeleteDayEntry = async (dateInput: Date | string) => {
    const dateStr = typeof dateInput === 'string'
      ? dateInput.slice(0, 10)
      : format(dateInput, 'yyyy-MM-dd')

    setIsDeletingDay(true)
    try {
      const res = await fetch(`/api/driver/daily-payment?date=${encodeURIComponent(dateStr)}`, {
        method: 'DELETE'
      })

      // Purge any matching local mock entries
      if (typeof window !== 'undefined') {
        try {
          const mockE = getMockRecords('earnings').filter((e: any) => {
            const dStr = e.dateStr || (e.date ? format(new Date(e.date), 'yyyy-MM-dd') : '')
            return dStr !== dateStr
          })
          localStorage.setItem('mock_earnings', JSON.stringify(mockE))

          const mockC = getMockRecords('collections').filter((c: any) => c.date !== dateStr)
          localStorage.setItem('mock_collections', JSON.stringify(mockC))
        } catch {}
      }

      if (res.ok) {
        setDriverData((prev: any) => {
          if (!prev) return prev
          return {
            ...prev,
            dailyLogs: (prev.dailyLogs || []).filter((l: any) => !(l.date && l.date.startsWith(dateStr))),
            earnings: (prev.earnings || []).filter((e: any) => {
              const dStr = e.dateStr || (e.date ? format(new Date(e.date), 'yyyy-MM-dd') : '')
              return dStr !== dateStr
            }),
            collections: (prev.collections || []).filter((c: any) => c.date !== dateStr)
          }
        })
        setLedgerEditDay(null)
        setConfirmDeleteDay(false)
        setConfirmShiftDelete(false)
        setShowSyncLog(false)
        await fetchDriverData()
      } else {
        console.error('Failed to delete daily entry')
      }
    } catch (e) {
      console.error('Error deleting daily entry:', e)
    } finally {
      setIsDeletingDay(false)
    }
  }

  const handleShiftTimerToggle = async (action: 'start' | 'stop', customDateStr?: string, autoCloseAtCutoff: boolean = false) => {
    setIsTogglingTimer(true)
    try {
      const targetDate = customDateStr || format(currentTime, 'yyyy-MM-dd')
      const res = await fetch('/api/driver/shift-timer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, date: targetDate, autoCloseAtCutoff })
      })
      if (res.ok) {
        const result = await res.json()
        setDriverData((prev: any) => {
          if (!prev) return prev
          let updatedLogs = [...(prev.dailyLogs || [])]
          if (action === 'stop' && result.dutyRecord) {
            const dr = result.dutyRecord
            const idx = updatedLogs.findIndex((l: any) => l.date === dr.date || l.date?.startsWith(dr.date))
            if (idx !== -1) {
              updatedLogs[idx] = { ...updatedLogs[idx], ...dr }
            } else {
              updatedLogs.unshift({
                _id: 'timer_' + dr.date,
                vehiclePlate: prev.vehicle?.registrationNumber || 'MP09DS6685',
                driverId: session?.user?.id || '',
                driverName: prev.profile?.name || session?.user?.name || 'Driver',
                ...dr,
                totalKm: 0,
                earnings: { total: 0 },
                expenses: { total: 0 },
                netProfit: 0,
                status: 'in_progress'
              })
            }
          }
          return {
            ...prev,
            profile: prev.profile ? { ...prev.profile, activeShiftTimer: result.activeShiftTimer } : prev.profile,
            dailyLogs: updatedLogs
          }
        })
        await fetchDriverData(true)
      }
    } catch (e) {
      console.error('Failed to toggle shift duty timer:', e)
    } finally {
      setIsTogglingTimer(false)
    }
  }

  const handleLogout = async () => {
    if (isLoggingOut) return
    setIsLoggingOut(true)
    await performFullLogout()
  }
  const formatCurrency = (val: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val || 0)

  const { ledgerData, totalPaid, totalExpenses, daysTracked, totalDays, dueTillNow, isTodayPaid, dailyRent, monthlyEmi, mainBalance } = useMemo(() => {
    const days = eachDayOfInterval({ 
      start: startOfMonth(new Date(selectedYear, selectedMonth)), 
      end: endOfMonth(new Date(selectedYear, selectedMonth)) 
    })
    
    const rawRent = Number(driverData?.vehicle?.dailyRent) || 
                    Number(driverData?.profile?.profile?.dailyRent) || 
                    Number(driverData?.profile?.dailyRent) || 465
    // Dainik car EMI: 465rs not 700
    const dailyRent = (rawRent === 700 || !rawRent) ? 465 : rawRent
    const monthlyEmi = Number(driverData?.loan?.monthlyEmi) || 0
    
    let totalPaid = 0
    let totalExpenses = 0
    let daysTracked = 0
    
    const todayStart = startOfDay(currentTime)

    const ledgerData = days.map(date => {
      const isToday = isSameDay(date, currentTime)
      const isFutureDay = isAfter(startOfDay(date), todayStart)
      const isPast = !isFutureDay
      
      const dateStr = format(date, 'yyyy-MM-dd')

      // Match shift log from driverData.dailyLogs
      const matchingLog = (driverData?.dailyLogs || []).find((l: any) => {
        if (!l.date) return false;
        return l.date === dateStr || l.date.startsWith(dateStr);
      });

      // SENIOR FIX: Only take the MOST RECENT entry for each date to prevent summing errors
      const earnings = (driverData?.earnings || [])
        .filter((e: any) => {
            if (!e.date && !e.dateStr) return false;
            if (e.dateStr) return e.dateStr === dateStr;
            const eDate = e.date instanceof Date ? e.date : new Date(e.date)
            const eDateStr = format(eDate, 'yyyy-MM-dd')
            return eDateStr === dateStr || e.date === dateStr || isSameDay(eDate, date)
        })
        .sort((a: any, b: any) => {
            const bTime = new Date(b.createdAt || b.date).getTime();
            const aTime = new Date(a.createdAt || a.date).getTime();
            return bTime - aTime;
        })
        .slice(0, 1); // Only the latest one!

      const paid = earnings.reduce((sum: number, e: any) => sum + (Number(e.amount) || 0), 0)
      const expenses = earnings.reduce((sum: number, e: any) => sum + (Number(e.expense) || 0), 0)

      // Calculate Day Earning from daily logs or fallback
      const logEarned = matchingLog?.earnings?.total !== undefined && matchingLog?.earnings?.total !== null
        ? Number(matchingLog.earnings.total)
        : (matchingLog ? (Number(matchingLog.earnings?.rapido || 0) + Number(matchingLog.earnings?.ola || 0) + Number(matchingLog.earnings?.uber || 0) + Number(matchingLog.earnings?.offline || 0)) : 0);
      
      const dayEarned = logEarned > 0 ? logEarned : (Number(earnings[0]?.amount) || 0);
      const isOffDuty = Boolean(matchingLog?.isOffDuty);
      const dailyTarget = 2000; // Cab driver daily target: 2000rs (10hrs @ 200rs/hr)
      const targetDifference = dayEarned - dailyTarget;
      const isTargetMet = dayEarned >= dailyTarget;
      
      if (isPast) {
        totalPaid += paid
        totalExpenses += expenses
        if (paid > 0 || expenses > 0 || dayEarned > 0) daysTracked++
      }
      
      return {
        date,
        isToday,
        paid,
        expenses,
        isFuture: isFutureDay,
        isPast,
        dayEarned,
        isOffDuty,
        dailyTarget,
        targetDifference,
        isTargetMet,
        workingSeconds: Number(matchingLog?.workingSeconds) || 0,
        workingMinutes: Number(matchingLog?.workingMinutes) || 0,
        dutyStartTime: matchingLog?.dutyStartTime || '',
        dutyEndTime: matchingLog?.dutyEndTime || '',
        payment: { status: paid >= dailyRent ? 'paid' : (paid > 0 ? 'partial' : 'unpaid') }
      }
    })
    
    const totalDaysInMonth = days.length
    const totalDays = totalDaysInMonth // Dynamic days per month (e.g. 31 in Dec, 30 in Nov, 28/29 in Feb)
    
    const pastDays = days.filter(d => !isAfter(startOfDay(d), todayStart)).length
    const payablePastDays = pastDays
    const dueTillNow = payablePastDays * dailyRent
    
    const finance = reconcileFleetFinances(driverData?.profile, driverData?.vehicle, driverData?.earnings || [])
    const mainBalance = finance.mainBalance
    const isTodayPaid = ledgerData.find(d => d.isToday)?.payment?.status === 'paid'

    return { ledgerData, totalPaid, totalExpenses, daysTracked, totalDays, dueTillNow, isTodayPaid, dailyRent, monthlyEmi, mainBalance }
  }, [driverData, selectedMonth, selectedYear, currentTime])

  if (loading && !driverData) {
    return (
      <div className="min-h-screen bg-slate-50 p-4 sm:p-6 max-w-2xl mx-auto space-y-4">
        <div className="flex items-center justify-between bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-indigo-100 animate-pulse" />
            <div className="space-y-2">
              <div className="h-4 w-32 bg-slate-200 rounded animate-pulse" />
              <div className="h-3 w-24 bg-slate-100 rounded animate-pulse" />
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-full">
            <RefreshCw className="h-3 w-3 animate-spin" />
            लोड हो रहा है...
          </span>
        </div>

        <div className="h-44 rounded-3xl bg-gradient-to-br from-indigo-500/80 to-purple-600/80 p-5 flex flex-col justify-between animate-pulse">
          <div className="flex justify-between">
            <div className="h-6 w-36 bg-white/25 rounded-full" />
            <div className="h-6 w-20 bg-white/25 rounded-md" />
          </div>
          <div className="space-y-2">
            <div className="h-7 w-44 bg-white/30 rounded" />
            <div className="h-10 w-36 bg-white/30 rounded-xl" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="h-24 rounded-2xl bg-white border border-slate-200/80 animate-pulse" />
          <div className="h-24 rounded-2xl bg-white border border-slate-200/80 animate-pulse" />
        </div>
        <div className="h-32 rounded-2xl bg-white border border-slate-200/80 animate-pulse" />
      </div>
    )
  }

  if (!driverData && loadError) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center space-y-4">
        <div className="h-12 w-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
          <AlertCircle className="h-6 w-6" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-black text-slate-900">{loadError}</p>
          <p className="text-xs text-slate-500">कृपया इंटरनेट कनेक्शन जांचें और दोबारा प्रयास करें।</p>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={() => fetchDriverData(false)} className="bg-indigo-600 text-white text-xs font-bold">
            <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
            रीफ्रेश करें (Retry)
          </Button>
          <Button variant="outline" onClick={() => router.replace('/login')} className="text-xs font-bold">
            लॉगिन पेज
          </Button>
        </div>
      </div>
    )
  }

  const exportLedgerToPDF = async () => {
    try {
        const { default: jsPDF } = await import('jspdf');
        const { default: autoTable } = await import('jspdf-autotable');
        
        const doc = new jsPDF();
        doc.setFontSize(20);
        doc.setTextColor(15, 23, 42);
        doc.text("Daily Settlement Ledger", 14, 22);
        
        doc.setFontSize(10);
        doc.setTextColor(100, 116, 139);
        doc.text(`Rider: ${session?.user?.name || 'N/A'}`, 14, 30);
        doc.text(`Month: ${format(new Date(selectedYear, selectedMonth), 'MMMM yyyy')}`, 14, 36);
        
        const tableColumn = ["Date", "Duty Hrs", "Target vs Earning", "Daily Earning", "Status"];
        const tableRows = ledgerData
          .filter(day => !day.isFuture)
          .sort((a, b) => a.date.getTime() - b.date.getTime())
          .map(day => [
            format(day.date, 'dd/MM/yyyy'),
            day.workingSeconds > 0
              ? formatWorkingHours(day.workingSeconds)
              : (day.workingMinutes > 0 ? formatWorkingHours(day.workingMinutes, true) : '-'),
            day.isOffDuty 
              ? 'Off Duty' 
              : day.isTargetMet 
                ? `OK (+INR ${day.targetDifference})` 
                : `-INR ${Math.abs(day.targetDifference)} (Earned: INR ${day.dayEarned}/2000)`,
            (day.dayEarned || day.paid) ? `INR ${day.dayEarned || day.paid}` : 'INR 0',
            (day.dayEarned > 0 || day.paid > 0) ? 'Saved' : 'Due'
          ]);
          
        autoTable(doc, {
          startY: 45,
          head: [tableColumn],
          body: tableRows,
          theme: 'grid',
          headStyles: { fillColor: [15, 23, 42], textColor: 255 },
          alternateRowStyles: { fillColor: [248, 250, 252] },
          styles: { font: 'helvetica', fontSize: 9, cellPadding: 4 },
        });
        
        // SENIOR FIX: Robust PDF Download
        const safeName = (session?.user?.name || 'Rider').replace(/[^a-zA-Z0-9]/g, '_');
        const fileName = `Ledger_${safeName}_${format(new Date(selectedYear, selectedMonth), 'MMM_yyyy')}.pdf`;
        
        // SENIOR FIX: Use native jsPDF save method for maximum reliability
        doc.save(fileName);
        
    } catch (e) {
        console.error("PDF Export failed:", e);
    }
  };

  if (driverData?.profile?.profile?.status === 'paused' || driverData?.profile?.status === 'paused') {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-6 text-center">
        <div className="h-24 w-24 bg-amber-500/20 text-amber-500 rounded-full flex items-center justify-center mb-6 animate-pulse">
          <AlertCircle className="h-12 w-12" />
        </div>
        <h1 className="text-3xl font-black text-white tracking-tight mb-2">Account Paused</h1>
        <p className="text-white/40 font-bold max-w-md leading-relaxed">
          Your account has been temporarily paused by the administrator. 
          Please contact management for more details or to resume your services.
        </p>
        <Button onClick={handleLogout} className="mt-8 bg-white text-slate-900 h-14 px-8 rounded-2xl font-black uppercase tracking-widest hover:bg-slate-200 transition-all">
          Logout
        </Button>
      </div>
    )
  }

  const myDailyLogs = driverData?.dailyLogs || [];
  const todayDateStr = format(currentTime, 'yyyy-MM-dd');
  const todayLog = myDailyLogs.find((l: any) => l.date === todayDateStr);
  const isShiftCompleted = (l: any) => Boolean(l && (l.status !== 'in_progress' || Number(l.earnings?.total) > 0 || Number(l.endKm) > 0 || l.isOffDuty));
  const hasTodaySubmittedShift = isShiftCompleted(todayLog);
  const activeShiftTimer = driverData?.profile?.activeShiftTimer || null;
  const todayTrackedWorkingSec = Number(todayLog?.workingSeconds) || ((Number(todayLog?.workingMinutes) || 0) * 60);
  const myChallans = driverData?.challans || [];
  const pendingChallans = myChallans.filter((c: any) => c.status === 'pending');
  const pendingChallanTotal = pendingChallans.reduce((s: number, c: any) => s + (Number(c.amount) || 0), 0);

  // Earning Calculations for Dashboard Stats (Today, Week, Month)
  const now = currentTime;
  const oneWeekAgo = subDays(now, 7);
  const currentMonthIdx = now.getMonth();
  const currentYearVal = now.getFullYear();
  const currentMonthDaysCount = eachDayOfInterval({
    start: startOfMonth(now),
    end: endOfMonth(now)
  }).length;

  // 1. Today's Earning
  const rawTodayEarning = todayLog?.earnings?.total 
    ?? (driverData?.earnings || []).find((e: any) => {
        try {
          const d = e.date instanceof Date ? e.date : new Date(e.date);
          return format(d, 'yyyy-MM-dd') === todayDateStr;
        } catch { return false; }
      })?.amount;

  const todayEarning = rawTodayEarning !== undefined && rawTodayEarning !== null
    ? Number(rawTodayEarning)
    : (todayLog ? (Number(todayLog.earnings?.total) || 0) : 0);

  const todayCng = Number(todayLog?.expenses?.cng ?? todayLog?.expenses?.total ?? 0);
  const todayNet = todayLog?.netProfit !== undefined
    ? Number(todayLog.netProfit)
    : (todayEarning > 0 ? Math.max(0, todayEarning - todayCng) : 0);
  const todayKm = Number(todayLog?.totalKm || 0);

  // Date Navigator State & Computed Values for Navigated Date (Defaults to Today)
  const viewDateStr = format(viewDate, 'yyyy-MM-dd');
  const isViewingToday = isSameDay(viewDate, currentTime);

  const viewLog = (driverData?.dailyLogs || []).find((l: any) => {
    if (!l.date) return false;
    return l.date === viewDateStr || l.date.startsWith(viewDateStr);
  });
  const hasViewSubmittedShift = isShiftCompleted(viewLog);
  const viewTrackedWorkingSec = Number(viewLog?.workingSeconds) || ((Number(viewLog?.workingMinutes) || 0) * 60);

  const rawViewEarning = viewLog?.earnings?.total 
    ?? (driverData?.earnings || []).find((e: any) => {
        try {
          const d = e.date instanceof Date ? e.date : new Date(e.date);
          return format(d, 'yyyy-MM-dd') === viewDateStr;
        } catch { return false; }
      })?.amount;

  const viewEarning = rawViewEarning !== undefined && rawViewEarning !== null
    ? Number(rawViewEarning)
    : (viewLog ? (Number(viewLog.earnings?.total) || 0) : 0);

  const viewCng = Number(viewLog?.expenses?.cng ?? viewLog?.expenses?.total ?? 0);
  const viewNet = viewLog?.netProfit !== undefined
    ? Number(viewLog.netProfit)
    : (viewEarning > 0 ? Math.max(0, viewEarning - viewCng) : 0);
  const viewKm = Number(viewLog?.totalKm || 0);

  const viewPayment = (driverData?.collections || []).find((c: any) => {
    try {
      const d = c.date instanceof Date ? c.date : new Date(c.date);
      return format(d, 'yyyy-MM-dd') === viewDateStr;
    } catch { return false; }
  });
  const isViewDatePaid = viewPayment?.status === 'paid' || (Number(viewPayment?.amount) >= dailyRent);

  const handlePrevDay = () => setViewDate(prev => subDays(prev, 1));
  const handleNextDay = () => setViewDate(prev => isSameDay(prev, currentTime) ? prev : addDays(prev, 1));
  const handleToday = () => setViewDate(currentTime);
  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.value) {
      const selected = parseISO(e.target.value);
      if (!isNaN(selected.getTime())) {
        setViewDate(selected);
      }
    }
  };

  const renderDateNavigator = (variant: 'card' | 'banner' = 'card') => (
    <div className={cn(
      "rounded-xl border border-slate-200/90 p-3 sm:p-3.5 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3",
      variant === 'banner' ? "bg-white/95 backdrop-blur-xs" : "bg-white"
    )}>
      {/* Back / Today / Next Controls */}
      <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg w-full sm:w-auto justify-between sm:justify-start">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handlePrevDay}
          className="h-8 px-2.5 rounded-md text-xs font-bold text-slate-700 hover:bg-white hover:shadow-2xs cursor-pointer gap-1"
          title="पिछला दिन देखें"
        >
          <ChevronLeft className="h-4 w-4" />
          <span>पिछला दिन</span>
        </Button>
        <Button
          type="button"
          variant={isViewingToday ? "default" : "outline"}
          size="sm"
          onClick={handleToday}
          className={cn(
            "h-8 px-3 rounded-md text-xs font-black cursor-pointer transition-all",
            isViewingToday ? "bg-primary text-white shadow-2xs" : "bg-white text-slate-700 hover:bg-slate-50 border-slate-200"
          )}
        >
          आज (Today)
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleNextDay}
          disabled={isViewingToday}
          className="h-8 px-2.5 rounded-md text-xs font-bold text-slate-700 hover:bg-white hover:shadow-2xs cursor-pointer gap-1 disabled:opacity-40"
          title="अगला दिन देखें"
        >
          <span>अगला दिन</span>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Date Indicator and Direct Date Selector */}
      <div className="flex items-center gap-2.5 w-full sm:w-auto justify-between sm:justify-end">
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-primary shrink-0" />
          <div className="text-left sm:text-right">
            <p className="text-xs font-black text-slate-900 flex items-center gap-1 sm:justify-end">
              <span>{formatDateDDMMYYYY(viewDate)}</span>
              {isViewingToday ? (
                <span className="text-[10px] font-bold text-primary bg-primary/10 px-1.5 py-0.5 rounded">आज</span>
              ) : (
                <span className="text-[10px] font-bold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">पुरानी तारीख</span>
              )}
            </p>
            <p className="text-[10px] font-semibold text-slate-400">
              {format(viewDate, 'eeee')} • {viewLog ? '✓ शिफ्ट दर्ज' : 'शिफ्ट बाकी है'}
            </p>
          </div>
        </div>
        <div className="relative shrink-0">
          <input
            type="date"
            aria-label="Select Date"
            max={todayDateStr}
            value={viewDateStr}
            onChange={handleDateChange}
            className="h-8 text-xs font-bold border border-slate-200 rounded-lg px-2 bg-slate-50 text-slate-700 cursor-pointer hover:bg-white focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>
      </div>
    </div>
  );

  // 2. Week's Earning
  const logsWeekSum = myDailyLogs.reduce((acc: number, l: any) => {
    try {
      const d = parseISO(l.date);
      if (d >= oneWeekAgo && d <= now) {
        return acc + (Number(l.earnings?.total) || 0);
      }
    } catch {}
    return acc;
  }, 0);
  const weekEarning = logsWeekSum;

  // 3. Month's Earning & Active Working Days for Current Calendar Month
  const logsMonthSum = myDailyLogs.reduce((acc: number, l: any) => {
    try {
      const d = parseISO(l.date);
      if (d.getMonth() === currentMonthIdx && d.getFullYear() === currentYearVal) {
        return acc + (Number(l.earnings?.total) || 0);
      }
    } catch {}
    return acc;
  }, 0);
  const currentMonthActiveDateSet = new Set<string>();
  myDailyLogs.forEach((l: any) => {
    try {
      if (!l.date) return;
      const d = parseISO(l.date);
      if (d.getMonth() === currentMonthIdx && d.getFullYear() === currentYearVal && ((Number(l.earnings?.total) || 0) > 0 || (Number(l.expenses?.total) || 0) > 0)) {
        currentMonthActiveDateSet.add(l.date.slice(0, 10));
      }
    } catch {}
  });
  (driverData?.earnings || []).forEach((e: any) => {
    try {
      const dStr = e.dateStr || (e.date ? format(e.date instanceof Date ? e.date : new Date(e.date), 'yyyy-MM-dd') : '');
      if (!dStr) return;
      const d = parseISO(dStr);
      if (d.getMonth() === currentMonthIdx && d.getFullYear() === currentYearVal && (Number(e.amount) || 0) > 0) {
        currentMonthActiveDateSet.add(dStr);
      }
    } catch {}
  });
  const currentMonthDaysTracked = currentMonthActiveDateSet.size;
  const monthEarning = logsMonthSum;
  const ledgerMonthEarned = ledgerData.filter(d => !d.isFuture).reduce((acc: number, d: any) => acc + (d.dayEarned || 0), 0);
  const effectiveMonthEarning = ledgerMonthEarned;
  const monthlyTargetAmount = 2000 * totalDays;

  // Reusable Monthly Rent Ledger Section
  const dailySettlementView = (
    <div className="space-y-4">
      {/* Full Month Ledger Table */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200/90 overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 bg-gradient-to-r from-slate-50 to-indigo-50/20">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-lg">📒</span>
              <h3 className="font-extrabold text-base sm:text-lg text-slate-900 tracking-tight">
                दैनिक कमाई व रेंट बहीखाता (Monthly Ledger)
              </h3>
            </div>
            <p className="text-xs text-slate-500 font-medium">
              प्रतिदिन निर्धारित कार EMI: <strong className="text-slate-800 font-bold">₹{dailyRent} / दिन</strong> (मासिक ₹{(dailyRent * totalDays).toLocaleString('en-IN')} EMI • {totalDays} दिन) • दैनिक लक्ष्य: <strong className="text-slate-800 font-bold">₹2,000 / दिन</strong>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto justify-between lg:justify-end">
            <div className="flex bg-white border border-slate-300 rounded-xl overflow-hidden shadow-xs shrink-0">
              <select 
                aria-label="Select Month"
                className="bg-transparent border-0 px-3 py-1.5 text-xs font-bold text-slate-800 focus:ring-0 outline-none cursor-pointer"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
              >
                {Array.from({length: 12}).map((_, i) => (
                  <option key={i} value={i}>{format(new Date(2020, i, 1), 'MMMM')}</option>
                ))}
              </select>
              <select 
                aria-label="Select Year"
                className="bg-transparent border-0 border-l border-slate-300 px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:ring-0 outline-none cursor-pointer"
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
              >
                {[new Date().getFullYear() - 1, new Date().getFullYear(), new Date().getFullYear() + 1, new Date().getFullYear() + 2].map(y => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button onClick={exportLedgerToPDF} size="sm" className="h-8 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold transition-all shadow-xs text-xs cursor-pointer gap-1.5 px-3">
                <Download className="h-3.5 w-3.5" /> <span>Export PDF</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Rent & Earnings Quick Summary Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 p-3 bg-slate-50/60 border-b border-slate-100 text-xs">
          <div className="bg-white p-2.5 rounded-md border border-slate-200/80">
            <span className="text-[10px] font-bold uppercase text-slate-400 block">कुल माह कमाई (Total Earning)</span>
            <span className="text-sm font-extrabold text-emerald-600">₹{effectiveMonthEarning.toLocaleString('en-IN')}</span>
          </div>
          <div className="bg-white p-2.5 rounded-md border border-slate-200/80">
            <span className="text-[10px] font-bold uppercase text-slate-400 block">आज का टारगेट स्टेटस</span>
            <span className={cn("text-sm font-extrabold", todayEarning >= 2000 ? "text-emerald-600" : "text-amber-600")}>
              {todayEarning >= 2000 ? "लक्ष्य पूरा ✓" : "लक्ष्य बाकी ⚡"}
            </span>
          </div>
          <div className="bg-white p-2.5 rounded-md border border-slate-200/80 col-span-2 sm:col-span-1">
            <span className="text-[10px] font-bold uppercase text-slate-400 block">सक्रिय कार्य दिवस</span>
            <span className="text-sm font-extrabold text-slate-800">{daysTracked} / {totalDays} दिन</span>
          </div>
        </div>

        {/* Target Performance Row (Daily / Weekly / Monthly Target Status & Real Achieved Earning) */}
        <div className="p-3.5 sm:p-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white border-b border-slate-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 mb-3">
            <div className="flex items-center gap-2">
              <span className="text-base sm:text-lg">🎯</span>
              <div>
                <h4 className="font-black text-xs sm:text-sm text-white tracking-tight flex items-center gap-1.5">
                  ड्राइवर अर्निंग लक्ष्य (Driver Earning Target Status)
                </h4>
                <p className="text-[10px] text-slate-300 font-medium">
                  दैनिक लक्ष्य: <strong className="text-amber-300 font-bold">₹2,000 / दिन</strong> (10 घंटे कार्य @ ₹200/घं.) • ऑटो-कैलकुलेटेड
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-[10px] text-emerald-300 font-extrabold bg-emerald-950/60 border border-emerald-500/30 px-2.5 py-1 rounded-full self-start sm:self-auto">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>लाइव अचीवमेंट सिंक</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {/* 1. Daily Target Card */}
            <div className="bg-white/10 hover:bg-white/15 transition-all rounded-xl p-3 border border-white/10 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-1 mb-1.5">
                <span className="text-[11px] font-black uppercase text-indigo-200 tracking-wider flex items-center gap-1">
                  <span>📅</span> दैनिक लक्ष्य (Daily)
                </span>
                <Badge className={cn("text-[10px] font-black border-0 px-2 py-0.5 shadow-2xs", 
                  todayEarning >= 2000 ? "bg-emerald-500 text-white" : "bg-rose-500 text-white"
                )}>
                  {todayEarning >= 2000 ? `✓ OK (+₹${(todayEarning - 2000).toLocaleString('en-IN')})` : `-₹${(2000 - todayEarning).toLocaleString('en-IN')} बाकी`}
                </Badge>
              </div>
              <div>
                <div className="flex items-baseline justify-between text-xs mb-1">
                  <span className="text-slate-300 font-medium text-[11px]">टारगेट: ₹2,000 (10h)</span>
                  <span className="text-amber-300 font-extrabold text-[11px]">{Math.min(100, Math.round((todayEarning / 2000) * 100))}%</span>
                </div>
                <div className="w-full bg-black/30 h-1.5 rounded-full overflow-hidden mb-2">
                  <div 
                    className={cn("h-full rounded-full transition-all duration-500", todayEarning >= 2000 ? "bg-emerald-400" : "bg-amber-400")}
                    style={{ width: `${Math.min(100, Math.round((todayEarning / 2000) * 100))}%` }}
                  />
                </div>
                <div className="flex items-center justify-between pt-1 border-t border-white/10">
                  <span className="text-[11px] text-slate-300 font-semibold">वास्तविक कमाई (Achieved):</span>
                  <span className="text-sm font-black text-white">₹{todayEarning.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>

            {/* 2. Weekly Target Card */}
            <div className="bg-white/10 hover:bg-white/15 transition-all rounded-xl p-3 border border-white/10 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-1 mb-1.5">
                <span className="text-[11px] font-black uppercase text-indigo-200 tracking-wider flex items-center gap-1">
                  <span>📊</span> साप्ताहिक लक्ष्य (Weekly)
                </span>
                <Badge className={cn("text-[10px] font-black border-0 px-2 py-0.5 shadow-2xs", 
                  weekEarning >= 14000 ? "bg-emerald-500 text-white" : "bg-rose-500 text-white"
                )}>
                  {weekEarning >= 14000 ? `✓ OK (+₹${(weekEarning - 14000).toLocaleString('en-IN')})` : `-₹${(14000 - weekEarning).toLocaleString('en-IN')} बाकी`}
                </Badge>
              </div>
              <div>
                <div className="flex items-baseline justify-between text-xs mb-1">
                  <span className="text-slate-300 font-medium text-[11px]">टारगेट: ₹14,000 (7 दिन)</span>
                  <span className="text-amber-300 font-extrabold text-[11px]">{Math.min(100, Math.round((weekEarning / 14000) * 100))}%</span>
                </div>
                <div className="w-full bg-black/30 h-1.5 rounded-full overflow-hidden mb-2">
                  <div 
                    className={cn("h-full rounded-full transition-all duration-500", weekEarning >= 14000 ? "bg-emerald-400" : "bg-amber-400")}
                    style={{ width: `${Math.min(100, Math.round((weekEarning / 14000) * 100))}%` }}
                  />
                </div>
                <div className="flex items-center justify-between pt-1 border-t border-white/10">
                  <span className="text-[11px] text-slate-300 font-semibold">वास्तविक कमाई (Achieved):</span>
                  <span className="text-sm font-black text-white">₹{weekEarning.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>

            {/* 3. Monthly Target Card */}
            <div className="bg-white/10 hover:bg-white/15 transition-all rounded-xl p-3 border border-white/10 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-1 mb-1.5">
                <span className="text-[11px] font-black uppercase text-indigo-200 tracking-wider flex items-center gap-1">
                  <span>🏆</span> मासिक लक्ष्य (Monthly)
                </span>
                <Badge className={cn("text-[10px] font-black border-0 px-2 py-0.5 shadow-2xs", 
                  effectiveMonthEarning >= monthlyTargetAmount ? "bg-emerald-500 text-white" : "bg-rose-500 text-white"
                )}>
                  {effectiveMonthEarning >= monthlyTargetAmount ? `✓ OK (+₹${(effectiveMonthEarning - monthlyTargetAmount).toLocaleString('en-IN')})` : `-₹${(monthlyTargetAmount - effectiveMonthEarning).toLocaleString('en-IN')} बाकी`}
                </Badge>
              </div>
              <div>
                <div className="flex items-baseline justify-between text-xs mb-1">
                  <span className="text-slate-300 font-medium text-[11px]">टारगेट: ₹{monthlyTargetAmount.toLocaleString('en-IN')} ({totalDays} दिन)</span>
                  <span className="text-amber-300 font-extrabold text-[11px]">{Math.min(100, Math.round((effectiveMonthEarning / monthlyTargetAmount) * 100))}%</span>
                </div>
                <div className="w-full bg-black/30 h-1.5 rounded-full overflow-hidden mb-2">
                  <div 
                    className={cn("h-full rounded-full transition-all duration-500", effectiveMonthEarning >= monthlyTargetAmount ? "bg-emerald-400" : "bg-amber-400")}
                    style={{ width: `${Math.min(100, Math.round((effectiveMonthEarning / monthlyTargetAmount) * 100))}%` }}
                  />
                </div>
                <div className="flex items-center justify-between pt-1 border-t border-white/10">
                  <span className="text-[11px] text-slate-300 font-semibold">वास्तविक कमाई (Achieved):</span>
                  <span className="text-sm font-black text-white">₹{effectiveMonthEarning.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Responsive Mobile Card List (Zero Horizontal Scroll) */}
        <div className="sm:hidden divide-y divide-slate-100">
          {[...ledgerData].sort((a, b) => a.date.getTime() - b.date.getTime()).map((day, i) => (
            <LedgerRowMobile
              key={i}
              day={day}
              onPay={handleInlinePayment}
              onOpenEdit={(d: any) => openDailyShiftModal(format(d.date, 'yyyy-MM-dd'), d)}
              onOpenDelete={(d: any) => openLedgerEditModal(d, true)}
            />
          ))}
        </div>

        {/* Desktop Table View (sm and above) */}
        <div className="hidden sm:block p-0 overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3.5 text-[11px] font-black uppercase text-slate-500 tracking-wider">Date (तारीख)</th>
                <th className="px-4 py-3.5 text-[11px] font-black uppercase text-slate-500 tracking-wider">लक्ष्य vs कमाई (Target ₹2,000)</th>
                <th className="px-4 py-3.5 text-[11px] font-black uppercase text-slate-500 tracking-wider text-center">दैनिक कमाई (Daily Earning)</th>
                <th className="px-4 py-3.5 text-[11px] font-black uppercase text-slate-500 tracking-wider text-right">Status (स्थिति)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {[...ledgerData].sort((a, b) => a.date.getTime() - b.date.getTime()).map((day, i) => (
                <LedgerRow 
                  key={i} 
                  day={day} 
                  onPay={handleInlinePayment}
                  onOpenEdit={(d: any) => openDailyShiftModal(format(d.date, 'yyyy-MM-dd'), d)}
                  onOpenDelete={(d: any) => openLedgerEditModal(d, true)}
                />
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const getStandardGreeting = () => {
    const hour = currentTime.getHours()
    if (hour < 12) return "Good Morning"
    if (hour < 17) return "Good Afternoon"
    return "Good Evening"
  }

  const fullVendorName = (session?.user?.name || driverData?.profile?.name || 'Vinay Dobre').trim()
  const vendorFirstName = fullVendorName.split(/\s+/)[0] || 'Vinay'

  const overviewCard = (
    <div className="space-y-5">
      {/* 1. Clean Hero Card with Greeting + Top-Right 12h Digital Watch */}
      <div className="bg-gradient-to-r from-purple-700 via-indigo-600 to-primary text-white rounded-xl p-4 sm:p-5 shadow-md shadow-primary/20 relative overflow-hidden">
        <div className="absolute -right-8 -bottom-8 w-40 h-40 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="relative z-10 space-y-2.5">
          {/* Top Greeting Row: First Name Only + Live 12h Watch at Top Right */}
          <div className="flex items-center justify-between gap-2 flex-nowrap">
            <span className="text-xs font-extrabold tracking-wide bg-white/20 px-2.5 py-1 rounded-md text-white truncate min-w-0">
              👋 {getStandardGreeting()}, {vendorFirstName}
            </span>

            {/* Compact 12-Hour Live Digital Watch (Isolated Component for Zero Page Re-renders) */}
            <HeroDigitalWatch />
          </div>

          {/* Date + Status */}
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-white/85 font-medium">
            <span>{format(viewDate, 'eeee, d MMMM yyyy')} ({isViewingToday ? 'आज' : 'तारीख का ब्योरा'})</span>
            {hasViewSubmittedShift && (
              <span className="inline-flex items-center gap-1 bg-emerald-400/25 text-emerald-100 border border-emerald-300/30 px-2 py-0.5 rounded font-bold text-[10px]">
                ✓ शिफ्ट दर्ज है
              </span>
            )}
            {!isViewingToday && viewTrackedWorkingSec > 0 && (
              <span className="inline-flex items-center gap-1 bg-slate-950/35 border border-white/25 text-white px-2 py-0.5 rounded font-bold text-[10px]">
                ⏱️ ड्यूटी: {formatWorkingHours(viewTrackedWorkingSec)}
              </span>
            )}
          </div>

          {/* Main Heading + Vehicle & Shift Duty Timer + Action Button */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pt-0.5">
            <div className="space-y-0.5 min-w-0">
              <h2 className="text-lg sm:text-2xl font-black text-white tracking-tight leading-snug">
                {hasViewSubmittedShift ? `${isViewingToday ? "आज" : formatDateDDMMYYYY(viewDate)} की शिफ्ट दर्ज है ✓` : `${isViewingToday ? "आज" : formatDateDDMMYYYY(viewDate)} का काम दर्ज करें 🚕`}
              </h2>
              <p className="text-xs text-white/80 font-medium truncate">
                गाड़ी: <strong className="text-white font-extrabold">{driverData?.vehicle?.registrationNumber || session?.user?.assignedVehicleReg || 'MP09DS6685'}</strong> ({driverData?.vehicle?.make || 'Maruti'} {driverData?.vehicle?.model || 'Swift Dzire'})
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {/* Live Shift Duty Start / Stop Timer */}
              <HeroShiftTimer
                activeTimer={activeShiftTimer}
                todayWorkingSeconds={todayTrackedWorkingSec}
                isToggling={isTogglingTimer}
                onStart={() => handleShiftTimerToggle('start', todayDateStr)}
                onStop={() => setShowStopDutyConfirm(true)}
                onAutoStop={(sDate) => handleShiftTimerToggle('stop', sDate, true)}
              />

              <Button
                onClick={() => openDailyShiftModal(viewDateStr)}
                size="sm"
                className="h-8 rounded-lg bg-white text-slate-900 hover:bg-slate-100 font-extrabold text-xs gap-1.5 px-3 shadow-sm cursor-pointer active:scale-95 transition-all shrink-0"
              >
                {hasViewSubmittedShift ? (
                  <>
                    <Pencil className="w-3.5 h-3.5 text-primary" />
                    <span>{isViewingToday ? "आज का हिसाब एडिट करें" : "इस दिन का हिसाब एडिट करें"}</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5 text-primary" />
                    <span>{isViewingToday ? "आज का काम दर्ज करें" : `${formatDateDDMMYYYY(viewDate)} का काम दर्ज करें`}</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Date Navigator Bar */}
      {renderDateNavigator('card')}

      {/* 2. Top 3 Trending Earning Stat Cards (Today / Navigated Date, Week, Month) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4">
        {/* Selected Date's Earning */}
        <div className="bg-gradient-to-br from-emerald-50 via-white to-emerald-50/50 border border-emerald-300/80 rounded-md p-4 sm:p-5 shadow-xs relative overflow-hidden hover:scale-[1.01] transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-black text-emerald-800 uppercase tracking-wide flex items-center gap-1.5">
              <span className="text-base">💵</span> {isViewingToday ? 'आज की कमाई (Today)' : `${formatDateDDMMYYYY(viewDate)} की कमाई`}
            </span>
            <div className="h-8 w-8 rounded-md bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xs">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-2xl sm:text-3xl font-black text-emerald-700 tracking-tight">
              ₹{viewEarning.toLocaleString('en-IN')}
            </p>
            <p className="text-[11px] font-bold text-emerald-600 flex items-center gap-1">
              {viewLog ? (
                <>
                  <span>⚡ {viewKm} KM रन</span>
                  <span>•</span>
                  <span>बचत: ₹{viewNet.toLocaleString('en-IN')}</span>
                </>
              ) : (
                <span>⚡ {isViewingToday ? 'आज' : 'इस दिन'} की शिफ्ट बाकी है</span>
              )}
            </p>
          </div>
        </div>

        {/* This Week's Earning */}
        <div className="bg-gradient-to-br from-sky-50 via-white to-sky-50/50 border border-sky-300/80 rounded-md p-4 sm:p-5 shadow-xs relative overflow-hidden hover:scale-[1.01] transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-black text-sky-800 uppercase tracking-wide flex items-center gap-1.5">
              <span className="text-base">📅</span> इस हफ्ते (This Week)
            </span>
            <div className="h-8 w-8 rounded-md bg-sky-100 text-sky-700 flex items-center justify-center font-bold text-xs">
              <Calendar className="h-4 w-4" />
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-2xl sm:text-3xl font-black text-sky-700 tracking-tight">
              ₹{weekEarning.toLocaleString('en-IN')}
            </p>
            <p className="text-[11px] font-bold text-sky-600 flex items-center gap-1">
              <span>🗓️ {myDailyLogs.length > 0 ? '7 दिनों का कुल योग' : 'कोई रिकॉर्ड दर्ज नहीं है'}</span>
            </p>
          </div>
        </div>

        {/* This Month's Earning */}
        <div className="bg-gradient-to-br from-purple-50 via-white to-purple-50/50 border border-purple-300/80 rounded-md p-4 sm:p-5 shadow-xs relative overflow-hidden hover:scale-[1.01] transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-black text-purple-800 uppercase tracking-wide flex items-center gap-1.5">
              <span className="text-base">🏆</span> इस महीने (Monthly)
            </span>
            <div className="h-8 w-8 rounded-md bg-purple-100 text-purple-700 flex items-center justify-center font-bold text-xs">
              <Award className="h-4 w-4" />
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-2xl sm:text-3xl font-black text-purple-700 tracking-tight">
              ₹{monthEarning.toLocaleString('en-IN')}
            </p>
            <p className="text-[11px] font-bold text-purple-600 flex items-center gap-1">
              <span>⭐ {currentMonthDaysTracked} / {currentMonthDaysCount} दिन सक्रिय कार्य</span>
            </p>
          </div>
        </div>
      </div>

      {/* 3. Secondary Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
        <div className="bg-white p-3.5 rounded-md border border-slate-200/90 shadow-xs flex items-center gap-3">
          <div className="h-10 w-10 rounded-md bg-rose-50 text-rose-600 flex items-center justify-center text-lg shrink-0">
            ⛽
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-slate-400">{isViewingToday ? 'आज' : formatDateDDMMYYYY(viewDate)} का CNG खर्च</p>
            <p className="text-sm sm:text-base font-black text-slate-900">₹{viewCng.toLocaleString('en-IN')}</p>
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-md border border-slate-200/90 shadow-xs flex items-center gap-3">
          <div className="h-10 w-10 rounded-md bg-amber-50 text-amber-600 flex items-center justify-center text-lg shrink-0">
            🚕
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-slate-400">दैनिक कार EMI</p>
            <p className="text-sm sm:text-base font-black text-slate-900">
              ₹465 <span className={cn("text-[10px] font-bold ml-1", isViewDatePaid ? "text-emerald-600" : "text-amber-600")}>({isViewDatePaid ? 'जमा ✓' : 'बाकी'})</span>
            </p>
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-md border border-slate-200/90 shadow-xs flex items-center gap-3">
          <div className="h-10 w-10 rounded-md bg-emerald-50 text-emerald-600 flex items-center justify-center text-lg shrink-0">
            📈
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-slate-400">{isViewingToday ? 'आज' : formatDateDDMMYYYY(viewDate)} की शुद्ध बचत</p>
            <p className="text-sm sm:text-base font-black text-emerald-600">₹{viewNet.toLocaleString('en-IN')}</p>
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-md border border-slate-200/90 shadow-xs flex items-center gap-3">
          <div className="h-10 w-10 rounded-md bg-indigo-50 text-indigo-600 flex items-center justify-center text-lg shrink-0">
            🚨
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-slate-400">ट्रैफिक चालान</p>
            <p className={cn("text-sm sm:text-base font-black", pendingChallans.length > 0 ? "text-rose-600" : "text-emerald-600")}>
              {pendingChallans.length > 0 ? `${pendingChallans.length} पेंडिंग` : "साफ़ रिकॉर्ड ✓"}
            </p>
          </div>
        </div>
      </div>

      {/* Service Book & Credit Card Quick Access Tiles (Rectangular with subtle radius) */}
      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={() => { setActiveTab('serviceBook'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
          className="p-3.5 rounded-md border border-amber-200/80 bg-gradient-to-br from-amber-50 to-orange-50/30 hover:border-amber-400 text-left transition-all shadow-xs group cursor-pointer"
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xl">🛠️</span>
            <span className="text-[10px] font-extrabold text-amber-700 bg-amber-100 px-1.5 py-0.5 rounded">
              {Number(nextServiceKm).toLocaleString('en-IN')} KM ड्यू
            </span>
          </div>
          <p className="text-xs font-black text-slate-900 group-hover:text-amber-800 transition-colors">
            गाड़ी सर्विस बुक (Service Book)
          </p>
          <p className="text-[10px] text-slate-500 font-medium mt-0.5">
            सर्विस तारीख, काम व वर्कशॉप नंबर →
          </p>
        </button>

        <button
          onClick={() => { setActiveTab('creditCard'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
          className="p-3.5 rounded-md border border-pink-200/80 bg-gradient-to-br from-pink-50 to-rose-50/30 hover:border-pink-400 text-left transition-all shadow-xs group cursor-pointer"
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xl">💳</span>
            <span className="text-[10px] font-extrabold text-pink-700 bg-pink-100 px-1.5 py-0.5 rounded">
              बिल 26 • देय 11
            </span>
          </div>
          <p className="text-xs font-black text-slate-900 group-hover:text-pink-800 transition-colors">
            क्रेडिट कार्ड खर्च (Credit Card)
          </p>
          <p className="text-[10px] text-slate-500 font-medium mt-0.5">
            कार्ड से किए खर्चों का लेज़र →
          </p>
        </button>
      </div>

      {/* 4. Car Fixed & Running Cost Breakdown Card (Monthly vs Daily) */}
      <div className="bg-white dark:bg-slate-900 rounded-md border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-slate-200/90 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-md bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center font-black border border-amber-200 dark:border-amber-800">
              🚗
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                कार मासिक व दैनिक फिक्स खर्च ब्रेकडाउन (Car Cost Breakdown)
              </h3>
              <p className="text-[11px] text-slate-500 font-medium">
                Swift Dzire व Hyundai Aura का वास्तविक मासिक बजट बनाम दैनिक लागत
              </p>
            </div>
          </div>
          <Badge className="bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300 border-0 text-[10px] font-black self-start sm:self-auto">
            ब्रेक-ईवन लक्ष्य: ₹1,835 / दिन
          </Badge>
        </div>

        {/* 6 Expense Tiles in Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
          
          {/* 1. Car EMI */}
          <div className="bg-slate-50 dark:bg-slate-950/60 p-3 rounded-md border border-slate-200/80 dark:border-slate-800 space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-700 dark:text-slate-300">🏦 कार EMI</span>
              <Badge className="text-[9px] font-extrabold bg-blue-100 text-blue-700 border-0">1 तारीख को देय</Badge>
            </div>
            <div className="flex items-baseline justify-between pt-1">
              <span className="text-base font-black font-mono text-slate-900 dark:text-white">₹13,950 <span className="text-[10px] font-normal text-slate-500">/माह</span></span>
              <span className="font-black font-mono text-blue-600 bg-blue-50 dark:bg-blue-950/60 px-1.5 py-0.5 rounded border border-blue-200">₹465 /दिन</span>
            </div>
            <span className="text-[10px] text-slate-500 block">प्रति माह 1 तारीख को फिक्स देय</span>
          </div>

          {/* 2. Service & Maintenance */}
          <div className="bg-slate-50 dark:bg-slate-950/60 p-3 rounded-md border border-slate-200/80 dark:border-slate-800 space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-700 dark:text-slate-300">🛠️ सर्विस व मेंटेनेंस</span>
              <Badge className="text-[9px] font-extrabold bg-amber-100 text-amber-700 border-0">फिक्स बजट</Badge>
            </div>
            <div className="flex items-baseline justify-between pt-1">
              <span className="text-base font-black font-mono text-slate-900 dark:text-white">₹1,500 <span className="text-[10px] font-normal text-slate-500">/माह</span></span>
              <span className="font-black font-mono text-amber-600 bg-amber-50 dark:bg-amber-950/60 px-1.5 py-0.5 rounded border border-amber-200">₹50 /दिन</span>
            </div>
            <span className="text-[10px] text-slate-500 block">इंजन ऑयल, ब्रेक पैड, फिल्टर आदि</span>
          </div>

          {/* 3. Insurance */}
          <div className="bg-slate-50 dark:bg-slate-950/60 p-3 rounded-md border border-slate-200/80 dark:border-slate-800 space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-700 dark:text-slate-300">🛡️ कमर्शियल बीमा</span>
              <Badge className="text-[9px] font-extrabold bg-purple-100 text-purple-700 border-0">वार्षिक / 12</Badge>
            </div>
            <div className="flex items-baseline justify-between pt-1">
              <span className="text-base font-black font-mono text-slate-900 dark:text-white">₹2,000 <span className="text-[10px] font-normal text-slate-500">/माह</span></span>
              <span className="font-black font-mono text-purple-600 bg-purple-50 dark:bg-purple-950/60 px-1.5 py-0.5 rounded border border-purple-200">₹70 /दिन</span>
            </div>
            <span className="text-[10px] text-slate-500 block">फुल कॉम्प्रिहेंसिव टैक्सी बीमा</span>
          </div>

          {/* 4. Daily CNG Cost */}
          <div className="bg-slate-50 dark:bg-slate-950/60 p-3 rounded-md border border-slate-200/80 dark:border-slate-800 space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-700 dark:text-slate-300">⛽ CNG ईंधन खर्च</span>
              <Badge className="text-[9px] font-extrabold bg-emerald-100 text-emerald-700 border-0">रनिंग फ्यूल</Badge>
            </div>
            <div className="flex items-baseline justify-between pt-1">
              <span className="text-base font-black font-mono text-slate-900 dark:text-white">₹13,500 <span className="text-[10px] font-normal text-slate-500">/माह</span></span>
              <span className="font-black font-mono text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-200">₹450 /दिन</span>
            </div>
            <span className="text-[10px] text-slate-500 block">दैनिक औसत रनिंग 100-150 KM</span>
          </div>

          {/* 5. Daily Driving / Operator Rent Cost */}
          <div className="bg-slate-50 dark:bg-slate-950/60 p-3 rounded-md border border-slate-200/80 dark:border-slate-800 space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-700 dark:text-slate-300">👨‍✈️ चालक खर्च / ड्राइविंग दैनिक</span>
              <Badge className="text-[9px] font-extrabold bg-teal-100 text-teal-700 border-0">दैनिक देय</Badge>
            </div>
            <div className="flex items-baseline justify-between pt-1">
              <span className="text-base font-black font-mono text-slate-900 dark:text-white">₹19,500 <span className="text-[10px] font-normal text-slate-500">/माह</span></span>
              <span className="font-black font-mono text-teal-600 bg-teal-50 dark:bg-teal-950/60 px-1.5 py-0.5 rounded border border-teal-200">₹600 - ₹700 /दिन</span>
            </div>
            <span className="text-[10px] text-slate-500 block">चालक देय / किराया (औसत ₹650 /दिन)</span>
          </div>

          {/* 6. Driver Platform Pass */}
          <div className="bg-slate-50 dark:bg-slate-950/60 p-3 rounded-md border border-slate-200/80 dark:border-slate-800 space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-700 dark:text-slate-300">📱 प्लेटफॉर्म पास (Rapido/Uber)</span>
              <Badge className="text-[9px] font-extrabold bg-indigo-100 text-indigo-700 border-0">सब्सक्रिप्शन</Badge>
            </div>
            <div className="flex items-baseline justify-between pt-1">
              <span className="text-base font-black font-mono text-slate-900 dark:text-white">₹4,500 <span className="text-[10px] font-normal text-slate-500">/माह</span></span>
              <span className="font-black font-mono text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 px-1.5 py-0.5 rounded border border-indigo-200">₹150 /दिन</span>
            </div>
            <span className="text-[10px] text-slate-500 block">रैपिडो व उबर अनिवार्य दैनिक पास</span>
          </div>

        </div>

        {/* Total Cost Summary Bar */}
        <div className="bg-slate-900 text-white p-3.5 rounded-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
          <div>
            <span className="text-slate-400 font-semibold block text-[11px]">कुल मासिक संचालन लागत (Fixed + Running):</span>
            <span className="text-base sm:text-lg font-black font-mono text-amber-400">
              ₹54,950 <span className="text-xs font-normal text-slate-300">/मासिक खर्च</span>
            </span>
          </div>
          <div className="sm:text-right">
            <span className="text-slate-400 font-semibold block text-[11px]">कुल दैनिक खर्च (Breakeven Target):</span>
            <span className="text-base sm:text-lg font-black font-mono text-emerald-400">
              ₹1,835 <span className="text-xs font-normal text-slate-300">/दिन आवश्यक ग्रॉस कमाई</span>
            </span>
          </div>
        </div>
      </div>

      {/* 5. Single Shift Action Card */}
      <div className="bg-white rounded-md border border-slate-200/90 shadow-xs p-5 sm:p-6 space-y-4">
        {viewLog ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              {viewLog.isOffDuty ? (
                <>
                  <div className="flex items-center gap-2">
                    <Badge className="bg-amber-100 text-amber-800 border-0 text-xs font-bold px-2.5 py-0.5">
                      🏖️ {isViewingToday ? 'आज' : formatDateDDMMYYYY(viewDate)} छुट्टी / काम बंद दर्ज है (Holiday / Work Off)
                    </Badge>
                  </div>
                  <h3 className="text-lg font-black text-slate-900">
                    कारण: {viewLog.offDutyReason || 'अवकाश (Off Duty)'}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    मीटर रन: 0 KM • प्लेटफ़ॉर्म कमाई: ₹0 (ऑफ ड्यूटी)
                  </p>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-2">
                    <Badge className="bg-emerald-100 text-emerald-800 border-0 text-xs font-bold px-2.5 py-0.5">
                      ✓ {isViewingToday ? 'आज' : formatDateDDMMYYYY(viewDate)} की शिफ्ट दर्ज है
                    </Badge>
                    <span className="text-xs text-slate-400 font-medium">
                      {viewLog.startKm} → {viewLog.endKm} KM ({viewLog.totalKm} KM)
                    </span>
                  </div>
                  <h3 className="text-lg font-black text-slate-900">
                    कुल कमाई: ₹{viewLog.earnings?.total || 0} • खर्च: ₹{viewLog.expenses?.cng || viewLog.expenses?.total || 0}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    शुद्ध लाभ: <strong className="text-emerald-600 font-bold">₹{viewLog.netProfit || 0}</strong> (Rapido, Ola, Uber, Offline)
                  </p>
                </>
              )}
            </div>
            <Button
              onClick={() => openDailyShiftModal(viewDateStr)}
              variant="outline"
              size="sm"
              className="h-10 rounded-xl border-slate-300 text-slate-700 hover:bg-slate-50 font-bold text-xs gap-1.5 cursor-pointer shrink-0"
            >
              <span>✏️ विवरण बदलें</span>
            </Button>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Badge className="bg-amber-100 text-amber-800 border-0 text-xs font-bold px-2.5 py-0.5">
                  ⚡ {isViewingToday ? 'आज' : formatDateDDMMYYYY(viewDate)} की शिफ्ट बाकी है
                </Badge>
                <span className="text-xs text-slate-400 font-medium">
                  {isViewingToday ? 'आज' : formatDateDDMMYYYY(viewDate)} का रन दर्ज करें
                </span>
              </div>
              <h3 className="text-lg font-black text-slate-900">
                {isViewingToday ? 'आज' : formatDateDDMMYYYY(viewDate)} का मीटर रन व कमाई दर्ज करें
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                स्टार्ट/एंड मीटर रीडिंग, ओला/उबर/रैपिडो कमाई व CNG खर्च का हिसाब 1 मिनट में दर्ज करें।
              </p>
            </div>
            <Button
              onClick={() => openDailyShiftModal(viewDateStr)}
              className="h-11 rounded-xl bg-gradient-to-r from-primary to-indigo-600 hover:from-primary/95 hover:to-indigo-700 text-white font-bold text-xs gap-2 px-5 shadow-md shadow-primary/20 shrink-0 cursor-pointer active:scale-95 transition-all"
            >
              <PlusCircle className="h-4 w-4" />
              <span>+ {isViewingToday ? 'आज' : formatDateDDMMYYYY(viewDate)} का काम दर्ज करें 🚀</span>
            </Button>
          </div>
        )}
      </div>

      {/* 5. At Bottom: Rent Ledger Section (किराया बहीखाता) */}
      <div className="pt-2">
        {dailySettlementView}
      </div>
    </div>
  );

  const dailyRunView = (
    <div className="space-y-6">
      {/* Date Navigator Bar */}
      {renderDateNavigator('card')}

      {/* Selected Date's Shift Card */}
      <Card className="rounded-2xl border border-slate-200/90 shadow-sm bg-white text-slate-800 p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className={cn("h-2.5 w-2.5 rounded-full", viewLog ? "bg-emerald-500" : "bg-amber-500 animate-pulse")} />
              <p className="text-[10px] font-bold uppercase tracking-wider text-primary">Daily Running & Income Log</p>
              <span className="text-[11px] font-mono font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                {formatDateDDMMYYYY(viewDate)}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900">
              {viewLog ? `${isViewingToday ? "आज" : formatDateDDMMYYYY(viewDate)} की शिफ्ट दर्ज है ✓` : `${isViewingToday ? "आज" : formatDateDDMMYYYY(viewDate)} की शिफ्ट बाकी है (Pending)`}
            </h2>
            <p className="text-xs text-slate-500 font-medium">
              वाहन: <span className="text-slate-900 font-mono font-bold">{driverData?.vehicle?.registrationNumber || session?.user?.assignedVehicleReg || 'MP09DS6685'}</span> ({driverData?.vehicle?.make || 'Maruti Suzuki'} {driverData?.vehicle?.model || 'Swift Dzire'})
            </p>
          </div>

          <Button
            onClick={() => openDailyShiftModal(viewDateStr)}
            className="rounded-xl bg-primary hover:bg-primary/90 text-white font-bold h-11 px-5 shadow-md shadow-primary/20 shrink-0 text-xs cursor-pointer active:scale-95 transition-all"
          >
            <PlusCircle className="h-4 w-4 mr-2" />
            {viewLog ? `${isViewingToday ? "आज" : formatDateDDMMYYYY(viewDate)} का हिसाब अपडेट करें` : `+ ${isViewingToday ? "आज" : formatDateDDMMYYYY(viewDate)} का काम दर्ज करें`}
          </Button>
        </div>

        {viewLog && (
          <div className="mt-6 pt-6 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/60">
              <p className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Meter Run</p>
              <p className="text-xl font-black text-slate-900 mt-1">{viewLog.totalKm} KM</p>
              <p className="text-[10px] text-slate-500 font-mono mt-0.5">{viewLog.startKm} → {viewLog.endKm}</p>
            </div>
            <div className="bg-emerald-50/60 p-4 rounded-xl border border-emerald-100">
              <p className="text-[10px] font-bold uppercase text-emerald-600 tracking-wider">Gross Earnings</p>
              <p className="text-xl font-black text-emerald-700 mt-1">₹{Number(viewLog.earnings?.total || 0).toLocaleString('en-IN')}</p>
              <p className="text-[10px] text-emerald-600 mt-0.5">Rapido/Ola/Uber/Offline</p>
            </div>
            <div className="bg-rose-50/60 p-4 rounded-xl border border-rose-100">
              <p className="text-[10px] font-bold uppercase text-rose-500 tracking-wider">Day Expenses</p>
              <p className="text-xl font-black text-rose-700 mt-1">₹{Number(viewLog.expenses?.total || viewLog.expenses?.cng || 0).toLocaleString('en-IN')}</p>
              <p className="text-[10px] text-rose-600 mt-0.5">CNG, Puncture, Toll</p>
            </div>
            <div className="bg-purple-50/60 p-4 rounded-xl border border-purple-100">
              <p className="text-[10px] font-bold uppercase text-purple-600 tracking-wider">Net Shift Profit</p>
              <p className="text-xl font-black text-purple-700 mt-1">₹{Number(viewLog.netProfit || 0).toLocaleString('en-IN')}</p>
              <Badge className={cn("border-0 text-[9px] font-bold uppercase mt-1", viewLog.targetAchieved ? "bg-emerald-500 text-white" : "bg-slate-200 text-slate-700")}>
                {viewLog.targetAchieved ? "लक्ष्य पूरा ✓" : "सामान्य"}
              </Badge>
            </div>
          </div>
        )}
      </Card>

      {/* Shifts History Log */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200/90 overflow-hidden">
        <div className="p-6 border-b border-slate-50 flex items-center justify-between bg-slate-50/40">
          <div>
            <h3 className="font-black text-slate-900 flex items-center gap-2 text-base">
              <Gauge className="h-5 w-5 text-primary" /> Shift Running History ({myDailyLogs.length})
            </h3>
            <p className="text-xs text-slate-400 font-medium mt-0.5">Kilometers, platform revenue, and expenses audit log</p>
          </div>
          <Button
            size="sm"
            onClick={openDailyShiftModal}
            className="rounded-xl bg-slate-900 text-white text-xs font-bold h-9"
          >
            + Add Shift
          </Button>
        </div>

        <div className="divide-y divide-slate-100">
          {myDailyLogs.length > 0 ? (
            myDailyLogs.map((log: any, idx: number) => {
              const hasProofs = log.screenshots?.ola || log.screenshots?.uber || log.screenshots?.rapido || (log.screenshots?.general && log.screenshots.general.length > 0)
              return (
                <div key={log._id || idx} className="p-6 hover:bg-slate-50/50 transition-colors space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        "h-12 w-12 rounded-2xl flex flex-col items-center justify-center shrink-0",
                        log.isOffDuty ? "bg-amber-100 text-amber-800" : "bg-indigo-50 text-indigo-700"
                      )}>
                        {log.isOffDuty ? (
                          <span className="text-xl">🏖️</span>
                        ) : (
                          <>
                            <Gauge className="h-5 w-5" />
                            <span className="text-[9px] font-black">{log.totalKm}k</span>
                          </>
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-black text-slate-900 text-base">
                            {log.date ? formatDateDDMMYYYY(log.date) : 'Recent Shift'}
                          </p>
                          {(Number(log.workingSeconds) > 0 || Number(log.workingMinutes) > 0) && (
                            <Badge className="bg-indigo-100 text-indigo-800 border-0 text-[10px] font-black gap-1">
                              <Timer className="h-3 w-3" />
                              <span>{formatWorkingHours(Number(log.workingSeconds) > 0 ? log.workingSeconds : log.workingMinutes, !(Number(log.workingSeconds) > 0))}</span>
                            </Badge>
                          )}
                          {log.isOffDuty ? (
                            <Badge className="bg-amber-100 text-amber-800 border-0 text-[9px] font-black">🏖️ HOLIDAY / OFF DUTY</Badge>
                          ) : log.targetAchieved ? (
                            <Badge className="bg-emerald-50 text-emerald-600 border-0 text-[9px] font-black">TARGET MET</Badge>
                          ) : (
                            <Badge className="bg-rose-50 text-rose-500 border-0 text-[9px] font-black">SHORTFALL</Badge>
                          )}
                        </div>
                        {log.isOffDuty ? (
                          <p className="text-xs text-amber-700 font-semibold mt-0.5">
                            अवकाश कारण: {log.offDutyReason || 'छुट्टी / काम बंद (Work Off)'}
                          </p>
                        ) : (
                          <p className="text-xs text-slate-400 font-mono">
                            Meter: {log.startKm?.toLocaleString()} KM → {log.endKm?.toLocaleString()} KM ({log.totalKm} KM run)
                            {log.dutyStartTime && log.dutyEndTime ? ` • 🕒 ${formatTime12hIST(log.dutyStartTime)} – ${formatTime12hIST(log.dutyEndTime)}` : ''}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-4 text-right">
                      <div>
                        <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Net Profit</p>
                        <p className={cn("text-xl font-black", log.isOffDuty ? "text-slate-400" : "text-emerald-600")}>
                          {log.isOffDuty ? "₹0 (Off)" : `₹${(log.netProfit || 0).toLocaleString('en-IN')}`}
                        </p>
                      </div>
                      {hasProofs && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setActiveLogProof(log);
                            setActiveProofUrl(log.screenshots?.ola || log.screenshots?.uber || log.screenshots?.rapido || log.screenshots?.general?.[0] || null);
                            setShowProofView(true);
                          }}
                          className="h-10 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs"
                          title="View Proofs"
                        >
                          <ImageIcon className="h-4 w-4 mr-1 text-primary" /> Proofs
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Breakdown details */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50/70 p-4 rounded-2xl text-xs font-medium">
                    <div>
                      <p className="text-[10px] text-slate-400 uppercase font-black">Gross Earnings</p>
                      <p className="font-black text-slate-800 text-sm mt-0.5">₹{(log.earnings?.total || 0).toLocaleString('en-IN')}</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {log.earnings?.rapido ? `Rapido ₹${log.earnings.rapido} ` : ''}
                        {log.earnings?.ola ? `Ola ₹${log.earnings.ola} ` : ''}
                        {log.earnings?.uber ? `Uber ₹${log.earnings.uber} ` : ''}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400 uppercase font-black">Fuel (CNG)</p>
                      <p className="font-black text-rose-500 text-sm mt-0.5">₹{log.expenses?.cng || 0}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400 uppercase font-black">Puncture & Repairs</p>
                      <p className="font-bold text-slate-700 text-sm mt-0.5">₹{(log.expenses?.puncture || 0) + (log.expenses?.maintenance || 0)}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400 uppercase font-black">Toll & Other</p>
                      <p className="font-bold text-slate-700 text-sm mt-0.5">₹{(log.expenses?.toll || 0) + (log.expenses?.other || 0)}</p>
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-center py-14 px-4 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
              <div className="text-4xl mb-2.5">🚖</div>
              <p className="font-black text-slate-800 text-sm">कोई शिफ्ट रिकॉर्ड उपलब्ध नहीं है (No Data Available)</p>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                पोर्टल तैयार है। आज की शिफ्ट पूरी होने पर मीटर रीडिंग, प्लेटफ़ॉर्म कमाई व CNG खर्च का हिसाब दर्ज करें।
              </p>
              <div className="mt-4">
                <Button
                  onClick={openDailyShiftModal}
                  className="h-9 px-4 rounded-xl bg-primary hover:bg-primary/90 text-white font-bold text-xs shadow-sm cursor-pointer gap-1.5"
                >
                  <PlusCircle className="h-4 w-4" />
                  <span>+ आज का काम दर्ज करें</span>
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const challansView = (
    <div className="space-y-6">
      {/* Challans Header Card - Light Tone */}
      <Card className="rounded-2xl border border-rose-200/90 shadow-sm bg-white text-slate-800 p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Badge className="bg-rose-100 text-rose-700 border-0 text-[10px] font-bold uppercase px-2.5 py-0.5">
                ट्रैफिक चालान (Traffic Challans)
              </Badge>
              <span className="text-slate-400 text-xs font-medium">• Parivahan MP RTO</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900">वाहन ट्रैफिक चालान रिकॉर्ड</h2>
            <p className="text-xs text-slate-500 font-medium">
              आवंटित कार: <span className="font-mono text-slate-900 font-bold">{driverData?.vehicle?.registrationNumber || session?.user?.assignedVehicleReg || 'MP09DS6685'}</span>
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
            <Button
              asChild
              variant="outline"
              className="rounded-xl border-slate-200 text-slate-700 hover:bg-slate-50 font-bold h-10 text-xs"
            >
              <a href="https://echallan.parivahan.gov.in/" target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-4 w-4 mr-1.5" /> Parivahan E-Challan Portal
              </a>
            </Button>
          </div>
        </div>

        <div className="mt-6 pt-6 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
          <div className="bg-rose-50/70 p-4 rounded-xl border border-rose-100">
            <p className="text-[10px] font-bold uppercase text-rose-600 tracking-wider">पेंडिंग चालान राशि</p>
            <p className="text-2xl font-black text-rose-700 mt-1">₹{pendingChallanTotal.toLocaleString('en-IN')}</p>
            <p className="text-[10px] text-rose-600 mt-0.5">{pendingChallans.length} चालान भुगतान योग्य</p>
          </div>
          <div className="bg-emerald-50/70 p-4 rounded-xl border border-emerald-100">
            <p className="text-[10px] font-bold uppercase text-emerald-600 tracking-wider">निपटारे किए गए चालान</p>
            <p className="text-2xl font-black text-emerald-700 mt-1">{myChallans.filter((c: any) => c.status === 'paid').length}</p>
            <p className="text-[10px] text-emerald-600 mt-0.5">भुगतान रसीद सुरक्षित</p>
          </div>
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/60 col-span-2 sm:col-span-1">
            <p className="text-[10px] font-bold uppercase text-slate-500 tracking-wider">नियम अनुपालन</p>
            <p className="text-lg font-black text-slate-800 mt-1">
              {pendingChallanTotal === 0 ? "कोई चालान नहीं ✓" : `${pendingChallans.length} चालान बाकी`}
            </p>
          </div>
        </div>
      </Card>

      {/* Challans List */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200/90 overflow-hidden">
        <div className="p-6 border-b border-slate-50 flex items-center justify-between bg-slate-50/40">
          <h3 className="font-black text-slate-900 flex items-center gap-2 text-base">
            <ShieldAlert className="h-5 w-5 text-rose-500" /> Challans on Your Vehicle ({myChallans.length})
          </h3>
          <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">
            Vehicle: {driverData?.vehicle?.registrationNumber || 'Fleet Vehicle'}
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {myChallans.length > 0 ? (
            myChallans.map((ch: any, idx: number) => (
              <div key={ch._id || idx} className="p-6 hover:bg-slate-50/50 transition-colors space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <p className="font-black text-slate-900 font-mono text-sm tracking-wide">#{ch.challanNumber}</p>
                      {ch.status === 'paid' ? (
                        <Badge className="bg-emerald-50 text-emerald-600 border-0 text-[9px] font-black">SETTLED</Badge>
                      ) : (
                        <Badge className="bg-rose-50 text-rose-600 border-0 text-[9px] font-black animate-pulse">PENDING PAYMENT</Badge>
                      )}
                    </div>
                    <p className="text-sm font-bold text-slate-700">{ch.violation}</p>
                    <p className="text-xs text-slate-400 flex items-center gap-1">
                      <span>📍 {ch.location}</span>
                      <span>• {ch.date ? format(new Date(ch.date), 'dd MMM yyyy') : ''}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-4 text-right">
                    <div>
                      <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Fine Amount</p>
                      <p className="text-2xl font-black text-rose-600">₹{(ch.amount || 0).toLocaleString('en-IN')}</p>
                    </div>
                    {ch.challanDocument && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-10 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs"
                        asChild
                      >
                        <a href={ch.challanDocument} target="_blank" rel="noopener noreferrer">
                          <Eye className="h-4 w-4 mr-1" /> Notice
                        </a>
                      </Button>
                    )}
                  </div>
                </div>

                {ch.notes && (
                  <p className="text-xs text-slate-500 bg-slate-50 p-3 rounded-xl border border-slate-100 italic">
                    Note: {ch.notes}
                  </p>
                )}
              </div>
            ))
          ) : (
            <div className="text-center py-16">
              <CheckCircle className="h-10 w-10 text-emerald-400 mx-auto mb-2" />
              <p className="font-black text-slate-700">No traffic challans on record</p>
              <p className="text-xs text-slate-400 mt-1">Your vehicle clean record has no pending traffic penalties.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );


  // ----------------------------------------------------
  // VEHICLE SERVICE BOOK VIEW
  // ----------------------------------------------------
  const serviceBookView = (
    <div className="space-y-5 animate-in fade-in slide-in-from-bottom-2 duration-300 pb-12 w-full">
      {/* Header Banner */}
      <div className="bg-gradient-to-br from-amber-500/10 via-orange-50 to-amber-50/40 border border-amber-200/80 p-5 sm:p-6 rounded-2xl shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Badge className="bg-amber-600 text-white border-0 text-[10px] font-black uppercase px-2 py-0.5">
                Service History
              </Badge>
              <span className="text-xs text-amber-800 font-bold font-mono">
                🚖 {driverData?.vehicle?.registrationNumber || session?.user?.assignedVehicleReg || 'MP09DS6685'}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 leading-tight">
              🛠️ गाड़ी सर्विस बुक (Vehicle Service Book)
            </h2>
            <p className="text-xs text-slate-600 font-medium mt-0.5">
              सर्विस तारीख, किलोमीटर रन, बदले गए पार्ट्स व आगामी सर्विस शेड्यूल
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Button
              onClick={() => {
                setStatsEditForm({
                  currentReading: String(serviceStats.currentReading),
                  lastServiceKm: String(serviceStats.lastServiceKm),
                  serviceInterval: String(serviceStats.serviceInterval || 10000)
                });
                setShowEditServiceStatsModal(true);
              }}
              variant="outline"
              className="h-10 px-3.5 rounded-xl border-amber-300 text-amber-900 bg-white/90 hover:bg-white font-bold text-xs shadow-xs flex items-center gap-1.5 cursor-pointer shrink-0"
              title="वर्तमान मीटर व पिछली सर्विस रीडिंग एडिट करें"
            >
              <Pencil className="h-3.5 w-3.5 text-amber-700" />
              <span>रीडिंग एडिट करें</span>
            </Button>

            <Button
              onClick={() => setShowAddServiceModal(true)}
              className="h-10 px-4 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white font-bold text-xs shadow-md shadow-amber-600/20 flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>+ नई सर्विस दर्ज करें</span>
            </Button>
          </div>
        </div>

        {/* Status Metrics Bar with Quick Edit Buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
          {/* 1. Current Meter */}
          <div className="bg-white p-3 rounded-xl border border-amber-100 shadow-xs relative group">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-black uppercase text-slate-400">वर्तमान मीटर</p>
              <button
                type="button"
                onClick={() => {
                  setStatsEditForm({
                    currentReading: String(serviceStats.currentReading),
                    lastServiceKm: String(serviceStats.lastServiceKm),
                    serviceInterval: String(serviceStats.serviceInterval || 10000)
                  });
                  setShowEditServiceStatsModal(true);
                }}
                className="h-6 w-6 rounded-md bg-amber-50 hover:bg-amber-100 text-amber-700 flex items-center justify-center transition-all cursor-pointer"
                title="वर्तमान मीटर रीडिंग बदलें"
              >
                <Pencil className="h-3 w-3" />
              </button>
            </div>
            <p className="text-base font-black text-slate-900 mt-1 font-mono">
              {Number(serviceStats.currentReading).toLocaleString('en-IN')} KM
            </p>
          </div>

          {/* 2. Last Service */}
          <div className="bg-white p-3 rounded-xl border border-amber-100 shadow-xs relative group">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-black uppercase text-slate-400">पिछली सर्विस</p>
              <button
                type="button"
                onClick={() => {
                  setStatsEditForm({
                    currentReading: String(serviceStats.currentReading),
                    lastServiceKm: String(serviceStats.lastServiceKm),
                    serviceInterval: String(serviceStats.serviceInterval || 10000)
                  });
                  setShowEditServiceStatsModal(true);
                }}
                className="h-6 w-6 rounded-md bg-amber-50 hover:bg-amber-100 text-amber-700 flex items-center justify-center transition-all cursor-pointer"
                title="पिछली सर्विस रीडिंग बदलें"
              >
                <Pencil className="h-3 w-3" />
              </button>
            </div>
            <p className="text-base font-black text-slate-900 mt-1 font-mono">
              {Number(serviceStats.lastServiceKm).toLocaleString('en-IN')} KM
            </p>
          </div>

          {/* 3. Next Service Due */}
          <div className="bg-white p-3 rounded-xl border border-amber-100 shadow-xs">
            <p className="text-[10px] font-black uppercase text-slate-400">अगली सर्विस ड्यू</p>
            <p className="text-base font-black text-amber-600 mt-1 font-mono">
              {Number(nextServiceKm).toLocaleString('en-IN')} KM
            </p>
          </div>

          {/* 4. Remaining KM */}
          <div className="bg-white p-3 rounded-xl border border-amber-100 shadow-xs">
            <p className="text-[10px] font-black uppercase text-slate-400">सर्विस तक बाकी</p>
            <p className={cn(
              "text-base font-black mt-1 font-mono",
              remainingServiceKm <= 1000 ? "text-rose-600" : remainingServiceKm <= 3000 ? "text-amber-600" : "text-emerald-600"
            )}>
              {Number(remainingServiceKm).toLocaleString('en-IN')} KM
            </p>
          </div>
        </div>
      </div>

      {/* Service Records Timeline */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-500">
            विगत सर्विस रिकॉर्ड्स (Past Services - {serviceRecords.length})
          </h3>
        </div>

        {serviceRecords.map((record: any, idx: number) => (
          <div key={record.id || idx} className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3 hover:border-amber-300 transition-all">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm sm:text-base font-black text-slate-900">
                    📅 {format(parseISO(record.date), 'dd MMMM yyyy')}
                  </span>
                  <Badge className="bg-sky-100 text-sky-800 border-0 font-extrabold text-[10px] px-2 py-0 font-mono">
                    ⏱️ {Number(record.serviceKm).toLocaleString('en-IN')} KM
                  </Badge>
                </div>
                <p className="text-xs text-slate-500 font-semibold mt-0.5 flex items-center gap-1.5">
                  <span>🏪 {record.serviceStationName}</span>
                  {record.serviceStationPhone && (
                    <a href={`tel:${record.serviceStationPhone}`} className="text-primary hover:underline font-bold flex items-center gap-0.5">
                      <Phone className="h-3 w-3" /> {record.serviceStationPhone}
                    </a>
                  )}
                </p>
              </div>

              <div className="text-right shrink-0">
                <span className="text-base sm:text-lg font-black text-slate-900">
                  ₹{Number(record.cost).toLocaleString('en-IN')}
                </span>
                <p className="text-[10px] text-slate-400 font-bold uppercase">कुल बिल</p>
              </div>
            </div>

            {/* Work Done Details */}
            <div className="space-y-1.5">
              <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                किए गए काम व रिपेयर (Work Done):
              </p>
              <div className="bg-slate-50/80 p-3 rounded-xl border border-slate-100 text-xs font-semibold text-slate-800 leading-relaxed">
                {record.workDone}
              </div>
            </div>

            {/* Next Service Milestone */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
              <div className="flex items-center gap-1.5 text-amber-800 font-bold bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-100">
                <Clock className="h-3.5 w-3.5 text-amber-600" />
                <span>अगली सर्विस: <strong>{Number(record.nextServiceKm).toLocaleString('en-IN')} KM</strong> {record.nextServiceDate ? `(${format(parseISO(record.nextServiceDate), 'dd MMM yyyy')})` : ''}</span>
              </div>
              <button
                onClick={async () => {
                  const recId = record._id || record.id
                  setServiceRecords(prev => prev.filter(r => (r._id || r.id) !== recId))
                  if (recId) {
                    try { await fetch(`/api/service-records?id=${recId}`, { method: 'DELETE' }) } catch {}
                  }
                }}
                className="text-xs text-rose-500 hover:text-rose-700 font-bold flex items-center gap-1 hover:underline cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" /> रिकॉर्ड हटाएं
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  // ----------------------------------------------------
  // CREDIT CARD SPENDS VIEW (Clean & Text-Free)
  // ----------------------------------------------------
  const totalCardSpend = cardSpends.reduce((acc, c) => acc + (Number(c.amount) || 0), 0);

  const creditCardView = (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300 pb-12 w-full">
      {/* Top Action Bar with Back on Left and Cross on Right */}
      <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between gap-2 sm:gap-3">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setActiveTab('overview')}
            className="h-8 w-8 rounded-lg text-slate-600 hover:bg-slate-100 shrink-0 cursor-pointer"
            title="वापस जाएं (Back)"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl bg-pink-50 text-pink-600 flex items-center justify-center text-lg sm:text-xl shrink-0">
            💳
          </div>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-black text-slate-900 leading-tight truncate">
              क्रेडिट कार्ड खर्च (Jupiter CSB Bank)
            </h2>
            <p className="text-[11px] font-semibold text-slate-400 truncate">
              बिल साइकिल: 26th — 11th
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <Button
            onClick={() => setShowAddSpendModal(true)}
            className="h-8 sm:h-9 px-3 sm:px-3.5 rounded-lg bg-pink-600 hover:bg-pink-700 text-white font-bold text-xs shadow-xs flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>नया खर्च</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setActiveTab('overview')}
            className="h-8 w-8 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 shrink-0 cursor-pointer"
            title="बंद करें (Close)"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* 3 Metric Pills */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="bg-white p-3 rounded-xl border border-slate-200/90 shadow-2xs text-center">
          <p className="text-[10px] font-bold uppercase text-slate-400">कुल खर्च</p>
          <p className="text-base sm:text-lg font-black text-slate-900 font-mono mt-0.5">
            ₹{totalCardSpend.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="bg-white p-3 rounded-xl border border-slate-200/90 shadow-2xs text-center">
          <p className="text-[10px] font-bold uppercase text-slate-400">बिल तारीख</p>
          <p className="text-base sm:text-lg font-black text-pink-600 font-mono mt-0.5">
            26 तारीख
          </p>
        </div>
        <div className="bg-white p-3 rounded-xl border border-slate-200/90 shadow-2xs text-center">
          <p className="text-[10px] font-bold uppercase text-slate-400">अंतिम देय</p>
          <p className="text-base sm:text-lg font-black text-purple-700 font-mono mt-0.5">
            11 तारीख
          </p>
        </div>
      </div>

      {/* Spends List / Clean Empty State */}
      <div className="bg-white rounded-xl shadow-2xs border border-slate-200/90 overflow-hidden">
        <div className="p-3.5 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
          <h3 className="font-extrabold text-xs text-slate-900 flex items-center gap-1.5">
            <span>📋</span> खर्च विवरण ({cardSpends.length})
          </h3>
          <span className="text-xs font-black text-pink-700 font-mono">
            ₹{totalCardSpend.toLocaleString('en-IN')}
          </span>
        </div>

        {cardSpends.length === 0 ? (
          <div className="py-12 px-4 text-center">
            <div className="text-3xl mb-2">💳</div>
            <p className="font-black text-slate-800 text-sm">
              कोई कार्ड खर्च दर्ज नहीं है (No Data Available)
            </p>
            <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
              गाड़ी के लिए क्रेडिट कार्ड से किया गया कोई भी खर्च (ईंधन, फास्टैग, मेंटेनेंस) यहाँ दर्ज करें।
            </p>
            <Button
              onClick={() => setShowAddSpendModal(true)}
              className="mt-3.5 h-8 px-3.5 rounded-lg bg-pink-600 hover:bg-pink-700 text-white font-bold text-xs gap-1.5 cursor-pointer shadow-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>+ नया खर्च दर्ज करें</span>
            </Button>
          </div>
        ) : (
          <div className="w-full overflow-hidden">
            <table className="w-full table-fixed text-left text-xs">
              <thead className="bg-slate-50/80 border-b border-slate-200">
                <tr>
                  <th className="w-[30%] px-3 py-2.5 font-bold uppercase text-[10px] text-slate-500">तारीख</th>
                  <th className="w-[45%] px-3 py-2.5 font-bold uppercase text-[10px] text-slate-500">विवरण</th>
                  <th className="w-[25%] px-3 py-2.5 font-bold uppercase text-[10px] text-slate-500 text-right">राशि</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {cardSpends.map((item: any, i: number) => (
                  <tr key={item.id || i} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-3 py-2.5">
                      <p className="font-bold text-xs text-slate-800">
                        {formatDateDDMMYYYY(item.date)}
                      </p>
                      <p className="text-[10px] text-slate-400 truncate">{item.cardName}</p>
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="font-medium text-xs text-slate-900 leading-snug">
                        {item.purpose}
                      </p>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <span className="font-black text-xs text-pink-700 font-mono">
                        ₹{Number(item.amount).toLocaleString('en-IN')}
                      </span>
                      <button
                        onClick={async () => {
                          const itemToDelete = item;
                          setCardSpends(prev => prev.filter(c => c.id !== item.id && c._id !== item._id));
                          try {
                            const targetId = itemToDelete._id || itemToDelete.id;
                            if (targetId && !String(targetId).startsWith('cc-')) {
                              await fetch(`/api/credit-cards/spends/${targetId}`, { method: 'DELETE' });
                            }
                          } catch (err) {
                            console.error('Failed to delete card spend from server:', err);
                          }
                        }}
                        className="block text-[10px] text-slate-400 hover:text-rose-500 font-bold ml-auto mt-0.5 cursor-pointer"
                      >
                        हटाएं
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );

  const recentLogins = Array.isArray(driverData?.recentLogins) ? driverData.recentLogins : [];

  const recentLoginsView = (
    <div className="space-y-4 pb-6">
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4">
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
              <Smartphone className="h-4.5 w-4.5 text-cyan-600 shrink-0" />
              <span>रीसेंट लॉगिन (Recent Login)</span>
            </h2>
            <p className="text-[11px] font-semibold text-slate-500 mt-0.5">
              आपके खाते में हुए लॉगिन — डिवाइस का नाम, दिन व समय
            </p>
          </div>
          <Badge className="bg-cyan-50 text-cyan-700 border border-cyan-200 text-[10px] font-black shrink-0">
            {recentLogins.length} लॉगिन
          </Badge>
        </div>

        {/* Persistent Session Assurance Banner */}
        <div className="mt-3 rounded-xl bg-emerald-50/90 border border-emerald-200/90 p-3 flex items-start gap-2.5">
          <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
          <div className="text-[11px] leading-snug text-emerald-900">
            <p className="font-black">परमानेंट लॉगिन सेशन सक्रिय (Auto-Stay Logged In)</p>
            <p className="font-medium text-emerald-800 mt-0.5">
              जब तक आप खुद लॉगआउट (Logout) बटन नहीं दबाते, ऐप बंद करके दोबारा खोलने पर भी आपसे बार-बार लॉगिन नहीं मांगेगा।
            </p>
          </div>
        </div>

        {recentLogins.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <div className="h-11 w-11 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <Smartphone className="h-5 w-5" />
            </div>
            <p className="text-xs font-bold text-slate-600">अभी तक कोई लॉगिन रिकॉर्ड नहीं है</p>
            <p className="text-[11px] text-slate-400">अगले लॉगिन से डिवाइस नाम, दिन और समय यहाँ दिखेगा।</p>
          </div>
        ) : (
          <div className="mt-3 space-y-2.5">
            {recentLogins.map((item: any, idx: number) => (
              <div
                key={item._id || `${item.loginAt}-${idx}`}
                className={cn(
                  "rounded-xl border p-3 transition-colors",
                  idx === 0
                    ? "bg-cyan-50/60 border-cyan-200/90"
                    : "bg-slate-50/70 border-slate-200/70"
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-black text-slate-900 break-words">
                        {item.deviceName || 'Mobile / Browser'}
                      </span>
                      {idx === 0 && (
                        <Badge className="bg-emerald-600 text-white text-[9px] font-black px-1.5 py-0 h-4 shrink-0">
                          वर्तमान सेशन
                        </Badge>
                      )}
                    </div>
                    <p className="text-[11px] font-bold text-slate-600 mt-1 flex items-center gap-1.5">
                      <Clock className="h-3 w-3 text-cyan-600 shrink-0" />
                      <span>{formatFullDayDateTime(item.loginAt)}</span>
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  const menuItems = [
    { 
      id: 'overview', 
      label: 'डैशबोर्ड (Dashboard)', 
      emoji: '📊', 
      desc: 'कमाई, रन व किराया बहीखाता',
      icon: TrendingUp, 
      color: 'bg-purple-100 text-purple-700' 
    },
    { 
      id: 'shiftModal', 
      label: 'आज का काम दर्ज करें', 
      emoji: '⚡', 
      desc: 'मीटर रीडिंग, कमाई व CNG खर्च',
      icon: PlusCircle, 
      color: 'bg-emerald-100 text-emerald-700',
      isAction: true 
    },
    { 
      id: 'dailyRun', 
      label: 'दैनिक रन व कमाई', 
      emoji: '⏱️', 
      desc: 'पिछली शिफ्ट्स व रन हिस्ट्री',
      icon: Gauge, 
      color: 'bg-blue-100 text-blue-700' 
    },
    { 
      id: 'vehicle', 
      label: 'मेरी गाड़ी (My Cab)', 
      emoji: '🚖', 
      desc: 'गाड़ी विवरण, RC व दस्तावेज',
      icon: Car, 
      color: 'bg-amber-100 text-amber-700' 
    },
    { 
      id: 'serviceBook', 
      label: 'गाड़ी सर्विस बुक (Service Book)', 
      emoji: '🛠️', 
      desc: 'सर्विस तारीख, KM, काम व अगली सर्विस',
      icon: Wrench, 
      color: 'bg-orange-100 text-orange-700' 
    },
    { 
      id: 'creditCard', 
      label: 'क्रेडिट कार्ड खर्च (Credit Card)', 
      emoji: '💳', 
      desc: 'खर्च ट्रैकर, बिल तारीख 26 व देय 11',
      icon: CreditCard, 
      color: 'bg-pink-100 text-pink-700' 
    },
    { 
      id: 'documents', 
      label: 'कागजात (Documents)', 
      emoji: '📄', 
      desc: 'आधार, ड्राइविंग लाइसेंस व KYC',
      icon: FileText, 
      color: 'bg-teal-100 text-teal-700' 
    },
    { 
      id: 'challans', 
      label: 'ट्रैफिक चालान', 
      emoji: '🚨', 
      desc: 'चालान पेनल्टी व रसीद',
      icon: ShieldAlert, 
      color: 'bg-rose-100 text-rose-700',
      badge: pendingChallans.length > 0 ? `${pendingChallans.length} पेंडिंग` : undefined 
    },
    { 
      id: 'ledger', 
      label: 'कार EMI व लेज़र (Car EMI Ledger)', 
      emoji: '📒', 
      desc: 'दैनिक ₹465 EMI व रसीद अपलोड',
      icon: Wallet, 
      color: 'bg-indigo-100 text-indigo-700' 
    },
    { 
      id: 'loan', 
      label: 'गाड़ी लोन व EMI (Loan Tracker)', 
      emoji: '💳', 
      desc: 'मासिक ₹13,950 EMI व लोन स्थिति',
      icon: History, 
      color: 'bg-violet-100 text-violet-700' 
    },
    { 
      id: 'recentLogins', 
      label: 'रीसेंट लॉगिन (Recent Login)', 
      emoji: '📱', 
      desc: 'डिवाइस नाम, दिन व लॉगिन समय',
      icon: Smartphone, 
      color: 'bg-cyan-100 text-cyan-700',
      badge: (driverData?.recentLogins?.length || 0) > 0 ? String(driverData.recentLogins.length) : undefined
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-12 relative overflow-x-clip font-sans">
      {/* Trending Modern Executive Header (Sticky Top Bar on Scroll) */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs px-4 sm:px-8 py-3">
        <div className="flex items-center justify-between gap-3 max-w-5xl mx-auto">
          {/* Driver Identity */}
          <div className="flex items-center gap-3">
            <div 
              className="relative group/avatar cursor-pointer shrink-0" 
              onClick={() => setShowProfilePhotoModal(true)} 
              title="प्रोफ़ाइल फोटो बदलें (Update Profile Picture)"
            >
              {driverPhoto ? (
                <img 
                  src={driverPhoto} 
                  alt={driverName} 
                  className="h-11 w-11 sm:h-12 sm:w-12 rounded-2xl object-cover border-2 border-primary/40 shadow-md shadow-primary/20 hover:scale-105 transition-all" 
                />
              ) : (
                <div className="h-11 w-11 sm:h-12 sm:w-12 rounded-2xl bg-gradient-to-tr from-purple-600 via-indigo-600 to-primary text-white font-black text-base flex items-center justify-center shadow-md shadow-primary/20 hover:scale-105 transition-all">
                  {driverInitials}
                </div>
              )}
              <span className="absolute -bottom-1 -right-1 h-5 w-5 bg-primary text-white rounded-full flex items-center justify-center border-2 border-white shadow-xs group-hover/avatar:scale-110 transition-transform">
                <Camera className="h-2.5 w-2.5" />
              </span>
            </div>
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-black text-slate-900 leading-tight tracking-tight">
                  {session?.user?.name || 'Vinay Dobre'}
                </h1>
                <Badge className="bg-purple-100 text-purple-800 border-0 text-[10px] font-bold px-2 py-0 hidden sm:inline-flex">
                  Cab Vendor
                </Badge>
                {isSyncingBg && (
                  <span
                    className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded-full"
                    title="लाइव डेटा अपडेट हो रहा है"
                  >
                    <RefreshCw className="h-2.5 w-2.5 animate-spin" />
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 font-semibold flex items-center gap-1.5">
                <span className="font-extrabold text-slate-800 font-mono">🚖 {driverData?.vehicle?.registrationNumber || session?.user?.assignedVehicleReg || 'MP09DS6685'}</span>
                <span className="text-slate-400">•</span>
                <span className="text-[11px] text-slate-500 hidden xs:inline">{driverData?.vehicle?.model || 'Swift Dzire'}</span>
              </p>
            </div>
          </div>

          {/* Quick Action + Trending Hamburger */}
          <div className="flex items-center gap-2">
            <Button
              onClick={() => openDailyShiftModal(todayDateStr)}
              className="h-9 sm:h-10 px-3 sm:px-4 rounded-xl bg-gradient-to-r from-primary to-indigo-600 hover:from-primary/95 hover:to-indigo-700 text-white font-bold text-xs shadow-md shadow-primary/20 flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all"
            >
              {hasTodaySubmittedShift ? (
                <>
                  <Pencil className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden xs:inline">आज का हिसाब एडिट करें</span>
                  <span className="xs:hidden">एडिट</span>
                </>
              ) : (
                <>
                  <PlusCircle className="h-4 w-4 shrink-0" />
                  <span className="hidden xs:inline">काम दर्ज करें</span>
                  <span className="xs:hidden">लॉग</span>
                </>
              )}
            </Button>

            {/* Trending Hamburger Button */}
            <button
              onClick={() => setIsMenuOpen(true)}
              aria-label="Open Navigation Menu"
              className="relative h-10 w-10 sm:h-11 sm:w-11 rounded-2xl bg-slate-100 hover:bg-primary/10 text-slate-800 hover:text-primary flex items-center justify-center transition-all border border-slate-200/90 shadow-xs cursor-pointer active:scale-90"
            >
              <Menu className="h-5 w-5" />
              {pendingChallans.length > 0 && (
                <span className="absolute -top-1 -right-1 h-3.5 w-3.5 bg-rose-500 rounded-full border-2 border-white animate-pulse" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Trending Hamburger Drawer */}
      {isMenuOpen && (
        <div className="fixed inset-0 z-50 overscroll-contain">
          {/* Backdrop */}
          <div 
            onClick={() => setIsMenuOpen(false)}
            onTouchMove={(e) => e.preventDefault()}
            onWheel={(e) => e.preventDefault()}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity duration-300 touch-none"
          />

          {/* Drawer Body */}
          <div className="fixed top-0 right-0 bottom-0 w-[84vw] max-w-xs bg-white shadow-2xl z-50 flex flex-col justify-between overflow-y-auto overscroll-contain border-l border-slate-100 animate-in slide-in-from-right duration-300 touch-pan-y">
            {/* Drawer Header (Compact) */}
            <div className="p-3.5 border-b border-slate-100 bg-gradient-to-b from-slate-50 to-white">
              <div className="flex items-center justify-between mb-2">
                <Badge className="bg-primary/10 text-primary border-0 font-extrabold text-[10px] px-2 py-0.5">
                  ✨ वेंडर मेनू (Menu)
                </Badge>
                <button
                  onClick={() => setIsMenuOpen(false)}
                  className="h-7 w-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer transition-all"
                  aria-label="Close menu"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-2.5">
                <div 
                  className="relative group/avatar cursor-pointer shrink-0" 
                  onClick={() => { setIsMenuOpen(false); setShowProfilePhotoModal(true); }}
                  title="प्रोफ़ाइल फोटो बदलें"
                >
                  {driverPhoto ? (
                    <img 
                      src={driverPhoto} 
                      alt={driverName} 
                      className="h-10 w-10 rounded-xl object-cover border border-primary/30 shadow-xs" 
                    />
                  ) : (
                    <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white font-black text-sm flex items-center justify-center shadow-md shadow-primary/20">
                      {driverInitials}
                    </div>
                  )}
                  <span className="absolute -bottom-1 -right-1 h-4 w-4 bg-primary text-white rounded-full flex items-center justify-center border border-white text-[8px]">
                    <Camera className="h-2 w-2" />
                  </span>
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-slate-900 leading-tight">
                    {session?.user?.name || 'Vinay Dobre'}
                  </h3>
                  <p className="text-[11px] font-semibold text-slate-500">
                    🚖 {driverData?.vehicle?.registrationNumber || session?.user?.assignedVehicleReg || 'MP09DS6685'}
                  </p>
                  <p className="text-[10px] font-bold text-emerald-600 mt-0.5 flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    दैनिक EMI: ₹465/दिन • एक्टिव
                  </p>
                </div>
              </div>
            </div>

            {/* PWA Mobile App Install Option */}
            <div className="p-2 border-b border-slate-100 bg-indigo-50/50">
              <button
                type="button"
                onClick={() => {
                  setIsMenuOpen(false);
                  setTimeout(() => {
                    promptInstall();
                  }, 120);
                }}
                className={cn(
                  "w-full flex items-center justify-between p-2.5 rounded-xl transition-all cursor-pointer text-left shadow-2xs border",
                  isInstalled
                    ? "bg-emerald-50 text-emerald-900 border-emerald-200"
                    : "bg-indigo-600 hover:bg-indigo-700 text-white border-indigo-700 shadow-indigo-600/20"
                )}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className={cn(
                    "h-8 w-8 rounded-lg flex items-center justify-center shrink-0",
                    isInstalled ? "bg-emerald-200 text-emerald-900" : "bg-white/20 text-white"
                  )}>
                    {isInstalled ? <CheckCircle2 className="h-4 w-4" /> : <Smartphone className="h-4 w-4" />}
                  </div>
                  <div className="min-w-0 truncate">
                    <p className="text-xs font-black leading-tight truncate">
                      {isInstalled ? '✓ ऐप इंस्टॉल्ड है (Installed)' : '📲 मोबाइल ऐप इंस्टॉल करें'}
                    </p>
                    <p className="text-[10px] font-medium leading-tight opacity-90 truncate">
                      {isInstalled ? 'फुल स्क्रीन मोबाइल मोड एक्टिव' : 'फोन स्क्रीन पर असली ऐप की तरह जोड़ें'}
                    </p>
                  </div>
                </div>
                <Badge className={cn("text-[9px] font-bold px-1.5 py-0.5 shrink-0", isInstalled ? "bg-emerald-600 text-white" : "bg-white text-indigo-700")}>
                  {isInstalled ? 'ACTIVE' : 'INSTALL'}
                </Badge>
              </button>
            </div>

            {/* Menu Items (Compact) */}
            <div className="p-2 space-y-1 flex-1 overflow-y-auto overscroll-contain touch-pan-y">
              {menuItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      if (item.isAction) {
                        openDailyShiftModal();
                      } else {
                        setActiveTab(item.id as any);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }
                      setIsMenuOpen(false);
                    }}
                    className={cn(
                      "w-full flex items-center justify-between p-2 rounded-xl transition-all cursor-pointer text-left group",
                      isActive
                        ? "bg-primary text-white shadow-xs"
                        : "hover:bg-slate-50 text-slate-800"
                    )}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className={cn(
                        "h-8 w-8 rounded-lg flex items-center justify-center text-sm shrink-0",
                        isActive ? "bg-white/20 text-white" : item.color
                      )}>
                        {item.emoji}
                      </div>
                      <div>
                        <p className={cn("text-xs font-bold leading-tight", isActive ? "text-white" : "text-slate-900")}>
                          {item.label}
                        </p>
                        <p className={cn("text-[9px] font-medium leading-tight", isActive ? "text-white/80" : "text-slate-400")}>
                          {item.desc}
                        </p>
                      </div>
                    </div>
                    {item.badge && (
                      <span className="px-1.5 py-0.5 rounded text-[9px] bg-rose-500 text-white font-bold shrink-0">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Drawer Footer (Ultra-Compact) */}
            <div className="p-2.5 border-t border-slate-100 bg-slate-50/80 space-y-1.5 shrink-0">
              {/* Inline Font Size Resizer */}
              <div className="flex items-center justify-between bg-white rounded-lg px-2.5 py-1 border border-slate-200 shadow-2xs text-xs">
                <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                  <Type className="w-3 h-3 text-primary" /> फ़ॉन्ट: <span className="font-mono font-black text-primary">{fontScale}%</span>
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => adjustFontScale(-5)}
                    disabled={fontScale <= 85}
                    className="h-6 w-6 rounded text-xs hover:bg-slate-100 cursor-pointer p-0"
                  >
                    <Minus className="w-3 h-3" />
                  </Button>
                  <button
                    onClick={resetFontScale}
                    className="px-1 text-[10px] font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    110%
                  </button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => adjustFontScale(5)}
                    disabled={fontScale >= 135}
                    className="h-6 w-6 rounded text-xs hover:bg-slate-100 cursor-pointer p-0"
                  >
                    <Plus className="w-3 h-3" />
                  </Button>
                </div>
              </div>

              {/* Compact Logout Button */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setIsMenuOpen(false);
                  setShowLogoutConfirm(true);
                }}
                className="w-full h-8 rounded-lg border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700 text-xs font-bold gap-1.5 cursor-pointer py-0"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>लॉगआउट करें (Sign Out)</span>
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Main Dynamic Container */}
      <div className="px-4 sm:px-6 lg:px-8 mt-4 space-y-6 max-w-5xl mx-auto pb-20">
        {/* Back to Dashboard Button when on Sub-Views */}
        {activeTab !== 'overview' && (
          <div className="flex items-center justify-between pb-1">
            <button
              onClick={() => { setActiveTab('overview'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
              className="inline-flex items-center gap-2 text-xs font-bold text-primary bg-primary/10 hover:bg-primary/20 px-3.5 py-2 rounded-xl transition-all cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>← मुख्य डैशबोर्ड पर जाएं (Back to Dashboard)</span>
            </button>
          </div>
        )}

        {/* Dynamic Viewport */}
        <div className="transition-all duration-300">
          {activeTab === 'overview' && overviewCard}
          {activeTab === 'dailyRun' && dailyRunView}
          {activeTab === 'challans' && challansView}
          {activeTab === 'ledger' && dailySettlementView}
          {activeTab === 'serviceBook' && serviceBookView}
          {activeTab === 'creditCard' && creditCardView}
          {activeTab === 'recentLogins' && recentLoginsView}
        </div>



        {activeTab === 'loan' && (
          <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300 pb-12 w-full">
            {/* 1. Header Card */}
            <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-violet-50 text-violet-700 flex items-center justify-center text-xl shrink-0">
                  💳
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base sm:text-lg font-black text-slate-900 leading-tight">
                      गाड़ी लोन व EMI विवरण (Loan Tracker)
                    </h2>
                    <Badge className="bg-slate-100 text-slate-600 border-0 text-[10px] font-bold">
                      खाली (Currently Empty)
                    </Badge>
                  </div>
                  <p className="text-[11px] font-semibold text-slate-400 mt-0.5">
                    मास्टर एडमिन द्वारा गाड़ी लोन, ब्याज दर व मासिक EMI किस्त का विवरण जल्द ही अपडेट किया जाएगा।
                  </p>
                </div>
              </div>

              <Badge className="bg-violet-100 text-violet-800 border-0 text-xs font-black px-3 py-1 self-start sm:self-auto">
                मासिक EMI: ₹13,950
              </Badge>
            </div>

            {/* 2. Empty State Notice Card */}
            <div className="bg-slate-50 dark:bg-slate-900/60 p-6 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-center space-y-2">
              <div className="text-3xl">🏦</div>
              <p className="font-black text-slate-800 dark:text-slate-200 text-sm">
                वर्तमान में कोई लोन खाता लिंक नहीं है (No Active Loan Linked)
              </p>
              <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                गाड़ी लोन खाता संख्या, फाइनेंस बैंक, ब्याज दर व मासिक ईएमआई का आधिकारिक विवरण मास्टर एडमिन द्वारा डेटाबेस में अपडेट किया जाएगा।
              </p>
            </div>

            {/* 3. Car Fixed Monthly & Daily EMI Reference Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="bg-white p-3 rounded-xl border border-slate-200/90 shadow-2xs">
                <p className="text-[10px] font-bold uppercase text-slate-400">मासिक कार EMI</p>
                <p className="text-base font-black text-slate-900 font-mono mt-0.5">₹13,950</p>
                <span className="text-[10px] text-blue-600 font-semibold block mt-0.5">1 तारीख को देय</span>
              </div>

              <div className="bg-white p-3 rounded-xl border border-slate-200/90 shadow-2xs">
                <p className="text-[10px] font-bold uppercase text-slate-400">दैनिक EMI भार</p>
                <p className="text-base font-black text-blue-600 font-mono mt-0.5">₹465 / दिन</p>
                <span className="text-[10px] text-slate-400 font-semibold block mt-0.5">30 दिनों का औसत</span>
              </div>

              <div className="bg-white p-3 rounded-xl border border-slate-200/90 shadow-2xs">
                <p className="text-[10px] font-bold uppercase text-slate-400">सर्विस मेंटेनेंस</p>
                <p className="text-base font-black text-amber-700 font-mono mt-0.5">₹1,500 <span className="text-[10px] font-normal text-slate-400">/माह</span></p>
                <span className="text-[10px] text-amber-600 font-semibold block mt-0.5">₹50 / दिन</span>
              </div>

              <div className="bg-white p-3 rounded-xl border border-slate-200/90 shadow-2xs">
                <p className="text-[10px] font-bold uppercase text-slate-400">वार्षिक बीमा</p>
                <p className="text-base font-black text-purple-700 font-mono mt-0.5">₹2,000 <span className="text-[10px] font-normal text-slate-400">/माह</span></p>
                <span className="text-[10px] text-purple-600 font-semibold block mt-0.5">₹70 / दिन (₹24,000/वर्ष)</span>
              </div>
            </div>

            {/* 4. Embedded Daily Settlement & Rent Ledger */}
            <div className="pt-2">
              {dailySettlementView}
            </div>
          </div>
        )}

        {activeTab === 'vehicle' && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12 w-full">
                {driverData?.vehicle ? (
                    <>
                        <div className="relative h-64 rounded-[40px] overflow-hidden shadow-2xl group">
                            <div className="absolute inset-0 bg-gradient-to-t from-slate-900 to-transparent z-10 opacity-70" />
                            {driverData.vehicle.photoUrl ? (
                                <img src={driverData.vehicle.photoUrl} alt="Vehicle" className="absolute inset-0 h-full w-full object-cover z-0" />
                            ) : (
                                <div className="absolute inset-0 bg-slate-800" />
                            )}

                            <div className="absolute bottom-10 left-10 z-20">
                                <Badge className="bg-primary text-white border-0 mb-4 px-4 py-1 rounded-lg uppercase text-[10px] font-black">Assigned Fleet Asset</Badge>
                                <h1 className="text-4xl font-black text-white tracking-tight">{driverData.vehicle.make} {driverData.vehicle.model}</h1>
                                <p className="text-white/60 font-bold uppercase tracking-[0.2em] mt-1">{driverData.vehicle.registrationNumber}</p>
                            </div>
                            <div className="absolute top-10 right-10 z-20 h-16 w-16 bg-white/10 backdrop-blur-xl rounded-2xl flex items-center justify-center border border-white/20"><Car className="h-8 w-8 text-white" /></div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <Card className="rounded-[32px] p-8 border-0 shadow-xl bg-white space-y-6">
                                <div className="flex items-center gap-3"><div className="h-10 w-10 bg-slate-50 rounded-xl flex items-center justify-center text-slate-400"><FileSearch className="h-5 w-5" /></div><h4 className="text-[11px] font-black text-slate-500 uppercase tracking-widest">Asset Details</h4></div>
                                <div className="space-y-4">
                                    {[
                                        { l: 'Fuel Type', v: driverData.vehicle.fuelType || 'CNG' },
                                        { l: 'Year', v: driverData.vehicle.year || '2024' },
                                        { l: 'Color', v: driverData.vehicle.color || 'White' },
                                        { l: 'Daily Rent', v: '₹500 / Day' }
                                    ].map(x => (
                                        <div key={x.l} className="flex justify-between border-b border-slate-50 pb-3"><span className="text-sm text-slate-400">{x.l}</span><span className="text-sm font-black text-slate-900">{x.v}</span></div>
                                    ))}
                                </div>
                            </Card>
                            <Card className="rounded-[32px] p-8 border-0 shadow-xl bg-white space-y-6">
                                <div className="flex items-center gap-3"><div className="h-10 w-10 bg-slate-50 rounded-xl flex items-center justify-center text-slate-400"><ShieldCheck className="h-5 w-5" /></div><h4 className="text-[11px] font-black text-slate-500 uppercase tracking-widest">Compliance Status</h4></div>
                                <div className="space-y-4">
                                    {[
                                      { id: 'rcDocFront', label: 'Vehicle RC (Front)', type: 'RC', icon: FileCheck },
                                      { id: 'rcDocBack', label: 'Vehicle RC (Back)', type: 'RC_BACK', icon: FileCheck },
                                      { id: 'insuranceDoc', label: 'Insurance Policy', type: 'Insurance', icon: ShieldCheck },
                                      { id: 'permitDoc', label: 'Vehicle Permit', type: 'Permit', icon: FileSearch },
                                      { id: 'fitnessDoc', label: 'Fitness Certificate', type: 'Fitness', icon: Ruler },
                                      { id: 'pucDoc', label: 'PUC Certificate', type: 'PUC', icon: ShieldCheck },
                                      { id: 'taxDoc', label: 'Road Tax Receipt', type: 'Tax', icon: Wallet },
                                    ].filter(doc => !driverData.vehicle.hiddenDocs?.includes(doc.id)).map((doc) => {
                                      const url = (driverData.vehicle as any)[doc.id] || (driverData.vehicle.documents?.find((d: any) => d.type === doc.type)?.url);
                                      return (
                                        <div key={doc.id} className={cn("flex items-center justify-between p-4 rounded-2xl border transition-all", url ? "bg-emerald-50 border-emerald-100" : "bg-slate-50 border-slate-100 opacity-60")}>
                                          <div className="flex items-center gap-3">
                                            <div className={cn("h-8 w-8 bg-white rounded-lg flex items-center justify-center shadow-sm", url ? "text-emerald-500" : "text-slate-300")}>
                                              <doc.icon className="h-4 w-4" />
                                            </div>
                                            <span className={cn("text-sm font-black", url ? "text-emerald-900" : "text-slate-500")}>{doc.label}</span>
                                          </div>
                                          {url ? (
                                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0 rounded-lg bg-white text-emerald-600 hover:bg-emerald-500 hover:text-white" asChild>
                                              <a href={url} target="_blank" rel="noopener noreferrer"><Eye className="h-4 w-4" /></a>
                                            </Button>
                                          ) : (
                                            <Badge className="bg-slate-200 text-slate-500 border-0 font-black text-[9px]">PENDING</Badge>
                                          )}
                                        </div>
                                      );
                                    })}

                                    <p className="text-[10px] text-slate-400 font-medium text-center italic mt-4">Current vehicle compliance records are managed by Admin Registry.</p>
                                </div>
                            </Card>
                        </div>

                        {/* Asset Roadmap */}
                        <Card className="rounded-[40px] p-10 border-0 shadow-2xl bg-white space-y-10 mt-8">
                            <div className="flex items-center gap-4">
                                <div className="h-12 w-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary shadow-inner">
                                    <PlusCircle className="h-6 w-6" />
                                </div>
                                <div>
                                    <h4 className="text-[12px] font-black text-slate-900 uppercase tracking-[0.2em] leading-tight">Asset Inventory Roadmap</h4>
                                    <p className="text-xs text-slate-400 font-bold mt-1">Status of physical hardware assigned to this vehicle</p>
                                </div>
                            </div>
                            
                            <div className="space-y-0 pl-2">
                                {driverData.vehicle.assets?.length > 0 ? (
                                    driverData.vehicle.assets.map((asset: any, idx: number) => (
                                        <div key={idx} className="flex gap-8 relative group">
                                            {idx !== driverData.vehicle.assets.length - 1 && (
                                                <div className="absolute left-[23px] top-12 bottom-0 w-[3px] bg-slate-50" />
                                            )}
                                            <div className="h-12 w-12 rounded-2xl bg-white border-2 border-slate-100 text-slate-300 flex items-center justify-center shrink-0 z-10 shadow-sm group-hover:border-primary/30 transition-all duration-300">
                                                <CheckCircle className={cn("h-6 w-6", idx === 0 ? "text-primary" : "text-slate-100")} />
                                            </div>
                                            <div className="pt-1 pb-12">
                                                <div className="flex items-center gap-3 mb-2">
                                                    <h4 className="font-black text-slate-900 text-lg leading-none tracking-tight">{asset.name}</h4>
                                                    <Badge className="bg-emerald-50 text-emerald-600 border-0 text-[9px] font-black uppercase tracking-widest px-2">Verified</Badge>
                                                </div>
                                                <p className="text-sm text-slate-500 font-medium leading-relaxed max-w-xl">
                                                    {asset.description || 'This asset has been verified and logged in the master inventory. Please ensure it remains with the vehicle at all times.'}
                                                </p>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="py-12 text-center bg-slate-50 rounded-[32px] border-2 border-dashed border-slate-100">
                                        <Info className="h-10 w-10 text-slate-200 mx-auto mb-4" />
                                        <p className="text-sm font-black text-slate-400 uppercase tracking-widest">No assets in registry</p>
                                        <p className="text-xs text-slate-300 mt-2 font-medium">Contact admin to populate the asset roadmap.</p>
                                    </div>
                                )}
                            </div>
                        </Card>
                    </>
                ) : (
                    <div className="flex flex-col items-center justify-center py-20 text-center gap-4">
                        <div className="h-24 w-24 bg-slate-100 rounded-full flex items-center justify-center text-slate-300"><Car className="h-12 w-12" /></div>
                        <div><h3 className="text-xl font-bold text-slate-900">No vehicle assigned</h3><p className="text-slate-400 text-sm max-w-[250px] mx-auto">There is currently no vehicle linked to your rider profile.</p></div>
                    </div>
                )}
            </div>
        )}

        {activeTab === 'documents' && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12 w-full">
                <div className="bg-white border border-slate-200/90 p-6 sm:p-8 rounded-2xl shadow-sm space-y-1">
                    <div className="flex items-center gap-2">
                        <Badge className="bg-primary/10 text-primary border-0 text-[10px] font-bold">
                            KYC Document Vault
                        </Badge>
                    </div>
                    <h2 className="text-xl sm:text-2xl font-black text-slate-900">ड्राइवर पहचान व सत्यापन दस्तावेज</h2>
                    <p className="text-xs text-slate-500 font-medium">आधार, ड्राइविंग लाइसेंस व पुलिस वेरिफिकेशन रिकॉर्ड सुरक्षित संग्रहीत</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[ { id: 'aadharFront', label: 'Aadhar Card (Front)' }, { id: 'aadharBack', label: 'Aadhar Card (Back)' }, { id: 'drivingLicenseFront', label: 'Driving License (Front)' }, { id: 'drivingLicenseBack', label: 'Driving License (Back)' }, { id: 'voterIdFront', label: 'Voter ID (Front)' }, { id: 'voterIdBack', label: 'Voter ID (Back)' }, { id: 'passportPhoto', label: 'Passport Size Photograph' }, { id: 'policeVerification', label: 'Police Verification Report' } ].map((doc) => {
                        const url = driverData?.profile?.kycDocuments?.[doc.id]; const isUploading = uploadingDoc === doc.id
                        return (<Card key={doc.id} className="rounded-[32px] border-0 shadow-xl bg-white overflow-hidden group hover:scale-[1.01] transition-all"><CardContent className="p-6"><div className="flex items-center justify-between"><div className="flex items-center gap-4"><div className={cn("h-12 w-12 rounded-2xl flex items-center justify-center transition-colors", url ? "bg-emerald-50 text-emerald-600" : "bg-slate-50 text-slate-300")}>{url ? <CheckCircle className="h-6 w-6" /> : <FileMinus className="h-6 w-6" />}</div><div><h4 className="text-sm font-black text-slate-900 tracking-tight">{doc.label}</h4><p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{url ? 'File Encrypted & Stored' : 'Upload Required'}</p></div></div><div className="flex gap-2">{url && (<Button variant="ghost" size="sm" className="h-10 w-10 p-0 rounded-xl bg-slate-50 text-slate-600 hover:bg-slate-900 hover:text-white" asChild><a href={url} target="_blank" rel="noopener noreferrer" title="View Document"><Eye className="h-4 w-4" /></a></Button>)}<label className={cn("h-10 w-10 flex items-center justify-center rounded-xl cursor-pointer transition-all", url ? "bg-slate-100 text-slate-400 hover:bg-slate-200" : "bg-primary text-white shadow-lg hover:scale-105")}>{isUploading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}<input type="file" className="hidden" accept="image/*,application/pdf" onChange={(e) => handleFileUpload(e, doc.id)}/></label></div></div></CardContent></Card>)
                    })}
                </div>
            </div>
        )}
      </div>

      {/* Add Vehicle Service Record Modal */}
      {showAddServiceModal && (
        <Dialog open={showAddServiceModal} onOpenChange={setShowAddServiceModal}>
          <DialogContent 
            showCloseButton={false}
            className="rounded-2xl max-w-md w-[92vw] sm:w-full p-0 bg-white z-[100] max-h-[85vh] sm:max-h-[80vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200 outline-none gap-0"
          >
            {/* Modal Header with Back on Left and Cross on Right */}
            <div className="p-3.5 sm:p-4 border-b border-slate-100 flex items-center justify-between gap-2 shrink-0 bg-white">
              <div className="flex items-center gap-2 min-w-0">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowAddServiceModal(false)}
                  className="h-8 w-8 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 shrink-0 cursor-pointer"
                  title="वापस जाएं (Back)"
                >
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <DialogHeader className="p-0 space-y-0.5 text-left min-w-0">
                  <DialogTitle className="text-sm sm:text-base font-black text-slate-900 leading-tight flex items-center gap-1.5 truncate">
                    <span>🛠️</span> नई सर्विस दर्ज करें
                  </DialogTitle>
                  <DialogDescription className="text-[11px] text-slate-500 font-medium truncate">
                    गाड़ी की सर्विसिंग विवरण दर्ज करें
                  </DialogDescription>
                </DialogHeader>
              </div>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setShowAddServiceModal(false)}
                className="h-8 w-8 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 shrink-0 cursor-pointer"
                title="बंद करें (Close)"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <form onSubmit={async (e) => {
              e.preventDefault();
              if (!newServiceForm.serviceKm || !newServiceForm.workDone) return;
              const payload = {
                date: newServiceForm.date,
                vehiclePlate: driverData?.vehicle?.registrationNumber || session?.user?.assignedVehicleReg || 'MP09DS6685',
                vehicleModel: driverData?.vehicle?.model ? `${driverData.vehicle.make || ''} ${driverData.vehicle.model}`.trim() : '',
                driverName: driverData?.profile?.profile?.name || session?.user?.name || 'Driver',
                driverId: session?.user?.id || '',
                serviceKm: Number(newServiceForm.serviceKm),
                workDone: newServiceForm.workDone,
                nextServiceKm: Number(newServiceForm.nextServiceKm) || (Number(newServiceForm.serviceKm) + 10000),
                nextServiceDate: newServiceForm.nextServiceDate || '',
                serviceStationName: newServiceForm.serviceStationName || 'अधिकृत वर्कशॉप',
                serviceStationPhone: newServiceForm.serviceStationPhone || '',
                cost: Number(newServiceForm.cost) || 0,
                notes: newServiceForm.notes || ''
              };
              setShowAddServiceModal(false);
              try {
                const res = await fetch('/api/service-records', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(payload)
                });
                if (res.ok) {
                  const saved = await res.json();
                  setServiceRecords(prev => [saved, ...prev]);
                }
              } catch (err) {
                console.error('Failed to save service record:', err);
              }
              setNewServiceForm({
                date: format(new Date(), 'yyyy-MM-dd'),
                serviceKm: '',
                workDone: '',
                nextServiceKm: '',
                nextServiceDate: '',
                serviceStationName: '',
                serviceStationPhone: '',
                cost: '',
                notes: ''
              });
            }} className="flex flex-col flex-1 overflow-hidden min-h-0">
              <div className="p-4 sm:p-5 space-y-3.5 overflow-y-auto flex-1 overscroll-contain">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-[11px] font-bold text-slate-700">सर्विस की तारीख</Label>
                    <Input 
                      type="date" 
                      required 
                      value={newServiceForm.date} 
                      onChange={e => setNewServiceForm({ ...newServiceForm, date: e.target.value })} 
                      className="h-10 rounded-lg text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px] font-bold text-slate-700">मीटर रीडिंग (KM)</Label>
                    <Input 
                      type="number" 
                      required 
                      placeholder="उदा: 70000" 
                      value={newServiceForm.serviceKm} 
                      onChange={e => setNewServiceForm({ ...newServiceForm, serviceKm: e.target.value })} 
                      className="h-10 rounded-lg text-xs"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-[11px] font-bold text-slate-700">क्या-क्या काम हुआ (Work Done Details)</Label>
                  <textarea 
                    required
                    rows={2}
                    placeholder="उदा: इंजन ऑइल चेंज, ऑइल फ़िल्टर, कूलेंट टॉप-अप, ब्रेक पैड चेक..."
                    value={newServiceForm.workDone}
                    onChange={e => setNewServiceForm({ ...newServiceForm, workDone: e.target.value })}
                    className="w-full p-2.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-900 focus:border-primary outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-[11px] font-bold text-slate-700">सर्विस स्टेशन का नाम</Label>
                    <Input 
                      placeholder="उदा: राधा मोटर्स, मारुति सर्विस" 
                      value={newServiceForm.serviceStationName} 
                      onChange={e => setNewServiceForm({ ...newServiceForm, serviceStationName: e.target.value })} 
                      className="h-10 rounded-lg text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px] font-bold text-slate-700">स्टेशन का फ़ोन नंबर</Label>
                    <Input 
                      placeholder="उदा: +91 98260 12345" 
                      value={newServiceForm.serviceStationPhone} 
                      onChange={e => setNewServiceForm({ ...newServiceForm, serviceStationPhone: e.target.value })} 
                      className="h-10 rounded-lg text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-[11px] font-bold text-slate-700">अगली सर्विस KM</Label>
                    <Input 
                      type="number" 
                      placeholder="उदा: 80000" 
                      value={newServiceForm.nextServiceKm} 
                      onChange={e => setNewServiceForm({ ...newServiceForm, nextServiceKm: e.target.value })} 
                      className="h-10 rounded-lg text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px] font-bold text-slate-700">कुल बिल राशि (₹)</Label>
                    <Input 
                      type="number" 
                      placeholder="उदा: 3450" 
                      value={newServiceForm.cost} 
                      onChange={e => setNewServiceForm({ ...newServiceForm, cost: e.target.value })} 
                      className="h-10 rounded-lg text-xs font-bold"
                    />
                  </div>
                </div>
              </div>

              {/* Fixed Bottom Footer */}
              <div className="p-3 sm:p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2 shrink-0">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setShowAddServiceModal(false)} 
                  className="h-9 rounded-lg text-xs font-bold px-4 hover:bg-slate-100 cursor-pointer"
                >
                  रद्द करें
                </Button>
                <Button 
                  type="submit" 
                  className="h-9 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs px-5 shadow-xs cursor-pointer"
                >
                  सर्विस सुरक्षित करें
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {/* Edit Vehicle Service Stats Modal */}
      {showEditServiceStatsModal && (
        <Dialog open={showEditServiceStatsModal} onOpenChange={setShowEditServiceStatsModal}>
          <DialogContent 
            showCloseButton={false}
            className="rounded-2xl max-w-md w-[92vw] sm:w-full p-0 bg-white z-[100] max-h-[85vh] sm:max-h-[80vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200 outline-none gap-0"
          >
            {/* Header with Back on Left and Cross on Right */}
            <div className="p-3.5 sm:p-4 border-b border-slate-100 flex items-center justify-between gap-2 shrink-0 bg-white">
              <div className="flex items-center gap-2 min-w-0">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowEditServiceStatsModal(false)}
                  className="h-8 w-8 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 shrink-0 cursor-pointer"
                  title="वापस जाएं (Back)"
                >
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <DialogHeader className="p-0 space-y-0.5 text-left min-w-0">
                  <DialogTitle className="text-sm sm:text-base font-black text-slate-900 leading-tight flex items-center gap-1.5 truncate">
                    <span>🛠️</span> सर्विस व मीटर रीडिंग अपडेट
                  </DialogTitle>
                  <DialogDescription className="text-[11px] text-slate-500 font-medium truncate">
                    वर्तमान मीटर व पिछली सर्विस KM दर्ज करें
                  </DialogDescription>
                </DialogHeader>
              </div>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setShowEditServiceStatsModal(false)}
                className="h-8 w-8 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 shrink-0 cursor-pointer"
                title="बंद करें (Close)"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <form onSubmit={(e) => {
              e.preventDefault();
              const curr = Number(statsEditForm.currentReading) || 0;
              const last = Number(statsEditForm.lastServiceKm) || 0;
              const interval = Number(statsEditForm.serviceInterval) || 10000;
              
              setServiceStats({
                currentReading: curr,
                lastServiceKm: last,
                serviceInterval: interval
              });
              setShowEditServiceStatsModal(false);
            }} className="flex flex-col flex-1 overflow-hidden min-h-0">
              <div className="p-4 sm:p-5 space-y-3.5 overflow-y-auto flex-1 overscroll-contain">
                <div className="space-y-1">
                  <Label className="text-xs font-black text-slate-700 flex items-center justify-between">
                    <span>वर्तमान मीटर रीडिंग (Current Meter KM)</span>
                    <span className="text-[10px] text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded">ओडोमीटर</span>
                  </Label>
                  <Input 
                    type="number" 
                    min="0"
                    required 
                    placeholder="उदा: 72640" 
                    value={statsEditForm.currentReading} 
                    onChange={e => setStatsEditForm({ ...statsEditForm, currentReading: e.target.value })} 
                    className="h-10 rounded-lg text-sm font-bold font-mono"
                  />
                  <p className="text-[10px] text-slate-400 font-medium">गाड़ी के डैशबोर्ड मीटर में वर्तमान दिख रही कुल KM संख्या।</p>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-black text-slate-700 flex items-center justify-between">
                    <span>पिछली सर्विस रीडिंग (Last Service KM)</span>
                    <span className="text-[10px] text-sky-700 font-bold bg-sky-50 px-2 py-0.5 rounded">पिछली सर्विस</span>
                  </Label>
                  <Input 
                    type="number" 
                    min="0"
                    required 
                    placeholder="उदा: 70000" 
                    value={statsEditForm.lastServiceKm} 
                    onChange={e => setStatsEditForm({ ...statsEditForm, lastServiceKm: e.target.value })} 
                    className="h-10 rounded-lg text-sm font-bold font-mono"
                  />
                  <p className="text-[10px] text-slate-400 font-medium">वह मीटर रीडिंग जब पिछली बार ऑइल व सर्विसिंग कराई गई थी।</p>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-black text-slate-700">सर्विस अंतराल (Service Interval KM)</Label>
                  <Input 
                    type="number" 
                    min="1000"
                    placeholder="10000" 
                    value={statsEditForm.serviceInterval} 
                    onChange={e => setStatsEditForm({ ...statsEditForm, serviceInterval: e.target.value })} 
                    className="h-10 rounded-lg text-xs font-mono font-semibold"
                  />
                  <p className="text-[10px] text-slate-400 font-medium">डिफ़ॉल्ट हर 10,000 KM पर सर्विसिंग शेड्यूल की जाती है।</p>
                </div>

                {/* Live Preview Box */}
                <div className="bg-gradient-to-br from-amber-50/70 to-orange-50/50 p-3 rounded-xl border border-amber-200/80 space-y-1">
                  <p className="text-[10px] font-black uppercase text-amber-900 tracking-wider">पूर्वावलोकन (Calculated Preview):</p>
                  <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                    <div>
                      <span className="text-[10px] text-slate-500 font-bold block">अगली सर्विस ड्यू:</span>
                      <strong className="text-amber-800 font-mono text-sm font-black">
                        {(Number(statsEditForm.lastServiceKm || 0) + Number(statsEditForm.serviceInterval || 10000)).toLocaleString('en-IN')} KM
                      </strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 font-bold block">सर्विस तक बाकी:</span>
                      <strong className="text-emerald-700 font-mono text-sm font-black">
                        {Math.max(0, (Number(statsEditForm.lastServiceKm || 0) + Number(statsEditForm.serviceInterval || 10000)) - Number(statsEditForm.currentReading || 0)).toLocaleString('en-IN')} KM
                      </strong>
                    </div>
                  </div>
                </div>
              </div>

              {/* Fixed Bottom Footer */}
              <div className="p-3 sm:p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2 shrink-0">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setShowEditServiceStatsModal(false)} 
                  className="h-9 rounded-lg text-xs font-bold px-4 hover:bg-slate-100 cursor-pointer"
                >
                  रद्द करें
                </Button>
                <Button 
                  type="submit" 
                  className="h-9 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs px-5 shadow-xs cursor-pointer"
                >
                  रीडिंग सुरक्षित करें
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {/* Add Credit Card Spend Modal */}
      {showAddSpendModal && (
        <Dialog open={showAddSpendModal} onOpenChange={setShowAddSpendModal}>
          <DialogContent 
            showCloseButton={false}
            className="rounded-2xl max-w-md w-[92vw] sm:w-full p-0 bg-white z-[100] max-h-[85vh] sm:max-h-[80vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200 outline-none gap-0"
          >
            {/* Modal Header with Back on Left and Cross on Right */}
            <div className="p-3.5 sm:p-4 border-b border-slate-100 flex items-center justify-between gap-2 shrink-0 bg-white">
              <div className="flex items-center gap-2 min-w-0">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowAddSpendModal(false)}
                  className="h-8 w-8 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 shrink-0 cursor-pointer"
                  title="वापस जाएं (Back)"
                >
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <DialogHeader className="p-0 space-y-0.5 text-left min-w-0">
                  <DialogTitle className="text-sm sm:text-base font-black text-slate-900 leading-tight flex items-center gap-1.5 truncate">
                    <span>💳</span> नया क्रेडिट कार्ड खर्च जोड़ें
                  </DialogTitle>
                  <DialogDescription className="text-[11px] text-slate-500 font-medium truncate">
                    Jupiter CSB Bank (बिल 26 • देय 11)
                  </DialogDescription>
                </DialogHeader>
              </div>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setShowAddSpendModal(false)}
                className="h-8 w-8 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 shrink-0 cursor-pointer"
                title="बंद करें (Close)"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <form 
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newSpendForm.amount || !newSpendForm.purpose) return;

                const isJitendra = (session?.user as any)?.username === 'jitendra';
                const currentDriverName = driverData?.user?.name || session?.user?.name || (isJitendra ? 'Jitendra Goswami' : 'Vinay Dobre');
                const currentPlate = driverData?.vehicle?.plate || driverData?.vehicle?.registrationNumber || driverData?.profile?.assignedVehicleReg || (isJitendra ? 'MP09BH7647' : 'MP09DS6685');
                const currentDriverId = session?.user?.id || (isJitendra ? '6b09477b51929ef0a8c2190d' : '6b09477b51929ef0a8c2190c');

                const tempId = 'cc-' + Date.now();
                const newSpend = {
                  id: tempId,
                  date: newSpendForm.date,
                  amount: Number(newSpendForm.amount),
                  purpose: newSpendForm.purpose,
                  merchant: newSpendForm.purpose,
                  category: 'Driver Card Expense',
                  cardName: newSpendForm.cardName || 'Jupiter CSB Bank',
                  driverName: currentDriverName,
                  driverId: currentDriverId,
                  vehiclePlate: currentPlate,
                  status: 'verified'
                };

                // Instant optimistic local update
                setCardSpends(prev => [newSpend, ...prev]);
                setShowAddSpendModal(false);
                setNewSpendForm({
                  date: format(new Date(), 'yyyy-MM-dd'),
                  amount: '',
                  purpose: '',
                  cardName: 'Jupiter CSB Bank'
                });

                // Persist to MongoDB API and trigger admin notification & SyncPulse
                try {
                  const res = await fetch('/api/credit-cards/spends', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(newSpend)
                  });
                  if (res.ok) {
                    const saved = await res.json();
                    setCardSpends(prev => prev.map(s => s.id === tempId ? { ...saved, id: saved._id || saved.id } : s));
                  }
                } catch (err) {
                  console.error('Failed to sync card spend to server:', err);
                }
              }} 
              className="flex flex-col flex-1 overflow-hidden min-h-0"
            >
              <div className="p-4 sm:p-5 space-y-3.5 overflow-y-auto flex-1 overscroll-contain">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-[11px] font-bold text-slate-700">खर्च की तारीख</Label>
                    <Input 
                      type="date" 
                      required 
                      value={newSpendForm.date} 
                      onChange={e => setNewSpendForm({ ...newSpendForm, date: e.target.value })} 
                      className="h-10 rounded-lg text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px] font-bold text-slate-700">खर्च राशि (₹)</Label>
                    <Input 
                      type="number" 
                      min="0"
                      onKeyDown={(e) => { if (e.key === '-' || e.key === 'Subtract') e.preventDefault(); }}
                      required 
                      placeholder="उदा: 2500" 
                      value={newSpendForm.amount} 
                      onChange={e => setNewSpendForm({ ...newSpendForm, amount: e.target.value === '' ? '' : String(Math.max(0, Number(e.target.value) || 0)) })} 
                      className="h-10 rounded-lg text-xs font-bold"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-[11px] font-bold text-slate-700">मद / प्रयोजन (Purpose / Description)</Label>
                  <Input 
                    required
                    placeholder="उदा: पेट्रोल / CNG भरवाया, नया टायर, मेंटेनेंस..." 
                    value={newSpendForm.purpose} 
                    onChange={e => setNewSpendForm({ ...newSpendForm, purpose: e.target.value })} 
                    className="h-10 rounded-lg text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-[11px] font-bold text-slate-700">उपयोग किया गया कार्ड (Card Used)</Label>
                  <Input 
                    placeholder="उदा: Jupiter CSB Bank, SBI Card..." 
                    value={newSpendForm.cardName} 
                    onChange={e => setNewSpendForm({ ...newSpendForm, cardName: e.target.value })} 
                    className="h-10 rounded-lg text-xs"
                  />
                </div>

                <div className="bg-pink-50/80 p-2.5 rounded-lg border border-pink-100 text-[11px] text-pink-800 font-semibold flex items-center gap-1.5 leading-relaxed">
                  <span className="shrink-0">💡</span> 
                  <span>बिलिंग चक्र: हर महीने की 26 तारीख को बिल जनरेट होगा, 11 तारीख तक भुगतान देय होगा।</span>
                </div>
              </div>

              {/* Fixed Bottom Footer */}
              <div className="p-3 sm:p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2 shrink-0">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setShowAddSpendModal(false)} 
                  className="h-9 rounded-lg text-xs font-bold px-4 hover:bg-slate-100 cursor-pointer"
                >
                  रद्द करें
                </Button>
                <Button 
                  type="submit" 
                  className="h-9 rounded-lg bg-pink-600 hover:bg-pink-700 text-white font-bold text-xs px-5 shadow-xs cursor-pointer"
                >
                  खर्च सुरक्षित करें
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {/* Reusable Dialogs Block */}
      {showPaymentFlow && (
        <Dialog open={showPaymentFlow} onOpenChange={(open) => {
            setShowPaymentFlow(open);
            if (!open) setEditDate(null);
        }}>
          <DialogContent className="rounded-[40px] border-0 p-0 max-w-[95vw] sm:max-w-xl overflow-hidden shadow-2xl z-[100] max-h-[90vh] flex flex-col bg-white/95 backdrop-blur-2xl border border-white/20">
            <div className="relative overflow-y-auto p-6 sm:p-10">
              <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={() => setShowPaymentFlow(false)} 
                  className="absolute right-4 top-4 sm:right-6 sm:top-6 h-10 w-10 rounded-2xl bg-slate-50 hover:bg-slate-100 z-50"
              >
                  <X className="h-5 w-5 text-slate-500" />
              </Button>
              <DialogHeader className="pr-12">
                  <DialogTitle className="text-2xl sm:text-3xl font-black tracking-tight">
                      {editDate && !isSameDay(editDate, new Date()) ? `Edit Entry` : 'Daily Settlement'}
                  </DialogTitle>
              </DialogHeader>
              <div className="space-y-6 mt-6 pb-2">
                  <div className="bg-slate-50 p-5 rounded-[24px] sm:rounded-[32px] flex flex-col sm:flex-row sm:items-center justify-between border border-slate-100 gap-4">
                      <div>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Payment Amount</p>
                          <Input 
                              type="number"
                              placeholder={`₹${dailyRent}`}
                              className="h-10 sm:h-12 border border-slate-300 bg-white rounded-xl text-xl font-extrabold text-slate-900 placeholder:text-slate-400 px-3 focus-visible:ring-primary focus-visible:border-primary shadow-xs w-full sm:w-36 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                              value={paymentData.amount}
                              onChange={(e) => setPaymentData({...paymentData, amount: e.target.value})}
                          />
                      </div>
                      <div className="sm:text-right border-t sm:border-t-0 sm:border-l border-slate-200 pt-4 sm:pt-0 sm:pl-6">
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Target Date</p>
                          <Badge className="bg-primary/10 text-primary border-0 font-black px-4 py-1">
                              {editDate ? format(editDate, 'do MMM, yyyy').toUpperCase() : format(new Date(), 'do MMM, yyyy').toUpperCase()}
                          </Badge>
                      </div>
                  </div>
                  <div className="space-y-3">
                      <Label className="text-[10px] font-black block text-center uppercase tracking-widest text-slate-400">Payment Method</Label>
                      <div className="grid grid-cols-2 gap-3">
                          {['PhonePe', 'Google Pay', 'Paytm', 'Cash'].map(m => (
                              <button key={m} type="button" onClick={() => setPaymentData({...paymentData, method: m})} className={cn("h-12 sm:h-14 rounded-2xl flex items-center justify-center text-sm font-bold transition-all border", paymentData.method === m ? "bg-primary border-primary text-white shadow-xl scale-[1.02]" : "bg-white border-slate-100 text-slate-400 hover:bg-slate-50")}>{m}</button>
                          ))}
                      </div>
                      <div className="flex gap-3">
                          <button type="button" onClick={() => setPaymentData({...paymentData, method: 'Other'})} className={cn("flex-1 h-12 rounded-xl flex items-center justify-center text-sm font-bold transition-all border", paymentData.method === 'Other' ? "bg-primary border-primary text-white" : "bg-white border-slate-100 text-slate-400 hover:bg-slate-50")}>Other Mode</button>
                          {paymentData.method === 'Other' && (<Input placeholder="Enter provider..." className="flex-2 h-12 rounded-xl bg-white border border-slate-300 font-bold text-slate-900 placeholder:text-slate-400 text-sm shadow-xs" value={paymentData.otherName} onChange={(e) => setPaymentData({...paymentData, otherName: e.target.value})}/>)}
                      </div>
                  </div>
                  <div className="space-y-3">
                      <Label className="text-[10px] font-black block text-center uppercase tracking-widest text-slate-400">Proof Snapshot</Label>
                      <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-slate-200 rounded-[24px] sm:rounded-[32px] hover:bg-slate-50 cursor-pointer transition-colors group">
                          <Camera className="h-6 w-6 text-slate-300 mb-2 group-hover:text-primary transition-colors" />
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center max-w-[200px]">Tap to capture or upload receipt</p>
                          <input type="file" className="hidden" onChange={(e) => setPaymentData({...paymentData, screenshot: e.target.files?.[0] || null})} />
                          {paymentData.screenshot && <Badge className="mt-4 bg-emerald-500 text-white font-bold px-4 py-1">{paymentData.screenshot.name}</Badge>}
                      </label>
                  </div>
                  <DialogFooter className="sm:justify-center pt-2">
                      <Button onClick={handlePaymentSubmit} disabled={!paymentData.method || isSubmitting || (paymentData.method === 'Other' && !paymentData.otherName)} className="w-full h-14 sm:h-16 rounded-[24px] sm:rounded-[28px] bg-primary text-white text-md sm:text-lg font-black uppercase shadow-2xl shadow-primary/20 hover:scale-[1.02] active:scale-95 transition-all">
                          {isSubmitting ? 'Verifying Ledger...' : editDate && !isSameDay(editDate, new Date()) ? 'Update Ledger Entry' : 'Submit Settlement'}
                      </Button>
                  </DialogFooter>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Full-Screen Daily Vehicle Shift & Earnings Logger */}
      {showSyncLog && (
        <div className="fixed inset-0 z-50 bg-slate-50 flex flex-col h-[100dvh] w-full overflow-hidden animate-in fade-in-0 duration-200">
          {/* Top Sticky Header */}
          <div className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/90 px-4 sm:px-6 py-3 shadow-xs">
            <div className="flex items-center justify-between max-w-2xl mx-auto w-full">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowSyncLog(false)}
                  className="h-10 w-10 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-all cursor-pointer active:scale-95"
                  aria-label="Back"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base sm:text-lg font-black text-slate-900 leading-tight">
                      {myDailyLogs.some((l: any) => l.date && l.date.startsWith(dailyShiftForm.date) && isShiftCompleted(l))
                        ? '✏️ दैनिक हिसाब एडिट करें'
                        : '⚡ दैनिक रन व कमाई दर्ज करें'}
                    </h2>
                    <Badge className="bg-purple-100 text-purple-800 border-0 text-[10px] font-black px-2 py-0 hidden xs:inline-flex">
                      {myDailyLogs.some((l: any) => l.date && l.date.startsWith(dailyShiftForm.date) && isShiftCompleted(l))
                        ? 'Edit Shift'
                        : 'Daily Shift Log'}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-500 font-semibold flex items-center gap-1.5 mt-0.5">
                    <span className="font-bold text-slate-800 font-mono">🚖 {driverData?.vehicle?.registrationNumber || 'MP09DS6685'}</span>
                    <span className="text-slate-400">•</span>
                    <span>{driverData?.vehicle?.model || 'Maruti Swift Dzire'}</span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowSyncLog(false)}
                className="h-9 w-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-all cursor-pointer"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {(() => {
            const liveKm = Math.max(0, (Number(dailyShiftForm.endKm) || 0) - (Number(dailyShiftForm.startKm) || 0));
            const liveGross = (Number(dailyShiftForm.rapido) || 0) + (Number(dailyShiftForm.ola) || 0) + (Number(dailyShiftForm.uber) || 0) + (Number(dailyShiftForm.offline) || 0);
            const liveExp = (Number(dailyShiftForm.cng) || 0) + (Number(dailyShiftForm.puncture) || 0) + (Number(dailyShiftForm.maintenance) || 0) + (Number(dailyShiftForm.toll) || 0) + (Number(dailyShiftForm.driverPass) || 0) + (Number(dailyShiftForm.other) || 0);
            const liveNet = liveGross - liveExp;
            const liveTarget = Number(driverData?.profile?.profile?.dailyTarget || driverData?.profile?.dailyTarget || 2500);
            const liveMet = liveGross >= liveTarget;

            return (
              <form onSubmit={handleDailyShiftSubmit} className="flex-1 flex flex-col overflow-hidden">
                {/* Scrollable Form Body */}
                <div className="flex-1 overflow-y-auto overscroll-contain px-4 sm:px-6 py-5 space-y-4 max-w-2xl mx-auto w-full">
                  
                  {/* 1. Shift Date */}
                  <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-xs flex items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <Label className="text-xs font-black uppercase text-slate-800 flex items-center gap-1.5 tracking-wider">
                        <span>📅</span> शिफ्ट की तारीख (Shift Date)
                      </Label>
                      <p className="text-[11px] text-slate-500 font-medium">डिफ़ॉल्ट रूप से आज की तारीख सेट है</p>
                    </div>
                    <Input
                      type="date"
                      required
                      value={dailyShiftForm.date}
                      onChange={(e) => setDailyShiftForm({ ...dailyShiftForm, date: e.target.value })}
                      className="w-36 sm:w-44 h-10 rounded-lg bg-slate-50/70 border border-slate-300 font-bold text-slate-900 text-xs shadow-xs focus:bg-white"
                    />
                  </div>

                  {/* Duty Working Hours Status Card inside Shift Modal */}
                  {(() => {
                    const modalLog = myDailyLogs.find((l: any) => l.date && l.date.startsWith(dailyShiftForm.date))
                    const modalWorkingSec = Number(modalLog?.workingSeconds) || ((Number(modalLog?.workingMinutes) || 0) * 60)
                    const isTimerRunningForModalDate = Boolean(activeShiftTimer?.isRunning && activeShiftTimer?.date === dailyShiftForm.date)

                    if (!isTimerRunningForModalDate && modalWorkingSec <= 0) return null

                    return (
                      <div className={cn(
                        "p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-xs",
                        isTimerRunningForModalDate
                          ? "bg-emerald-50 border-emerald-300 text-emerald-950"
                          : "bg-indigo-50 border-indigo-200 text-indigo-950"
                      )}>
                        <div className="space-y-0.5">
                          <p className="text-xs font-black flex items-center gap-1.5">
                            <Timer className="h-4 w-4 text-indigo-600 shrink-0" />
                            <span>
                              {isTimerRunningForModalDate
                                ? 'ड्यूटी टाइमर अभी चालू है (सेव करते ही जुड़ जाएगा)'
                                : `ट्रैक्ड ड्यूटी समय: ${formatWorkingHours(modalWorkingSec)}`}
                            </span>
                          </p>
                          <p className="text-[11px] font-semibold opacity-80">
                            {isTimerRunningForModalDate
                              ? `शुरू: ${formatTime12hIST(activeShiftTimer.firstStartTime || activeShiftTimer.startedAt)}${modalWorkingSec > 0 ? ` • पहले से दर्ज: ${formatWorkingHours(modalWorkingSec)}` : ''} • हिसाब सेव करते ही चालू काउंटर स्वतः स्टॉप होकर कुल समय दर्ज हो जाएगा`
                              : modalLog?.dutyStartTime && modalLog?.dutyEndTime
                                ? `${formatTime12hIST(modalLog.dutyStartTime)} से ${formatTime12hIST(modalLog.dutyEndTime)} (${Number((modalWorkingSec / 3600).toFixed(2))} घंटे)`
                                : `${Number((modalWorkingSec / 3600).toFixed(2))} घंटे शिफ्ट लॉग में दर्ज`}
                          </p>
                        </div>
                        {isTimerRunningForModalDate && (
                          <Button
                            type="button"
                            size="sm"
                            disabled={isTogglingTimer}
                            onClick={() => setShowStopDutyConfirm(true)}
                            className="h-8 px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-black text-xs gap-1.5 shrink-0 cursor-pointer"
                          >
                            <Square className="h-3 w-3 fill-current" />
                            <span>{isTogglingTimer ? 'सेव हो रहा है...' : 'अभी स्टॉप करें'}</span>
                          </Button>
                        )}
                      </div>
                    )
                  })()}

                  {/* Duty Status Selector: Working vs Holiday / Off Duty */}
                  <div className="bg-slate-100 p-1.5 rounded-xl flex gap-1.5 border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setDailyShiftForm(prev => ({ ...prev, isOffDuty: false }))}
                      className={cn(
                        "flex-1 py-2.5 px-3 rounded-lg font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer",
                        !dailyShiftForm.isOffDuty 
                          ? "bg-white text-slate-900 shadow-xs border border-slate-200/80 font-black" 
                          : "text-slate-500 hover:text-slate-800"
                      )}
                    >
                      <span>🚖</span> ड्यूटी पर थे (Shift Active)
                    </button>
                    <button
                      type="button"
                      onClick={() => setDailyShiftForm(prev => ({ ...prev, isOffDuty: true }))}
                      className={cn(
                        "flex-1 py-2.5 px-3 rounded-lg font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer",
                        dailyShiftForm.isOffDuty 
                          ? "bg-amber-500 text-white shadow-xs font-black" 
                          : "text-slate-500 hover:text-slate-800"
                      )}
                    >
                      <span>🏖️</span> छुट्टी / काम बंद (Holiday / Off Duty)
                    </button>
                  </div>

                  {dailyShiftForm.isOffDuty ? (
                    <div className="bg-amber-50/90 border border-amber-200 rounded-xl p-5 space-y-4 shadow-xs">
                      <div className="flex items-center gap-2.5 text-amber-950 font-black text-sm">
                        <span className="text-2xl">🏖️</span>
                        <div>
                          <p className="leading-tight">आज छुट्टी / काम बंद है (Holiday / Work Off)</p>
                          <p className="text-[11px] text-amber-800/70 font-semibold mt-0.5">
                            इस दिन की मीटर रीडिंग व प्लेटफ़ॉर्म कमाई भरना अनिवार्य नहीं है।
                          </p>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold text-amber-950">
                          छुट्टी का कारण (Reason for Holiday / Work Off)
                        </Label>
                        <Select
                          value={dailyShiftForm.offDutyReason || 'निजी अवकाश (Personal Leave)'}
                          onValueChange={(val) => setDailyShiftForm(prev => ({ ...prev, offDutyReason: val }))}
                        >
                          <SelectTrigger className="bg-white border-amber-300 text-xs font-bold h-11 rounded-lg text-slate-900">
                            <SelectValue placeholder="कारण चुनें" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="निजी अवकाश (Personal Leave)">निजी अवकाश (Personal Leave)</SelectItem>
                            <SelectItem value="तबीयत खराब / अस्वस्थ (Sick Leave)">तबीयत खराब / अस्वस्थ (Sick Leave)</SelectItem>
                            <SelectItem value="गाड़ी सर्विस / मेंटेनेंस में (Vehicle Maintenance)">गाड़ी सर्विस / मेंटेनेंस में (Vehicle Maintenance)</SelectItem>
                            <SelectItem value="त्योहार / पारिवारिक कार्य (Festival / Family Event)">त्योहार / पारिवारिक कार्य (Festival / Family Event)</SelectItem>
                            <SelectItem value="अन्य कारण (Other Reason)">अन्य कारण (Other Reason)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold text-amber-950">
                          विशेष टिप्पणी (Optional Notes)
                        </Label>
                        <Input
                          placeholder="यदि कोई विशेष विवरण हो तो यहाँ लिखें..."
                          value={dailyShiftForm.notes}
                          onChange={(e) => setDailyShiftForm(prev => ({ ...prev, notes: e.target.value }))}
                          className="bg-white border-amber-300 text-xs h-10 rounded-lg text-slate-900"
                        />
                      </div>
                    </div>
                  ) : (
                    <>

                  {/* 2. Meter Readings & KM Run (Stable 1-Row Grid with Aligned Labels) */}
                  <div className="bg-gradient-to-br from-sky-50/90 via-white to-sky-50/40 border border-sky-100 rounded-xl p-4 sm:p-5 space-y-3 shadow-xs">
                    <div className="flex items-center justify-between gap-2 pb-1 border-b border-sky-100/70">
                      <span className="text-xs font-black uppercase tracking-wider text-sky-950 flex items-center gap-1.5">
                        <span>⏱️</span> वाहन मीटर रीडिंग (Meter Reading)
                      </span>
                      <span className="bg-sky-600 text-white font-extrabold text-xs px-2.5 py-1 rounded-lg shadow-xs shrink-0">
                        ⚡ कुल रन: {liveKm} KM
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3.5 pt-1">
                      {/* Left Column: Start KM */}
                      <div className="flex flex-col">
                        <div className="h-6 flex items-center mb-1">
                          <Label className="text-xs font-bold text-sky-950 truncate">
                            🏁 शुरू मीटर (Start KM)
                          </Label>
                        </div>
                        <Input
                          type="number"
                          min="0"
                          onKeyDown={(e) => { if (e.key === '-' || e.key === 'Subtract') e.preventDefault(); }}
                          required
                          placeholder="उदा: 72450"
                          value={dailyShiftForm.startKm}
                          onChange={(e) => setDailyShiftForm({ ...dailyShiftForm, startKm: e.target.value === '' ? '' : String(Math.max(0, Number(e.target.value) || 0)) })}
                          className="h-11 rounded-lg bg-white border border-sky-200/90 focus:border-sky-500 text-slate-900 placeholder:text-slate-400 font-black text-base px-3 shadow-xs"
                        />
                      </div>

                      {/* Right Column: End KM */}
                      <div className="flex flex-col">
                        <div className="h-6 flex items-center mb-1">
                          <Label className="text-xs font-bold text-sky-950 truncate">
                            🏁 अंतिम मीटर (End KM)
                          </Label>
                        </div>
                        <Input
                          type="number"
                          min="0"
                          onKeyDown={(e) => { if (e.key === '-' || e.key === 'Subtract') e.preventDefault(); }}
                          required
                          placeholder="उदा: 72640"
                          value={dailyShiftForm.endKm}
                          onChange={(e) => setDailyShiftForm({ ...dailyShiftForm, endKm: e.target.value === '' ? '' : String(Math.max(0, Number(e.target.value) || 0)) })}
                          className="h-11 rounded-lg bg-white border border-sky-200/90 focus:border-sky-500 text-slate-900 placeholder:text-slate-400 font-black text-base px-3 shadow-xs"
                        />
                      </div>
                    </div>
                  </div>

                  {/* 3. Platform Earnings (Stable Grid with Equal Label Heights) */}
                  <div className="bg-gradient-to-br from-emerald-50/90 via-white to-emerald-50/40 border border-emerald-100 rounded-xl p-4 sm:p-5 space-y-3 shadow-xs">
                    <div className="flex items-center justify-between gap-2 pb-1 border-b border-emerald-100/70">
                      <span className="text-xs font-black uppercase tracking-wider text-emerald-950 flex items-center gap-1.5">
                        <span>💵</span> प्लेटफ़ॉर्म अनुसार कमाई (Earnings)
                      </span>
                      <span className="bg-emerald-600 text-white font-extrabold text-xs px-2.5 py-1 rounded-lg shadow-xs shrink-0">
                        कुल ग्रॉस: ₹{liveGross}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                      <div className="flex flex-col">
                        <div className="h-6 flex items-center mb-1">
                          <Label className="text-xs font-bold text-slate-800 flex items-center gap-1.5 truncate">
                            <span className="inline-block w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0" /> Rapido (₹)
                          </Label>
                        </div>
                        <Input
                          type="number"
                          min="0"
                          onKeyDown={(e) => { if (e.key === '-' || e.key === 'Subtract') e.preventDefault(); }}
                          placeholder="0"
                          value={dailyShiftForm.rapido}
                          onChange={(e) => setDailyShiftForm({ ...dailyShiftForm, rapido: e.target.value === '' ? '' : String(Math.max(0, Number(e.target.value) || 0)) })}
                          className="h-10 rounded-lg bg-white border border-emerald-200/90 focus:border-emerald-500 font-bold text-slate-900 placeholder:text-slate-400 text-sm px-3 shadow-xs"
                        />
                      </div>

                      <div className="flex flex-col">
                        <div className="h-6 flex items-center mb-1">
                          <Label className="text-xs font-bold text-slate-800 flex items-center gap-1.5 truncate">
                            <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" /> Ola (₹)
                          </Label>
                        </div>
                        <Input
                          type="number"
                          min="0"
                          onKeyDown={(e) => { if (e.key === '-' || e.key === 'Subtract') e.preventDefault(); }}
                          placeholder="0"
                          value={dailyShiftForm.ola}
                          onChange={(e) => setDailyShiftForm({ ...dailyShiftForm, ola: e.target.value === '' ? '' : String(Math.max(0, Number(e.target.value) || 0)) })}
                          className="h-10 rounded-lg bg-white border border-emerald-200/90 focus:border-emerald-500 font-bold text-slate-900 placeholder:text-slate-400 text-sm px-3 shadow-xs"
                        />
                      </div>

                      <div className="flex flex-col">
                        <div className="h-6 flex items-center mb-1">
                          <Label className="text-xs font-bold text-slate-800 flex items-center gap-1.5 truncate">
                            <span className="inline-block w-2.5 h-2.5 rounded-full bg-slate-900 shrink-0" /> Uber (₹)
                          </Label>
                        </div>
                        <Input
                          type="number"
                          min="0"
                          onKeyDown={(e) => { if (e.key === '-' || e.key === 'Subtract') e.preventDefault(); }}
                          placeholder="0"
                          value={dailyShiftForm.uber}
                          onChange={(e) => setDailyShiftForm({ ...dailyShiftForm, uber: e.target.value === '' ? '' : String(Math.max(0, Number(e.target.value) || 0)) })}
                          className="h-10 rounded-lg bg-white border border-emerald-200/90 focus:border-emerald-500 font-bold text-slate-900 placeholder:text-slate-400 text-sm px-3 shadow-xs"
                        />
                      </div>

                      <div className="flex flex-col">
                        <div className="h-6 flex items-center mb-1">
                          <Label className="text-xs font-bold text-slate-800 flex items-center gap-1.5 truncate">
                            <span className="inline-block w-2.5 h-2.5 rounded-full bg-indigo-500 shrink-0" /> Offline (₹)
                          </Label>
                        </div>
                        <Input
                          type="number"
                          min="0"
                          onKeyDown={(e) => { if (e.key === '-' || e.key === 'Subtract') e.preventDefault(); }}
                          placeholder="0"
                          value={dailyShiftForm.offline}
                          onChange={(e) => setDailyShiftForm({ ...dailyShiftForm, offline: e.target.value === '' ? '' : String(Math.max(0, Number(e.target.value) || 0)) })}
                          className="h-10 rounded-lg bg-white border border-emerald-200/90 focus:border-emerald-500 font-bold text-slate-900 placeholder:text-slate-400 text-sm px-3 shadow-xs"
                        />
                      </div>
                    </div>
                  </div>

                  {/* 4. Screenshot Uploads */}
                  <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-xs space-y-2.5">
                    <Label className="text-xs font-black uppercase text-slate-800 tracking-wider flex items-center gap-1.5">
                      <span>📸</span> स्क्रीनशॉट प्रमाण (Optional Screenshots)
                    </Label>
                    <div className="grid grid-cols-3 gap-2.5">
                      <label className="h-13 flex flex-col items-center justify-center p-1.5 border border-dashed border-slate-300 hover:border-primary/50 rounded-lg bg-slate-50/60 hover:bg-slate-50 cursor-pointer text-center text-[11px] font-bold text-slate-600 transition-all shadow-xs">
                        <Upload className="h-3.5 w-3.5 mb-0.5 text-slate-400" />
                        <span className="truncate w-full px-1">{uploadingScreen === 'rapido' ? 'अपलोड...' : dailyShiftForm.screenshotRapido ? 'Rapido ✓' : 'Rapido प्रूफ'}</span>
                        <input type="file" className="hidden" accept="image/*" onChange={(e) => handleScreenshotUpload(e, 'rapido')} />
                      </label>
                      <label className="h-13 flex flex-col items-center justify-center p-1.5 border border-dashed border-slate-300 hover:border-primary/50 rounded-lg bg-slate-50/60 hover:bg-slate-50 cursor-pointer text-center text-[11px] font-bold text-slate-600 transition-all shadow-xs">
                        <Upload className="h-3.5 w-3.5 mb-0.5 text-slate-400" />
                        <span className="truncate w-full px-1">{uploadingScreen === 'ola' ? 'अपलोड...' : dailyShiftForm.screenshotOla ? 'Ola ✓' : 'Ola प्रूफ'}</span>
                        <input type="file" className="hidden" accept="image/*" onChange={(e) => handleScreenshotUpload(e, 'ola')} />
                      </label>
                      <label className="h-13 flex flex-col items-center justify-center p-1.5 border border-dashed border-slate-300 hover:border-primary/50 rounded-lg bg-slate-50/60 hover:bg-slate-50 cursor-pointer text-center text-[11px] font-bold text-slate-600 transition-all shadow-xs">
                        <Upload className="h-3.5 w-3.5 mb-0.5 text-slate-400" />
                        <span className="truncate w-full px-1">{uploadingScreen === 'uber' ? 'अपलोड...' : dailyShiftForm.screenshotUber ? 'Uber ✓' : 'Uber प्रूफ'}</span>
                        <input type="file" className="hidden" accept="image/*" onChange={(e) => handleScreenshotUpload(e, 'uber')} />
                      </label>
                    </div>
                  </div>

                  {/* 5. Daily Expenses (Stable Grid with Equal Label Heights) */}
                  <div className="bg-gradient-to-br from-rose-50/90 via-white to-rose-50/40 border border-rose-100 rounded-xl p-4 sm:p-5 space-y-3 shadow-xs">
                    <div className="flex items-center justify-between gap-2 pb-1 border-b border-rose-100/70">
                      <span className="text-xs font-black uppercase tracking-wider text-rose-950 flex items-center gap-1.5">
                        <span>⛽</span> दैनिक खर्चे (CNG, पंचर, रिपेयर)
                      </span>
                      <span className="bg-rose-600 text-white font-extrabold text-xs px-2.5 py-1 rounded-lg shadow-xs shrink-0">
                        कुल खर्च: ₹{liveExp}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 pt-1">
                      <div className="flex flex-col">
                        <div className="h-6 flex items-center mb-1">
                          <Label className="text-xs font-bold text-slate-800 truncate">⛽ CNG / गैस (₹)</Label>
                        </div>
                        <Input
                          type="number"
                          min="0"
                          onKeyDown={(e) => { if (e.key === '-' || e.key === 'Subtract') e.preventDefault(); }}
                          placeholder="0"
                          value={dailyShiftForm.cng}
                          onChange={(e) => setDailyShiftForm({ ...dailyShiftForm, cng: e.target.value === '' ? '' : String(Math.max(0, Number(e.target.value) || 0)) })}
                          className="h-10 rounded-lg bg-white border border-rose-200/90 focus:border-rose-500 font-bold text-slate-900 placeholder:text-slate-400 text-sm px-3 shadow-xs"
                        />
                      </div>

                      <div className="flex flex-col">
                        <div className="h-6 flex items-center mb-1">
                          <Label className="text-xs font-bold text-slate-800 truncate">🔧 पंचर (₹)</Label>
                        </div>
                        <Input
                          type="number"
                          min="0"
                          onKeyDown={(e) => { if (e.key === '-' || e.key === 'Subtract') e.preventDefault(); }}
                          placeholder="0"
                          value={dailyShiftForm.puncture}
                          onChange={(e) => setDailyShiftForm({ ...dailyShiftForm, puncture: e.target.value === '' ? '' : String(Math.max(0, Number(e.target.value) || 0)) })}
                          className="h-10 rounded-lg bg-white border border-rose-200/90 focus:border-rose-500 font-bold text-slate-900 placeholder:text-slate-400 text-sm px-3 shadow-xs"
                        />
                      </div>

                      <div className="flex flex-col">
                        <div className="h-6 flex items-center mb-1">
                          <Label className="text-xs font-bold text-slate-800 truncate">🛠️ मेंटेनेंस (₹)</Label>
                        </div>
                        <Input
                          type="number"
                          min="0"
                          onKeyDown={(e) => { if (e.key === '-' || e.key === 'Subtract') e.preventDefault(); }}
                          placeholder="0"
                          value={dailyShiftForm.maintenance}
                          onChange={(e) => setDailyShiftForm({ ...dailyShiftForm, maintenance: e.target.value === '' ? '' : String(Math.max(0, Number(e.target.value) || 0)) })}
                          className="h-10 rounded-lg bg-white border border-rose-200/90 focus:border-rose-500 font-bold text-slate-900 placeholder:text-slate-400 text-sm px-3 shadow-xs"
                        />
                      </div>

                      <div className="flex flex-col">
                        <div className="h-6 flex items-center mb-1">
                          <Label className="text-xs font-bold text-slate-800 truncate">🛣️ टोल / अन्य (₹)</Label>
                        </div>
                        <Input
                          type="number"
                          min="0"
                          onKeyDown={(e) => { if (e.key === '-' || e.key === 'Subtract') e.preventDefault(); }}
                          placeholder="0"
                          value={dailyShiftForm.toll}
                          onChange={(e) => setDailyShiftForm({ ...dailyShiftForm, toll: e.target.value === '' ? '' : String(Math.max(0, Number(e.target.value) || 0)) })}
                          className="h-10 rounded-lg bg-white border border-rose-200/90 focus:border-rose-500 font-bold text-slate-900 placeholder:text-slate-400 text-sm px-3 shadow-xs"
                        />
                      </div>

                      <div className="flex flex-col col-span-2 sm:col-span-1">
                        <div className="h-6 flex items-center mb-1">
                          <Label className="text-xs font-bold text-slate-800 truncate">🎫 ड्राइवर पास (₹)</Label>
                        </div>
                        <Input
                          type="number"
                          min="0"
                          onKeyDown={(e) => { if (e.key === '-' || e.key === 'Subtract') e.preventDefault(); }}
                          placeholder="0"
                          value={dailyShiftForm.driverPass}
                          onChange={(e) => setDailyShiftForm({ ...dailyShiftForm, driverPass: e.target.value === '' ? '' : String(Math.max(0, Number(e.target.value) || 0)) })}
                          className="h-10 rounded-lg bg-white border border-rose-200/90 focus:border-rose-500 font-bold text-slate-900 placeholder:text-slate-400 text-sm px-3 shadow-xs"
                        />
                      </div>
                    </div>
                  </div>

                  {/* 6. Live Summary Card (Stable 3-Column Grid) */}
                  <div className="bg-gradient-to-br from-purple-50/90 via-white to-indigo-50/50 border border-purple-200/90 rounded-xl p-4 sm:p-5 shadow-xs space-y-3">
                    <div className="flex items-center justify-between gap-2 pb-1 border-b border-purple-100/70">
                      <span className="text-xs font-black uppercase tracking-wider text-purple-950 flex items-center gap-1.5">
                        <span>📊</span> आज का शुद्ध हिसाब (Daily P&L Preview)
                      </span>
                      <span className={cn("text-xs font-black px-2.5 py-0.5 rounded-lg shrink-0", liveMet ? "bg-emerald-100 text-emerald-800" : "bg-purple-100 text-purple-800")}>
                        {liveMet ? "🎯 लक्ष्य पूरा!" : `लक्ष्य: ₹${liveTarget}`}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2.5 pt-1 text-center">
                      <div className="bg-white p-3 rounded-lg border border-purple-100/90 shadow-xs flex flex-col justify-center">
                        <p className="text-[11px] font-bold text-slate-500">कुल ग्रॉस कमाई</p>
                        <p className="text-base font-black text-emerald-600 mt-0.5">₹{liveGross}</p>
                      </div>
                      <div className="bg-white p-3 rounded-lg border border-purple-100/90 shadow-xs flex flex-col justify-center">
                        <p className="text-[11px] font-bold text-slate-500">कुल खर्चे</p>
                        <p className="text-base font-black text-rose-600 mt-0.5">₹{liveExp}</p>
                      </div>
                      <div className="bg-white p-3 rounded-lg border border-purple-100/90 shadow-xs flex flex-col justify-center">
                        <p className="text-[11px] font-bold text-slate-500">शुद्ध बचत (Net)</p>
                        <p className="text-base font-black text-purple-700 mt-0.5">₹{liveNet}</p>
                      </div>
                    </div>
                  </div>

                  {/* 7. Notes */}
                  <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-xs space-y-1.5">
                    <Label className="text-xs font-bold text-slate-800 flex items-center gap-1">
                      <span>📝</span> विशेष टिप्पणी या रूट विवरण (Optional Notes)
                    </Label>
                    <Input
                      placeholder="उदा: आज एयरपोर्ट की 3 बुकिंग मिली, रूट क्लियर रहा..."
                      value={dailyShiftForm.notes}
                      onChange={(e) => setDailyShiftForm({ ...dailyShiftForm, notes: e.target.value })}
                      className="h-10 rounded-lg bg-slate-50/70 border border-slate-300 font-medium text-slate-900 placeholder:text-slate-400 text-xs shadow-xs focus:bg-white"
                    />
                  </div>
                </>
              )}

                </div>
                {/* Sticky Bottom Action Bar (Contained & No Overflow) */}
                <div className="sticky bottom-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200/90 px-3 sm:px-6 py-2.5 sm:py-3 shadow-lg">
                  <div className="max-w-2xl mx-auto w-full space-y-1.5">
                    {/* Live Preview Stats */}
                    <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 px-1">
                      {dailyShiftForm.isOffDuty ? (
                        <span className="text-amber-700 font-black">🏖️ स्थिति: आज काम बंद / छुट्टी (Holiday / Work Off)</span>
                      ) : (
                        <>
                          <span>⚡ रन: <strong className="text-slate-800 font-black">{liveKm} KM</strong></span>
                          <span>💵 ग्रॉस: <strong className="text-emerald-600 font-black">₹{liveGross}</strong></span>
                          <span>🏆 बचत: <strong className="text-purple-700 font-black">₹{liveNet}</strong></span>
                        </>
                      )}
                    </div>

                    {/* Action Buttons Row */}
                    {(() => {
                      const hasExistingForDate = myDailyLogs.some((l: any) => l.date && l.date.startsWith(dailyShiftForm.date));
                      return (
                        <div className="space-y-2">
                          {confirmShiftDelete && hasExistingForDate && (
                            <div className="bg-rose-50 border border-rose-200 rounded-lg p-2.5 flex items-center justify-between gap-2 text-xs">
                              <span className="font-bold text-rose-800">
                                {formatDateDDMMYYYY(dailyShiftForm.date)} का पूरा डेटा हटाएं? (एडमिन को भी सूचना जाएगी)
                              </span>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => setConfirmShiftDelete(false)}
                                  className="h-7 px-2 text-[11px] font-bold"
                                >
                                  नहीं
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  disabled={isDeletingDay}
                                  onClick={() => handleDeleteDayEntry(dailyShiftForm.date)}
                                  className="h-7 px-2.5 text-[11px] font-bold bg-rose-600 hover:bg-rose-700 text-white"
                                >
                                  {isDeletingDay ? 'हट रहा है...' : 'हाँ, डिलीट करें'}
                                </Button>
                              </div>
                            </div>
                          )}
                          <div className="flex items-center gap-2 w-full">
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => setShowSyncLog(false)}
                              className="w-18 sm:w-22 h-11 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 font-bold text-xs cursor-pointer shrink-0"
                            >
                              रद्द करें
                            </Button>
                            {hasExistingForDate && !confirmShiftDelete && (
                              <Button
                                type="button"
                                variant="outline"
                                onClick={() => setConfirmShiftDelete(true)}
                                className="h-11 px-3 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 font-bold text-xs gap-1 cursor-pointer shrink-0"
                                title="इस दिन की एंट्री हटाएं (Reset Day)"
                              >
                                <Trash2 className="h-4 w-4" />
                                <span className="hidden xs:inline">हटाएं</span>
                              </Button>
                            )}
                            <Button
                              type="submit"
                              disabled={isSubmitting || (!dailyShiftForm.isOffDuty && (!dailyShiftForm.startKm || !dailyShiftForm.endKm))}
                              className={cn(
                                "flex-1 min-w-0 h-11 rounded-lg font-black text-xs sm:text-sm shadow-md cursor-pointer active:scale-98 transition-all disabled:opacity-50 truncate px-2",
                                dailyShiftForm.isOffDuty
                                  ? "bg-amber-600 hover:bg-amber-700 text-white shadow-amber-600/20"
                                  : "bg-gradient-to-r from-primary to-indigo-600 hover:from-primary/95 hover:to-indigo-700 text-white shadow-primary/25"
                              )}
                            >
                              {isSubmitting 
                                ? 'सुरक्षित हो रहा है...' 
                                : dailyShiftForm.isOffDuty 
                                  ? '🏖️ छुट्टी सेव करें' 
                                  : (hasExistingForDate ? '✓ हिसाब अपडेट करें (Save Changes)' : '+ आज का काम दर्ज करें 🚀')}
                            </Button>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              </form>
            );
          })()}
        </div>
      )}

      {/* Shift Duty Timer Stop Confirmation Dialog */}
      {showStopDutyConfirm && activeShiftTimer?.isRunning && (
        <Dialog open={showStopDutyConfirm} onOpenChange={setShowStopDutyConfirm}>
          <DialogContent className="rounded-2xl max-w-sm p-5 sm:p-6 bg-white border border-slate-200 z-[120]">
            <DialogHeader>
              <DialogTitle className="text-lg font-black text-slate-900 flex items-center gap-2">
                <span className="h-8 w-8 rounded-lg bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                  <Square className="w-4 h-4 fill-current" />
                </span>
                <span>ड्यूटी समाप्त (Stop) करें?</span>
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500 font-semibold pt-1 leading-relaxed">
                क्या आप वाकई अभी अपनी ड्यूटी समाप्त करना चाहते हैं? यदि गलती से बटन दब गया हो तो ड्यूटी चालू रखें।
              </DialogDescription>
            </DialogHeader>

            <div className="bg-slate-50 border border-slate-200/90 rounded-xl p-3.5 space-y-2 text-xs my-1">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-500">ड्यूटी शुरू समय:</span>
                <span className="font-mono font-black text-slate-900">
                  {activeShiftTimer.startedAt ? formatTime12hIST(activeShiftTimer.firstStartTime || activeShiftTimer.startedAt) : '--'}
                </span>
              </div>
              <div className="flex items-center justify-between pt-1.5 border-t border-slate-200/70">
                <span className="font-semibold text-slate-500">कुल चल रहा समय:</span>
                <span className="font-mono font-black text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                  {formatWorkingHours(
                    todayTrackedWorkingSec +
                      Math.max(0, Math.floor((Date.now() - new Date(activeShiftTimer.startedAt).getTime()) / 1000))
                  )}
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                disabled={isTogglingTimer}
                onClick={() => setShowStopDutyConfirm(false)}
                className="w-full sm:flex-1 h-10 rounded-xl border-slate-300 text-slate-700 hover:bg-slate-100 font-bold text-xs cursor-pointer"
              >
                ड्यूटी चालू रखें
              </Button>
              <Button
                type="button"
                disabled={isTogglingTimer}
                onClick={async () => {
                  await handleShiftTimerToggle('stop')
                  setShowStopDutyConfirm(false)
                }}
                className="w-full sm:flex-1 h-10 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-xs gap-1.5 cursor-pointer"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>{isTogglingTimer ? 'रुक रहा है...' : 'हाँ, ड्यूटी Stop करें'}</span>
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Monthly Ledger Edit / Delete Popup Dialog */}
      {ledgerEditDay && (
        <Dialog
          open={Boolean(ledgerEditDay)}
          onOpenChange={(open) => {
            if (!open) {
              setLedgerEditDay(null)
              setConfirmDeleteDay(false)
              setLedgerEditFile(null)
            }
          }}
        >
          <DialogContent className="rounded-2xl max-w-md p-5 sm:p-6 bg-white border border-slate-200">
            <DialogHeader>
              <DialogTitle className="text-lg font-black text-slate-900 flex items-center gap-2">
                <span>{confirmDeleteDay ? '🗑️' : '✏️'}</span>
                <span>{confirmDeleteDay ? 'दिन का डेटा हटाएं / रीसेट करें' : 'दैनिक कमाई एडिट करें'}</span>
              </DialogTitle>
              <DialogDescription className="text-xs font-semibold text-slate-500 flex items-center gap-2 pt-0.5">
                <span className="bg-slate-100 text-slate-800 px-2 py-0.5 rounded font-bold">
                  तारीख़: {formatDateDDMMYYYY(ledgerEditDay.date)}
                </span>
                {ledgerEditDay.isToday && (
                  <Badge className="bg-primary text-white border-0 text-[10px] px-1.5 py-0">TODAY</Badge>
                )}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 mt-2">
              {!confirmDeleteDay ? (
                <>
                  <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-600">वर्तमान दर्ज कमाई:</span>
                    <span className="font-black text-emerald-700 text-sm">
                      {ledgerEditDay.isOffDuty ? 'छुट्टी (₹0)' : `₹${Number(ledgerEditDay.dayEarned || ledgerEditDay.paid || 0).toLocaleString('en-IN')}`}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-extrabold text-slate-700">नई दैनिक कमाई राशि (₹)</Label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-black text-slate-500">₹</span>
                      <Input
                        type="number"
                        min="0"
                        value={ledgerEditAmount}
                        onChange={(e) => setLedgerEditAmount(e.target.value)}
                        placeholder="उदा: 2000"
                        className="h-11 pl-7 pr-3 font-black text-base text-slate-900 bg-white border border-slate-300 rounded-xl focus:border-primary"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-slate-600">रसीद / पेमेंट स्क्रीनशॉट (वैकल्पिक)</Label>
                    <label className="flex items-center justify-between px-3 py-2.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 cursor-pointer text-xs font-semibold text-slate-600">
                      <span className="flex items-center gap-2 truncate">
                        <Upload className="h-4 w-4 text-primary shrink-0" />
                        <span className="truncate">{ledgerEditFile ? ledgerEditFile.name : 'नई फ़ोटो चुनें (Optional)'}</span>
                      </span>
                      {ledgerEditFile && <CheckCircle className="h-4 w-4 text-emerald-600 shrink-0" />}
                      <input
                        type="file"
                        className="hidden"
                        accept="image/*"
                        onChange={(e) => setLedgerEditFile(e.target.files?.[0] || null)}
                      />
                    </label>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <Button
                      type="button"
                      disabled={isSavingLedgerEdit || ledgerEditAmount === '' || isNaN(Number(ledgerEditAmount)) || Number(ledgerEditAmount) < 0}
                      onClick={async () => {
                        setIsSavingLedgerEdit(true)
                        try {
                          await handleInlinePayment(ledgerEditDay.date, ledgerEditAmount, ledgerEditFile)
                          setLedgerEditDay(null)
                          setLedgerEditFile(null)
                        } finally {
                          setIsSavingLedgerEdit(false)
                        }
                      }}
                      className="flex-1 h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs gap-1.5 cursor-pointer"
                    >
                      {isSavingLedgerEdit ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle className="h-3.5 w-3.5" />}
                      <span>अपडेट सेव करें</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        const dStr = format(ledgerEditDay.date, 'yyyy-MM-dd')
                        setLedgerEditDay(null)
                        openDailyShiftModal(dStr)
                      }}
                      className="h-10 px-3 rounded-xl border-indigo-200 text-indigo-700 bg-indigo-50 hover:bg-indigo-100 font-bold text-xs cursor-pointer"
                      title="KM, Rapido/Ola/Uber और खर्च भी बदलें"
                    >
                      पूरा शिफ्ट फॉर्म
                    </Button>
                  </div>

                  {/* Delete / Reset Option */}
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-500 font-medium">गलत एंट्री हो गई?</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setConfirmDeleteDay(true)}
                      className="h-8 px-2.5 text-xs font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50 gap-1 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>इस दिन का डेटा हटाएं (Reset)</span>
                    </Button>
                  </div>
                </>
              ) : (
                <div className="space-y-4">
                  <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 space-y-1.5 text-xs">
                    <p className="font-black text-rose-900 text-sm">
                      क्या आप वाकई {formatDateDDMMYYYY(ledgerEditDay.date)} का पूरा डेटा हटाना चाहते हैं?
                    </p>
                    <p className="text-rose-700 font-medium leading-relaxed">
                      इसे हटाने पर इस दिन की कमाई, शिफ्ट मीटर रिकॉर्ड और रेंट लेज़र एंट्री आपके और मास्टर एडमिन पोर्टल दोनों से हट जाएगी, और एडमिन को नोटिफिकेशन भेजा जाएगा। इसके बाद आप इस दिन का नया डेटा आराम से दोबारा दर्ज कर सकते हैं।
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setConfirmDeleteDay(false)}
                      className="flex-1 h-10 rounded-xl font-bold text-xs cursor-pointer"
                    >
                      वापस जाएं (Cancel)
                    </Button>
                    <Button
                      type="button"
                      disabled={isDeletingDay}
                      onClick={() => handleDeleteDayEntry(ledgerEditDay.date)}
                      className="flex-1 h-10 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-xs gap-1.5 cursor-pointer"
                    >
                      {isDeletingDay ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                      <span>{isDeletingDay ? 'डिलीट हो रहा है...' : 'हाँ, पूरा डेटा हटाएं'}</span>
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Driver Screenshot Lightbox Modal */}
      {showProofView && (
        <Dialog open={showProofView} onOpenChange={setShowProofView}>
          <DialogContent className="rounded-[36px] max-w-lg p-6 bg-white">
            <DialogHeader>
              <DialogTitle className="text-xl font-black text-slate-900">Income Screenshots</DialogTitle>
              <DialogDescription className="text-xs text-slate-400">
                Shift: {activeLogProof?.date ? format(new Date(activeLogProof.date), 'dd MMMM yyyy') : ''}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 mt-2">
              {activeProofUrl ? (
                <div className="rounded-2xl overflow-hidden border border-slate-100 bg-slate-950 flex items-center justify-center max-h-80">
                  <img src={activeProofUrl} alt="Income Proof" className="object-contain max-h-80 w-full" />
                </div>
              ) : (
                <div className="p-8 text-center text-slate-400 text-xs font-bold">No image loaded</div>
              )}

              <div className="flex gap-2 overflow-x-auto pb-1">
                {activeLogProof?.screenshots?.rapido && (
                  <button onClick={() => setActiveProofUrl(activeLogProof.screenshots?.rapido)} className="h-14 w-16 rounded-xl overflow-hidden border-2 shrink-0">
                    <img src={activeLogProof.screenshots?.rapido} alt="Rapido" className="h-full w-full object-cover" />
                  </button>
                )}
                {activeLogProof?.screenshots?.ola && (
                  <button onClick={() => setActiveProofUrl(activeLogProof.screenshots?.ola)} className="h-14 w-16 rounded-xl overflow-hidden border-2 shrink-0">
                    <img src={activeLogProof.screenshots?.ola} alt="Ola" className="h-full w-full object-cover" />
                  </button>
                )}
                {activeLogProof?.screenshots?.uber && (
                  <button onClick={() => setActiveProofUrl(activeLogProof.screenshots?.uber)} className="h-14 w-16 rounded-xl overflow-hidden border-2 shrink-0">
                    <img src={activeLogProof.screenshots?.uber} alt="Uber" className="h-full w-full object-cover" />
                  </button>
                )}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}


      {showLogoutConfirm && (
        <Dialog open={showLogoutConfirm} onOpenChange={setShowLogoutConfirm}>
          <DialogContent className="rounded-md bg-white dark:bg-slate-900 border border-slate-200/90 shadow-2xl p-6 sm:p-7 max-w-sm w-full mx-auto z-[100] text-center">
            <DialogHeader className="flex flex-col items-center gap-3">
              <div className="h-14 w-14 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center shadow-inner">
                <LogOut className="h-7 w-7" />
              </div>
              <DialogTitle className="text-xl font-black text-slate-900 dark:text-white">
                लॉगआउट करें? (Sign Out?)
              </DialogTitle>
              <DialogDescription className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                क्या आप वाकई अपने कैब वेंडर खाते से लॉगआउट करना चाहते हैं?
              </DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-3 mt-6">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowLogoutConfirm(false)}
                className="h-11 rounded-xl border-slate-300 text-slate-700 hover:bg-slate-100 font-bold text-xs cursor-pointer"
              >
                रद्द करें (Cancel)
              </Button>
              <Button
                type="button"
                disabled={isLoggingOut}
                onClick={handleLogout}
                className="h-11 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs shadow-md shadow-rose-600/30 cursor-pointer disabled:opacity-70"
              >
                {isLoggingOut ? 'लॉगआउट हो रहा है...' : 'लॉगआउट करें (Logout)'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
      {/* Driver Profile Photo Upload Modal */}
      <Dialog open={showProfilePhotoModal} onOpenChange={setShowProfilePhotoModal}>
        <DialogContent className="sm:max-w-md rounded-3xl p-6 bg-white shadow-2xl border-slate-200">
          <DialogHeader>
            <DialogTitle className="text-lg font-black text-slate-900 flex items-center gap-2">
              <Camera className="h-5 w-5 text-primary" />
              <span>चालक प्रोफ़ाइल फोटो (Driver Profile Picture)</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500 font-medium">
              अपनी पासपोर्ट या सेल्फी फोटो अपलोड करें। यह फोटो आपके ड्राइवर पोर्टल व मास्टर एडमिन डैशबोर्ड पर दिखेगी।
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col items-center justify-center py-4 space-y-4">
            {/* Current Photo Preview */}
            <div className="relative">
              {driverPhoto ? (
                <img 
                  src={driverPhoto} 
                  alt="Driver Profile" 
                  className="h-28 w-28 rounded-3xl object-cover border-4 border-primary/20 shadow-xl"
                />
              ) : (
                <div className="h-28 w-28 rounded-3xl bg-gradient-to-tr from-purple-600 via-indigo-600 to-primary text-white font-black text-3xl flex items-center justify-center shadow-xl shadow-primary/20">
                  {driverInitials}
                </div>
              )}
            </div>

            {photoUploadSuccess && (
              <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold rounded-xl flex items-center gap-2 animate-in fade-in">
                <CheckCircle className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>{photoUploadSuccess}</span>
              </div>
            )}

            {/* Upload Controls */}
            <div className="w-full space-y-3 pt-2">
              <label className="cursor-pointer block">
                <div className="h-12 w-full rounded-xl bg-gradient-to-r from-primary to-indigo-600 hover:from-primary/95 hover:to-indigo-700 text-white font-bold text-xs shadow-md shadow-primary/20 flex items-center justify-center gap-2 active:scale-95 transition-all">
                  <Upload className="h-4 w-4" />
                  <span>{isUploadingPhoto ? 'फोटो अपलोड हो रही है...' : 'नई फोटो चुनें (Choose / Upload Photo)'}</span>
                </div>
                <input 
                  type="file" 
                  accept="image/*" 
                  className="hidden" 
                  disabled={isUploadingPhoto}
                  onChange={async (e) => {
                    const file = e.target.files?.[0]
                    if (!file) return
                    // Instant preview of user's real uploaded photo
                    const tempPreview = URL.createObjectURL(file)
                    setDriverPhoto(tempPreview)
                    setIsUploadingPhoto(true)
                    try {
                      const optimized = await prepareUploadFile(file, 1000, 300 * 1024)
                      const fd = new FormData()
                      fd.append('file', optimized)
                      fd.append('category', 'avatars')
                      const res = await fetch('/api/upload', { method: 'POST', body: fd })
                      const data = await res.json()
                      if (res.ok && data.url) {
                        setDriverPhoto(data.url)
                        const userKey = session?.user?.username || session?.user?.name || 'default_driver'
                        localStorage.setItem(`smarttracker_driver_photo_${userKey}`, data.url)
                        
                        if (session?.user?.id) {
                          await fetch(`/api/users/${session.user.id}`, {
                            method: 'PUT',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ profile: { photoUrl: data.url } })
                          })
                        }
                        setPhotoUploadSuccess('प्रोफ़ाइल फोटो सफलतापूर्वक सेव हो गई!')
                        setTimeout(() => {
                          setPhotoUploadSuccess('')
                          setShowProfilePhotoModal(false)
                        }, 1500)
                      }
                    } catch (err) {
                      console.error('Photo upload failed:', err)
                    } finally {
                      setIsUploadingPhoto(false)
                    }
                  }}
                />
              </label>

              {driverPhoto && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={async () => {
                    setDriverPhoto(null)
                    const userKey = session?.user?.username || session?.user?.name || 'default_driver'
                    localStorage.removeItem(`smarttracker_driver_photo_${userKey}`)
                    if (session?.user?.id) {
                      await fetch(`/api/users/${session.user.id}`, {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ profile: { photoUrl: '' } })
                      })
                    }
                    setPhotoUploadSuccess('फोटो हटा दी गई!')
                    setTimeout(() => {
                      setPhotoUploadSuccess('')
                      setShowProfilePhotoModal(false)
                    }, 1200)
                  }}
                  className="h-10 w-full rounded-xl border-rose-200 text-rose-600 hover:bg-rose-50 font-bold text-xs"
                >
                  <Trash2 className="h-3.5 w-3.5 mr-1.5" /> फोटो हटाएं (Remove Photo)
                </Button>
              )}

              <Button
                type="button"
                variant="ghost"
                onClick={() => setShowProfilePhotoModal(false)}
                className="h-10 w-full rounded-xl text-slate-500 font-bold text-xs"
              >
                बंद करें (Close)
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* PWA Mobile App Install Wizard */}
      <PwaInstallModal
        open={showGuideModal}
        onOpenChange={setShowGuideModal}
        isIOS={isIOS}
        isInstallable={isInstallable}
        onOneTapInstall={promptInstall}
      />
    </div>
  )
}
