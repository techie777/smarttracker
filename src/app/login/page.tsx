'use client'

import { useState, useEffect } from 'react'
import { signIn, getSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { 
  Eye, EyeOff, ShieldCheck, Car, Milk, Home, 
  ArrowRight
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

export type RoleType = 'admin' | 'cab_vendor' | 'milk_vendor' | 'home'

interface RoleOption {
  id: RoleType
  label: string
  labelHindi: string
  icon: any
  badge: string
  badgeColor: string
  description: string
  presets: {
    label: string
    username: string
    vehicle?: string
  }[]
}

const ROLE_DISPLAY_NAMES: Record<RoleType, string> = {
  admin: 'Admin',
  cab_vendor: 'Cab vendor',
  milk_vendor: 'Milk vendor',
  home: 'Home',
}

const KNOWN_USER_ROLES: Record<string, RoleType> = {
  admin: 'admin',
  vinay: 'cab_vendor',
  jitendra: 'cab_vendor',
  aaryan: 'cab_vendor',
  sorabh: 'milk_vendor',
  home: 'home',
}

const ROLE_OPTIONS: RoleOption[] = [
  {
    id: 'admin',
    label: 'Admin',
    labelHindi: 'मास्टर एडमिन',
    icon: ShieldCheck,
    badge: 'Admin',
    badgeColor: 'bg-purple-100 text-purple-700 border-purple-200',
    description: 'सभी मॉड्यूल्स (कैब, डेयरी, किचन, लोन, सेटिंग्स व रोल परमिशन) का संपूर्ण अधिकार।',
    presets: [
      { label: 'Admin', username: 'admin' }
    ]
  },
  {
    id: 'cab_vendor',
    label: 'Cab vendor',
    labelHindi: 'कैब वेंडर',
    icon: Car,
    badge: 'Cab vendor',
    badgeColor: 'bg-sky-100 text-sky-700 border-sky-200',
    description: 'आवंटित वाहन (Swift Dzire / Hyundai Aura), दैनिक रनिंग मीटर, ओला/उबर/रैपिडो कमाई व डाक्यूमेंट्स।',
    presets: [
      { label: 'Vinay', username: 'vinay', vehicle: 'Swift Dzire' },
      { label: 'Jitendra', username: 'jitendra', vehicle: 'Hyundai Aura' }
    ]
  },
  {
    id: 'milk_vendor',
    label: 'Milk vendor',
    labelHindi: 'डेयरी वेंडर',
    icon: Milk,
    badge: 'Milk vendor',
    badgeColor: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    description: '2 भैंस व 2 कटड़ी, दैनिक दूध उत्पादन, सुबह/शाम चारा-दाना खर्च, दैनिक P&L व लक्ष्य।',
    presets: [
      { label: 'Sorabh Parmar', username: 'sorabh' }
    ]
  },
  {
    id: 'home',
    label: 'Home',
    labelHindi: 'पारिवारिक रिकॉर्ड',
    icon: Home,
    badge: 'Home',
    badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
    description: 'पारिवारिक दस्तावेज प्रबंधन, आधार, पैन, बीमा, रसीदें व घरेलू व्यक्तिगत रिकॉर्ड।',
    presets: [
      { label: 'Family Admin', username: 'home' }
    ]
  }
]

export default function LoginPage() {
  const [selectedRole, setSelectedRole] = useState<RoleType>('admin')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(true)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const router = useRouter()

  const currentRole = ROLE_OPTIONS.find(r => r.id === selectedRole) || ROLE_OPTIONS[0]

  const getPortalPath = (role?: string) => {
    if (role === 'cab_vendor' || role === 'driver') return '/driver'
    if (role === 'milk_vendor') return '/dashboard/dairy-farming/ledger'
    if (role === 'home') return '/dashboard/documents'
    return '/dashboard'
  }

  // अगर पहले से सक्रिय सेशन मौजूद है (PWA री-ओपन पर), तो दोबारा लॉगिन मांगे बिना सीधे पोर्टल खोलें
  useEffect(() => {
    getSession().then((existing) => {
      if (existing?.user) {
        router.replace(getPortalPath((existing.user as any).role))
      }
    }).catch(() => {})

    if (typeof window !== 'undefined') {
      try {
        const lastSaved = localStorage.getItem('smarttracker_last_saved_login')
        if (lastSaved) {
          const parsed = JSON.parse(lastSaved)
          if (parsed?.role) setSelectedRole(parsed.role)
          if (parsed?.username) setUsername(parsed.username)
          if (parsed?.password) setPassword(parsed.password)
          setRememberMe(true)
        }
      } catch (e) {}
    }
  }, [router])

  // रोल बदलने पर: उस रोल के लिए सहेजे गए क्रेडेंशियल्स लोड करें
  const handleRoleChange = (roleId: RoleType) => {
    setSelectedRole(roleId)
    setError('')

    if (typeof window !== 'undefined') {
      try {
        const savedForRole = localStorage.getItem(`smarttracker_saved_cred_${roleId}`)
        if (savedForRole) {
          const parsed = JSON.parse(savedForRole)
          if (parsed?.username && parsed?.password) {
            setUsername(parsed.username)
            setPassword(parsed.password)
            setRememberMe(true)
            return
          }
        }
      } catch (e) {}
    }

    setUsername('')
    setPassword('')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    const cleanUsername = username.trim().toLowerCase()
    const registeredRole = KNOWN_USER_ROLES[cleanUsername]

    // 1. रोल सत्यापन जांच (Role Type Validation)
    if (registeredRole && registeredRole !== selectedRole) {
      setError(`रोल असंगत (Role Mismatch): '${username}' खाता '${ROLE_DISPLAY_NAMES[registeredRole]}' के लिए अधिकृत है, '${ROLE_DISPLAY_NAMES[selectedRole]}' के लिए नहीं। कृपया ड्रॉपडाउन से '${ROLE_DISPLAY_NAMES[registeredRole]}' चुनें।`)
      setLoading(false)
      return
    }

    try {
      const result = await signIn('credentials', {
        username: username.trim(),
        password,
        expectedRole: selectedRole,
        redirect: false,
      })

      if (!result || result.error || result.ok === false) {
        if (result?.error?.startsWith('ROLE_MISMATCH:')) {
          const actualRole = result.error.split(':')[1] as RoleType
          const roleName = ROLE_DISPLAY_NAMES[actualRole] || actualRole
          setError(`रोल असंगत (Role Mismatch): यह खाता '${roleName}' के लिए पंजीकृत है। कृपया ड्रॉपडाउन में '${roleName}' चुनें।`)
        } else if (result?.error === 'Contact system administrator') {
          setError('यह खाता मास्टर एडमिन द्वारा पॉज़ (अवरुद्ध) किया गया है। कृपया एडमिन से संपर्क करें। (Account Paused by Admin)')
        } else {
          setError('यूज़रनेम मौजूद नहीं है या पासवर्ड गलत है (User does not exist or incorrect username/password)।')
        }
      } else {
        // सफल लॉगिन पर: अगर Remember Me चेक है तो क्रेडेंशियल्स और ब्राउज़र Password Manager दोनों में सुरक्षित करें
        if (typeof window !== 'undefined') {
          try {
            if (rememberMe) {
              const credObj = JSON.stringify({
                username: username.trim(),
                password,
                role: selectedRole
              })
              localStorage.setItem(`smarttracker_saved_cred_${selectedRole}`, credObj)
              localStorage.setItem('smarttracker_last_saved_login', credObj)

              // Trigger native Browser/Chrome Password Manager save prompt if supported
              const PasswordCred = (window as any).PasswordCredential
              if (PasswordCred && navigator.credentials?.store) {
                const cred = new PasswordCred({
                  id: username.trim(),
                  password,
                  name: username.trim(),
                })
                navigator.credentials.store(cred).catch(() => {})
              }
            } else {
              localStorage.removeItem(`smarttracker_saved_cred_${selectedRole}`)
              localStorage.removeItem('smarttracker_last_saved_login')
            }
          } catch (e) {}
        }

        // सेशन से रोल जांच कर सही पेज पर पूरा नेविगेशन करें ताकि कुकी व मिडलवेयर तुरंत सिंक हों
        const session = await getSession()
        const userRole = session?.user?.role || selectedRole
        window.location.replace(getPortalPath(userRole))
      }
    } catch (err: any) {
      if (err?.message?.startsWith('ROLE_MISMATCH:')) {
        const actualRole = err.message.split(':')[1] as RoleType
        const roleName = ROLE_DISPLAY_NAMES[actualRole] || actualRole
        setError(`रोल असंगत (Role Mismatch): यह खाता '${roleName}' के लिए पंजीकृत है।`)
      } else {
        setError('लॉगिन में समस्या आई। कृपया पुनः प्रयास करें।')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 w-full h-full overflow-y-auto overflow-x-hidden bg-slate-100 flex flex-col items-center justify-start sm:justify-center p-3 sm:p-6 selection:bg-primary/20 text-slate-800">
      {/* बैकग्राउंड एम्बिएंट लाइट्स (Strictly clipped to avoid any horizontal/vertical scroll leak) */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute inset-0 bg-gradient-to-tr from-slate-200/70 via-slate-50 to-purple-50/50" />
        <div className="absolute -top-20 -left-20 w-72 h-72 bg-purple-200/40 rounded-full blur-3xl" />
        <div className="absolute -bottom-20 -right-20 w-72 h-72 bg-sky-200/40 rounded-full blur-3xl" />
      </div>

      {/* मुख्य लाइट कार्ड (Compact, Responsive, No-cut-off with my-auto) */}
      <div className="w-full max-w-[420px] my-auto bg-white rounded-2xl shadow-xl shadow-slate-300/40 border border-slate-200/90 p-5 sm:p-6 relative z-10 space-y-4">
        
        {/* शीर्ष ब्रांडिंग (Brand Header - Compact) */}
        <div className="text-center space-y-1">
          <div className="mx-auto w-10 h-10 bg-gradient-to-tr from-primary to-purple-600 rounded-xl flex items-center justify-center shadow-md shadow-primary/25">
            <span className="text-white font-black text-base tracking-wider">ST</span>
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">SmartTracker</h1>
            <p className="text-[11px] text-slate-500 font-medium">पोर्टल लॉगिन व रोल प्रकार चयन</p>
          </div>
        </div>

        {/* 1. रोल टाइप ड्रॉपडाउन (Role Selection Dropdown) */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-bold text-slate-700">रोल का प्रकार (Role Type)</Label>
            <Badge className={cn("text-[10px] font-bold py-0 px-2 rounded-md border", currentRole.badgeColor)}>
              {currentRole.badge}
            </Badge>
          </div>

          <div className="relative">
            <select
              value={selectedRole}
              onChange={(e) => handleRoleChange(e.target.value as RoleType)}
              className="w-full h-10 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-xs font-bold px-3 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none cursor-pointer appearance-none"
            >
              <option value="admin">Admin</option>
              <option value="cab_vendor">Cab vendor</option>
              <option value="milk_vendor">Milk vendor</option>
              <option value="home">Home</option>
            </select>
            <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 text-xs font-bold">
              ▼
            </div>
          </div>
        </div>

        {/* 2. क्रेडेंशियल्स फ़ॉर्म (Chrome / Android Password Manager Autocomplete Ready) */}
        <form method="post" autoComplete="on" onSubmit={handleSubmit} className="space-y-3 pt-0.5">
          <div className="space-y-1">
            <Label htmlFor="username" className="text-xs font-bold text-slate-700">
              यूज़रनेम (Username)
            </Label>
            <Input
              id="username"
              name="username"
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              placeholder="यूज़रनेम दर्ज करें"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              className="h-9 rounded-lg bg-slate-50 border-slate-200 text-xs font-bold text-slate-800 placeholder:text-slate-400 focus:bg-white"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="password" className="text-xs font-bold text-slate-700">
              पासवर्ड (Password)
            </Label>
            <div className="relative">
              <Input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="पासवर्ड दर्ज करें"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="h-9 rounded-lg bg-slate-50 border-slate-200 text-xs font-bold text-slate-800 placeholder:text-slate-400 focus:bg-white pr-9"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none"
              >
                {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {/* क्रेडेंशियल्स सुरक्षित रखने का विकल्प (Save login checkbox) */}
          <div className="flex items-center justify-between pt-0.5">
            <label className="flex items-center gap-2 cursor-pointer select-none text-[11px] text-slate-600 font-medium">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-3.5 h-3.5 rounded border-slate-300 text-primary focus:ring-primary/20 accent-primary cursor-pointer"
              />
              <span>क्रेडेंशियल्स याद रखें (Save for next time)</span>
            </label>
          </div>

          {error && (
            <Alert variant="destructive" className="bg-rose-50 border-rose-200 text-rose-700 rounded-lg p-2.5">
              <AlertDescription className="text-[11px] font-bold flex items-center gap-1.5">
                {error}
              </AlertDescription>
            </Alert>
          )}

          <Button
            type="submit"
            disabled={loading}
            className="w-full h-10 rounded-xl bg-primary hover:bg-primary/90 text-white font-bold text-xs shadow-md shadow-primary/20 gap-2 mt-1"
          >
            {loading ? (
              <div className="flex items-center gap-2">
                <div className="h-3.5 w-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>सत्यापित हो रहा है...</span>
              </div>
            ) : (
              <>
                <span>लॉगिन करें (Sign In)</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </>
            )}
          </Button>
        </form>

        {/* फुटर नोट (Security & Master Admin note) */}
        <div className="text-center pt-1 border-t border-slate-100">
          <p className="text-[10px] text-slate-400 font-medium">
            मास्टर एडमिन द्वारा रोल व अनुमतियां निर्धारित की जाती हैं।
          </p>
        </div>
      </div>
    </div>
  )
}
