'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { 
  FileText, ShieldCheck, Plus, Eye, Download, Upload, 
  User, CheckCircle2, AlertCircle, Calendar, RefreshCw,
  Search, ExternalLink, X, FileCheck, Shield, ChevronRight,
  Heart, UserCheck, Sparkles, Users, Home, Building, FolderArchive,
  Image as ImageIcon, Trash2, Edit3, Copy, Check, ZoomIn, Camera, Lock,
  ArrowLeft, CheckCircle, RotateCcw
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { cn } from '@/lib/utils'

export interface FamilyDocument {
  id: string
  category: string // 'father' | 'mother' | 'myself' | 'sister' | 'brother' | 'home_docs' | 'property_docs' | 'other_docs'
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
  { id: 'father', name: 'Father', labelHindi: 'पिताजी', icon: User, color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-50 dark:bg-blue-950/50' },
  { id: 'mother', name: 'Mother', labelHindi: 'माताजी', icon: Heart, color: 'text-rose-600 dark:text-rose-400', bg: 'bg-rose-50 dark:bg-rose-950/50' },
  { id: 'myself', name: 'Myself', labelHindi: 'स्वयं', icon: UserCheck, color: 'text-purple-600 dark:text-purple-400', bg: 'bg-purple-50 dark:bg-purple-950/50' },
  { id: 'sister', name: 'Sister', labelHindi: 'बहन', icon: Sparkles, color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-amber-950/50' },
  { id: 'brother', name: 'Brother', labelHindi: 'भाई', icon: Users, color: 'text-teal-600 dark:text-teal-400', bg: 'bg-teal-50 dark:bg-teal-950/50' },
  { id: 'home_docs', name: 'Home documents', labelHindi: 'घर के कागजात', icon: Home, color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-950/50' },
  { id: 'property_docs', name: 'Property documents', labelHindi: 'प्रॉपर्टी व रजिस्ट्री', icon: Building, color: 'text-indigo-600 dark:text-indigo-400', bg: 'bg-indigo-50 dark:bg-indigo-950/50' },
  { id: 'other_docs', name: 'Other important documents', labelHindi: 'अन्य दस्तावेज', icon: FolderArchive, color: 'text-slate-600 dark:text-slate-400', bg: 'bg-slate-100 dark:bg-slate-800' },
]

// 1-टैप क्विक प्रीसेट्स
const QUICK_PRESETS = [
  { title: 'Aadhar Card', titleHindi: 'आधार कार्ड', icon: '🪪' },
  { title: 'Pan Card', titleHindi: 'पैन कार्ड', icon: '💳' },
  { title: 'Driving License', titleHindi: 'ड्राइविंग लाइसेंस', icon: '🚗' },
  { title: 'Voter ID Card', titleHindi: 'वोटर आईडी कार्ड', icon: '🗳️' },
  { title: 'Ayushman Card', titleHindi: 'आयुष्मान भारत कार्ड', icon: '🏥' },
  { title: 'Ration Card', titleHindi: 'राशन कार्ड', icon: '🌾' },
  { title: 'Birth Certificate', titleHindi: 'जन्म प्रमाण पत्र', icon: '📜' },
  { title: 'Viklang Certificate', titleHindi: 'दिव्यांग प्रमाण पत्र', icon: '♿' },
  { title: 'Registry & Sale Deed', titleHindi: 'रजिस्ट्री व विक्रय पत्र', icon: '📑' },
  { title: 'Electricity Connection Bill', titleHindi: 'बिजली कनेक्शन रसीद', icon: '⚡' },
  { title: 'Bank Passbook / Cheque', titleHindi: 'बैंक पासबुक / चेकबुक', icon: '🏦' },
  { title: 'Insurance Policy', titleHindi: 'बीमा पॉलिसी बॉन्ड', icon: '🛡️' },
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

  // Form State for Add / Edit Document
  const [formData, setFormData] = useState({
    id: '',
    category: 'father',
    title: '',
    titleHindi: '',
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
        (doc.titleHindi && doc.titleHindi.toLowerCase().includes(searchQuery.toLowerCase())) ||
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

  // Handle Photo File Select & convert to Base64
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

  // Open Full Page Add Screen for current category
  const openAddFullPage = (presetTitle = '', presetHindi = '') => {
    setFormData({
      id: '',
      category: activeCategory,
      title: presetTitle,
      titleHindi: presetHindi,
      docNumber: '',
      notes: '',
      photoBase64: '',
      status: 'pending'
    })
    setShowFullPageOverlay(true)
  }

  // Open Edit / Upload for existing doc
  const openEditDoc = (doc: FamilyDocument) => {
    setFormData({
      id: doc.id,
      category: doc.category,
      title: doc.title,
      titleHindi: doc.titleHindi || '',
      docNumber: doc.docNumber || '',
      notes: doc.notes || '',
      photoBase64: doc.photoBase64 || doc.photoUrl || '',
      status: doc.status
    })
    setShowFullPageOverlay(true)
  }

  // Apply Quick Preset Click
  const applyPreset = (preset: { title: string, titleHindi: string }) => {
    setFormData(p => ({
      ...p,
      title: preset.title,
      titleHindi: preset.titleHindi
    }))
  }

  // Save Document to MongoDB Atlas
  const handleSaveDocument = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.title.trim()) {
      alert('दस्तावेज़ का नाम अनिवार्य है')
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
        titleHindi: formData.titleHindi?.trim() || '',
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
        alert(data.error || 'Failed to save document')
      }
    } catch (err) {
      console.error('Error saving document:', err)
      alert('दस्तावेज़ सेव करने में त्रुटि हुई')
    } finally {
      setIsSaving(false)
    }
  }

  // Delete Document
  const handleDeleteDoc = async (id: string, title: string) => {
    if (!confirm(`क्या आप '${title}' को हटाना चाहते हैं?`)) return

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
    <div className="space-y-6 max-w-7xl mx-auto pb-16 font-sans">
      
      {/* 1. EXECUTIVE HEADER BANNER */}
      <div className="bg-white dark:bg-slate-900 rounded-md p-4 sm:p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-md bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-xs shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                  पारिवारिक दस्तावेज़ प्रबंधन (Doc Vault)
                </h1>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 px-2 py-0.5 rounded border border-teal-200 dark:border-teal-800">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  MongoDB Atlas लाइव
                </span>
              </div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
                Family Vault: परिवार के सभी सदस्यों, घर, जमीन व महत्वपूर्ण दस्तावेजों का डिजिटल लॉकर
              </p>
            </div>
          </div>

          {/* Quick Action: Add New Document */}
          <div className="flex items-center gap-2 shrink-0">
            <Button
              onClick={() => openAddFullPage()}
              className="h-10 rounded-md bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black px-4 text-xs shadow-xs gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> नया दस्तावेज़ जोड़ें
            </Button>
            <Button
              variant="outline"
              onClick={fetchDocuments}
              className="h-10 rounded-md text-xs font-bold gap-1.5 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <RefreshCw className={cn("w-3.5 h-3.5", isLoading && "animate-spin")} /> रीफ्रेश
            </Button>
          </div>

        </div>

        {/* Quick KPI Strip */}
        <div className="grid grid-cols-3 gap-3 pt-4 mt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="bg-slate-50 dark:bg-slate-850 p-2.5 rounded-md border border-slate-200/80 dark:border-slate-800">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">कुल दस्तावेज़</span>
            <span className="text-lg font-black text-slate-900 dark:text-white font-mono">{stats.total}</span>
          </div>
          <div className="bg-emerald-50/60 dark:bg-emerald-950/30 p-2.5 rounded-md border border-emerald-200/70 dark:border-emerald-900/50">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 block">फोटो सहेजी गई</span>
            <span className="text-lg font-black text-emerald-600 dark:text-emerald-400 font-mono">{stats.withPhotos}</span>
          </div>
          <div className="bg-amber-50/60 dark:bg-amber-950/30 p-2.5 rounded-md border border-amber-200/70 dark:border-amber-900/50">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 block">अपलोड बाकी</span>
            <span className="text-lg font-black text-amber-600 dark:text-amber-400 font-mono">{stats.pending}</span>
          </div>
        </div>
      </div>

      {/* 2. CATEGORY TABS (Father, Mother, Myself, Sister, Brother, Home, Property, Other) */}
      <div className="bg-white dark:bg-slate-900 rounded-md p-2 border border-slate-200/90 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
          {CATEGORIES.map(cat => {
            const Icon = cat.icon
            const isActive = activeCategory === cat.id
            const count = documents.filter(d => d.category === cat.id).length

            return (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={cn(
                  "flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer border",
                  isActive
                    ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 border-slate-900 dark:border-white shadow-xs"
                    : "bg-white dark:bg-slate-850 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800"
                )}
              >
                <Icon className={cn("w-4 h-4", isActive ? "" : cat.color)} />
                <span>{cat.name} ({cat.labelHindi})</span>
                <span className={cn(
                  "text-[10px] px-1.5 py-0.2 rounded-full font-black",
                  isActive ? "bg-white/20 text-white dark:bg-slate-900/20 dark:text-slate-900" : "bg-slate-100 dark:bg-slate-800 text-slate-500"
                )}>
                  {count}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* 3. SEARCH & ACTIONS BAR */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`${currentCategory.name} के दस्तावेज़ खोजें...`}
            className="pl-10 h-10 rounded-md bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-xs font-semibold"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <Button
            onClick={() => openAddFullPage()}
            variant="outline"
            className="h-10 rounded-md border-dashed border-2 border-blue-400 dark:border-blue-700 text-xs font-black text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/50 gap-1.5 cursor-pointer w-full sm:w-auto"
          >
            <Plus className="w-4 h-4 text-blue-600" />
            + {currentCategory.name} में नया दस्तावेज़ / फोटो जोड़ें
          </Button>
        </div>
      </div>

      {/* 4. DOCUMENTS GRID */}
      {filteredDocuments.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-md border border-slate-200/90 dark:border-slate-800 p-12 text-center shadow-xs">
          <div className="h-12 w-12 rounded-md bg-blue-50 dark:bg-blue-950/50 text-blue-600 flex items-center justify-center mx-auto mb-3">
            <FileText className="w-6 h-6" />
          </div>
          <h3 className="text-base font-black text-slate-900 dark:text-white">
            {currentCategory.name} ({currentCategory.labelHindi}) का कोई दस्तावेज़ नहीं मिला
          </h3>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 max-w-md mx-auto mt-1 mb-4">
            नया दस्तावेज़ फ़ील्ड जोड़ें और उसकी फोटो या नंबर यहाँ सुरक्षित सहेजें।
          </p>
          <Button
            onClick={() => openAddFullPage()}
            className="rounded-md bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs"
          >
            <Plus className="w-4 h-4 mr-1" /> पहला दस्तावेज़ जोड़ें
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredDocuments.map((doc) => {
            const hasPhoto = Boolean(doc.photoBase64 || doc.photoUrl)
            const photoSource = doc.photoBase64 || doc.photoUrl

            return (
              <div 
                key={doc.id}
                className="bg-white dark:bg-slate-900 rounded-md border border-slate-200/90 dark:border-slate-800 p-4 shadow-xs flex flex-col justify-between hover:border-slate-300 dark:hover:border-slate-700 transition-all group"
              >
                <div>
                  
                  {/* Top Bar: Icon + Title + Status */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="h-10 w-10 rounded-md bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 shrink-0">
                        {hasPhoto ? (
                          <ImageIcon className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                        ) : (
                          <FileText className="w-5 h-5 text-slate-400" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-sm font-black text-slate-900 dark:text-white truncate">
                          {doc.title}
                        </h4>
                        {doc.titleHindi && (
                          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block truncate">
                            {doc.titleHindi}
                          </span>
                        )}
                      </div>
                    </div>

                    <Badge className={cn(
                      "text-[9px] font-extrabold px-1.5 py-0.2 rounded shrink-0 border-0",
                      hasPhoto
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                    )}>
                      {hasPhoto ? 'सहेजा गया' : 'अपलोड बाकी'}
                    </Badge>
                  </div>

                  {/* Document Number */}
                  <div className="mt-3.5 bg-slate-50 dark:bg-slate-850 p-2.5 rounded border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
                    <div className="min-w-0 pr-2">
                      <span className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400 block">
                        पहचान संख्या (DOC NO.)
                      </span>
                      <span className="text-xs font-black font-mono text-slate-800 dark:text-slate-100 truncate block">
                        {doc.docNumber || '— नंबर दर्ज नहीं —'}
                      </span>
                    </div>
                    {doc.docNumber && (
                      <button
                        type="button"
                        onClick={() => copyNumber(doc.id, doc.docNumber!)}
                        className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-1 cursor-pointer transition-colors"
                        title="Copy Number"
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
                  {hasPhoto && (
                    <div 
                      onClick={() => setViewingPhotoDoc(doc)}
                      className="mt-3 relative h-28 w-full rounded border border-slate-200 dark:border-slate-700 overflow-hidden bg-slate-950/5 dark:bg-slate-950/30 cursor-pointer group/photo"
                    >
                      <img 
                        src={photoSource} 
                        alt={doc.title}
                        className="w-full h-full object-cover transition-transform group-hover/photo:scale-105"
                      />
                      <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover/photo:opacity-100 transition-opacity flex items-center justify-center gap-2 text-white text-xs font-bold">
                        <ZoomIn className="w-4 h-4" /> फोटो देखें
                      </div>
                    </div>
                  )}

                  {/* Notes / Remarks */}
                  {doc.notes && (
                    <p className="mt-2.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 line-clamp-2">
                      💡 {doc.notes}
                    </p>
                  )}

                </div>

                {/* Bottom Actions Bar */}
                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {hasPhoto ? (
                      <>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setViewingPhotoDoc(doc)}
                          className="h-8 px-2 text-xs font-bold text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/50 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 mr-1" /> देखें
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => downloadPhoto(doc)}
                          className="h-8 px-2 text-xs font-bold text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </Button>
                      </>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEditDoc(doc)}
                        className="h-8 px-2 text-xs font-bold border-blue-200 text-blue-700 hover:bg-blue-50 dark:border-blue-800 dark:text-blue-300 cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5 mr-1" /> फोटो अपलोड
                      </Button>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openEditDoc(doc)}
                      className="h-8 w-8 p-0 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                      title="Edit details"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteDoc(doc.id, doc.title)}
                      className="h-8 w-8 p-0 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>

              </div>
            )
          })}
        </div>
      )}

      {/* 5. FULL-SCREEN DEDICATED DOCUMENT WORKSPACE (DESKTOP & MOBILE FULL VIEW) */}
      {showFullPageOverlay && (
        <div 
          role="dialog" 
          aria-modal="true" 
          aria-label="दस्तावेज़ प्रबंधन"
          className="fixed inset-0 z-[100] w-screen h-screen bg-slate-50 dark:bg-slate-950 overflow-y-auto flex flex-col animate-in fade-in-0 duration-150"
        >
          {/* A. शीर्ष नेविगेशन बार (Sticky Top Navbar) */}
          <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/90 dark:border-slate-800 px-4 sm:px-6 py-3 flex items-center justify-between gap-4 shadow-xs">
            <div className="flex items-center gap-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowFullPageOverlay(false)}
                className="h-9 px-3 rounded-md border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-extrabold text-xs text-slate-700 dark:text-slate-200 cursor-pointer flex items-center gap-1.5 shadow-2xs"
              >
                <ArrowLeft className="w-4 h-4 text-blue-600" />
                <span className="hidden sm:inline">वापस</span>
              </Button>
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-md bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-sm shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h1 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                    <span>{formData.id ? 'दस्तावेज़ संपादित करें' : 'नया दस्तावेज़ व फोटो जोड़ें'}</span>
                    <span className="text-xs font-bold text-blue-600 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-800">
                      {CATEGORIES.find(c => c.id === formData.category)?.name}
                    </span>
                  </h1>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setShowFullPageOverlay(false)}
                className="h-8 w-8 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                title="बंद करें (ESC)"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </header>

          {/* B. मुख्य फ़ॉर्म सामग्री (Full Screen Content) */}
          <form id="family-doc-form" onSubmit={handleSaveDocument} className="flex-1">
            <div className="max-w-5xl mx-auto w-full p-4 sm:p-6 lg:p-8 space-y-6 pb-36">
              
              {/* 1. सदस्य / श्रेणी चयन (Member Selector Grid) */}
              <div className="bg-white dark:bg-slate-900 rounded-md p-4 sm:p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-3">
                <Label className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
                  <span>1.</span>
                  <span>दस्तावेज़ किस सदस्य / श्रेणी के लिए है? (Select Member / Category)</span>
                </Label>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {CATEGORIES.map(cat => {
                    const Icon = cat.icon
                    const isSelected = formData.category === cat.id
                    return (
                      <button
                        type="button"
                        key={cat.id}
                        onClick={() => setFormData(p => ({ ...p, category: cat.id }))}
                        className={cn(
                          "flex items-center gap-2.5 p-3 rounded-md border text-left transition-all cursor-pointer",
                          isSelected
                            ? "bg-blue-50/80 border-blue-600 dark:bg-blue-950/60 dark:border-blue-500 shadow-xs ring-1 ring-blue-500"
                            : "bg-white dark:bg-slate-850 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800"
                        )}
                      >
                        <div className={cn(
                          "w-8 h-8 rounded-md flex items-center justify-center shrink-0",
                          isSelected ? "bg-blue-600 text-white" : "bg-slate-100 dark:bg-slate-800 " + cat.color
                        )}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <span className="text-xs font-black text-slate-900 dark:text-white block truncate">
                            {cat.name}
                          </span>
                          <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block truncate">
                            {cat.labelHindi}
                          </span>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* 2. क्विक प्रीसेट चिप्स (1-Tap Quick Presets) */}
              <div className="bg-white dark:bg-slate-900 rounded-md p-4 sm:p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
                    <span>2.</span>
                    <span>त्वरित चयन (Quick Document Presets - 1 Tap to Fill)</span>
                  </Label>
                  <span className="text-[10px] text-slate-400 font-semibold">क्लिक करके तुरंत नाम भरें</span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {QUICK_PRESETS.map((preset, idx) => (
                    <button
                      type="button"
                      key={idx}
                      onClick={() => applyPreset(preset)}
                      className={cn(
                        "text-xs font-bold px-3 py-1.5 rounded-md border transition-all cursor-pointer flex items-center gap-1.5",
                        formData.title === preset.title
                          ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                          : "bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700"
                      )}
                    >
                      <span>{preset.icon}</span>
                      <span>{preset.title}</span>
                      <span className="text-[10px] opacity-75">({preset.titleHindi})</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* 3. दस्तावेज़ जानकारी ग्रिड (Document Info & Identification) */}
              <div className="bg-white dark:bg-slate-900 rounded-md p-4 sm:p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-4">
                <Label className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
                  <span>3.</span>
                  <span>दस्तावेज़ का नाम व पहचान संख्या (Document Info)</span>
                </Label>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Document Title */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      दस्तावेज़ का नाम (Document Name) *
                    </Label>
                    <Input
                      required
                      value={formData.title}
                      onChange={(e) => setFormData(p => ({ ...p, title: e.target.value }))}
                      placeholder="उदा. Aadhar Card, PAN, Voter ID..."
                      className="h-11 rounded-md text-sm font-semibold"
                    />
                  </div>

                  {/* Hindi Title (Optional) */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      हिंदी शीर्षक (Hindi Name / Title)
                    </Label>
                    <Input
                      value={formData.titleHindi}
                      onChange={(e) => setFormData(p => ({ ...p, titleHindi: e.target.value }))}
                      placeholder="उदा. आधार कार्ड, पैन कार्ड..."
                      className="h-11 rounded-md text-sm font-semibold"
                    />
                  </div>

                  {/* Document Number */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      पहचान संख्या (Document / Certificate Number)
                    </Label>
                    <Input
                      value={formData.docNumber}
                      onChange={(e) => setFormData(p => ({ ...p, docNumber: e.target.value }))}
                      placeholder="उदा. 4589 1234 9901, ABCDE1234F..."
                      className="h-11 rounded-md text-sm font-mono font-bold"
                    />
                  </div>

                  {/* Notes / Locker Details */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      लॉकर स्थान / विशेष टिप्पणी (Locker Location & Notes)
                    </Label>
                    <Input
                      value={formData.notes}
                      onChange={(e) => setFormData(p => ({ ...p, notes: e.target.value }))}
                      placeholder="उदा. बेडरूम अलमारी लॉकर 1, रिन्यूअल 2028 आदि"
                      className="h-11 rounded-md text-sm font-semibold"
                    />
                  </div>
                </div>
              </div>

              {/* 4. बड़ा फोटो / स्कैनर अपलोड ज़ोन (Spacious Photo Upload Zone) */}
              <div className="bg-white dark:bg-slate-900 rounded-md p-4 sm:p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-4">
                <Label className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <span>4.</span>
                    <span>दस्तावेज़ की फोटो / स्कैन कॉपी (Photo Upload)</span>
                  </span>
                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">
                    ✓ MongoDB Atlas क्लाउड में सुरक्षित
                  </span>
                </Label>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={handlePhotoSelect}
                  className="hidden"
                />

                {formData.photoBase64 ? (
                  <div className="border border-slate-200 dark:border-slate-700 rounded-md p-4 bg-slate-50 dark:bg-slate-850 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-4 w-full sm:w-auto">
                      <img 
                        src={formData.photoBase64} 
                        alt="Document Preview" 
                        className="h-24 w-28 rounded-md object-cover border border-slate-200 dark:border-slate-700 shadow-xs" 
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <Badge className="bg-emerald-600 text-white text-xs font-black border-0">
                            फोटो संलग्न है ✓
                          </Badge>
                        </div>
                        <p className="text-xs font-bold text-slate-700 dark:text-slate-200 mt-1">
                          {formData.title || 'दस्तावेज़ फोटो'}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          क्लिक करके बदलें या हटाएं
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => fileInputRef.current?.click()}
                        className="h-9 rounded-md text-xs font-bold cursor-pointer gap-1.5"
                      >
                        <Upload className="w-3.5 h-3.5" /> फोटो बदलें
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setFormData(p => ({ ...p, photoBase64: '' }))}
                        className="h-9 rounded-md text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> हटाएं
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-blue-500 dark:hover:border-blue-500 rounded-md p-8 sm:p-10 text-center cursor-pointer transition-all bg-slate-50/70 dark:bg-slate-850/50 hover:bg-blue-50/20 group"
                  >
                    <div className="w-14 h-14 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform shadow-xs">
                      <Camera className="w-7 h-7" />
                    </div>
                    <h3 className="text-sm font-black text-slate-900 dark:text-white">
                      दस्तावेज़ की फोटो चुनें या कैमरे से खींचें
                    </h3>
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                      मोबाइल या कंप्यूटर से ओरिजिनल दस्तावेज़, कार्ड या रसीद की फोटो अपलोड करें (JPG, PNG, PDF 8MB तक)
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      className="mt-4 rounded-md text-xs font-bold border-blue-300 dark:border-blue-800 text-blue-700 dark:text-blue-300 bg-white dark:bg-slate-800"
                    >
                      <Upload className="w-3.5 h-3.5 mr-1" /> फाइल ब्राउज़ करें
                    </Button>
                  </div>
                )}
              </div>

            </div>

            {/* C. फ़िक्स बॉटम स्टिकी बार (Fixed Bottom Sticky Bar) */}
            <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200/90 dark:border-slate-800 px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xl">
              
              {/* Live Info Ticker */}
              <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300">
                <span className="bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 px-3 py-1 rounded border border-blue-200 dark:border-blue-800 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
                  <span>{CATEGORIES.find(c => c.id === formData.category)?.name}</span>
                </span>
                <span className="font-mono text-slate-500">
                  {formData.title || 'नया दस्तावेज़'}
                </span>
                {formData.photoBase64 && (
                  <span className="bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded text-[11px] font-bold">
                    फोटो संलग्न ✓
                  </span>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowFullPageOverlay(false)}
                  className="h-10 rounded-md text-xs font-bold px-5 border-slate-300 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 cursor-pointer flex-1 sm:flex-none"
                >
                  रद्द करें
                </Button>
                <Button
                  type="submit"
                  disabled={isSaving}
                  className="h-10 rounded-md bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black px-7 text-xs shadow-sm cursor-pointer flex-1 sm:flex-none flex items-center justify-center gap-1.5 disabled:opacity-60"
                >
                  <Check className="w-4 h-4" />
                  <span>{isSaving ? 'सुरक्षित हो रहा है...' : 'दस्तावेज़ सुरक्षित करें 🚀'}</span>
                </Button>
              </div>

            </div>

          </form>
        </div>
      )}

      {/* 6. FULL SCREEN PHOTO VIEWER MODAL */}
      {viewingPhotoDoc && (
        <Dialog open={Boolean(viewingPhotoDoc)} onOpenChange={() => setViewingPhotoDoc(null)}>
          <DialogContent className="rounded-md bg-slate-950 text-white border border-slate-800 p-4 max-w-3xl w-full max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-sm font-black text-white">
                  {viewingPhotoDoc.title}
                </h3>
                <span className="text-[11px] font-mono text-slate-400">
                  {viewingPhotoDoc.docNumber || viewingPhotoDoc.categoryName}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => downloadPhoto(viewingPhotoDoc)}
                  className="h-8 text-xs font-bold bg-slate-800 border-slate-700 text-white hover:bg-slate-700 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 mr-1" /> डाउनलोड
                </Button>
              </div>
            </div>

            <div className="flex-1 overflow-auto flex items-center justify-center p-2 min-h-[300px]">
              <img
                src={viewingPhotoDoc.photoBase64 || viewingPhotoDoc.photoUrl}
                alt={viewingPhotoDoc.title}
                className="max-h-[70vh] w-auto max-w-full rounded object-contain"
              />
            </div>
          </DialogContent>
        </Dialog>
      )}

    </div>
  )
}
