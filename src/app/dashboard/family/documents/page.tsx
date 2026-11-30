'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { 
  ShieldCheck, Plus, Eye, Download, Upload, 
  User, RefreshCw, Search, X, Check,
  Heart, UserCheck, Sparkles, Users, Home, Building, FolderArchive,
  Image as ImageIcon, Trash2, Edit3, Copy, ZoomIn, Camera,
  ArrowLeft, ImagePlus, PlusCircle
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog"
import { cn } from '@/lib/utils'

export interface FamilyDocument {
  id: string
  category: string
  categoryName: string
  docType: string
  title: string
  titleHindi?: string
  docNumber?: string
  photoUrl?: string
  photoBase64?: string
  notes?: string
  isCustom?: boolean
  status: 'verified' | 'pending' | 'expired'
  createdAt?: string
  updatedAt?: string
}

const CATEGORIES = [
  { id: 'father', name: 'Father', short: 'पिता', icon: User, color: 'text-blue-600 dark:text-blue-400' },
  { id: 'mother', name: 'Mother', short: 'माता', icon: Heart, color: 'text-rose-600 dark:text-rose-400' },
  { id: 'myself', name: 'Myself', short: 'स्वयं', icon: UserCheck, color: 'text-purple-600 dark:text-purple-400' },
  { id: 'sister', name: 'Sister', short: 'बहन', icon: Sparkles, color: 'text-amber-600 dark:text-amber-400' },
  { id: 'brother', name: 'Brother', short: 'भाई', icon: Users, color: 'text-teal-600 dark:text-teal-400' },
  { id: 'home_docs', name: 'Home', short: 'घर', icon: Home, color: 'text-emerald-600 dark:text-emerald-400' },
  { id: 'property_docs', name: 'Property', short: 'जमीन', icon: Building, color: 'text-indigo-600 dark:text-indigo-400' },
  { id: 'other_docs', name: 'Other', short: 'अन्य', icon: FolderArchive, color: 'text-slate-600 dark:text-slate-400' },
]

// 1-टैप क्विक प्रीसेट्स (Clean & Short)
const QUICK_PRESETS = [
  { title: 'Aadhar Card', icon: '🪪' },
  { title: 'PAN Card', icon: '💳' },
  { title: 'Driving License', icon: '🚗' },
  { title: 'Voter ID', icon: '🗳️' },
  { title: 'Ayushman Card', icon: '🏥' },
  { title: 'Ration Card', icon: '🌾' },
  { title: 'Birth Certificate', icon: '📜' },
  { title: 'Viklang Certificate', icon: '♿' },
  { title: 'Registry Deed', icon: '📑' },
  { title: 'Electricity Bill', icon: '⚡' },
  { title: 'Bank Passbook', icon: '🏦' },
  { title: 'Insurance Policy', icon: '🛡️' },
]

