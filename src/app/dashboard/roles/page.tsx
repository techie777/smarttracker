'use client'

import { useState, useEffect, useCallback } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { 
  ShieldCheck, Car, Milk, Home, CheckCircle2, 
  XCircle, Save, User, RefreshCw, Key, Settings, 
  Eye, EyeOff, FileText, Gauge, ChevronRight, Lock, Unlock,
  Edit3, Copy, Check, Plus, AlertCircle, Phone, Smartphone,
  Trash2, Pause, Play, AlertTriangle
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { cn } from '@/lib/utils'

interface RolePermissionConfig {
  id: string
  name: string
  nameHindi: string
  assignedUser: string
  assignedAsset: string
  color: string
  badgeBg: string
  permissions: {
    key: string
    label: string
    description: string
    enabled: boolean
    locked?: boolean
  }[]
}

const INITIAL_ROLES: RolePermissionConfig[] = [
  {
    id: 'admin',
    name: 'Master Admin',
    nameHindi: 'मास्टर एडमिन',
    assignedUser: 'Admin User',
    assignedAsset: 'संपूर्ण सिस्टम (All Fleet, Dairy, Finance & Kitchen)',
    color: 'border-purple-200 bg-purple-50/30',
    badgeBg: 'bg-purple-100 text-purple-700',
    permissions: [
      { key: 'all_access', label: 'संपूर्ण नियंत्रण (Full System Access)', description: 'सभी पेजों व डेटा को देखना, जोड़ना और बदलना', enabled: true, locked: true },
      { key: 'role_management', label: 'रोल व परमिशन प्रबंधन', description: 'वेंडर्स के अधिकार व वाहन आवंटन सेट करना', enabled: true, locked: true },
      { key: 'fleet_management', label: 'कैब फ्लीट व वित्तीय रिकॉर्ड', description: 'दोनों कारों का हिसाब, चालान व लोन ट्रैकिंग', enabled: true, locked: true },
      { key: 'dairy_management', label: 'डेयरी फार्म व निवेश प्रबंधन', description: '₹2,00,000 निवेश, दूध बहीखाता व 50-50 बंटवारा', enabled: true, locked: true },
      { key: 'family_management', label: 'फैमिली वॉल्ट व घरेलू खर्च', description: 'पारिवारिक दस्तावेज़ व घरेलू बजट नियंत्रण', enabled: true, locked: true },
    ]
  },
  {
    id: 'cab_vendor',
    name: 'Cab Vendor',
    nameHindi: 'कैब वेंडर / ड्राइवर',
    assignedUser: 'Vinay Dobre (Swift Dzire) / Jitendra Goswami (Hyundai Aura)',
    assignedAsset: 'Swift Dzire (MP09DS6685) या Hyundai Aura (MP09BH7647)',
    color: 'border-sky-200 bg-sky-50/30',
    badgeBg: 'bg-sky-100 text-sky-700',
    permissions: [
      { key: 'assigned_vehicle_view', label: 'आवंटित वाहन जानकारी देखना', description: 'सिर्फ अपनी आवंटित कार का विवरण, मॉडल व नंबर देखना', enabled: true },
      { key: 'daily_run_entry', label: 'दैनिक रनिंग व मीटर रीडिंग दर्ज करना', description: 'स्टार्ट किमी, एंड किमी और कुल रनिंग किमी दर्ज करना', enabled: true },
      { key: 'earnings_entry', label: 'दैनिक कमाई अपडेट (Rapido, Ola, Uber, Offline)', description: 'प्लेटफॉर्म आय व दैनिक खर्च दर्ज करना', enabled: true },
      { key: 'screenshot_proofs', label: 'कमाई स्क्रीनशॉट अपलोड', description: 'ओला/उबर कमाई के स्क्रीनशॉट प्रूफ जोड़ना', enabled: true },
      { key: 'driver_documents', label: 'स्वयं के KYC दस्तावेज देखना व डाउनलोड करना', description: 'आधार, पैन, ड्राइविंग लाइसेंस व जॉइनिंग ड्यूटी फॉर्म', enabled: true },
      { key: 'vehicle_documents', label: 'आवंटित वाहन के पेपर देखना (RC, Insurance, Permit)', description: 'आरसी, बीमा, फिटनेस, परमिट व प्रदूषण कार्ड', enabled: true },
      { key: 'traffic_challans', label: 'अपनी गाड़ी के ट्रैफिक चालान देखना', description: 'वाहन पर लगे चालान व जुर्माने की स्थिति', enabled: true },
      { key: 'dairy_access', label: 'डेयरी फार्मिंग मॉड्यूल एक्सेस', description: 'डेयरी व दूध उत्पादन का डेटा देखना', enabled: false },
      { key: 'admin_settings', label: 'मास्टर सेटिंग्स व अन्य ड्राइवर का डेटा', description: 'अन्य गाड़ियों या एडमिन सेटिंग्स तक पहुंच', enabled: false },
    ]
  },
  {
    id: 'milk_vendor',
    name: 'Milk Vendor',
    nameHindi: 'डेयरी वेंडर (सौरभ सिंह परमार)',
    assignedUser: 'Sorabh Singh Parmar',
    assignedAsset: 'डेयरी फार्म (2 दुधारू भैंस + 2 मादा कटड़ी)',
    color: 'border-emerald-200 bg-emerald-50/30',
    badgeBg: 'bg-emerald-100 text-emerald-700',
    permissions: [
      { key: 'milk_yield_entry', label: 'दैनिक दूध उत्पादन दर्ज करना', description: 'सुबह व शाम का भैंस #1 व भैंस #2 का दूध दर्ज करना', enabled: true },
      { key: 'feed_expense_entry', label: 'दैनिक चारा व आहार खर्च दर्ज करना', description: 'हरा चारा, सूखा चारा व दाना/खली का हिसाब', enabled: true },
      { key: 'daily_pnl_view', label: 'दैनिक शुद्ध मुनाफा व 40-60 बंटवारा देखना', description: 'दैनिक कमाई, खर्च व पार्टनरशिप हिस्सा देखना', enabled: true },
      { key: 'dairy_rd_access', label: 'ज्ञान व R&D नोट्स और PDF रीडर', description: 'वेटरनरी गाइड व पोषण चार्ट ब्राउज़र में पढ़ना', enabled: true },
      { key: 'dairy_targets_view', label: '1-वर्षीय विकास लक्ष्य (8 पशु/60L) देखना', description: 'फार्म के आगामी लक्ष्य व प्रोग्रेस देखना', enabled: true },
      { key: 'cab_fleet_access', label: 'कैब फ्लीट व वाहन व्यवसाय डेटा', description: 'कार फ्लीट या उबर/ओला का डेटा देखना', enabled: false },
      { key: 'admin_finance_access', label: 'मास्टर एडमिन सेटिंग्स व लोन डेटा', description: 'सिस्टम व वित्तीय लेजर सेटिंग्स', enabled: false },
    ]
  },
  {
    id: 'home',
    name: 'Home',
    nameHindi: 'होम व पारिवारिक',
    assignedUser: 'Family Administrator',
    assignedAsset: 'पारिवारिक दस्तावेज व घरेलू रिकॉर्ड',
    color: 'border-amber-200 bg-amber-50/30',
    badgeBg: 'bg-amber-100 text-amber-800',
    permissions: [
      { key: 'family_docs_view', label: 'पारिवारिक दस्तावेज देखना व डाउनलोड करना', description: 'परिवार के सभी सदस्यों के पहचान व स्वास्थ्य पत्र', enabled: true },
      { key: 'family_docs_upload', label: 'नए घरेलू दस्तावेज अपलोड करना', description: 'रसीदें, वारंटी कार्ड व मेडिकल रिकॉर्ड जोड़ना', enabled: true },
      { key: 'home_expenses_entry', label: 'मासिक घरेलू खर्च दर्ज करना', description: 'राशन, सब्जी, बिजली, गैस, दूध व अन्य खर्च', enabled: true },
      { key: 'personal_finance', label: 'व्यक्तिगत खर्च व लेजर देखना', description: 'घरेलू बजट व व्यक्तिगत वित्त सारांश', enabled: true },
      { key: 'commercial_fleet_access', label: 'कमर्शियल कैब व ड्राइवर संचालन', description: 'व्यावसायिक टैक्सी व ड्राइवर का डेटा', enabled: false },
      { key: 'commercial_dairy_access', label: 'व्यावसायिक डेयरी फार्मिंग बहीखाता', description: 'व्यावसायिक दूध बिक्री व पशु आहार हिसाब', enabled: false },
    ]
  }
]

export default function RolesManagementPage() {
  const [roles, setRoles] = useState<RolePermissionConfig[]>(INITIAL_ROLES)
  const [selectedRoleId, setSelectedRoleId] = useState<string>('cab_vendor')
  const [dbUsers, setDbUsers] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [savedSuccess, setSavedSuccess] = useState<string | null>(null)
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const [revealedPasswords, setRevealedPasswords] = useState<Record<string, boolean>>({})

  const togglePasswordReveal = (username: string) => {
    setRevealedPasswords(prev => ({ ...prev, [username]: !prev[username] }))
  }

  // Edit User Modal State
  const [isEditUserOpen, setIsEditUserOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<{
    userId?: string
    username: string
    password?: string
    name: string
    phone?: string
    role: string
    assignedVehicle?: string
    assignedVehicleReg?: string
    assignedAsset?: string
    status: 'active' | 'paused'
  } | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [isUpdatingUser, setIsUpdatingUser] = useState(false)

  // Delete & Pause Vendor States
  const [userToDelete, setUserToDelete] = useState<{ userId?: string; username: string; name: string } | null>(null)
  const [isDeletingUser, setIsDeletingUser] = useState(false)
  const [togglingStatusUser, setTogglingStatusUser] = useState<string | null>(null)

  // Fetch Users & Roles from MongoDB
  const fetchRolesAndUsers = useCallback(async () => {
    setIsLoading(true)
    try {
      const res = await fetch('/api/admin/roles')
      const data = await res.json()
      if (data?.users && Array.isArray(data.users)) {
        setDbUsers(data.users)
      }
      if (data?.rolePermissions) {
        setRoles(data.rolePermissions)
      }
    } catch (e) {
      console.error('Failed to load roles from MongoDB:', e)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchRolesAndUsers()
  }, [fetchRolesAndUsers])

  const currentRole = roles.find(r => r.id === selectedRoleId) || roles[0]

  // Toggle permission
  const handleTogglePermission = (roleId: string, permKey: string) => {
    setRoles(prev => prev.map(r => {
      if (r.id !== roleId) return r
      return {
        ...r,
        permissions: r.permissions.map(p => {
          if (p.key !== permKey || p.locked) return p
          return { ...p, enabled: !p.enabled }
        })
      }
    }))
  }

  // Save role permissions matrix to MongoDB Atlas
  const handleSavePermissions = async () => {
    try {
      const res = await fetch('/api/admin/roles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rolePermissions: roles })
      })
      const data = await res.json()
      if (data.success) {
        setSavedSuccess('परमिशन मैट्रिक्स MongoDB Atlas में सुरक्षित हुई!')
        setTimeout(() => setSavedSuccess(null), 3500)
      } else {
        alert(data.error || 'Failed to save permissions')
      }
    } catch (err) {
      alert('परमिशन सुरक्षित करने में त्रुटि')
    }
  }

  // Open Edit User Modal
  const openEditUser = (user: any) => {
    setEditingUser({
      userId: user._id || user.id,
      username: user.username,
      password: '', // blank by default, only changed if entered
      name: user.profile?.name || user.name || user.username,
      phone: user.profile?.phone || user.phone || '',
      role: user.role || 'cab_vendor',
      assignedVehicle: user.profile?.assignedVehicle || user.assignedVehicle || '',
      assignedVehicleReg: user.profile?.assignedVehicleReg || user.assignedVehicleReg || '',
      assignedAsset: user.profile?.assignedAsset || user.assignedAsset || '',
      status: (user.profile?.status || user.status) === 'paused' ? 'paused' : 'active'
    })
    setShowPassword(false)
    setIsEditUserOpen(true)
  }

  // Save Updated User Credentials to MongoDB Atlas
  const handleSaveUserUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingUser) return

    setIsUpdatingUser(true)
    try {
      const res = await fetch('/api/admin/roles', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: editingUser.userId,
          username: editingUser.username,
          newUsername: editingUser.username,
          newPassword: editingUser.password ? editingUser.password.trim() : undefined,
          name: editingUser.name,
          phone: editingUser.phone,
          role: editingUser.role,
          assignedVehicle: editingUser.assignedVehicle,
          assignedVehicleReg: editingUser.assignedVehicleReg,
          assignedAsset: editingUser.assignedAsset,
          status: editingUser.status
        })
      })

      const data = await res.json()
      if (data.success) {
        setSavedSuccess(`यूज़र '${editingUser.username}' व पासवर्ड Atlas में अपडेट हुआ!`)
        setTimeout(() => setSavedSuccess(null), 4000)
        setIsEditUserOpen(false)
        await fetchRolesAndUsers()
      } else {
        alert(data.error || 'अपडेट विफल रहा')
      }
    } catch (err) {
      console.error('Error updating user:', err)
      alert('अपडेट के दौरान त्रुटि हुई')
    } finally {
      setIsUpdatingUser(false)
    }
  }

  // Quick Toggle Vendor Account Status (Active <-> Paused)
  const handleToggleUserStatus = async (user: any) => {
    const currentStatus = (user.profile?.status || user.status) === 'paused' ? 'paused' : 'active'
    const newStatus = currentStatus === 'active' ? 'paused' : 'active'
    const uName = user.profile?.name || user.name || user.username

    setTogglingStatusUser(user.username)
    try {
      const res = await fetch('/api/admin/roles', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user._id || user.id,
          username: user.username,
          status: newStatus
        })
      })
      const data = await res.json()
      if (data.success) {
        setSavedSuccess(`'${uName}' का खाता ${newStatus === 'paused' ? 'पॉज़ (लॉगिन बंद)' : 'सक्रिय (लॉगिन चालू)'} हुआ!`)
        setTimeout(() => setSavedSuccess(null), 4000)
        await fetchRolesAndUsers()
      } else {
        alert(data.error || 'स्थिति बदलने में त्रुटि')
      }
    } catch (err) {
      alert('स्थिति बदलने में त्रुटि हुई')
    } finally {
      setTogglingStatusUser(null)
    }
  }

  // Delete Vendor Profile Completely
  const handleConfirmDeleteUser = async () => {
    if (!userToDelete) return
    setIsDeletingUser(true)
    try {
      const params = new URLSearchParams()
      if (userToDelete.userId) params.append('userId', userToDelete.userId)
      if (userToDelete.username) params.append('username', userToDelete.username)

      const res = await fetch(`/api/admin/roles?${params.toString()}`, {
        method: 'DELETE'
      })
      const data = await res.json()
      if (data.success) {
        setSavedSuccess(`वेंडर '${userToDelete.name}' की प्रोफाइल हमेशा के लिए हटा दी गई!`)
        setTimeout(() => setSavedSuccess(null), 4000)
        setUserToDelete(null)
        setIsEditUserOpen(false)
        await fetchRolesAndUsers()
      } else {
        alert(data.error || 'वेंडर हटाने में त्रुटि')
      }
    } catch (err) {
      alert('वेंडर हटाने में त्रुटि हुई')
    } finally {
      setIsDeletingUser(false)
    }
  }

  // Copy Login Credentials
  const copyCredentials = (username: string, passHint: string, keyId: string) => {
    const text = `SmartTracker Login Details:\nWebsite: https://smarttracker-live.vercel.app\nUsername: ${username}\nPassword: ${passHint}`
    navigator.clipboard.writeText(text)
    setCopiedKey(keyId)
    setTimeout(() => setCopiedKey(null), 2500)
  }

  // Filter users by selected role
  const roleUsers = dbUsers.filter(u => {
    if (selectedRoleId === 'admin') return u.role === 'admin'
    if (selectedRoleId === 'cab_vendor') return u.role === 'cab_vendor' || u.role === 'driver'
    if (selectedRoleId === 'milk_vendor') return u.role === 'milk_vendor'
    if (selectedRoleId === 'home') return u.role === 'home'
    return false
  })

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-16">
      
      {/* 1. सरल हेडर (Header) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-outline/10">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-on-surface tracking-tight">
              रोल व परमिशन प्रबंधन
            </h1>
            <Badge className="bg-primary/10 text-primary border-0 text-xs font-bold">
              MongoDB Atlas लाइव
            </Badge>
          </div>
          <p className="text-xs text-on-surface-variant font-medium mt-0.5">
            यूज़रनेम, पासवर्ड, वाहन आवंटन व एक्सेस कंट्रोल मास्टर एडमिन द्वारा सीधे नियंत्रित करें
          </p>
        </div>

        <div className="flex items-center gap-2">
          {savedSuccess && (
            <span className="text-xs font-bold text-emerald-600 flex items-center gap-1 bg-emerald-50 dark:bg-emerald-950/60 px-3 py-1.5 rounded-md border border-emerald-200 dark:border-emerald-800 shadow-2xs">
              <CheckCircle2 className="w-3.5 h-3.5" /> {savedSuccess}
            </span>
          )}
          <Button
            onClick={fetchRolesAndUsers}
            variant="outline"
            size="sm"
            disabled={isLoading}
            className="h-9 rounded-md text-xs font-bold border-slate-200 dark:border-slate-800 cursor-pointer"
          >
            <RefreshCw className={cn("w-3.5 h-3.5 mr-1", isLoading && "animate-spin")} />
            रिफ्रेश
          </Button>
          <Button
            onClick={handleSavePermissions}
            className="h-9 rounded-md bg-primary hover:bg-primary/90 text-white font-bold text-xs gap-1.5 px-4 shadow-sm cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" /> परमिशन सेव करें
          </Button>
        </div>
      </div>

      {/* 2. 4 रोल चयन टैब्स (Role Selection Tabs) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {roles.map(r => {
          const isSelected = r.id === selectedRoleId
          const count = dbUsers.filter(u => {
            if (r.id === 'admin') return u.role === 'admin'
            if (r.id === 'cab_vendor') return u.role === 'cab_vendor' || u.role === 'driver'
            if (r.id === 'milk_vendor') return u.role === 'milk_vendor'
            if (r.id === 'home') return u.role === 'home'
            return false
          }).length

          return (
            <button
              key={r.id}
              onClick={() => setSelectedRoleId(r.id)}
              className={cn(
                "p-3.5 rounded-md border text-left transition-all space-y-1.5 cursor-pointer",
                isSelected
                  ? "bg-white dark:bg-slate-900 border-primary shadow-sm ring-1 ring-primary/20"
                  : "bg-surface/60 border-outline/10 hover:bg-surface hover:border-outline/20"
              )}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-on-surface">{r.name}</span>
                <Badge className={cn("text-[10px] font-bold py-0.5 px-2 rounded-md", r.badgeBg)}>
                  {count} यूज़र
                </Badge>
              </div>
              <p className="text-[11px] text-on-surface-variant font-medium">{r.nameHindi}</p>
            </button>
          )
        })}
      </div>

      {/* 3. लाइव यूज़र अकाउंट्स व क्रेडेंशियल्स कार्ड्स (Live User Credentials & Asset Cards) */}
      <div className="bg-surface rounded-md p-4 sm:p-5 border border-outline/10 shadow-xs space-y-4">
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-outline/10">
          <div>
            <h2 className="text-sm font-bold text-on-surface flex items-center gap-2">
              <Key className="w-4 h-4 text-primary" />
              {currentRole.name} ({currentRole.nameHindi}) - यूज़र अकाउंट्स व पासवर्ड
            </h2>
            <p className="text-xs text-on-surface-variant font-medium mt-0.5">
              प्रत्येक यूज़र के लॉगिन क्रेडेंशियल्स, पासवर्ड व एक्सेस को सीधे अपडेट करें
            </p>
          </div>

          <Button
            size="sm"
            onClick={() => openEditUser({ role: currentRole.id, username: '', status: 'active' })}
            className="h-8 rounded-md bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs gap-1.5 px-3 self-start sm:self-auto cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> नया {currentRole.name} जोड़ें
          </Button>
        </div>

        {/* यूज़र अकाउंट्स की ग्रिड (User Cards Grid) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {roleUsers.length === 0 ? (
            <div className="col-span-2 text-center py-6 text-xs text-slate-500 font-semibold bg-slate-50 dark:bg-slate-900 rounded-md border border-dashed border-slate-200 dark:border-slate-800">
              इस रोल में अभी कोई यूज़र नहीं है। 'नया जोड़ें' बटन से तुरंत बनाएं।
            </div>
          ) : (
            roleUsers.map(u => {
              const uName = u.profile?.name || u.name || u.username
              const uPhone = u.profile?.phone || u.phone || 'उपलब्ध नहीं'
              const uAsset = u.profile?.assignedAsset || u.profile?.assignedVehicle || u.assignedVehicle || currentRole.assignedAsset
              const uStatus = (u.profile?.status || u.status) === 'paused' ? 'paused' : 'active'
              const isDefaultPassword = u.username === 'admin' ? 'admin123' : u.username === 'sorabh' ? 'milk123' : u.username === 'home' ? 'home123' : 'driver123'
              const realPassword = u.profile?.currentPassword || isDefaultPassword
              const isRevealed = revealedPasswords[u.username]

              return (
                <div
                  key={u._id || u.username}
                  className="bg-white dark:bg-slate-900 p-4 rounded-md border border-slate-200/90 dark:border-slate-800 space-y-3 shadow-2xs hover:border-primary/40 transition-all"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="h-9 w-9 rounded-md bg-primary/10 text-primary font-black flex items-center justify-center text-xs shrink-0">
                        {uName.substring(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-sm text-slate-900 dark:text-white">{uName}</span>
                          <Badge className={cn(
                            "text-[9px] font-bold px-1.5 py-0 rounded",
                            uStatus === 'active' 
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                              : "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
                          )}>
                            {uStatus === 'active' ? 'सक्रिय' : 'रोक (Paused)'}
                          </Badge>
                        </div>
                        <span className="text-[11px] text-slate-500 font-mono block">
                          📞 {uPhone}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {u.username !== 'admin' && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={togglingStatusUser === u.username}
                            onClick={() => handleToggleUserStatus(u)}
                            className={cn(
                              "h-8 text-[11px] font-bold rounded-md cursor-pointer gap-1 px-2 border",
                              uStatus === 'active'
                                ? "text-amber-700 bg-amber-50 hover:bg-amber-100 border-amber-200 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300"
                                : "text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border-emerald-200 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
                            )}
                            title={uStatus === 'active' ? "वेंडर का लॉगिन रोकें / पॉज़ करें" : "वेंडर का लॉगिन चालू करें"}
                          >
                            {uStatus === 'active' ? (
                              <>
                                <Pause className="w-3 h-3 text-amber-600" />
                                <span>पॉज़</span>
                              </>
                            ) : (
                              <>
                                <Play className="w-3 h-3 text-emerald-600" />
                                <span>चालू</span>
                              </>
                            )}
                          </Button>

                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setUserToDelete({ userId: u._id || u.id, username: u.username, name: uName })}
                            className="h-8 text-[11px] font-bold rounded-md text-rose-600 border-rose-200 hover:bg-rose-50 dark:border-rose-900/60 dark:hover:bg-rose-950/40 cursor-pointer gap-1 px-2"
                            title="वेंडर प्रोफाइल हमेशा के लिए हटाएं"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span className="hidden sm:inline">हटाएं</span>
                          </Button>
                        </>
                      )}

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openEditUser(u)}
                        className="h-8 text-[11px] font-bold rounded-md border-slate-200 dark:border-slate-700 hover:border-primary cursor-pointer gap-1 px-2.5"
                      >
                        <Edit3 className="w-3 h-3 text-primary" />
                        <span>एडिट</span>
                      </Button>
                    </div>
                  </div>

                  {/* क्रेडेंशियल्स व असाइनमेंट बॉक्स */}
                  <div className="bg-slate-50 dark:bg-slate-950/60 p-2.5 rounded border border-slate-200/80 dark:border-slate-800 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 font-semibold">लॉगिन यूज़रनेम:</span>
                      <code className="font-mono font-bold bg-white dark:bg-slate-800 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200">
                        {u.username}
                      </code>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 font-semibold">लॉगिन पासवर्ड:</span>
                      <div className="flex items-center gap-1.5">
                        <code className="font-mono font-bold bg-white dark:bg-slate-800 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 min-w-[70px] text-center">
                          {isRevealed ? realPassword : '••••••••'}
                        </code>
                        <button
                          type="button"
                          onClick={() => togglePasswordReveal(u.username)}
                          className="p-1 text-slate-500 hover:text-primary cursor-pointer"
                          title={isRevealed ? "छुपाएं" : "पासवर्ड देखें"}
                        >
                          {isRevealed ? <EyeOff className="w-3.5 h-3.5 text-primary" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => copyCredentials(u.username, realPassword, u.username)}
                          className="text-[10px] text-primary hover:underline font-bold cursor-pointer"
                          title="क्रेडेंशियल्स कॉपी करें"
                        >
                          {copiedKey === u.username ? '✓ कॉपी' : 'कॉपी'}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1 border-t border-slate-200/60 dark:border-slate-800">
                      <span className="text-slate-500 font-semibold">आवंटित संपत्ति:</span>
                      <span className="font-bold text-primary truncate max-w-[200px]" title={uAsset}>
                        {uAsset}
                      </span>
                    </div>
                  </div>

                </div>
              )
            })
          )}
        </div>

      </div>

      {/* 4. परमिशन मैट्रिक्स तालिका (Permission Matrix) */}
      <div className="bg-surface rounded-md border border-outline/10 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-outline/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-on-surface">
              {currentRole.name} की अनुमतियाँ (Permissions Checklist)
            </h3>
            <span className="text-xs text-on-surface-variant font-medium">
              टॉगल पर क्लिक करके चालू या बंद करें, फिर ऊपर 'परमिशन सेव करें' दबाएं
            </span>
          </div>

          <Badge className="bg-primary/10 text-primary border-0 text-xs font-bold self-start sm:self-auto">
            {currentRole.permissions.filter(p => p.enabled).length} सक्रिय अनुमतियाँ
          </Badge>
        </div>

        <div className="divide-y divide-outline/10">
          {currentRole.permissions.map(perm => (
            <div
              key={perm.key}
              className="p-4 flex items-center justify-between gap-4 hover:bg-surface-container-low/40 transition-colors"
            >
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-on-surface">{perm.label}</span>
                  {perm.locked && (
                    <Badge className="bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 border-0 text-[9px] py-0 px-1.5 font-bold">
                      Master Locked
                    </Badge>
                  )}
                </div>
                <p className="text-[11px] text-on-surface-variant font-medium">{perm.description}</p>
              </div>

              <div>
                {perm.locked ? (
                  <Badge className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-bold px-2.5 py-1">
                    सक्रिय (Always ON)
                  </Badge>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleTogglePermission(currentRole.id, perm.key)}
                    className={cn(
                      "px-3 py-1.5 rounded-md text-xs font-bold border transition-all flex items-center gap-1.5 cursor-pointer",
                      perm.enabled
                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800 hover:bg-emerald-100"
                        : "bg-slate-50 text-slate-400 dark:bg-slate-800 dark:text-slate-500 border-slate-200 dark:border-slate-700 hover:bg-slate-100 hover:text-slate-600"
                    )}
                  >
                    {perm.enabled ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>सक्षम (Enabled)</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-3.5 h-3.5 text-slate-400" />
                        <span>अवरुद्ध (Disabled)</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 5. यूज़र व पासवर्ड एडिट मोडल (EDIT USER & CREDENTIALS MODAL) */}
      {isEditUserOpen && editingUser && (
        <Dialog open={isEditUserOpen} onOpenChange={setIsEditUserOpen}>
          <DialogContent className="rounded-md border border-slate-200/90 dark:border-slate-800 p-5 shadow-2xl bg-white dark:bg-slate-900 max-w-lg w-full">
            <DialogHeader className="pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-md bg-primary/10 text-primary flex items-center justify-center font-black">
                  <Key className="w-4 h-4" />
                </div>
                <div>
                  <DialogTitle className="text-base font-black text-slate-900 dark:text-white">
                    {editingUser.userId ? 'यूज़र व पासवर्ड अपडेट करें' : 'नया यूज़र व पासवर्ड बनाएं'}
                  </DialogTitle>
                  <DialogDescription className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    MongoDB Atlas डेटाबेस में सीधे सुरक्षित होगा
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <form onSubmit={handleSaveUserUpdate} className="space-y-4 pt-2">
              
              {/* यूज़रनेम व नाम */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    लॉगिन यूज़रनेम (Username) *
                  </Label>
                  <Input
                    required
                    value={editingUser.username}
                    onChange={(e) => setEditingUser({ ...editingUser, username: e.target.value })}
                    placeholder="उदा. vinay, sorabh"
                    className="h-9 rounded-md text-xs font-mono font-bold"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    पूरा नाम (Full Name) *
                  </Label>
                  <Input
                    required
                    value={editingUser.name}
                    onChange={(e) => setEditingUser({ ...editingUser, name: e.target.value })}
                    placeholder="उदा. Vinay Dobre"
                    className="h-9 rounded-md text-xs font-medium"
                  />
                </div>
              </div>

              {/* नया पासवर्ड (Password Change) */}
              <div className="space-y-1 bg-amber-50/70 dark:bg-amber-950/40 p-3 rounded-md border border-amber-200 dark:border-amber-900/60">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-black text-amber-900 dark:text-amber-300 flex items-center gap-1">
                    <Lock className="w-3.5 h-3.5 text-amber-600" />
                    नया पासवर्ड सेट करें (New Password)
                  </Label>
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-[11px] font-bold text-amber-700 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    <span>{showPassword ? 'छुपाएं' : 'दिखाएं'}</span>
                  </button>
                </div>
                <Input
                  type={showPassword ? 'text' : 'password'}
                  value={editingUser.password || ''}
                  onChange={(e) => setEditingUser({ ...editingUser, password: e.target.value })}
                  placeholder={editingUser.userId ? "खाली छोड़ें यदि पुराना पासवर्ड ही रखना है" : "नया पासवर्ड दर्ज करें (उदा. driver123)"}
                  className="h-9 rounded-md text-xs font-mono font-bold bg-white dark:bg-slate-900 border-amber-300 dark:border-amber-800"
                />
                <span className="text-[10px] text-amber-700 dark:text-amber-400 font-semibold block">
                  {editingUser.userId ? 'पासवर्ड बदलने पर यह तुरंत MongoDB में एन्क्रिप्ट होकर अपडेट हो जाएगा।' : 'यह पासवर्ड ड्राइवर/वेंडर को लॉगिन के लिए दें।'}
                </span>
              </div>

              {/* रोल व स्थिति (Role & Status) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    सिस्टम रोल (Role)
                  </Label>
                  <select
                    value={editingUser.role}
                    onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value })}
                    className="w-full h-9 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold px-2.5 text-slate-900 dark:text-white"
                  >
                    <option value="cab_vendor">Cab Vendor (कैब ड्राइवर)</option>
                    <option value="milk_vendor">Milk Vendor (डेयरी पार्टनर)</option>
                    <option value="home">Home (घरेलू व पारिवारिक)</option>
                    <option value="admin">Master Admin (सुपर एडमिन)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    खाता स्थिति (Account Status)
                  </Label>
                  <select
                    value={editingUser.status}
                    onChange={(e) => setEditingUser({ ...editingUser, status: e.target.value as any })}
                    className="w-full h-9 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold px-2.5 text-slate-900 dark:text-white"
                  >
                    <option value="active">सक्रिय (Active - लॉगिन चालू)</option>
                    <option value="paused">अवरुद्ध (Paused - लॉगिन बंद)</option>
                  </select>
                </div>
              </div>

              {/* फोन व आवंटित संपत्ति */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    मोबाइल नंबर (Phone)
                  </Label>
                  <Input
                    value={editingUser.phone || ''}
                    onChange={(e) => setEditingUser({ ...editingUser, phone: e.target.value })}
                    placeholder="+91 98261 11111"
                    className="h-9 rounded-md text-xs font-medium"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    आवंटित वाहन / संपत्ति (Asset)
                  </Label>
                  <Input
                    value={editingUser.assignedVehicle || editingUser.assignedAsset || ''}
                    onChange={(e) => setEditingUser({ 
                      ...editingUser, 
                      assignedVehicle: e.target.value,
                      assignedAsset: e.target.value
                    })}
                    placeholder="उदा. Swift Dzire (MP09DS6685)"
                    className="h-9 rounded-md text-xs font-medium"
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <div>
                  {editingUser.userId && editingUser.username !== 'admin' && (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => {
                        setUserToDelete({
                          userId: editingUser.userId,
                          username: editingUser.username,
                          name: editingUser.name
                        })
                      }}
                      className="h-9 rounded-md text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 gap-1.5 cursor-pointer px-2"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>प्रोफाइल हटाएं</span>
                    </Button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsEditUserOpen(false)}
                    className="h-9 rounded-md text-xs font-bold px-4 border-slate-200 dark:border-slate-700 cursor-pointer"
                  >
                    रद्द करें
                  </Button>
                  <Button
                    type="submit"
                    disabled={isUpdatingUser}
                    className="h-9 rounded-md bg-primary hover:bg-primary/90 text-white font-bold text-xs px-5 shadow-xs cursor-pointer gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{isUpdatingUser ? 'सेव हो रहा है...' : 'सुरक्षित करें 🚀'}</span>
                  </Button>
                </div>
              </div>

            </form>
          </DialogContent>
        </Dialog>
      )}

      {/* 6. DELETE VENDOR CONFIRMATION DIALOG */}
      {userToDelete && (
        <Dialog open={!!userToDelete} onOpenChange={(open) => !open && setUserToDelete(null)}>
          <DialogContent className="rounded-md border border-slate-200/90 dark:border-slate-800 p-6 shadow-2xl bg-white dark:bg-slate-900 max-w-sm text-center">
            <DialogHeader className="flex flex-col items-center gap-3">
              <div className="h-12 w-12 bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 rounded-md flex items-center justify-center shadow-inner">
                <Trash2 className="h-6 w-6" />
              </div>
              <DialogTitle className="text-base font-black text-slate-900 dark:text-white">
                वेंडर प्रोफाइल हटाएं? (Delete Profile?)
              </DialogTitle>
              <DialogDescription className="text-center text-xs font-semibold text-slate-500 dark:text-slate-400">
                क्या आप वाकई <strong className="text-slate-800 dark:text-slate-200">{userToDelete.name} ({userToDelete.username})</strong> का खाता हमेशा के लिए हटाना चाहते हैं? यह क्रिया पूर्ववत नहीं की जा सकती।
              </DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-3 mt-4">
              <Button 
                variant="outline" 
                onClick={() => setUserToDelete(null)} 
                disabled={isDeletingUser}
                className="rounded-md h-10 text-xs font-bold border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 cursor-pointer"
              >
                रद्द करें (Cancel)
              </Button>
              <Button 
                variant="destructive" 
                onClick={handleConfirmDeleteUser} 
                disabled={isDeletingUser}
                className="rounded-md h-10 text-xs font-black bg-rose-600 hover:bg-rose-700 text-white shadow-xs cursor-pointer gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isDeletingUser ? 'हट रहा है...' : 'हाँ, हटाएं'}</span>
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

    </div>
  )
}
