'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { 
  ShieldCheck, Car, Milk, Home, CheckCircle2, 
  XCircle, Save, User, RefreshCw, Key, Settings, 
  Eye, FileText, Gauge, ChevronRight, Lock, Unlock
} from 'lucide-react'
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
    ]
  },
  {
    id: 'cab_vendor',
    name: 'Cab Vendor',
    nameHindi: 'कैब वेंडर / ड्राइवर',
    assignedUser: 'Vinay Dobre (Swift Dzire) / Aaryan Vernekar (Hyundai Aura)',
    assignedAsset: 'आवंटित कैब: Swift Dzire (MP09DS6685) या Hyundai Aura (MP09BH7647)',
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
      { key: 'daily_pnl_view', label: 'दैनिक शुद्ध मुनाफा व 50-50 बंटवारा देखना', description: 'दैनिक कमाई, खर्च व पार्टनरशिप हिस्सा देखना', enabled: true },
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
      { key: 'personal_finance', label: 'व्यक्तिगत खर्च व लेजर देखना', description: 'घरेलू बजट व व्यक्तिगत वित्त सारांश', enabled: true },
      { key: 'commercial_fleet_access', label: 'कमर्शियल कैब व ड्राइवर संचालन', description: 'व्यावसायिक टैक्सी व ड्राइवर का डेटा', enabled: false },
      { key: 'commercial_dairy_access', label: 'व्यावसायिक डेयरी फार्मिंग बहीखाता', description: 'व्यावसायिक दूध बिक्री व पशु आहार हिसाब', enabled: false },
    ]
  }
]