export default function FamilyDocumentsPage() {
  const [documents, setDocuments] = useState<FamilyDocument[]>([])
  const [activeCategory, setActiveCategory] = useState<string>('father')
  const [searchQuery, setSearchQuery] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  // Full Page Add/Edit Overlay State
  const [showFullPageOverlay, setShowFullPageOverlay] = useState(false)
  const [viewingPhotoDoc, setViewingPhotoDoc] = useState<FamilyDocument | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  // Clean Form State (Single title field - No Hindi title duplicate clutter!)
  const [formData, setFormData] = useState({
    id: '',
    category: 'father',
    title: '',
    docNumber: '',
    notes: '',
    photoBase64: '',
    status: 'pending' as 'verified' | 'pending' | 'expired'
  })

  const fileInputRef = useRef<HTMLInputElement>(null)

  // Body Scroll Lock for Full Page UI
  useEffect(() => {
    if (showFullPageOverlay) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [showFullPageOverlay])

  // ESC key listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (viewingPhotoDoc) setViewingPhotoDoc(null)
        else if (showFullPageOverlay) setShowFullPageOverlay(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [showFullPageOverlay, viewingPhotoDoc])

  // Fetch Documents from MongoDB Atlas
  const fetchDocuments = async () => {
    try {
      setIsLoading(true)
      const res = await fetch('/api/family/documents')
      const data = await res.json()
      if (data.success && Array.isArray(data.documents)) {
        setDocuments(data.documents)
      }
    } catch (e) {
      console.error('Error fetching family documents:', e)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchDocuments()
  }, [])

  // Active Category Details
  const currentCategory = useMemo(() => {
    return CATEGORIES.find(c => c.id === activeCategory) || CATEGORIES[0]
  }, [activeCategory])

  // Filtered Documents
  const filteredDocuments = useMemo(() => {
    return documents.filter(doc => {
      const matchesCategory = activeCategory === 'all' || doc.category === activeCategory
      const matchesSearch = searchQuery === '' || 
        doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (doc.docNumber && doc.docNumber.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (doc.notes && doc.notes.toLowerCase().includes(searchQuery.toLowerCase()))
      return matchesCategory && matchesSearch
    })
  }, [documents, activeCategory, searchQuery])

  // Counts Summary
  const stats = useMemo(() => {
    const total = documents.length
    const withPhotos = documents.filter(d => Boolean(d.photoBase64 || d.photoUrl)).length
    const pending = total - withPhotos
    return { total, withPhotos, pending }
  }, [documents])

  // Handle Photo Select & convert to Base64
  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > 8 * 1024 * 1024) {
      alert('कृपया 8MB से छोटी फोटो अपलोड करें')
      return
    }

    const reader = new FileReader()
    reader.onloadend = () => {
      const base64String = reader.result as string
      setFormData(prev => ({
        ...prev,
        photoBase64: base64String,
        status: 'verified'
      }))
    }
    reader.readAsDataURL(file)
  }

  // Open Full Page Add Screen
  const openAddFullPage = (presetTitle = '') => {
    setFormData({
      id: '',
      category: activeCategory,
      title: presetTitle,
      docNumber: '',
      notes: '',
      photoBase64: '',
      status: 'pending'
    })
    setShowFullPageOverlay(true)
  }

  // Open Edit for existing doc
  const openEditDoc = (doc: FamilyDocument) => {
    setFormData({
      id: doc.id,
      category: doc.category,
      title: doc.title,
      docNumber: doc.docNumber || '',
      notes: doc.notes || '',
      photoBase64: doc.photoBase64 || doc.photoUrl || '',
      status: doc.status
    })
    setShowFullPageOverlay(true)
  }

  // Apply Quick Preset Click
  const applyPreset = (preset: { title: string }) => {
    setFormData(p => ({
      ...p,
      title: preset.title
    }))
  }

  // Save Document to MongoDB Atlas
  const handleSaveDocument = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.title.trim()) {
      alert('दस्तावेज़ का नाम दर्ज करें')
      return
    }

    try {
      setIsSaving(true)
      const matchingCat = CATEGORIES.find(c => c.id === formData.category)

      const payload = {
        id: formData.id || `doc-${Date.now()}`,
        category: formData.category,
        categoryName: matchingCat?.name || formData.category,
        title: formData.title.trim(),
        docNumber: formData.docNumber.trim(),
        notes: formData.notes.trim(),
        photoBase64: formData.photoBase64,
        status: formData.photoBase64 ? 'verified' : (formData.status || 'pending'),
        isCustom: true
      }

      const res = await fetch('/api/family/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      const data = await res.json()
      if (data.success) {
        await fetchDocuments()
        setShowFullPageOverlay(false)
      } else {
        alert(data.error || 'Failed to save')
      }
    } catch (err) {
      console.error('Error saving document:', err)
      alert('त्रुटि हुई')
    } finally {
      setIsSaving(false)
    }
  }

  // Delete Document
  const handleDeleteDoc = async (id: string, title: string) => {
    if (!confirm(`'${title}' हटाएं?`)) return

    try {
      setDocuments(prev => prev.filter(d => d.id !== id))
      await fetch(`/api/family/documents?id=${encodeURIComponent(id)}`, {
        method: 'DELETE'
      })
    } catch (err) {
      console.error('Error deleting document:', err)
    }
  }

  // Copy Document Number
  const copyNumber = (id: string, text: string) => {
    navigator.clipboard.writeText(text)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  // Download Photo
  const downloadPhoto = (doc: FamilyDocument) => {
    const src = doc.photoBase64 || doc.photoUrl
    if (!src) return

    const link = document.createElement('a')
    link.href = src
    link.download = `${doc.category}_${doc.title.replace(/\s+/g, '_')}.png`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <div className="space-y-4 max-w-7xl mx-auto pb-16 font-sans">
      
      {/* 1. TOP EXECUTIVE HEADER BANNER (Clean, Text-Clutter Free) */}
      <div className="bg-white dark:bg-slate-900 rounded-md p-3.5 sm:p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs">
        <div className="flex items-center justify-between gap-3">
          
          <div className="flex items-center gap-2.5">
            <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-md bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-xs shrink-0">
              <ShieldCheck className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
                  दस्तावेज़ लॉकर
                </h1>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 px-1.5 py-0.5 rounded border border-teal-200 dark:border-teal-800">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Atlas
                </span>
              </div>
              <span className="text-[11px] font-bold text-slate-400 block mt-0.5">
                8 श्रेणियां • डिजिटल वॉल्ट
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              onClick={() => openAddFullPage()}
              className="h-9 sm:h-10 rounded-md bg-blue-600 hover:bg-blue-700 text-white font-black px-3.5 text-xs shadow-xs gap-1 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>नया दस्तावेज़</span>
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={fetchDocuments}
              className="h-9 w-9 sm:h-10 sm:w-10 rounded-md border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              title="रीफ्रेश"
            >
              <RefreshCw className={cn("w-3.5 h-3.5", isLoading && "animate-spin")} />
            </Button>
          </div>

        </div>

        {/* Minimal 3-Number KPI Strip (Clean & Text Free) */}
        <div className="grid grid-cols-3 gap-2.5 pt-3 mt-3 border-t border-slate-100 dark:border-slate-800">
          <div className="bg-slate-50 dark:bg-slate-850 px-3 py-2 rounded-md border border-slate-200/80 dark:border-slate-800 text-center">
            <span className="text-[10px] font-bold text-slate-400 block">कुल</span>
            <span className="text-base sm:text-lg font-black text-slate-900 dark:text-white font-mono">{stats.total}</span>
          </div>
          <div className="bg-emerald-50/60 dark:bg-emerald-950/30 px-3 py-2 rounded-md border border-emerald-200/70 dark:border-emerald-900/50 text-center">
            <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 block">सहेजे गए</span>
            <span className="text-base sm:text-lg font-black text-emerald-600 dark:text-emerald-400 font-mono">{stats.withPhotos}</span>
          </div>
          <div className="bg-amber-50/60 dark:bg-amber-950/30 px-3 py-2 rounded-md border border-amber-200/70 dark:border-amber-900/50 text-center">
            <span className="text-[10px] font-bold text-amber-700 dark:text-amber-400 block">बाकी</span>
            <span className="text-base sm:text-lg font-black text-amber-600 dark:text-amber-400 font-mono">{stats.pending}</span>
          </div>
        </div>
      </div>

      {/* 2. CATEGORY TABS (Minimal & Compact Single Names) */}
      <div className="bg-white dark:bg-slate-900 rounded-md p-1.5 border border-slate-200/90 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5 scrollbar-none">
          {CATEGORIES.map(cat => {
            const Icon = cat.icon
            const isActive = activeCategory === cat.id
            const count = documents.filter(d => d.category === cat.id).length

            return (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold whitespace-nowrap transition-all cursor-pointer border",
                  isActive
                    ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 border-slate-900 dark:border-white shadow-2xs"
                    : "bg-white dark:bg-slate-850 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800"
                )}
              >
                <Icon className={cn("w-3.5 h-3.5", isActive ? "" : cat.color)} />
                <span>{cat.short}</span>
                <span className={cn(
                  "text-[10px] px-1 py-0.1 rounded font-mono font-bold",
                  isActive ? "bg-white/20 text-white dark:bg-slate-900/20 dark:text-slate-900" : "bg-slate-100 dark:bg-slate-800 text-slate-500"
                )}>
                  {count}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* 3. SEARCH & ACTIONS BAR (Clean & Uncluttered) */}
      <div className="flex items-center justify-between gap-2.5">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="खोजें..."
            className="pl-9 h-9 rounded-md bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-xs font-medium"
          />
        </div>

        <Button
          onClick={() => openAddFullPage()}
          className="h-9 rounded-md bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-xs font-bold text-blue-700 dark:text-blue-300 hover:bg-blue-100 gap-1 cursor-pointer shrink-0"
        >
          <Plus className="w-3.5 h-3.5 text-blue-600" />
          <span>जोड़ें</span>
        </Button>
      </div>

      {/* 4. DOCUMENTS GRID */}
      {filteredDocuments.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-md border border-slate-200/90 dark:border-slate-800 p-12 text-center shadow-xs">
          <div className="text-4xl mb-2.5">📂</div>
          <p className="text-sm font-black text-slate-800 dark:text-white">कोई दस्तावेज़ उपलब्ध नहीं है (No Data Available)</p>
          <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">इस श्रेणी में अभी तक कोई पहचान पत्र या संपत्ति दस्तावेज़ नहीं जोड़ा गया है।</p>
          <Button
            onClick={() => openAddFullPage()}
            className="mt-4 rounded-md bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs h-9 px-4 cursor-pointer gap-1.5 shadow-xs"
          >
            <Plus className="w-4 h-4" /> + नया दस्तावेज़ जोड़ें
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredDocuments.map((doc) => {
            const hasPhoto = Boolean(doc.photoBase64 || doc.photoUrl)
            const photoSource = doc.photoBase64 || doc.photoUrl

            return (
              <div 
                key={doc.id}
                className="bg-white dark:bg-slate-900 rounded-md border border-slate-200/90 dark:border-slate-800 p-3.5 shadow-xs flex flex-col justify-between hover:border-slate-300 dark:hover:border-slate-700 transition-all group"
              >
                <div>
                  
                  {/* Top Bar: Icon + Title + Status */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="h-8 w-8 rounded-md bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 shrink-0">
                        {hasPhoto ? (
                          <ImageIcon className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                        ) : (
                          <ShieldCheck className="w-4 h-4 text-slate-400" />
                        )}
                      </div>
                      <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white truncate">
                        {doc.title}
                      </h4>
                    </div>

                    <Badge className={cn(
                      "text-[9px] font-bold px-1.5 py-0.2 rounded shrink-0 border-0",
                      hasPhoto
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                    )}>
                      {hasPhoto ? 'सहेजा गया' : 'अपलोड बाकी'}
                    </Badge>
                  </div>

                  {/* Document Number */}
                  <div className="mt-2.5 bg-slate-50 dark:bg-slate-850 px-2.5 py-1.5 rounded border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-xs font-bold font-mono text-slate-800 dark:text-slate-100 truncate">
                      {doc.docNumber || '—'}
                    </span>
                    {doc.docNumber && (
                      <button
                        type="button"
                        onClick={() => copyNumber(doc.id, doc.docNumber!)}
                        className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-0.5 cursor-pointer"
                        title="Copy"
                      >
                        {copiedId === doc.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    )}
                  </div>

                  {/* Photo Preview Thumbnail (if uploaded) */}
                  {hasPhoto ? (
                    <div 
                      onClick={() => setViewingPhotoDoc(doc)}
                      className="mt-2.5 relative h-24 w-full rounded border border-slate-200 dark:border-slate-700 overflow-hidden bg-slate-950/5 dark:bg-slate-950/30 cursor-pointer group/photo"
                    >
                      <img 
                        src={photoSource} 
                        alt={doc.title}
                        className="w-full h-full object-cover transition-transform group-hover/photo:scale-105"
                      />
                      <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover/photo:opacity-100 transition-opacity flex items-center justify-center gap-1.5 text-white text-xs font-bold">
                        <ZoomIn className="w-3.5 h-3.5" /> देखें
                      </div>
                    </div>
                  ) : (
                    <div
                      onClick={() => openEditDoc(doc)}
                      className="mt-2.5 h-16 w-full rounded-md border border-dashed border-blue-200 dark:border-blue-900/60 bg-blue-50/40 dark:bg-blue-950/20 hover:bg-blue-50/80 dark:hover:bg-blue-950/40 cursor-pointer transition-all flex items-center justify-center gap-2 group/upload"
                      title="दस्तावेज फोटो अपलोड करें"
                    >
                      <div className="w-6 h-6 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400 flex items-center justify-center group-hover/upload:scale-110 transition-transform">
                        <ImagePlus className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-[11px] font-bold text-blue-600 dark:text-blue-400">
                        + फोटो अपलोड करें
                      </span>
                    </div>
                  )}

                  {/* Notes / Remarks */}
                  {doc.notes && (
                    <p className="mt-2 text-[10px] font-medium text-slate-400 truncate">
                      {doc.notes}
                    </p>
                  )}

                </div>

                {/* Bottom Actions Bar */}
                <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {hasPhoto ? (
                      <>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setViewingPhotoDoc(doc)}
                          className="h-7 px-2 text-xs font-bold text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/50 cursor-pointer"
                        >
                          <Eye className="w-3 h-3 mr-1" /> देखें
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => downloadPhoto(doc)}
                          className="h-7 w-7 p-0 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Download className="w-3 h-3" />
                        </Button>
                      </>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEditDoc(doc)}
                        className="h-7 px-2.5 text-xs font-bold border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/50 cursor-pointer gap-1 shadow-2xs"
                      >
                        <ImagePlus className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                        <span>+ फोटो</span>
                      </Button>
                    )}
                  </div>

                  <div className="flex items-center gap-0.5">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openEditDoc(doc)}
                      className="h-7 w-7 p-0 text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteDoc(doc.id, doc.title)}
                      className="h-7 w-7 p-0 text-slate-300 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </div>

              </div>
            )
          })}
        </div>
      )}

      {/* 5. FULL-SCREEN DEDICATED WORKSPACE (Text-Free & Clean) */}
      {showFullPageOverlay && (
        <div 
          role="dialog" 
          aria-modal="true" 
          aria-label="दस्तावेज़"
          className="fixed inset-0 z-[100] w-screen h-screen bg-slate-50 dark:bg-slate-950 overflow-y-auto flex flex-col animate-in fade-in-0 duration-150"
        >
          {/* A. शीर्ष नेविगेशन बार (Clean & Compact) */}
          <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/90 dark:border-slate-800 px-4 py-3 flex items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-2.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowFullPageOverlay(false)}
                className="h-8 px-2.5 rounded-md border-slate-300 dark:border-slate-700 text-xs font-bold cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5 mr-1" />
                <span>वापस</span>
              </Button>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-black text-slate-900 dark:text-white">
                  {formData.id ? 'संपादित करें' : 'नया दस्तावेज़'}
                </span>
                <span className="text-[10px] font-bold text-blue-600 bg-blue-50 dark:bg-blue-950/60 px-1.5 py-0.2 rounded">
                  {CATEGORIES.find(c => c.id === formData.category)?.short}
                </span>
              </div>
            </div>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setShowFullPageOverlay(false)}
              className="h-8 w-8 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </Button>
          </header>

          {/* B. मुख्य फ़ॉर्म सामग्री (Clean, Crisp, Text-Free Inputs) */}
          <form id="family-doc-form" onSubmit={handleSaveDocument} className="flex-1">
            <div className="max-w-3xl mx-auto w-full p-4 sm:p-6 space-y-4 pb-32">
              
              {/* 1. सदस्य / श्रेणी चयन (Minimal Horizontal Pills) */}
              <div className="bg-white dark:bg-slate-900 rounded-md p-3.5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-2">
                <Label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                  श्रेणी (Category)
                </Label>
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                  {CATEGORIES.map(cat => {
                    const Icon = cat.icon
                    const isSelected = formData.category === cat.id
                    return (
                      <button
                        type="button"
                        key={cat.id}
                        onClick={() => setFormData(p => ({ ...p, category: cat.id }))}
                        className={cn(
                          "flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-bold whitespace-nowrap transition-all cursor-pointer",
                          isSelected
                            ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                            : "bg-slate-50 dark:bg-slate-850 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
                        )}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{cat.short}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* 2. क्विक 1-टैप चिप्स */}
              <div className="bg-white dark:bg-slate-900 rounded-md p-3.5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-2">
                <Label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                  त्वरित चयन
                </Label>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_PRESETS.map((preset, idx) => (
                    <button
                      type="button"
                      key={idx}
                      onClick={() => applyPreset(preset)}
                      className={cn(
                        "text-xs font-bold px-2.5 py-1 rounded-md border transition-all cursor-pointer flex items-center gap-1",
                        formData.title === preset.title
                          ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                          : "bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700"
                      )}
                    >
                      <span>{preset.icon}</span>
                      <span>{preset.title}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* 3. दस्तावेज़ इनपुट्स (Only Essential Fields - No Duplicate Hindi Field!) */}
              <div className="bg-white dark:bg-slate-900 rounded-md p-3.5 sm:p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-3.5">
                
                {/* Document Name */}
                <div className="space-y-1">
                  <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    दस्तावेज़ का नाम *
                  </Label>
                  <Input
                    required
                    value={formData.title}
                    onChange={(e) => setFormData(p => ({ ...p, title: e.target.value }))}
                    placeholder="Aadhar, PAN, Voter ID..."
                    className="h-10 rounded-md text-xs font-semibold"
                  />
                </div>

                {/* ID Number */}
                <div className="space-y-1">
                  <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    पहचान संख्या (ID No.)
                  </Label>
                  <Input
                    value={formData.docNumber}
                    onChange={(e) => setFormData(p => ({ ...p, docNumber: e.target.value }))}
                    placeholder="XXXX-XXXX-XXXX"
                    className="h-10 rounded-md text-xs font-mono font-bold"
                  />
                </div>

                {/* Notes / Location */}
                <div className="space-y-1">
                  <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    टिप्पणी / लॉकर स्थान
                  </Label>
                  <Input
                    value={formData.notes}
                    onChange={(e) => setFormData(p => ({ ...p, notes: e.target.value }))}
                    placeholder="अलमारी, बैंक लॉकर आदि"
                    className="h-10 rounded-md text-xs font-medium"
                  />
                </div>

              </div>

              {/* 4. फोटो अपलोड कार्ड */}
              <div className="bg-white dark:bg-slate-900 rounded-md p-3.5 sm:p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-2">
                <Label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                  फोटो / स्कैन कॉपी
                </Label>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={handlePhotoSelect}
                  className="hidden"
                />

                {formData.photoBase64 ? (
                  <div className="border border-slate-200 dark:border-slate-700 rounded-md p-3 bg-slate-50 dark:bg-slate-850 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <img 
                        src={formData.photoBase64} 
                        alt="Preview" 
                        className="h-16 w-20 rounded object-cover border border-slate-200 shrink-0" 
                      />
                      <div className="min-w-0">
                        <span className="text-xs font-bold text-emerald-600 block">फोटो सहेजी गई ✓</span>
                        <span className="text-[10px] text-slate-400 block truncate">बदलने के लिए टैप करें</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => fileInputRef.current?.click()}
                        className="h-8 text-xs font-bold cursor-pointer"
                      >
                        बदलें
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setFormData(p => ({ ...p, photoBase64: '' }))}
                        className="h-8 w-8 p-0 text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-blue-200 dark:border-blue-800/80 hover:border-blue-500 rounded-md p-6 text-center cursor-pointer transition-colors bg-blue-50/30 dark:bg-blue-950/20"
                  >
                    <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto mb-2 shadow-2xs">
                      <ImagePlus className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-bold text-blue-600 block">
                      + फोटो चुनें या कैमरे से खींचें
                    </span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">
                      JPG, PNG, PDF (8MB)
                    </span>
                  </div>
                )}
              </div>

            </div>

            {/* C. फ़िक्स बॉटम स्टिकी बार */}
            <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200/90 dark:border-slate-800 px-4 py-3 flex items-center justify-between gap-3 shadow-xl">
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300 font-mono truncate">
                {formData.title || 'नया दस्तावेज़'}
              </span>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowFullPageOverlay(false)}
                  className="h-9 rounded-md text-xs font-bold px-4 border-slate-300 cursor-pointer"
                >
                  रद्द करें
                </Button>
                <Button
                  type="submit"
                  disabled={isSaving}
                  className="h-9 rounded-md bg-blue-600 hover:bg-blue-700 text-white font-black px-5 text-xs shadow-sm cursor-pointer gap-1.5 disabled:opacity-60"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{isSaving ? 'सहेजा जा रहा है...' : 'सुरक्षित करें'}</span>
                </Button>
              </div>
            </div>

          </form>
        </div>
      )}

      {/* 6. FULL SCREEN PHOTO VIEWER MODAL */}
      {viewingPhotoDoc && (
        <Dialog open={Boolean(viewingPhotoDoc)} onOpenChange={() => setViewingPhotoDoc(null)}>
          <DialogContent className="rounded-md bg-slate-950 text-white border border-slate-800 p-4 max-w-2xl w-full max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h3 className="text-xs font-black text-white">
                {viewingPhotoDoc.title} ({viewingPhotoDoc.docNumber || 'फोटो'})
              </h3>
              <Button
                variant="outline"
                size="sm"
                onClick={() => downloadPhoto(viewingPhotoDoc)}
                className="h-7 text-xs font-bold bg-slate-800 border-slate-700 text-white cursor-pointer"
              >
                <Download className="w-3 h-3 mr-1" /> डाउनलोड
              </Button>
            </div>

            <div className="flex-1 overflow-auto flex items-center justify-center p-2 min-h-[250px]">
              <img
                src={viewingPhotoDoc.photoBase64 || viewingPhotoDoc.photoUrl}
                alt={viewingPhotoDoc.title}
                className="max-h-[65vh] w-auto max-w-full rounded object-contain"
              />
            </div>
          </DialogContent>
        </Dialog>
      )}

    </div>
  )
}
