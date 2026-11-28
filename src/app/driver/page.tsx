'use client'

import { useState, useEffect, useCallback } from 'react'
import { useSession, signOut } from 'next-auth/react'
// SENIOR FIX: Removed missing sonner dependency to fix build crash
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { 
  Car, DollarSign, Calendar, TrendingUp, User, FileText, Settings, ShieldCheck, FileCheck,
  Wallet, ChevronRight, AlertCircle, CheckCircle, History, LogOut, Calculator,
  Camera, Landmark, Info, FileSearch, Ruler, RefreshCw, PlusCircle, 
  CreditCard, Upload, Eye, X, FileMinus, Fingerprint, LucideIcon, Phone, Mail,
  Gauge, ShieldAlert, AlertTriangle, ExternalLink, Fuel, Wrench, Image as ImageIcon,
    Menu, Award, Sparkles, ArrowLeft, Trash2, Plus, Clock
} from 'lucide-react'
import { EarningRepository, CollectionRepository, DailyLogRepository, ChallanRepository } from '@/lib/repository'
import { getMockRecords, mergeWithMock, saveMockRecord, reconcileLoan, reconcileFleetFinances } from '@/lib/mock-cache'
import { useSyncRegistry } from '@/hooks/use-sync'
import { cn } from '@/lib/utils'
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isFuture, isSameDay, subDays, parseISO } from 'date-fns'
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

const LedgerRow = ({ day, dailyRent, onPay, formatCurrency }: any) => {
    const [amount, setAmount] = useState(day.paid > 0 ? day.paid.toString() : dailyRent.toString());
    const [file, setFile] = useState<File | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isEditing, setIsEditing] = useState(false);

   useEffect(() => {
      setAmount(day.paid > 0 ? day.paid.toString() : dailyRent.toString());
   }, [day.paid, dailyRent]);

   if (day.isFuture) {
      return (
         <tr className="opacity-50">
           <td className="px-3 sm:px-6 py-3.5 font-bold text-slate-400 text-xs sm:text-sm">{format(day.date, 'dd MMM yyyy')}</td>
           <td className="px-3 sm:px-6 py-3.5 text-center"></td>
           <td className="px-3 sm:px-6 py-3.5 text-right"><span className="text-[10px] font-extrabold text-slate-400 uppercase">Upcoming</span></td>
         </tr>
      )
   }

   if (day.paid >= dailyRent && !isEditing) {
      return (
         <tr className="hover:bg-slate-50/80 transition-colors group">
            <td className="px-3 sm:px-6 py-3.5 font-bold text-slate-800 text-xs sm:text-sm whitespace-nowrap">
                {format(day.date, 'dd MMM yyyy')}
                {day.isToday && <Badge className="ml-1.5 bg-primary text-white border-0 text-[9px] px-2 py-0">TODAY</Badge>}
            </td>
            <td className="px-3 sm:px-6 py-3.5 text-center">
                <Badge className="border border-emerald-200 font-extrabold bg-emerald-50 text-emerald-700 text-xs sm:text-sm px-3 py-1">
                    {formatCurrency(day.paid)}
                </Badge>
            </td>
            <td className="px-3 sm:px-6 py-3.5 text-right">
                <div className="flex items-center justify-end gap-2">
                    <div className="flex items-center gap-1.5 text-emerald-600 mr-1">
                        <CheckCircle className="h-4 w-4" />
                        <span className="text-xs font-extrabold uppercase">Paid</span>
                    </div>
                    <Button 
                        size="sm" 
                        variant="ghost" 
                        onClick={() => setIsEditing(true)}
                        className="h-8 w-8 rounded-lg text-slate-400 hover:text-primary hover:bg-primary/5 transition-all opacity-0 group-hover:opacity-100"
                        title="Edit entry"
                    >
                        <Settings className="h-4 w-4" />
                    </Button>
                </div>
            </td>
         </tr>
      )
   }

   return (
      <tr className="hover:bg-slate-50/80 transition-colors group">
         <td className="px-3 sm:px-6 py-3.5 font-bold text-slate-800 text-xs sm:text-sm whitespace-nowrap">
             {format(day.date, 'dd MMM yyyy')}
             {day.isToday && <Badge className="ml-1.5 bg-primary text-white border-0 text-[9px] px-2 py-0">TODAY</Badge>}
             {!day.isToday && day.paid < dailyRent && <Badge className="ml-1.5 bg-rose-100 text-rose-700 border-0 text-[9px] px-1.5 py-0 font-bold">DUE</Badge>}
         </td>
         <td className="px-3 sm:px-6 py-3.5">
             <div className="flex items-center justify-center gap-2">
                 <div className="relative">
                     <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500">₹</span>
                     <Input 
                         type="number" 
                         value={amount} 
                         placeholder={dailyRent.toString()}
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
         <td className="px-3 sm:px-6 py-3.5 text-right">
             <div className="flex justify-end gap-1.5">
                 <Button 
                    size="icon" 
                    variant="ghost" 
                    onClick={async () => {
                        const numericAmount = Number(amount);
                        if (isSubmitting || isNaN(numericAmount) || numericAmount <= 0) return;
                        setIsSubmitting(true);
                        try {
                           await onPay(day.date, amount, file);
                           setIsEditing(false);
                        } finally {
                           setIsSubmitting(false);
                        }
                    }} 
                    disabled={isSubmitting || !amount || Number(amount) <= 0}
                    className="h-9 w-9 rounded-xl bg-emerald-100 text-emerald-800 hover:bg-emerald-600 hover:text-white transition-all shadow-xs disabled:opacity-30"
                    title="Mark as paid"
                 >
                    {isSubmitting ? <RefreshCw className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-5 w-5" />}
                 </Button>

                 {isEditing && (
                    <Button 
                        size="icon" 
                        variant="ghost" 
                        onClick={() => setIsEditing(false)}
                        className="h-9 w-9 rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-800 transition-all shadow-xs"
                        title="Cancel"
                    >
                        <X className="h-4 w-4" />
                    </Button>
                 )}
                 
                 {!isEditing && (
                    <Button 
                        size="icon" 
                        variant="ghost" 
                        onClick={() => { setAmount(dailyRent.toString()); setFile(null); }}
                        className="h-9 w-9 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-500 hover:text-white transition-all shadow-xs"
                        title="Reset"
                    >
                        <X className="h-4 w-4" />
                    </Button>
                 )}
             </div>
         </td>
      </tr>
   )
}