export default function RolesManagementPage() {
  const [roles, setRoles] = useState<RolePermissionConfig[]>(INITIAL_ROLES)
  const [selectedRoleId, setSelectedRoleId] = useState<string>('cab_vendor')
  const [savedSuccess, setSavedSuccess] = useState(false)

  // वाहन आवंटन स्थिति
  const [cabAssignments, setCabAssignments] = useState({
    vinay: 'MP09DS6685 (Maruti Suzuki Swift Dzire)',
    aaryan: 'MP09BH7647 (Hyundai Aura)',
  })

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('smarttracker_role_permissions_v1')
      if (saved) {
        try {
          const parsed = JSON.parse(saved)
          if (Array.isArray(parsed) && parsed.length > 0) setRoles(parsed)
        } catch (e) {}
      }
    }
  }, [])

  const currentRole = roles.find(r => r.id === selectedRoleId) || roles[0]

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

  const handleSavePermissions = () => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('smarttracker_role_permissions_v1', JSON.stringify(roles))
      setSavedSuccess(true)
      setTimeout(() => setSavedSuccess(false), 3000)
    }
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* 1. सरल हेडर (Header) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-outline/10">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-on-surface tracking-tight">
              रोल व परमिशन प्रबंधन
            </h1>
            <Badge className="bg-primary/10 text-primary border-0 text-xs font-bold">
              मास्टर एडमिन नियंत्रण
            </Badge>
          </div>
          <p className="text-xs text-on-surface-variant font-medium mt-0.5">
            तय करें कि कौन सा वेंडर (कैब, डेयरी, होम) क्या देख व अपडेट कर सकता है
          </p>
        </div>

        <div className="flex items-center gap-2">
          {savedSuccess && (
            <span className="text-xs font-bold text-emerald-600 flex items-center gap-1 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200">
              <CheckCircle2 className="w-3.5 h-3.5" /> परमिशन सुरक्षित हुई!
            </span>
          )}
          <Button
            onClick={handleSavePermissions}
            className="h-9 rounded-xl bg-primary hover:bg-primary/90 text-white font-bold text-xs gap-1.5 px-4 shadow-sm"
          >
            <Save className="w-3.5 h-3.5" /> परमिशन सेव करें
          </Button>
        </div>
      </div>

      {/* 2. 4 रोल चयन टैब्स (Role Selection Tabs) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {roles.map(r => {
          const isSelected = r.id === selectedRoleId
          return (
            <button
              key={r.id}
              onClick={() => setSelectedRoleId(r.id)}
              className={cn(
                "p-3.5 rounded-xl border text-left transition-all space-y-1.5",
                isSelected
                  ? "bg-surface border-primary shadow-sm ring-1 ring-primary/20"
                  : "bg-surface/60 border-outline/10 hover:bg-surface hover:border-outline/20"
              )}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-on-surface">{r.name}</span>
                <Badge className={cn("text-[9px] font-bold py-0 px-1.5 rounded-md", r.badgeBg)}>
                  {r.id === 'admin' ? 'Master' : 'Vendor'}
                </Badge>
              </div>
              <p className="text-[11px] text-on-surface-variant font-medium">{r.nameHindi}</p>
            </button>
          )
        })}
      </div>

      {/* 3. चयनित रोल की संपत्ति व वाहन आवंटन (Assigned Asset Card) */}
      <div className="bg-surface rounded-xl p-4 sm:p-5 border border-outline/10 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-outline/10">
          <div>
            <h2 className="text-sm font-bold text-on-surface flex items-center gap-2">
              <Key className="w-4 h-4 text-primary" />
              {currentRole.name} ({currentRole.nameHindi}) - एक्सेस सेटिंग्स
            </h2>
            <p className="text-xs text-on-surface-variant font-medium mt-0.5">
              आवंटित यूज़र: <strong className="text-on-surface">{currentRole.assignedUser}</strong>
            </p>
          </div>

          <div className="bg-surface-container-low px-3 py-1.5 rounded-lg border border-outline/10 text-xs">
            <span className="text-on-surface-variant">आवंटित संपत्ति: </span>
            <strong className="text-primary font-bold">{currentRole.assignedAsset}</strong>
          </div>
        </div>

        {/* कैब वेंडर हेतु विशिष्ट वाहन आवंटन (Vehicle Assignment for Cab Vendors) */}
        {currentRole.id === 'cab_vendor' && (
          <div className="bg-sky-500/5 rounded-lg p-3.5 border border-sky-500/20 space-y-2.5">
            <span className="text-xs font-bold text-sky-950 uppercase tracking-wider block">
              वाहन आवंटन (Vehicle Assignment by Master Admin):
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="bg-white p-3 rounded-lg border border-sky-200 space-y-1">
                <span className="font-bold text-slate-700 block">ड्राइवर: विनय डोबरे (Vinay Dobre)</span>
                <p className="text-primary font-extrabold">आवंटित कार: Maruti Suzuki Swift Dzire (MP09DS6685)</p>
                <p className="text-[11px] text-slate-500">लॉगिन: <code className="font-mono bg-slate-100 px-1 py-0.5 rounded">vinay</code> / <code className="font-mono bg-slate-100 px-1 py-0.5 rounded">driver123</code></p>
              </div>

              <div className="bg-white p-3 rounded-lg border border-sky-200 space-y-1">
                <span className="font-bold text-slate-700 block">ड्राइवर: आर्यन वर्नेकर (Aaryan Vernekar)</span>
                <p className="text-primary font-extrabold">आवंटित कार: Hyundai Aura (MP09BH7647)</p>
                <p className="text-[11px] text-slate-500">लॉगिन: <code className="font-mono bg-slate-100 px-1 py-0.5 rounded">aaryan</code> / <code className="font-mono bg-slate-100 px-1 py-0.5 rounded">driver123</code></p>
              </div>
            </div>
          </div>
        )}

        {/* डेयरी वेंडर विवरण */}
        {currentRole.id === 'milk_vendor' && (
          <div className="bg-emerald-500/5 rounded-lg p-3.5 border border-emerald-500/20 text-xs space-y-1">
            <span className="font-bold text-emerald-950 uppercase tracking-wider block">डेयरी साझेदार:</span>
            <p className="text-emerald-900 font-medium">
              सौरभ सिंह परमार (25% पूंजी साझेदार: ₹50,000 निवेश) · 2 दुधारू भैंस व 2 कटड़ियों का दैनिक प्रबंधन।
            </p>
            <p className="text-[11px] text-emerald-700">लॉगिन: <code className="font-mono bg-white px-1 py-0.5 rounded border border-emerald-200">sorabh</code> / <code className="font-mono bg-white px-1 py-0.5 rounded border border-emerald-200">milk123</code></p>
          </div>
        )}
      </div>

      {/* 4. परमिशन मैट्रिक्स तालिका (Permission Matrix) */}
      <div className="bg-surface rounded-xl border border-outline/10 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-outline/10 flex items-center justify-between">
          <h3 className="text-sm font-bold text-on-surface">
            {currentRole.name} की अनुमतियाँ (Permissions Checklist)
          </h3>
          <span className="text-xs text-on-surface-variant font-medium">
            टॉगल पर क्लिक करके चालू या बंद करें
          </span>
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
                    <Badge className="bg-slate-100 text-slate-600 border-0 text-[9px] py-0 px-1.5 font-bold">
                      Locked
                    </Badge>
                  )}
                </div>
                <p className="text-[11px] text-on-surface-variant font-medium">{perm.description}</p>
              </div>

              <div>
                {perm.locked ? (
                  <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold px-2.5 py-1">
                    सक्रिय (Always ON)
                  </Badge>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleTogglePermission(currentRole.id, perm.key)}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-xs font-bold border transition-all flex items-center gap-1.5 cursor-pointer",
                      perm.enabled
                        ? "bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100"
                        : "bg-slate-50 text-slate-400 border-slate-200 hover:bg-slate-100 hover:text-slate-600"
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
    </div>
  )
}
