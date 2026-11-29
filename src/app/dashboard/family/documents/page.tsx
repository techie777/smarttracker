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
  Image as ImageIcon, Trash2, Edit3, Copy, Check, ZoomIn, Camera, Lock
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

export default function FamilyDocumentsPage() {
  const [documents, setDocuments] = useState<FamilyDocument[]>([])
  const [activeCategory, setActiveCategory] = useState<string>('father')
  const [searchQuery, setSearchQuery] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  // Modals state
  const [showAddModal, setShowAddModal] = useState(false)
  const [viewingPhotoDoc, setViewingPhotoDoc] = useState<FamilyDocument | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  // Form State for Add / Edit Document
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

  // Open Add Modal for current category
  const openAddModal = (presetTitle = '') => {
    setFormData({
      id: '',
      category: activeCategory,
      title: presetTitle,
      docNumber: '',
      notes: '',
      photoBase64: '',
      status: 'pending'
    })
    setShowAddModal(true)
  }

  // Open Edit / Upload for existing doc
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
    setShowAddModal(true)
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
        setShowAddModal(false)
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
                  पारिवारिक दस्तावेज़ प्रबंधन
                </h1>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 px-2 py-0.5 rounded border border-teal-200 dark:border-teal-800">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  MongoDB Atlas सुरक्षित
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
              onClick={() => openAddModal()}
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
            onClick={() => openAddModal()}
            variant="outline"
            className="h-10 rounded-md border-dashed border-2 border-slate-300 dark:border-slate-700 text-xs font-black text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 gap-1.5 cursor-pointer w-full sm:w-auto"
          >
            <Plus className="w-4 h-4 text-blue-600" />
            + {currentCategory.name} में नया फ़ील्ड जोड़ें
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
            onClick={() => openAddModal()}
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

      {/* 5. ADD / EDIT DOCUMENT MODAL */}
      <Dialog open={showAddModal} onOpenChange={setShowAddModal}>
        <DialogContent className="rounded-md bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-5 sm:p-6 max-w-lg w-full">
          <DialogHeader>
            <DialogTitle className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-blue-600" />
              <span>{formData.id ? 'दस्तावेज़ अपडेट करें' : `नया दस्तावेज़ फ़ील्ड जोड़ें (${currentCategory.name})`}</span>
            </DialogTitle>
            <DialogDescription className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              दस्तावेज़ का नाम, पहचान संख्या व उसकी फोटो सहेजें।
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveDocument} className="space-y-4 mt-3">
            
            {/* Category Selector */}
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">सदस्य / श्रेणी (Category)</Label>
              <select
                value={formData.category}
                onChange={(e) => setFormData(p => ({ ...p, category: e.target.value }))}
                className="w-full h-10 px-3 rounded-md bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100"
              >
                {CATEGORIES.map(c => (
                  <option key={c.id} value={c.id}>{c.name} ({c.labelHindi})</option>
                ))}
              </select>
            </div>

            {/* Document Title / Name */}
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">दस्तावेज़ का नाम (Document Name) *</Label>
              <Input
                required
                value={formData.title}
                onChange={(e) => setFormData(p => ({ ...p, title: e.target.value }))}
                placeholder="उदा. Aadhar Card, Voter ID, Registry..."
                className="h-10 rounded-md text-xs font-semibold"
              />
            </div>

            {/* Document Number */}
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">पहचान संख्या (Document Number / ID)</Label>
              <Input
                value={formData.docNumber}
                onChange={(e) => setFormData(p => ({ ...p, docNumber: e.target.value }))}
                placeholder="उदा. 4589 1234 9901"
                className="h-10 rounded-md text-xs font-mono font-semibold"
              />
            </div>

            {/* Photo / Document Upload */}
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">दस्तावेज़ की फोटो / इमेज (Photo Upload)</Label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,application/pdf"
                onChange={handlePhotoSelect}
                className="hidden"
              />

              {formData.photoBase64 ? (
                <div className="relative rounded border border-slate-200 dark:border-slate-700 p-2 flex items-center justify-between bg-slate-50 dark:bg-slate-850">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img 
                      src={formData.photoBase64} 
                      alt="Preview" 
                      className="h-12 w-12 rounded object-cover border border-slate-200 shrink-0" 
                    />
                    <div className="min-w-0">
                      <span className="text-xs font-black text-emerald-600 block">फोटो संलग्न है ✓</span>
                      <span className="text-[10px] text-slate-400 block truncate">बदलने के लिए फिर से क्लिक करें</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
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
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ) : (
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-blue-500 rounded-md p-4 text-center cursor-pointer transition-colors bg-slate-50/50 dark:bg-slate-850/50"
                >
                  <Camera className="w-6 h-6 text-slate-400 mx-auto mb-1.5" />
                  <span className="text-xs font-bold text-blue-600 dark:text-blue-400 block">
                    फोटो चुनें या कैमरे से खींचे
                  </span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">
                    JPG, PNG या PDF (अधिकतम 8MB)
                  </span>
                </div>
              )}
            </div>

            {/* Notes */}
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">अतिरिक्त जानकारी / नोट्स (Optional)</Label>
              <Input
                value={formData.notes}
                onChange={(e) => setFormData(p => ({ ...p, notes: e.target.value }))}
                placeholder="उदा. ओरिजिनल अलमारी में रखा है, रिन्यूअल तारीख आदि"
                className="h-10 rounded-md text-xs font-semibold"
              />
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowAddModal(false)}
                className="h-10 rounded-md text-xs font-bold cursor-pointer"
              >
                रद्द करें
              </Button>
              <Button
                type="submit"
                disabled={isSaving}
                className="h-10 rounded-md bg-blue-600 hover:bg-blue-700 text-white font-black text-xs px-5 shadow-xs cursor-pointer gap-1.5"
              >
                {isSaving ? 'सुरक्षित हो रहा है...' : 'दस्तावेज़ सुरक्षित करें 🚀'}
              </Button>
            </div>

          </form>
        </DialogContent>
      </Dialog>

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