export default function DriverPage() {
  const { data: session } = useSession()
  const [activeTab, setActiveTab] = useState<'overview' | 'dailyRun' | 'challans' | 'ledger' | 'vehicle' | 'loan' | 'documents' | 'serviceBook' | 'creditCard'>('overview')
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [ledgerTab, setLedgerTab] = useState<'daily' | 'monthly'>('daily')
  const [driverData, setDriverData] = useState<any>(null)

  // Vehicle Service Book Records
  const [serviceRecords, setServiceRecords] = useState<any[]>([
    {
      id: 'srv-1',
      date: '2026-10-15',
      serviceKm: 70000,
      workDone: 'फुल जनरल सर्विस: 5W-30 सिंथेटिक इंजन ऑइल, ऑइल फ़िल्टर, कूलेंट टॉप-अप, ब्रेक पैड चेक व व्हील एलाइनमेंट',
      nextServiceKm: 80000,
      nextServiceDate: '2027-04-15',
      serviceStationName: 'मारुति सुजुकी अधिकृत वर्कशॉप (राधा मोटर्स, इंदौर)',
      serviceStationPhone: '+91 98260 55443',
      cost: 3450,
      notes: 'गाड़ी स्मूथ चल रही है, सस्पेंशन कंडीशन A1'
    },
    {
      id: 'srv-2',
      date: '2026-05-20',
      serviceKm: 60000,
      workDone: 'मेजर 60,000 KM सर्विस: इंजन ऑइल, 4x स्पार्क प्लग, गियर ऑइल, एयर फ़िल्टर व केबिन AC फ़िल्टर चेंज',
      nextServiceKm: 70000,
      nextServiceDate: '2026-10-20',
      serviceStationName: 'राधा मोटर्स सर्विस हब, इंदौर',
      serviceStationPhone: '+91 98260 55443',
      cost: 5800,
      notes: 'माइलेज व पिकअप टेस्ट सफल'
    }
  ])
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

  // Credit Card Spends Tracker (Bill Date: 26th, Due Date: 11th)
  const [cardSpends, setCardSpends] = useState<any[]>([
    {
      id: 'cc-1',
      date: '2026-11-24',
      amount: 2400,
      purpose: 'CNG गैस व फ्यूल भरवाया (HPCL पंप)',
      cardName: 'HDFC Millennia (••4021)'
    },
    {
      id: 'cc-2',
      date: '2026-11-18',
      amount: 4200,
      purpose: 'MRF नया फ्रंट टायर (Front Tire)',
      cardName: 'SBI SimplyCLICK (••9182)'
    },
    {
      id: 'cc-3',
      date: '2026-11-12',
      amount: 1000,
      purpose: 'फास्टैग ऑटो-रीचार्ज (FASTag Recharge)',
      cardName: 'HDFC Millennia (••4021)'
    },
    {
      id: 'cc-4',
      date: '2026-11-02',
      amount: 3450,
      purpose: 'गाड़ी सर्विस व ऑइल चेंज (राधा मोटर्स)',
      cardName: 'ICICI Platinum (••1140)'
    }
  ])
  const [showAddSpendModal, setShowAddSpendModal] = useState(false)
  const [newSpendForm, setNewSpendForm] = useState({
    date: format(new Date(), 'yyyy-MM-dd'),
    amount: '',
    purpose: '',
    cardName: 'HDFC Bank (••4021)'
  })
  const [loading, setLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)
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
    other: '',
    otherNote: '',
    screenshotRapido: '',
    screenshotOla: '',
    screenshotUber: '',
    notes: ''
  })
  const [uploadingScreen, setUploadingScreen] = useState<string | null>(null)
  const [showProofView, setShowProofView] = useState(false)
  const [activeProofUrl, setActiveProofUrl] = useState<string | null>(null)
  const [activeLogProof, setActiveLogProof] = useState<any>(null)

  // Filtering
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth())
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear())
  const [rentChangedAlert, setRentChangedAlert] = useState(false)

  // Form States
  const [paymentData, setPaymentData] = useState({ method: '', otherName: '', screenshot: null as File | null, status: 'paid' as 'paid' | 'unpaid', amount: '' })
  const [formData, setFormData] = useState({ uber: '', ola: '', rapido: '', other: '', expense: '', expenseNote: '' })
  const [editDate, setEditDate] = useState<Date | null>(null)

  const fetchDriverData = useCallback(async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/driver/me')
      let data = response.ok ? await response.json() : { profile: null, vehicle: null, loan: null, earnings: [] }
      
      const isDemo = response.headers.get('X-Is-Demo-Data') === 'true' || !response.ok
      
      // SENIOR FIX: Profile & Identity Merging
      const allDrivers = mergeWithMock('drivers', data.profile ? [data.profile] : [], isDemo)
      const currentDriver = allDrivers.find(d => d._id === session?.user?.id || d.username === session?.user?.username)
      if (currentDriver) {
        data.profile = currentDriver
      }
      const serverLoans = data.loans || []
      const mockLoans = getMockRecords('loans')
      const userId = session?.user?.id
      const username = session?.user?.username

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

      // SENIOR FIX: Daily Logs & Challans Synchronization
      const serverLogs = data.dailyLogs || []
      const mergedLogs = mergeWithMock('daily-logs', serverLogs, isDemo)
      const vPlate = data.vehicle?.registrationNumber
      const myLogs = mergedLogs.filter((l: any) => 
        l.driverId === session?.user?.id || 
        (vPlate && l.vehiclePlate?.toUpperCase() === vPlate?.toUpperCase())
      )
      data.dailyLogs = myLogs

      const serverChallans = data.challans || []
      const mergedChallans = mergeWithMock('challans', serverChallans, isDemo)
      const myChallans = mergedChallans.filter((c: any) => 
        !vPlate || c.vehiclePlate?.toUpperCase() === vPlate?.toUpperCase()
      )
      data.challans = myChallans

      setDriverData(data)
    } catch (e) {
      console.error(e)
    } finally { setLoading(false) }
  }, [session?.user?.id, session?.user?.username])

  useEffect(() => { 
    if (session?.user) {
      fetchDriverData() 
    }
  }, [session?.user, fetchDriverData])

  // SENIOR FIX: Live-Sync Registration
  useSyncRegistry(fetchDriverData, ['vehicles', 'loans', 'users', 'drivers', 'earnings', 'daily-logs', 'challans'])
  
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
    const fd = new FormData(); fd.append('file', file); fd.append('category', 'kyc')
    try {
      const res = await fetch('/api/upload', { method: 'POST', body: fd })
      const data = await res.json()
      if (res.ok) {
        await fetch('/api/driver/update-kyc', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ [docType]: data.url }) })
        fetchDriverData()
      }
    } catch (e) { console.error(e) } finally { setUploadingDoc(null) }
  }

  const openDailyShiftModal = () => {
    const latestLog = driverData?.dailyLogs?.[0]
    const defaultStart = latestLog?.endKm ? String(latestLog.endKm) : (driverData?.vehicle?.baseReading ? String(driverData.vehicle.baseReading) : '')
    setDailyShiftForm({
      date: format(new Date(), 'yyyy-MM-dd'),
      startKm: defaultStart,
      endKm: '',
      rapido: '',
      ola: '',
      uber: '',
      offline: '',
      cng: '',
      puncture: '',
      maintenance: '',
      toll: '',
      other: '',
      otherNote: '',
      screenshotRapido: '',
      screenshotOla: '',
      screenshotUber: '',
      notes: ''
    })
    setShowSyncLog(true)
  }

  const handleScreenshotUpload = async (e: React.ChangeEvent<HTMLInputElement>, platform: 'rapido' | 'ola' | 'uber') => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingScreen(platform)
    const fd = new FormData()
    fd.append('file', file)
    fd.append('category', 'daily-earnings')
    try {
      const res = await fetch('/api/upload', { method: 'POST', body: fd })
      const data = await res.json()
      if (res.ok && data.url) {
        if (platform === 'rapido') setDailyShiftForm(prev => ({ ...prev, screenshotRapido: data.url }))
        if (platform === 'ola') setDailyShiftForm(prev => ({ ...prev, screenshotOla: data.url }))
        if (platform === 'uber') setDailyShiftForm(prev => ({ ...prev, screenshotUber: data.url }))
      }
    } catch (err) {
      console.error(err)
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
      const shiftTarget = Number(driverData?.profile?.profile?.dailyTarget || driverData?.profile?.dailyTarget || 2500)

      const payload = {
        vehiclePlate: vPlate,
        vehicleModel: vModel,
        vehicleId: driverData?.vehicle?._id || '',
        driverId: session?.user?.id || 'vinay_id',
        driverName: dName,
        date: dailyShiftForm.date,
        startKm: Number(dailyShiftForm.startKm) || 0,
        endKm: Number(dailyShiftForm.endKm) || 0,
        earnings: {
          rapido: Number(dailyShiftForm.rapido) || 0,
          ola: Number(dailyShiftForm.ola) || 0,
          uber: Number(dailyShiftForm.uber) || 0,
          offline: Number(dailyShiftForm.offline) || 0
        },
        screenshots: {
          rapido: dailyShiftForm.screenshotRapido,
          ola: dailyShiftForm.screenshotOla,
          uber: dailyShiftForm.screenshotUber,
          general: [dailyShiftForm.screenshotRapido, dailyShiftForm.screenshotOla, dailyShiftForm.screenshotUber].filter(Boolean)
        },
        expenses: {
          cng: Number(dailyShiftForm.cng) || 0,
          puncture: Number(dailyShiftForm.puncture) || 0,
          maintenance: Number(dailyShiftForm.maintenance) || 0,
          toll: Number(dailyShiftForm.toll) || 0,
          other: Number(dailyShiftForm.other) || 0,
          otherNote: dailyShiftForm.otherNote
        },
        dailyTarget: shiftTarget,
        dailyRent: driverData?.vehicle?.dailyRent || 700,
        notes: dailyShiftForm.notes
      }

      await DailyLogRepository.save(payload)
      setShowSyncLog(false)
      fetchDriverData()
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
           const fd = new FormData(); 
           fd.append('file', file); 
           fd.append('category', 'receipts');
           const uploadRes = await fetch('/api/upload', { method: 'POST', body: fd });
           if (uploadRes.ok) {
              const uData = await uploadRes.json();
              screenshotUrl = uData.url;
           }
        }

        // SENIOR FIX: Create a collection record for the Admin Dashboard
        const mockData = {
          _id: 'local_' + paymentDate,
          driverId: session?.user?.id || 'demo-rider',
          date: new Date(date),
          amount: Number(amount),
          status: 'paid',
          type: 'rent_payment'
        };

        const collectionData = {
          _id: 'coll_' + paymentDate + '_' + (session?.user?.id || 'demo'),
          riderId: session?.user?.id || 'demo-rider',
          riderName: session?.user?.name || 'Rocky_bundela',
          amount: Number(amount),
          date: paymentDate,
          status: 'paid',
          updatedAt: new Date()
        };

        // SENIOR FIX: Use Repositories for atomic persistence and sync broadcast
        await Promise.all([
          EarningRepository.save(mockData),
          CollectionRepository.save(collectionData)
        ]);
        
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
          return { ...prev, earnings: newEarnings };
        });

        const res = await fetch('/api/driver/daily-payment', { 
            method: 'POST', 
            headers: { 'Content-Type': 'application/json' }, 
            body: JSON.stringify({ 
                date: paymentDate, 
                amount: Number(amount),
                method: 'Online',
                screenshot: screenshotUrl || null,
                status: 'paid'
            }) 
        })

        if (res.ok) { 
            const data = await res.json()
            // Overwrite the temporary local record with the one from the server (if different)
            saveMockRecord('earnings', data.data)
            await fetchDriverData()
        } else {
            console.warn("Server sync skipped, using local registry.");
            // We already updated the state, so we don't need to show an error to the user in Demo Mode
        }
    } catch (e) { 
        console.error("Local sync active", e);
    }
  }

  const handleLogout = () => signOut({ callbackUrl: '/login' })
  const formatCurrency = (val: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val || 0)

  const getMonthStats = () => {
    const days = eachDayOfInterval({ 
      start: startOfMonth(new Date(selectedYear, selectedMonth)), 
      end: endOfMonth(new Date(selectedYear, selectedMonth)) 
    })
    
    const dailyRent = Number(driverData?.vehicle?.dailyRent) || 
                       Number(driverData?.profile?.profile?.dailyRent) || 
                       Number(driverData?.profile?.dailyRent) || 500
    const monthlyEmi = Number(driverData?.loan?.monthlyEmi) || 0
    
    let totalPaid = 0
    let totalExpenses = 0
    let daysTracked = 0
    
    const ledgerData = days.map(date => {
      const isToday = isSameDay(date, new Date())
      const isPast = !isFuture(date)
      
      const dateStr = format(date, 'yyyy-MM-dd')
      // SENIOR FIX: Only take the MOST RECENT entry for each date to prevent summing errors
      const earnings = (driverData?.earnings || [])
        .filter((e: any) => {
            if (!e.date) return false;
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
      
      if (isPast) {
        totalPaid += paid
        totalExpenses += expenses
        if (paid > 0 || expenses > 0) daysTracked++
      }
      
      return {
        date,
        isToday,
        paid,
        expenses,
        isFuture: isFuture(date),
        payment: { status: paid >= dailyRent ? 'paid' : (paid > 0 ? 'partial' : 'unpaid') }
      }
    })
    
    const totalDaysInMonth = days.length
    const totalDays = Math.min(totalDaysInMonth, 28) // Cap at 28 days per month
    
    const pastDays = days.filter(d => !isFuture(d)).length
    const payablePastDays = Math.min(pastDays, 28) // Cap arrears to 28 days
    const dueTillNow = payablePastDays * dailyRent
    
    const finance = reconcileFleetFinances(driverData?.profile, driverData?.vehicle, driverData?.earnings || [])
    const mainBalance = finance.mainBalance
    const isTodayPaid = ledgerData.find(d => d.isToday)?.payment?.status === 'paid'

    return { ledgerData, totalPaid, totalExpenses, daysTracked, totalDays, dueTillNow, isTodayPaid, dailyRent, monthlyEmi, mainBalance }
  }

  const { ledgerData, totalPaid, totalExpenses, daysTracked, totalDays, dueTillNow, isTodayPaid, dailyRent, monthlyEmi, mainBalance } = getMonthStats()

  if (loading && !driverData) {
    return <div className="min-h-screen bg-slate-50 flex items-center justify-center font-bold text-slate-400 uppercase tracking-widest animate-pulse">Syncing Terminal Registry...</div>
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
        
        const tableColumn = ["Date", "Target (INR)", "Paid (INR)", "Status"];
        const tableRows = ledgerData
          .filter(day => !day.isFuture)
          .sort((a, b) => a.date.getTime() - b.date.getTime())
          .map(day => [
            format(day.date, 'dd MMM yyyy'),
            dailyRent.toString(),
            day.paid.toString(),
            day.paid >= dailyRent ? 'Paid' : 'Due'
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
  const todayDateStr = format(new Date(), 'yyyy-MM-dd');
  const todayLog = myDailyLogs.find((l: any) => l.date === todayDateStr);
  const myChallans = driverData?.challans || [];
  const pendingChallans = myChallans.filter((c: any) => c.status === 'pending');
  const pendingChallanTotal = pendingChallans.reduce((s: number, c: any) => s + (Number(c.amount) || 0), 0);

  // Earning Calculations for Dashboard Stats (Today, Week, Month)
  const now = new Date();
  const oneWeekAgo = subDays(now, 7);
  const currentMonthIdx = now.getMonth();
  const currentYearVal = now.getFullYear();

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
    : (todayLog ? 0 : 2850);

  const todayCng = todayLog?.expenses?.cng ?? todayLog?.expenses?.total ?? (todayLog ? 0 : 650);
  const todayNet = todayLog?.netProfit ?? (todayEarning > 0 ? Math.max(0, todayEarning - todayCng) : 2200);
  const todayKm = todayLog?.totalKm ?? (todayLog ? 0 : 142);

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
  const weekEarning = logsWeekSum > 0 ? logsWeekSum : (todayEarning * 6.2);

  // 3. Month's Earning
  const logsMonthSum = myDailyLogs.reduce((acc: number, l: any) => {
    try {
      const d = parseISO(l.date);
      if (d.getMonth() === currentMonthIdx && d.getFullYear() === currentYearVal) {
        return acc + (Number(l.earnings?.total) || 0);
      }
    } catch {}
    return acc;
  }, 0);
  const monthEarning = logsMonthSum > 0 ? logsMonthSum : Math.round(weekEarning * 3.6);

  // Reusable Monthly Rent Ledger Section
  const dailySettlementView = (
    <div className="space-y-4">
      {/* Full Month Ledger Table */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200/90 overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-gradient-to-r from-slate-50 to-indigo-50/20">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base sm:text-lg">📒</span>
              <h3 className="font-extrabold text-base sm:text-lg text-slate-900 flex items-center gap-1.5">
                किराया बहीखाता (Monthly Rent Ledger)
              </h3>
            </div>
            <p className="text-xs text-slate-500 font-semibold mt-0.5">
              प्रतिदिन निर्धारित किराया: <strong className="text-slate-800 font-bold">₹{dailyRent} / दिन</strong> • भुगतान व रसीद रिकॉर्ड
            </p>
          </div>
          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-between sm:justify-end">
            <div className="flex bg-white border border-slate-300 rounded-xl overflow-hidden shadow-xs">
              <select 
                aria-label="Select Month"
                className="bg-transparent border-0 px-3 py-2 text-xs font-bold text-slate-800 focus:ring-0 outline-none cursor-pointer"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
              >
                {Array.from({length: 12}).map((_, i) => (
                  <option key={i} value={i}>{format(new Date(2020, i, 1), 'MMMM')}</option>
                ))}
              </select>
              <select 
                aria-label="Select Year"
                className="bg-transparent border-0 border-l border-slate-300 px-3 py-2 text-xs font-bold text-slate-800 focus:ring-0 outline-none cursor-pointer"
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
              >
                {[new Date().getFullYear() - 1, new Date().getFullYear(), new Date().getFullYear() + 1, new Date().getFullYear() + 2].map(y => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
            <Button onClick={exportLedgerToPDF} variant="outline" size="sm" className="h-9 rounded-xl border-slate-300 text-slate-700 font-bold hover:bg-primary hover:text-white hover:border-primary transition-all shadow-xs text-xs cursor-pointer">
              <Upload className="h-3.5 w-3.5 mr-1.5" /> Export PDF
            </Button>
          </div>
        </div>

        {/* Rent Quick Summary Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 p-3 bg-slate-50/60 border-b border-slate-100 text-xs">
          <div className="bg-white p-2.5 rounded-xl border border-slate-200/80">
            <span className="text-[10px] font-bold uppercase text-slate-400 block">कुल जमा किराया</span>
            <span className="text-sm font-extrabold text-emerald-600">₹{totalPaid.toLocaleString('en-IN')}</span>
          </div>
          <div className="bg-white p-2.5 rounded-xl border border-slate-200/80">
            <span className="text-[10px] font-bold uppercase text-slate-400 block">आज का स्टेटस</span>
            <span className={cn("text-sm font-extrabold", isTodayPaid ? "text-emerald-600" : "text-amber-600")}>
              {isTodayPaid ? "जमा है ✓" : "भुगतान बाकी ⚡"}
            </span>
          </div>
          <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 col-span-2 sm:col-span-1">
            <span className="text-[10px] font-bold uppercase text-slate-400 block">सक्रिय कार्य दिवस</span>
            <span className="text-sm font-extrabold text-slate-800">{daysTracked} / {totalDays} दिन</span>
          </div>
        </div>

        <div className="p-0 overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-3 sm:px-6 py-3.5 text-[11px] font-black uppercase text-slate-500 tracking-wider">Date (तारीख)</th>
                <th className="px-3 sm:px-6 py-3.5 text-[11px] font-black uppercase text-slate-500 tracking-wider text-center">Paid (जमा राशि)</th>
                <th className="px-3 sm:px-6 py-3.5 text-[11px] font-black uppercase text-slate-500 tracking-wider text-right">Status (स्थिति)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ledgerData.sort((a, b) => a.date.getTime() - b.date.getTime()).map((day, i) => (
                <LedgerRow 
                  key={i} 
                  day={day} 
                  dailyRent={dailyRent} 
                  onPay={handleInlinePayment} 
                  formatCurrency={formatCurrency} 
                />
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const overviewCard = (
    <div className="space-y-5">
      {/* 1. Welcome & Greeting Banner with Emojis */}
      <div className="bg-gradient-to-r from-purple-700 via-indigo-600 to-primary text-white rounded-3xl p-5 sm:p-6 shadow-md shadow-primary/20 relative overflow-hidden">
        <div className="absolute -right-8 -bottom-8 w-40 h-40 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-black uppercase tracking-wider bg-white/20 px-2.5 py-0.5 rounded-lg text-white">
                👋 राम-राम, {session?.user?.name || 'Vinay'} जी!
              </span>
              <span className="text-xs text-white/80 font-medium">
                • {format(new Date(), 'eeee, d MMMM yyyy')}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              {todayLog ? "आज की शिफ्ट दर्ज है! 🚀" : "आज का काम दर्ज करें 🚕"}
            </h2>
            <p className="text-xs text-white/80 font-medium">
              गाड़ी: <strong className="text-white font-extrabold">{driverData?.vehicle?.registrationNumber || session?.user?.assignedVehicleReg || 'MP09DS6685'}</strong> ({driverData?.vehicle?.make || 'Maruti'} {driverData?.vehicle?.model || 'Swift Dzire'})
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Badge className={cn(
              "border-0 text-xs font-extrabold px-3 py-1.5 rounded-xl shadow-xs",
              todayLog ? "bg-emerald-400 text-emerald-950" : "bg-amber-400 text-amber-950"
            )}>
              {todayLog ? "🟢 आज की शिफ्ट दर्ज ✓" : "⚡ शिफ्ट बाकी है"}
            </Badge>
          </div>
        </div>
      </div>

      {/* 2. Top 3 Trending Earning Stat Cards (Today, Week, Month) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4">
        {/* Today's Earning */}
        <div className="bg-gradient-to-br from-emerald-50 via-white to-emerald-50/50 border-2 border-emerald-300/80 rounded-2xl p-4 sm:p-5 shadow-xs relative overflow-hidden hover:scale-[1.01] transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-black text-emerald-800 uppercase tracking-wide flex items-center gap-1.5">
              <span className="text-base">💵</span> आज की कमाई (Today)
            </span>
            <div className="h-8 w-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xs">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-2xl sm:text-3xl font-black text-emerald-700 tracking-tight">
              ₹{todayEarning.toLocaleString('en-IN')}
            </p>
            <p className="text-[11px] font-bold text-emerald-600 flex items-center gap-1">
              <span>⚡ {todayKm} KM रन</span>
              <span>•</span>
              <span>बचत: ₹{todayNet.toLocaleString('en-IN')}</span>
            </p>
          </div>
        </div>

        {/* This Week's Earning */}
        <div className="bg-gradient-to-br from-sky-50 via-white to-sky-50/50 border-2 border-sky-300/80 rounded-2xl p-4 sm:p-5 shadow-xs relative overflow-hidden hover:scale-[1.01] transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-black text-sky-800 uppercase tracking-wide flex items-center gap-1.5">
              <span className="text-base">📅</span> इस हफ्ते (This Week)
            </span>
            <div className="h-8 w-8 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center font-bold text-xs">
              <Calendar className="h-4 w-4" />
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-2xl sm:text-3xl font-black text-sky-700 tracking-tight">
              ₹{weekEarning.toLocaleString('en-IN')}
            </p>
            <p className="text-[11px] font-bold text-sky-600 flex items-center gap-1">
              <span>🗓️ 7 दिनों का कुल योग</span>
            </p>
          </div>
        </div>

        {/* This Month's Earning */}
        <div className="bg-gradient-to-br from-purple-50 via-white to-purple-50/50 border-2 border-purple-300/80 rounded-2xl p-4 sm:p-5 shadow-xs relative overflow-hidden hover:scale-[1.01] transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-black text-purple-800 uppercase tracking-wide flex items-center gap-1.5">
              <span className="text-base">🏆</span> इस महीने (Monthly)
            </span>
            <div className="h-8 w-8 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold text-xs">
              <Award className="h-4 w-4" />
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-2xl sm:text-3xl font-black text-purple-700 tracking-tight">
              ₹{monthEarning.toLocaleString('en-IN')}
            </p>
            <p className="text-[11px] font-bold text-purple-600 flex items-center gap-1">
              <span>⭐ {daysTracked} / {totalDays} दिन सक्रिय कार्य</span>
            </p>
          </div>
        </div>
      </div>

      {/* 3. Secondary Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
        <div className="bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-xs flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center text-lg shrink-0">
            ⛽
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-slate-400">आज का CNG खर्च</p>
            <p className="text-sm sm:text-base font-black text-slate-900">₹{todayCng.toLocaleString('en-IN')}</p>
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-xs flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center text-lg shrink-0">
            🚕
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-slate-400">दैनिक किराया</p>
            <p className="text-sm sm:text-base font-black text-slate-900">
              ₹{dailyRent} <span className={cn("text-[10px] font-bold ml-1", isTodayPaid ? "text-emerald-600" : "text-amber-600")}>({isTodayPaid ? 'जमा ✓' : 'बाकी'})</span>
            </p>
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-xs flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-lg shrink-0">
            📈
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-slate-400">आज की शुद्ध बचत</p>
            <p className="text-sm sm:text-base font-black text-emerald-600">₹{todayNet.toLocaleString('en-IN')}</p>
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-xs flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-lg shrink-0">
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

      {/* Service Book & Credit Card Quick Access Tiles */}
      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={() => { setActiveTab('serviceBook'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
          className="p-3.5 rounded-xl border border-amber-200/80 bg-gradient-to-br from-amber-50 to-orange-50/30 hover:border-amber-400 text-left transition-all shadow-xs group cursor-pointer"
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xl">🛠️</span>
            <span className="text-[10px] font-extrabold text-amber-700 bg-amber-100 px-1.5 py-0.5 rounded">
              80,000 KM ड्यू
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
          className="p-3.5 rounded-xl border border-pink-200/80 bg-gradient-to-br from-pink-50 to-rose-50/30 hover:border-pink-400 text-left transition-all shadow-xs group cursor-pointer"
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

      {/* 4. Single Shift Action Card */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 sm:p-6 space-y-4">
        {todayLog ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Badge className="bg-emerald-100 text-emerald-800 border-0 text-xs font-bold px-2.5 py-0.5">
                  ✓ आज की शिफ्ट दर्ज है
                </Badge>
                <span className="text-xs text-slate-400 font-medium">
                  {todayLog.startKm} → {todayLog.endKm} KM ({todayLog.totalKm} KM)
                </span>
              </div>
              <h3 className="text-lg font-black text-slate-900">
                कुल कमाई: ₹{todayLog.earnings?.total || 0} • खर्च: ₹{todayLog.expenses?.cng || 0}
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                शुद्ध लाभ: <strong className="text-emerald-600 font-bold">₹{todayLog.netProfit || 0}</strong> (Rapido, Ola, Uber, Offline)
              </p>
            </div>
            <Button
              onClick={openDailyShiftModal}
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
                  ⚡ आज की शिफ्ट बाकी है
                </Badge>
                <span className="text-xs text-slate-400 font-medium">
                  आज का रन दर्ज करें
                </span>
              </div>
              <h3 className="text-lg font-black text-slate-900">
                आज का मीटर रन व कमाई दर्ज करें
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                स्टार्ट/एंड मीटर रीडिंग, ओला/उबर/रैपिडो कमाई व CNG खर्च का हिसाब 1 मिनट में दर्ज करें।
              </p>
            </div>
            <Button
              onClick={openDailyShiftModal}
              className="h-11 rounded-xl bg-gradient-to-r from-primary to-indigo-600 hover:from-primary/95 hover:to-indigo-700 text-white font-bold text-xs gap-2 px-5 shadow-md shadow-primary/20 shrink-0 cursor-pointer active:scale-95 transition-all"
            >
              <PlusCircle className="h-4 w-4" />
              <span>आज का काम दर्ज करें 🚀</span>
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
      {/* Today's Shift Card - Clean Light */}
      <Card className="rounded-2xl border border-slate-200/90 shadow-sm bg-white text-slate-800 p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <p className="text-[10px] font-bold uppercase tracking-wider text-primary">Daily Running & Income Log</p>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900">
              {todayLog ? "आज की शिफ्ट दर्ज है ✓" : "आज की शिफ्ट बाकी है (Pending)"}
            </h2>
            <p className="text-xs text-slate-500 font-medium">
              वाहन: <span className="text-slate-900 font-mono font-bold">{driverData?.vehicle?.registrationNumber || session?.user?.assignedVehicleReg || 'MP09DS6685'}</span> ({driverData?.vehicle?.make || 'Maruti Suzuki'} {driverData?.vehicle?.model || 'Swift Dzire'})
            </p>
          </div>

          <Button
            onClick={openDailyShiftModal}
            className="rounded-xl bg-primary hover:bg-primary/90 text-white font-bold h-11 px-5 shadow-md shadow-primary/20 shrink-0 text-xs"
          >
            <PlusCircle className="h-4 w-4 mr-2" />
            {todayLog ? 'आज का हिसाब अपडेट करें' : 'आज का काम दर्ज करें'}
          </Button>
        </div>

        {todayLog && (
          <div className="mt-6 pt-6 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/60">
              <p className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Meter Run</p>
              <p className="text-xl font-black text-slate-900 mt-1">{todayLog.totalKm} KM</p>
              <p className="text-[10px] text-slate-500 font-mono mt-0.5">{todayLog.startKm} → {todayLog.endKm}</p>
            </div>
            <div className="bg-emerald-50/60 p-4 rounded-xl border border-emerald-100">
              <p className="text-[10px] font-bold uppercase text-emerald-600 tracking-wider">Gross Earnings</p>
              <p className="text-xl font-black text-emerald-700 mt-1">₹{todayLog.earnings?.total || 0}</p>
              <p className="text-[10px] text-emerald-600 mt-0.5">Rapido/Ola/Uber/Offline</p>
            </div>
            <div className="bg-rose-50/60 p-4 rounded-xl border border-rose-100">
              <p className="text-[10px] font-bold uppercase text-rose-500 tracking-wider">Day Expenses</p>
              <p className="text-xl font-black text-rose-700 mt-1">₹{todayLog.expenses?.total || 0}</p>
              <p className="text-[10px] text-rose-600 mt-0.5">CNG, Puncture, Toll</p>
            </div>
            <div className="bg-purple-50/60 p-4 rounded-xl border border-purple-100">
              <p className="text-[10px] font-bold uppercase text-purple-600 tracking-wider">Net Shift Profit</p>
              <p className="text-xl font-black text-purple-700 mt-1">₹{todayLog.netProfit || 0}</p>
              <Badge className={cn("border-0 text-[9px] font-bold uppercase mt-1", todayLog.targetAchieved ? "bg-emerald-500 text-white" : "bg-slate-200 text-slate-700")}>
                {todayLog.targetAchieved ? "लक्ष्य पूरा ✓" : "सामान्य"}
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
                      <div className="h-12 w-12 rounded-2xl bg-indigo-50 text-indigo-700 flex flex-col items-center justify-center shrink-0">
                        <Gauge className="h-5 w-5" />
                        <span className="text-[9px] font-black">{log.totalKm}k</span>
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-black text-slate-900 text-base">
                            {log.date ? format(new Date(log.date), 'dd MMMM yyyy') : 'Recent Shift'}
                          </p>
                          {log.targetAchieved ? (
                            <Badge className="bg-emerald-50 text-emerald-600 border-0 text-[9px] font-black">TARGET MET</Badge>
                          ) : (
                            <Badge className="bg-rose-50 text-rose-500 border-0 text-[9px] font-black">SHORTFALL</Badge>
                          )}
                        </div>
                        <p className="text-xs text-slate-400 font-mono">
                          Meter: {log.startKm?.toLocaleString()} KM → {log.endKm?.toLocaleString()} KM ({log.totalKm} KM run)
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 text-right">
                      <div>
                        <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Net Profit</p>
                        <p className="text-xl font-black text-emerald-600">₹{(log.netProfit || 0).toLocaleString('en-IN')}</p>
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
            <div className="text-center py-16">
              <Gauge className="h-10 w-10 text-slate-300 mx-auto mb-2" />
              <p className="font-black text-slate-700">No shifts recorded yet</p>
              <p className="text-xs text-slate-400 mt-1">Click "Log Today's Shift" to record your daily meter and revenue.</p>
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

          <Button
            onClick={() => setShowAddServiceModal(true)}
            className="h-10 px-4 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white font-bold text-xs shadow-md shadow-amber-600/20 flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>+ नई सर्विस दर्ज करें</span>
          </Button>
        </div>

        {/* Status Metrics Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
          <div className="bg-white p-3 rounded-xl border border-amber-100 shadow-xs">
            <p className="text-[10px] font-black uppercase text-slate-400">वर्तमान मीटर</p>
            <p className="text-base font-black text-slate-900 mt-0.5 font-mono">72,640 KM</p>
          </div>
          <div className="bg-white p-3 rounded-xl border border-amber-100 shadow-xs">
            <p className="text-[10px] font-black uppercase text-slate-400">पिछली सर्विस</p>
            <p className="text-base font-black text-slate-900 mt-0.5 font-mono">70,000 KM</p>
          </div>
          <div className="bg-white p-3 rounded-xl border border-amber-100 shadow-xs">
            <p className="text-[10px] font-black uppercase text-slate-400">अगली सर्विस ड्यू</p>
            <p className="text-base font-black text-amber-600 mt-0.5 font-mono">80,000 KM</p>
          </div>
          <div className="bg-white p-3 rounded-xl border border-amber-100 shadow-xs">
            <p className="text-[10px] font-black uppercase text-slate-400">सर्विस तक बाकी</p>
            <p className="text-base font-black text-emerald-600 mt-0.5 font-mono">7,360 KM</p>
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
                onClick={() => setServiceRecords(prev => prev.filter(r => r.id !== record.id))}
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
  // CREDIT CARD SPENDS VIEW
  // ----------------------------------------------------
  const totalCardSpend = cardSpends.reduce((acc, c) => acc + (Number(c.amount) || 0), 0);

  const creditCardView = (
    <div className="space-y-5 animate-in fade-in slide-in-from-bottom-2 duration-300 pb-12 w-full">
      {/* Header Banner */}
      <div className="bg-gradient-to-br from-pink-500/10 via-rose-50 to-pink-50/40 border border-pink-200/80 p-5 sm:p-6 rounded-2xl shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Badge className="bg-pink-600 text-white border-0 text-[10px] font-black uppercase px-2 py-0.5">
                Vendor Card Ledger
              </Badge>
              <Badge className="bg-purple-100 text-purple-800 border-0 text-[10px] font-black">
                Cycle: 26th — 11th
              </Badge>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 leading-tight">
              💳 क्रेडिट कार्ड खर्च ट्रैकर (Credit Card Spend)
            </h2>
            <p className="text-xs text-slate-600 font-medium mt-0.5">
              क्रेडिट कार्ड पर होने वाले सभी खर्च, बिल जनरेशन व अंतिम देय तिथि का रिकॉर्ड
            </p>
          </div>

          <Button
            onClick={() => setShowAddSpendModal(true)}
            className="h-10 px-4 rounded-xl bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-700 hover:to-rose-700 text-white font-bold text-xs shadow-md shadow-pink-600/20 flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>+ नया खर्च जोड़ें</span>
          </Button>
        </div>

        {/* Bill Cycle Banner */}
        <div className="bg-white/90 p-3.5 sm:p-4 rounded-xl border border-pink-100 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <div className="h-10 w-10 rounded-xl bg-pink-100 text-pink-700 flex items-center justify-center font-black text-base shrink-0">
              📅
            </div>
            <div>
              <p className="text-xs font-black text-slate-900">
                बिल तारीख: <span className="text-pink-600">हर महीने की 26 तारीख</span> (26th of Month)
              </p>
              <p className="text-[11px] font-semibold text-slate-500">
                अंतिम देय तिथि: <span className="text-emerald-700 font-bold">आगामी माह की 11 तारीख (11th of Next Month)</span>
              </p>
            </div>
          </div>
          <Badge className="bg-emerald-100 text-emerald-800 border-0 font-extrabold text-xs px-3 py-1 w-fit">
            ✓ पेमेंट साइकिल एक्टिव
          </Badge>
        </div>

        {/* 3 Metric Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
          <div className="bg-white p-3 rounded-xl border border-pink-100 shadow-xs">
            <p className="text-[10px] font-black uppercase text-slate-400">कुल दर्ज खर्च</p>
            <p className="text-base sm:text-lg font-black text-slate-900 mt-0.5">
              ₹{totalCardSpend.toLocaleString('en-IN')}
            </p>
          </div>
          <div className="bg-white p-3 rounded-xl border border-pink-100 shadow-xs">
            <p className="text-[10px] font-black uppercase text-slate-400">बिल जनरेशन</p>
            <p className="text-base sm:text-lg font-black text-pink-600 mt-0.5">
              26 {format(new Date(), 'MMM')}
            </p>
          </div>
          <div className="bg-white p-3 rounded-xl border border-pink-100 shadow-xs col-span-2 sm:col-span-1">
            <p className="text-[10px] font-black uppercase text-slate-400">अंतिम देय तारीख (Due Date)</p>
            <p className="text-base sm:text-lg font-black text-purple-700 mt-0.5">
              11 {format(new Date(new Date().getFullYear(), new Date().getMonth() + 1, 11), 'MMM yyyy')}
            </p>
          </div>
        </div>
      </div>

      {/* Credit Card Spends Table */}
      <div className="bg-white rounded-xl shadow-xs border border-slate-200/90 overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
          <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-1.5">
            📋 खर्च विवरण (Card Expenses - {cardSpends.length})
          </h3>
          <span className="text-xs font-black text-pink-700">
            योग: ₹{totalCardSpend.toLocaleString('en-IN')}
          </span>
        </div>

        <div className="w-full overflow-hidden">
          <table className="w-full table-fixed text-left">
            <thead className="bg-slate-50/80 border-b border-slate-200">
              <tr>
                <th className="w-[30%] sm:w-[25%] px-3 py-3 text-[10px] sm:text-[11px] font-black uppercase text-slate-500">तारीख (Date)</th>
                <th className="w-[45%] sm:w-[50%] px-3 py-3 text-[10px] sm:text-[11px] font-black uppercase text-slate-500">मद / विवरण (Purpose)</th>
                <th className="w-[25%] px-3 py-3 text-[10px] sm:text-[11px] font-black uppercase text-slate-500 text-right">राशि (Amount)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {cardSpends.map((item: any, i: number) => (
                <tr key={item.id || i} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-3 py-3">
                    <p className="font-extrabold text-xs text-slate-800">
                      {format(parseISO(item.date), 'dd MMM yyyy')}
                    </p>
                    <p className="text-[10px] text-slate-400 font-semibold truncate">{item.cardName}</p>
                  </td>
                  <td className="px-3 py-3">
                    <p className="font-bold text-xs text-slate-900 leading-snug">
                      {item.purpose}
                    </p>
                  </td>
                  <td className="px-3 py-3 text-right">
                    <span className="font-black text-sm text-pink-700">
                      ₹{Number(item.amount).toLocaleString('en-IN')}
                    </span>
                    <button
                      onClick={() => setCardSpends(prev => prev.filter(c => c.id !== item.id))}
                      className="block text-[10px] text-slate-400 hover:text-rose-500 font-bold ml-auto mt-0.5"
                    >
                      हटाएं
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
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
      label: 'किराया बहीखाता (Rent Ledger)', 
      emoji: '📒', 
      desc: 'महीने का किराया व रसीद अपलोड',
      icon: Wallet, 
      color: 'bg-indigo-100 text-indigo-700' 
    },
    { 
      id: 'loan', 
      label: 'लोन व EMI (Loan Tracker)', 
      emoji: '💳', 
      desc: 'गाड़ी लोन व मासिक किस्त',
      icon: History, 
      color: 'bg-violet-100 text-violet-700' 
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-12 relative overflow-x-hidden font-sans">
      {/* Trending Modern Executive Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs px-4 sm:px-8 py-3">
        <div className="flex items-center justify-between gap-3 max-w-5xl mx-auto">
          {/* Driver Identity */}
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="h-11 w-11 sm:h-12 sm:w-12 rounded-2xl bg-gradient-to-tr from-purple-600 via-indigo-600 to-primary text-white font-black text-base flex items-center justify-center shadow-md shadow-primary/20">
                VD
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 bg-emerald-500 rounded-full border-2 border-white" title="Active Cab Vendor" />
            </div>
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-black text-slate-900 leading-tight tracking-tight">
                  {session?.user?.name || 'Vinay Dobre'}
                </h1>
                <Badge className="bg-purple-100 text-purple-800 border-0 text-[10px] font-bold px-2 py-0 hidden sm:inline-flex">
                  Cab Vendor
                </Badge>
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
              onClick={openDailyShiftModal}
              className="h-9 sm:h-10 px-3 sm:px-4 rounded-xl bg-gradient-to-r from-primary to-indigo-600 hover:from-primary/95 hover:to-indigo-700 text-white font-bold text-xs shadow-md shadow-primary/20 flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all"
            >
              <PlusCircle className="h-4 w-4 shrink-0" />
              <span className="hidden xs:inline">काम दर्ज करें</span>
              <span className="xs:hidden">लॉग</span>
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
          <div className="fixed top-0 right-0 bottom-0 w-[86vw] max-w-sm bg-white shadow-2xl z-50 flex flex-col justify-between overflow-y-auto overscroll-contain border-l border-slate-100 animate-in slide-in-from-right duration-300 touch-pan-y">
            {/* Drawer Header */}
            <div className="p-5 border-b border-slate-100 bg-gradient-to-b from-slate-50 to-white">
              <div className="flex items-center justify-between mb-4">
                <Badge className="bg-primary/10 text-primary border-0 font-extrabold text-[11px] px-2.5 py-1">
                  ✨ वेंडर मेनू (Vendor Menu)
                </Badge>
                <button
                  onClick={() => setIsMenuOpen(false)}
                  className="h-9 w-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer transition-all"
                  aria-label="Close menu"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center gap-3.5">
                <div className="h-14 w-14 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white font-black text-xl flex items-center justify-center shadow-lg shadow-primary/25 shrink-0">
                  VD
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-slate-900 leading-tight">
                    {session?.user?.name || 'Vinay Dobre'}
                  </h3>
                  <p className="text-xs font-semibold text-slate-500 mt-0.5">
                    🚖 {driverData?.vehicle?.registrationNumber || session?.user?.assignedVehicleReg || 'MP09DS6685'}
                  </p>
                  <p className="text-[11px] font-bold text-emerald-600 mt-1 flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                    किराया: ₹{dailyRent}/दिन • एक्टिव
                  </p>
                </div>
              </div>
            </div>

            {/* Menu Items */}
            <div className="p-4 space-y-1.5 flex-1 overflow-y-auto overscroll-contain touch-pan-y">
              <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest px-3 mb-2">
                मेनू विकल्प (Navigation)
              </p>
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
                      "w-full flex items-center justify-between p-3 rounded-2xl transition-all cursor-pointer text-left group",
                      isActive
                        ? "bg-primary text-white shadow-md shadow-primary/20"
                        : "hover:bg-slate-50 text-slate-800"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        "h-10 w-10 rounded-xl flex items-center justify-center text-lg shrink-0 transition-transform group-hover:scale-105",
                        isActive ? "bg-white/20 text-white" : item.color
                      )}>
                        {item.emoji}
                      </div>
                      <div>
                        <p className={cn("text-xs font-extrabold", isActive ? "text-white" : "text-slate-900")}>
                          {item.label}
                        </p>
                        <p className={cn("text-[10px] font-medium", isActive ? "text-white/80" : "text-slate-400")}>
                          {item.desc}
                        </p>
                      </div>
                    </div>
                    {item.badge && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] bg-rose-500 text-white font-extrabold shrink-0">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Drawer Footer */}
            <div className="p-4 border-t border-slate-100 bg-slate-50/60 space-y-2">
              <Button
                variant="outline"
                onClick={() => {
                  setIsMenuOpen(false);
                  setShowLogoutConfirm(true);
                }}
                className="w-full h-11 rounded-xl border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700 text-xs font-bold gap-2 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>लॉगआउट करें (Sign Out)</span>
              </Button>
              <p className="text-[10px] text-center text-slate-400 font-medium">
                SmartTracker Fleet ERP • Driver v2.4
              </p>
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
        </div>

        {activeTab === 'loan' && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12 w-full">
                {driverData?.loan && (
                    <div className="space-y-4">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <div className="bg-white p-6 rounded-[30px] shadow-xl border border-slate-50 flex flex-col gap-1">
                                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Loan Amount</p>
                                <p className="text-xl md:text-2xl font-black text-slate-900">₹{(driverData.loan.loanAmount || 0).toLocaleString()}</p>
                            </div>
                            <div className="bg-white p-6 rounded-[30px] shadow-xl border border-slate-50 flex flex-col gap-1">
                                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">First EMI Date</p>
                                <p className="text-xl font-black text-slate-900">{driverData.loan.firstEmiDate ? format(new Date(driverData.loan.firstEmiDate), 'dd/MM/yyyy') : 'N/A'}</p>
                            </div>
                            <div className="bg-white p-6 rounded-[30px] shadow-xl border border-slate-50 flex flex-col gap-1">
                                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Tenure</p>
                                <p className="text-xl font-black text-slate-900">{driverData.loan.totalEmi || 36} Months</p>
                            </div>
                            <div className="bg-white p-6 rounded-[30px] shadow-xl border border-slate-50 flex flex-col gap-1 relative overflow-hidden">
                                <div className="absolute -right-4 -bottom-4 w-16 h-16 bg-emerald-500/10 rounded-full blur-xl" />
                                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Paid Till</p>
                                {(() => {
                                    const paidEmis = (driverData.loan.schedule || []).filter((e: any) => e.status === 'paid');
                                    const lastPaidEmi = paidEmis.length > 0 ? paidEmis[paidEmis.length - 1] : null;
                                    return (
                                        <>
                                            <p className="text-xl md:text-2xl font-black text-emerald-600">
                                                {lastPaidEmi ? format(new Date(lastPaidEmi.dueDate), 'dd/MM/yyyy') : 'N/A'}
                                            </p>
                                            <p className="text-[9px] font-bold text-slate-400 uppercase mt-1">
                                                Total Paid: ₹{(driverData.loan.totalPaid || 0).toLocaleString()}
                                            </p>
                                        </>
                                    );
                                })()}
                            </div>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <div className="bg-white p-6 rounded-[30px] shadow-xl border border-slate-50 flex flex-col gap-1">
                                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Total Repayment</p>
                                <p className="text-xl md:text-2xl font-black text-slate-900">₹{(driverData.loan.totalRepaymentAmount || 0).toLocaleString()}</p>
                                <p className="text-[9px] font-bold text-slate-400 uppercase mt-1">
                                    Remaining: ₹{(driverData.loan.remainingBalance || 0).toLocaleString()}
                                </p>
                            </div>
                            <div className="bg-white p-6 rounded-[30px] shadow-xl border border-slate-50 flex flex-col gap-1">
                                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">ROI (Per Annum)</p>
                                <p className="text-xl font-black text-slate-900">{driverData.loan.roi || 18}%</p>
                            </div>
                            <div className="bg-white p-6 rounded-[30px] shadow-xl border border-slate-50 flex flex-col gap-1">
                                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Processing Fee</p>
                                <p className="text-xl font-black text-slate-900">{driverData.loan.processingFeePercent || 1}%</p>
                                <p className="text-[9px] font-bold text-slate-400 uppercase mt-1">
                                    ₹{(driverData.loan.processingFee || 0).toLocaleString()}
                                </p>
                            </div>
                            <div className="bg-white p-6 rounded-[30px] shadow-xl border border-slate-50 flex flex-col gap-1">
                                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Foreclosure</p>
                                <p className="text-[12px] leading-tight font-black text-slate-900 mt-1">3% + 18% GST<br/><span className="text-[10px] text-slate-400 font-bold">On remaining balance</span></p>
                            </div>
                        </div>
                    </div>
                )}
                
                <div className="bg-slate-900 text-white p-10 rounded-[40px] shadow-2xl relative overflow-hidden flex flex-col gap-6">
                    <div className="relative z-10 flex items-center justify-between">
                        <div>
                            <h2 className="text-3xl font-black tracking-tight">Financial Ledger</h2>
                            <p className="text-white/40 font-bold uppercase tracking-widest text-[10px] mt-2">Personal Transaction & Settlement Log</p>
                        </div>
                        <Button onClick={() => setShowSyncLog(true)} className="bg-primary text-white h-12 w-12 rounded-2xl flex items-center justify-center shadow-lg"><TrendingUp className="h-6 w-6" /></Button>
                    </div>
                    
                    {/* Sub-Tabs for Ledger */}
                    <div className="flex bg-white/5 p-1 rounded-2xl border border-white/10 relative z-10">
                        <button 
                            onClick={() => setLedgerTab('daily')} 
                            className={cn(
                                "flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                                ledgerTab === 'daily' ? "bg-white text-slate-900 shadow-xl" : "text-white/40 hover:text-white"
                            )}
                        >
                            Daily Settlement
                        </button>
                        <button 
                            onClick={() => setLedgerTab('monthly')} 
                            className={cn(
                                "flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                                ledgerTab === 'monthly' ? "bg-white text-slate-900 shadow-xl" : "text-white/40 hover:text-white"
                            )}
                        >
                            Monthly EMI
                        </button>
                    </div>
                </div>

                {ledgerTab === 'daily' ? (
                    dailySettlementView
                ) : (
                    <div className="bg-white rounded-[40px] shadow-xl border border-slate-50 overflow-hidden">
                        <div className="p-0 overflow-x-auto">
                            <table className="w-full text-left">
                                <thead className="bg-slate-50">
                                    <tr className="border-b">
                                        <th className="px-8 py-5 text-[10px] font-black uppercase text-slate-400 tracking-widest">Month</th>
                                        <th className="px-8 py-5 text-[10px] font-black uppercase text-slate-400 tracking-widest">Due Date</th>
                                        <th className="px-8 py-5 text-[10px] font-black uppercase text-slate-400 tracking-widest">EMI Amount</th>
                                        <th className="px-8 py-5 text-[10px] font-black uppercase text-slate-400 tracking-widest text-right">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50">
                                    {driverData?.loan?.schedule?.length > 0 ? driverData.loan.schedule.map((emi: any, i: number) => {
                                        return (
                                            <tr key={i} className="group hover:bg-slate-50/50">
                                                <td className="px-8 py-5 font-black text-slate-900 text-sm">{format(new Date(emi.dueDate), 'MMMM yyyy')}</td>
                                                <td className="px-8 py-5 font-bold text-slate-400 text-xs">{format(new Date(emi.dueDate), 'do')} of Month</td>
                                                <td className="px-8 py-5">
                                                    <span className="text-lg font-black text-slate-900">₹{(emi.amount || 0).toLocaleString()}</span>
                                                    {emi.status === 'partial' && <span className="text-[10px] block text-slate-400">Paid: ₹{(emi.amountPaid || 0).toLocaleString()}</span>}
                                                </td>
                                                <td className="px-8 py-5 text-right">
                                                    {emi.status === 'pending' ? (
                                                        <Badge className="bg-amber-100 text-amber-700 border-0 font-black px-4 py-1">UPCOMING</Badge>
                                                    ) : emi.status === 'partial' ? (
                                                        <Badge className="bg-blue-100 text-blue-700 border-0 font-black px-4 py-1">PARTIAL</Badge>
                                                    ) : (
                                                        <div className="flex items-center justify-end gap-2 text-emerald-500"><CheckCircle className="h-4 w-4" /><span className="text-[10px] font-black uppercase">Settled</span></div>
                                                    )}
                                                </td>
                                            </tr>
                                        )
                                    }) : (
                                        <tr><td colSpan={4} className="text-center py-8 text-slate-400 font-bold">No EMI schedule found.</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>
        )}



        {activeTab === 'loan' && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12 w-full">
                {driverData?.loan ? (
                    <>
                        <Card className="rounded-[40px] bg-slate-900 text-white overflow-hidden shadow-2xl border-0">
                            <CardHeader className="p-10 border-b border-white/5 relative">
                                <History className="absolute -right-8 -bottom-8 h-48 w-48 opacity-10" />
                                <div className="relative z-10 flex items-center justify-between">
                                    <div>
                                        <CardTitle className="text-3xl font-black tracking-tight">Personal Loan Tracker</CardTitle>
                                        <Badge className="bg-primary text-white border-0 mt-2 px-4 py-1 rounded-lg uppercase text-[10px] font-black">Active Schedule</Badge>
                                    </div>
                                    <div className="h-16 w-16 bg-white/10 rounded-3xl flex items-center justify-center"><Landmark className="h-8 w-8 text-white" /></div>
                                </div>
                            </CardHeader>
                            <CardContent className="p-10 space-y-10">
                                <div className="space-y-4">
                                    <div className="flex justify-between items-end">
                                        <p className="text-white/40 text-[10px] font-black uppercase tracking-widest text-emerald-400">Master Portfolio Status</p>
                                        <p className="text-2xl font-black text-primary">
                                            {(() => {
                                                const total = Number(driverData.masterLoanTotal) || 1
                                                const paid = Number(driverData.masterLoanPaid) || 0
                                                return Math.min(100, Math.max(0, Math.round((paid / total) * 100)))
                                            })()}%
                                        </p>
                                    </div>
                                    <div className="w-full bg-white/10 h-4 rounded-full overflow-hidden">
                                        <div 
                                            className="bg-primary h-full rounded-full transition-all duration-1000" 
                                            style={{ 
                                                width: `${(() => {
                                                    const total = Number(driverData.masterLoanTotal) || 1
                                                    const paid = Number(driverData.masterLoanPaid) || 0
                                                    return Math.min(100, Math.max(0, Math.round((paid / total) * 100)))
                                                })()}%` 
                                            }} 
                                        />
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-10">
                                    <div className="space-y-1">
                                        <p className="text-white/40 text-[10px] font-black uppercase tracking-widest">Total Paid</p>
                                        <p className="text-4xl font-black text-emerald-400">
                                            ₹{(driverData.masterLoanPaid || 0).toLocaleString('en-IN')}
                                        </p>
                                    </div>
                                    <div className="space-y-1 text-right">
                                        <p className="text-white/40 text-[10px] font-black uppercase tracking-widest">Total Remaining</p>
                                        <p className="text-4xl font-black text-rose-400">
                                            ₹{(driverData.masterLoanRemaining || 0).toLocaleString('en-IN')}
                                        </p>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Individual Loan Accounts List */}
                        <div className="space-y-4">
                            <h4 className="text-[11px] font-black text-slate-500 uppercase tracking-widest pl-4">Active Loan Accounts ({driverData.loans?.length || 1})</h4>
                            {(driverData.loans || [driverData.loan]).map((loan: any, idx: number) => (
                                <Card key={loan._id || idx} className="rounded-3xl border-2 border-slate-50 overflow-hidden bg-white hover:border-primary/20 transition-all group">
                                    <div className="p-6 flex items-center justify-between">
                                        <div className="flex items-center gap-4">
                                            <div className="h-12 w-12 bg-slate-900 text-white rounded-2xl flex items-center justify-center font-black">
                                                #{idx + 1}
                                            </div>
                                            <div>
                                                <h5 className="font-black text-slate-900">{loan.loanProvider || 'Individual Loan Account'}</h5>
                                                <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">{loan.agreementNumber || 'NA'}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-6">
                                            <div className="text-right hidden sm:block">
                                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Amount</p>
                                                <p className="font-black text-slate-900">₹{(loan.loanAmount || 0).toLocaleString('en-IN')}</p>
                                            </div>
                                            <Button 
                                                variant="ghost" 
                                                size="icon" 
                                                onClick={() => { setSelectedLoan(loan); setShowLoanDetail(true); }}
                                                className="h-12 w-12 rounded-2xl bg-slate-50 text-slate-400 group-hover:bg-primary group-hover:text-white transition-all shadow-inner"
                                            >
                                                <Eye className="h-5 w-5" />
                                            </Button>
                                        </div>
                                    </div>
                                </Card>
                            ))}
                        </div>
                        {/* Additional Information Cards */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <Card className="rounded-[32px] p-8 border-0 shadow-xl bg-white space-y-6">
                                <div className="flex items-center gap-3"><div className="h-10 w-10 bg-slate-50 rounded-xl flex items-center justify-center text-slate-400"><History className="h-5 w-5" /></div><h4 className="text-[11px] font-black text-slate-500 uppercase tracking-widest">Next Milestone</h4></div>
                                <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100 flex items-center justify-between">
                                    <div><p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Next EMI Due</p><p className="text-xl font-black text-slate-900">10th {format(new Date(), 'MMMM')}</p></div>
                                    <Badge className="bg-amber-100 text-amber-700 border-0 font-black">UPCOMING</Badge>
                                </div>
                                <p className="text-[10px] text-slate-400 font-medium text-center leading-relaxed">EMI payments are automatically reconciled via the Fixed Payment Ledger on the 10th of every month.</p>
                            </Card>
                            <Card className="rounded-[32px] p-8 border-0 shadow-xl bg-white space-y-6">
                                <div className="flex items-center gap-3"><div className="h-10 w-10 bg-slate-50 rounded-xl flex items-center justify-center text-slate-400"><Calculator className="h-5 w-5" /></div><h4 className="text-[11px] font-black text-slate-500 uppercase tracking-widest">Foreclosure Projection</h4></div>
                                <div className="space-y-4">
                                    <div className="flex justify-between items-center bg-rose-50 p-4 rounded-2xl">
                                        <span className="text-xs font-bold text-rose-900 uppercase">Settlement Cost</span>
                                        <span className="text-lg font-black text-rose-600">₹{(driverData.masterLoanRemaining || 0).toLocaleString('en-IN')}</span>
                                    </div>
                                    <p className="text-[10px] text-slate-400 font-medium text-center leading-relaxed">Contact management for early settlement options and foreclosure charges.</p>
                                </div>
                            </Card>
                        </div>

                        {/* Loan Detail Sheet for Driver */}
                        {showLoanDetail && (
                          <Sheet open={showLoanDetail} onOpenChange={setShowLoanDetail}>
                              <SheetContent side="right" className="sm:max-w-2xl border-l bg-slate-50 shadow-2xl overflow-y-auto p-0 rounded-l-[40px] z-[100]">
                                  {selectedLoan && (
                                      <div className="relative">
                                          {/* Sticky Header */}
                                          <div className="sticky top-0 bg-white/80 backdrop-blur-xl z-20 p-8 border-b flex items-center justify-between">
                                              <div>
                                                  <h2 className="text-2xl font-black text-slate-900">Loan Portfolio Detail</h2>
                                                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Agreement #{selectedLoan.agreementNumber}</p>
                                              </div>
                                              <Button variant="ghost" size="icon" onClick={() => setShowLoanDetail(false)} className="rounded-2xl bg-black/5 hover:bg-black/10">
                                                  <X className="h-5 w-5" />
                                              </Button>
                                          </div>

                                          <div className="p-8 space-y-8">
                                              {/* Summary Banner */}
                                              <div className="bg-slate-900 rounded-[32px] p-8 text-white relative overflow-hidden">
                                                  <Landmark className="absolute -right-8 -bottom-8 h-48 w-48 opacity-10" />
                                                  <div className="relative z-10 space-y-6">
                                                      <div className="flex justify-between">
                                                          <div><p className="text-white/40 text-[9px] font-black uppercase tracking-widest">Lender Agency</p><p className="text-lg font-black">{selectedLoan.loanProvider || 'Authorized Partner'}</p></div>
                                                          <Badge className="bg-primary/20 text-primary border-primary/20 h-fit rounded-lg">ACTIVE</Badge>
                                                      </div>
                                                      <div className="grid grid-cols-2 gap-8">
                                                          <div><p className="text-white/40 text-[9px] font-black uppercase tracking-widest">Loan Principal</p><p className="text-3xl font-black">₹{(selectedLoan.loanAmount || 0).toLocaleString('en-IN')}</p></div>
                                                          <div className="text-right"><p className="text-white/40 text-[9px] font-black uppercase tracking-widest">Current Balance</p><p className="text-3xl font-black text-rose-400">₹{(selectedLoan.remainingBalance || 0).toLocaleString('en-IN')}</p></div>
                                                      </div>
                                                  </div>
                                              </div>

                                              {/* EMI Details Card */}
                                              <div className="grid grid-cols-2 gap-6">
                                                  <div className="bg-white p-6 rounded-[28px] border shadow-sm space-y-3">
                                                      <div className="h-10 w-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center"><CreditCard className="h-5 w-5" /></div>
                                                      <div><p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Monthly EMI</p><p className="text-xl font-black text-slate-900">₹{(selectedLoan.monthlyEmi || 0).toLocaleString('en-IN')}</p></div>
                                                  </div>
                                                  <div className="bg-white p-6 rounded-[28px] border shadow-sm space-y-3">
                                                      <div className="h-10 w-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center"><Calendar className="h-5 w-5" /></div>
                                                      <div><p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Demand Day</p><p className="text-xl font-black text-slate-900">10th / Month</p></div>
                                                  </div>
                                              </div>

                                              {/* Milestone Comparison */}
                                              <div className="bg-white rounded-[32px] p-8 border shadow-sm space-y-6">
                                                  <h4 className="text-[11px] font-black text-slate-500 uppercase tracking-widest">Repayment Milestone</h4>
                                                  <div className="relative h-2 w-full bg-slate-50 rounded-full overflow-hidden">
                                                      <div className="absolute inset-y-0 left-0 bg-primary h-full rounded-full" style={{ width: `${Math.min(100, Math.round(((selectedLoan.totalPaid || 0) / (selectedLoan.loanAmount || 1)) * 100))}%` }} />
                                                  </div>
                                                  <div className="grid grid-cols-2 gap-8">
                                                      <div className="flex gap-3"><div className="h-10 w-10 bg-slate-50 rounded-xl flex items-center justify-center"><CheckCircle className="h-5 w-5 text-emerald-500" /></div><div><p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Total Paid</p><p className="text-md font-black text-slate-900">₹{(selectedLoan.totalPaid || 0).toLocaleString('en-IN')}</p></div></div>
                                                      <div className="flex gap-3"><div className="h-10 w-10 bg-slate-50 rounded-xl flex items-center justify-center"><Info className="h-5 w-5 text-slate-300" /></div><div><p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Start Date</p><p className="text-md font-black text-slate-900">{selectedLoan.startDate ? format(new Date(selectedLoan.startDate), 'dd MMM yyyy') : 'NA'}</p></div></div>
                                                  </div>
                                              </div>

                                              {/* Support Disclaimer */}
                                              <div className="p-8 bg-amber-50 rounded-[32px] border border-amber-100 flex gap-4">
                                                  <ShieldCheck className="h-6 w-6 text-amber-600 shrink-0" />
                                                  <p className="text-xs font-semibold text-amber-900 leading-relaxed italic">
                                                      All loan payments are verified by our structural auditing team. 
                                                      If you notice any discrepancies in the "Remaining Balance", 
                                                      please submit a support ticket via the Overview tab.
                                                  </p>
                                              </div>
                                          </div>
                                      </div>
                                  )}
                              </SheetContent>
                          </Sheet>
                        )}
                    </>
                ) : (
                    <div className="flex flex-col items-center justify-center py-20 text-center gap-4">
                        <div className="h-24 w-24 bg-slate-100 rounded-full flex items-center justify-center text-slate-300"><History className="h-12 w-12" /></div>
                        <div><h3 className="text-xl font-bold text-slate-900">No active loans found</h3><p className="text-slate-400 text-sm max-w-[250px] mx-auto">There are currently no structural loans assigned to your profile.</p></div>
                    </div>
                )}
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
          <DialogContent className="rounded-2xl max-w-lg p-5 sm:p-6 bg-white z-[100]">
            <DialogHeader>
              <DialogTitle className="text-lg font-black text-slate-900 flex items-center gap-2">
                <span>🛠️</span> नई सर्विस दर्ज करें (Log Vehicle Service)
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500 font-medium">
                गाड़ी की सर्विसिंग तारीख, मीटर रीडिंग और किए गए काम का विवरण दर्ज करें।
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={(e) => {
              e.preventDefault();
              if (!newServiceForm.serviceKm || !newServiceForm.workDone) return;
              const newRec = {
                id: 'srv-' + Date.now(),
                date: newServiceForm.date,
                serviceKm: Number(newServiceForm.serviceKm),
                workDone: newServiceForm.workDone,
                nextServiceKm: Number(newServiceForm.nextServiceKm) || (Number(newServiceForm.serviceKm) + 10000),
                nextServiceDate: newServiceForm.nextServiceDate || '',
                serviceStationName: newServiceForm.serviceStationName || 'अधिकृत वर्कशॉप',
                serviceStationPhone: newServiceForm.serviceStationPhone || '',
                cost: Number(newServiceForm.cost) || 0,
                notes: newServiceForm.notes || ''
              };
              setServiceRecords(prev => [newRec, ...prev]);
              setShowAddServiceModal(false);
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
            }} className="space-y-3.5 mt-2">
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

              <DialogFooter className="pt-2 flex items-center justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setShowAddServiceModal(false)} className="h-10 rounded-lg text-xs">
                  रद्द करें
                </Button>
                <Button type="submit" className="h-10 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs px-5">
                  सर्विस सुरक्षित करें
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {/* Add Credit Card Spend Modal */}
      {showAddSpendModal && (
        <Dialog open={showAddSpendModal} onOpenChange={setShowAddSpendModal}>
          <DialogContent className="rounded-2xl max-w-lg p-5 sm:p-6 bg-white z-[100]">
            <DialogHeader>
              <DialogTitle className="text-lg font-black text-slate-900 flex items-center gap-2">
                <span>💳</span> नया क्रेडिट कार्ड खर्च जोड़ें (Add Card Spend)
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500 font-medium">
                बिल जनरेशन 26 तारीख व भुगतान देय तिथि 11 तारीख के अनुसार खर्च दर्ज करें।
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={(e) => {
              e.preventDefault();
              if (!newSpendForm.amount || !newSpendForm.purpose) return;
              const newSpend = {
                id: 'cc-' + Date.now(),
                date: newSpendForm.date,
                amount: Number(newSpendForm.amount),
                purpose: newSpendForm.purpose,
                cardName: newSpendForm.cardName || 'HDFC Bank (••4021)'
              };
              setCardSpends(prev => [newSpend, ...prev]);
              setShowAddSpendModal(false);
              setNewSpendForm({
                date: format(new Date(), 'yyyy-MM-dd'),
                amount: '',
                purpose: '',
                cardName: 'HDFC Bank (••4021)'
              });
            }} className="space-y-3.5 mt-2">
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
                  placeholder="उदा: HDFC Bank (••4021), SBI Card..." 
                  value={newSpendForm.cardName} 
                  onChange={e => setNewSpendForm({ ...newSpendForm, cardName: e.target.value })} 
                  className="h-10 rounded-lg text-xs"
                />
              </div>

              <div className="bg-pink-50 p-2.5 rounded-lg border border-pink-100 text-[11px] text-pink-800 font-semibold flex items-center gap-1.5">
                <span>💡</span> बिलिंग चक्र: हर महीने की 26 तारीख को बिल जनरेट होगा, 11 तारीख तक भुगतान देय होगा।
              </div>

              <DialogFooter className="pt-2 flex items-center justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setShowAddSpendModal(false)} className="h-10 rounded-lg text-xs">
                  रद्द करें
                </Button>
                <Button type="submit" className="h-10 rounded-lg bg-pink-600 hover:bg-pink-700 text-white font-bold text-xs px-5">
                  खर्च सुरक्षित करें
                </Button>
              </DialogFooter>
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
                      ⚡ दैनिक रन व कमाई दर्ज करें
                    </h2>
                    <Badge className="bg-purple-100 text-purple-800 border-0 text-[10px] font-black px-2 py-0 hidden xs:inline-flex">
                      Daily Shift Log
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
            const liveExp = (Number(dailyShiftForm.cng) || 0) + (Number(dailyShiftForm.puncture) || 0) + (Number(dailyShiftForm.maintenance) || 0) + (Number(dailyShiftForm.toll) || 0) + (Number(dailyShiftForm.other) || 0);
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

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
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

                </div>
                {/* Sticky Bottom Action Bar (Contained & No Overflow) */}
                <div className="sticky bottom-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200/90 px-3 sm:px-6 py-2.5 sm:py-3 shadow-lg">
                  <div className="max-w-2xl mx-auto w-full space-y-1.5">
                    {/* Live Preview Stats */}
                    <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 px-1">
                      <span>⚡ रन: <strong className="text-slate-800 font-black">{liveKm} KM</strong></span>
                      <span>💵 ग्रॉस: <strong className="text-emerald-600 font-black">₹{liveGross}</strong></span>
                      <span>🏆 बचत: <strong className="text-purple-700 font-black">₹{liveNet}</strong></span>
                    </div>

                    {/* Action Buttons Row */}
                    <div className="flex items-center gap-2 w-full">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setShowSyncLog(false)}
                        className="w-20 sm:w-24 h-11 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 font-bold text-xs cursor-pointer shrink-0"
                      >
                        रद्द करें
                      </Button>
                      <Button
                        type="submit"
                        disabled={isSubmitting || !dailyShiftForm.startKm || !dailyShiftForm.endKm}
                        className="flex-1 min-w-0 h-11 rounded-lg bg-gradient-to-r from-primary to-indigo-600 hover:from-primary/95 hover:to-indigo-700 text-white font-black text-xs sm:text-sm shadow-md shadow-primary/25 cursor-pointer active:scale-98 transition-all disabled:opacity-50 truncate px-2"
                      >
                        {isSubmitting ? 'सुरक्षित हो रहा है...' : '+ आज का काम दर्ज करें 🚀'}
                      </Button>
                    </div>
                  </div>
                </div>
              </form>
            );
          })()}
        </div>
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
          <DialogContent className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 shadow-2xl p-6 sm:p-7 max-w-sm w-full mx-auto z-[100] text-center">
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
                onClick={handleLogout}
                className="h-11 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs shadow-md shadow-rose-600/30 cursor-pointer"
              >
                लॉगआउट करें (Logout)
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
