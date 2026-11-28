'use client'

import { useState, useEffect, useMemo } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { 
  FileText, ShieldCheck, Plus, Eye, Download, Upload, 
  Car, User, CheckCircle2, AlertCircle, Calendar, RefreshCw,
  Search, ExternalLink, X, FileCheck, Shield, ChevronRight,
  LayoutGrid, List, Receipt, FileSpreadsheet, CreditCard,
  FileCode, Check, Printer
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'

export type FleetDocType = 
  | 'fitness' 
  | 'permit' 
  | 'rc' 
  | 'insurance' 
  | 'puc' 
  | 'vehicle_invoice' 
  | 'quotation' 
  | 'invoice_lists'

export type DriverDocType = 
  | 'aadhar' 
  | 'pan' 
  | 'dl' 
  | 'voter_id' 
  | 'joining_form' 
  | 'police_verification'

export interface SmartDoc {
  id: string
  category: 'fleet' | 'driver'
  vehiclePlate: string // 'MP09DS6685' | 'MP09BH7647' | 'DRIVER_VINAY' | 'DRIVER_AARYAN'
  vehicleName: string
  driverName?: string
  docType: FleetDocType | DriverDocType
  orderIndex: number
  title: string
  docNumber: string
  authority: string
  validTill: string
  status: 'valid' | 'expiring' | 'expired'
  frontUrl: string
  backUrl?: string
  lastUpdated: string
}

// Full Initialized Dataset matching User's exact 8 Fleet + 6 Driver specifications
const INITIAL_DOCUMENTS: SmartDoc[] = [
  // ================= Swift Dzire (MP09DS6685) - 8 FLEET DOCUMENTS =================
  {
    id: 'swift-1-fitness',
    category: 'fleet',
    vehiclePlate: 'MP09DS6685',
    vehicleName: 'Maruti Suzuki Swift Dzire (CNG)',
    driverName: 'Vinay Dobre',
    docType: 'fitness',
    orderIndex: 1,
    title: '1. Vehicle Fitness Certificate',
    docNumber: 'FC-MP09-2024-511',
    authority: 'Motor Vehicle Inspector, Indore RTO',
    validTill: '15 Jan 2027',
    status: 'valid',
    frontUrl: 'https://images.unsplash.com/photo-1450133064473-71024230f91b?q=80&w=1200&auto=format&fit=crop',
    lastUpdated: '16 Jan 2024'
  },
  {
    id: 'swift-2-permit',
    category: 'fleet',
    vehiclePlate: 'MP09DS6685',
    vehicleName: 'Maruti Suzuki Swift Dzire (CNG)',
    driverName: 'Vinay Dobre',
    docType: 'permit',
    orderIndex: 2,
    title: '2. Vehicle Permit (Contract Carriage)',
    docNumber: 'MP09/CC/2023/8842',
    authority: 'State Transport Authority, MP',
    validTill: '22 Dec 2027',
    status: 'valid',
    frontUrl: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?q=80&w=1200&auto=format&fit=crop',
    lastUpdated: '22 Dec 2023'
  },
  {
    id: 'swift-3-rc',
    category: 'fleet',
    vehiclePlate: 'MP09DS6685',
    vehicleName: 'Maruti Suzuki Swift Dzire (CNG)',
    driverName: 'Vinay Dobre',
    docType: 'rc',
    orderIndex: 3,
    title: '3. Vehicle RC (Registration Certificate)',
    docNumber: 'MP09DS6685',
    authority: 'RTO Indore, Madhya Pradesh',
    validTill: '18 Oct 2038',
    status: 'valid',
    frontUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?q=80&w=1200&auto=format&fit=crop',
    backUrl: 'https://images.unsplash.com/photo-1568219656418-15c329312bf1?q=80&w=1200&auto=format&fit=crop',
    lastUpdated: '15 Oct 2023'
  },
  {
    id: 'swift-4-insurance',
    category: 'fleet',
    vehiclePlate: 'MP09DS6685',
    vehicleName: 'Maruti Suzuki Swift Dzire (CNG)',
    driverName: 'Vinay Dobre',
    docType: 'insurance',
    orderIndex: 4,
    title: '4. Vehicle Insurance (Commercial Taxi)',
    docNumber: 'ICICI-COMM-TX-98214',
    authority: 'ICICI Lombard General Insurance',
    validTill: '14 Mar 2027',
    status: 'valid',
    frontUrl: 'https://images.unsplash.com/photo-1450133064473-71024230f91b?q=80&w=1200&auto=format&fit=crop',
    lastUpdated: '15 Mar 2024'
  },
  {
    id: 'swift-5-puc',
    category: 'fleet',
    vehiclePlate: 'MP09DS6685',
    vehicleName: 'Maruti Suzuki Swift Dzire (CNG)',
    driverName: 'Vinay Dobre',
    docType: 'puc',
    orderIndex: 5,
    title: '5. Vehicle PUC (Pollution Certificate)',
    docNumber: 'PUC-MP09-99381',
    authority: 'RTO Authorized Emission Test Centre',
    validTill: '30 Sep 2027',
    status: 'valid',
    frontUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?q=80&w=1200&auto=format&fit=crop',
    lastUpdated: '01 Oct 2024'
  },
  {
    id: 'swift-6-invoice',
    category: 'fleet',
    vehiclePlate: 'MP09DS6685',
    vehicleName: 'Maruti Suzuki Swift Dzire (CNG)',
    driverName: 'Vinay Dobre',
    docType: 'vehicle_invoice',
    orderIndex: 6,
    title: '6. Vehicle Purchase Invoice',
    docNumber: 'INV-MSIL-2023-7721',
    authority: 'Maruti Suzuki Arena, AB Road Indore',
    validTill: 'Permanent Record',
    status: 'valid',
    frontUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?q=80&w=1200&auto=format&fit=crop',
    lastUpdated: '18 Oct 2023'
  },
  {
    id: 'swift-7-quotation',
    category: 'fleet',
    vehiclePlate: 'MP09DS6685',
    vehicleName: 'Maruti Suzuki Swift Dzire (CNG)',
    driverName: 'Vinay Dobre',
    docType: 'quotation',
    orderIndex: 7,
    title: '7. Vehicle Quotation Sheet',
    docNumber: 'QUOT-IND-8812',
    authority: 'Commercial Fleet Sales Division',
    validTill: 'Original Record',
    status: 'valid',
    frontUrl: 'https://images.unsplash.com/photo-1568219656418-15c329312bf1?q=80&w=1200&auto=format&fit=crop',
    lastUpdated: '10 Oct 2023'
  },
  {
    id: 'swift-8-invoices',
    category: 'fleet',
    vehiclePlate: 'MP09DS6685',
    vehicleName: 'Maruti Suzuki Swift Dzire (CNG)',
    driverName: 'Vinay Dobre',
    docType: 'invoice_lists',
    orderIndex: 8,
    title: '8. Vehicle Maintenance & Invoice Lists',
    docNumber: 'MAINT-REC-2026-LOGS',
    authority: 'Authorized Service Center Logs',
    validTill: 'Active Ledger',
    status: 'valid',
    frontUrl: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?q=80&w=1200&auto=format&fit=crop',
    lastUpdated: 'Today'
  },

  // ================= Hyundai Aura (MP09BH7647) - 8 FLEET DOCUMENTS =================
  {
    id: 'aura-1-fitness',
    category: 'fleet',
    vehiclePlate: 'MP09BH7647',
    vehicleName: 'Hyundai Aura (CNG)',
    driverName: 'Aaryan Vernekar',
    docType: 'fitness',
    orderIndex: 1,
    title: '1. Vehicle Fitness Certificate',
    docNumber: 'FC-MP09-2024-688',
    authority: 'Motor Vehicle Inspector, Indore RTO',
    validTill: '20 Feb 2027',
    status: 'valid',
    frontUrl: 'https://images.unsplash.com/photo-1450133064473-71024230f91b?q=80&w=1200&auto=format&fit=crop',
    lastUpdated: '21 Feb 2024'
  },
  {
    id: 'aura-2-permit',
    category: 'fleet',
    vehiclePlate: 'MP09BH7647',
    vehicleName: 'Hyundai Aura (CNG)',
    driverName: 'Aaryan Vernekar',
    docType: 'permit',
    orderIndex: 2,
    title: '2. Vehicle Permit (Contract Carriage)',
    docNumber: 'MP09/CC/2023/9102',
    authority: 'State Transport Authority, MP',
    validTill: '18 Nov 2027',
    status: 'valid',
    frontUrl: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?q=80&w=1200&auto=format&fit=crop',
    lastUpdated: '18 Nov 2023'
  },
  {
    id: 'aura-3-rc',
    category: 'fleet',
    vehiclePlate: 'MP09BH7647',
    vehicleName: 'Hyundai Aura (CNG)',
    driverName: 'Aaryan Vernekar',
    docType: 'rc',
    orderIndex: 3,
    title: '3. Vehicle RC (Registration Certificate)',
    docNumber: 'MP09BH7647',
    authority: 'RTO Indore, Madhya Pradesh',
    validTill: '04 Nov 2039',
    status: 'valid',
    frontUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?q=80&w=1200&auto=format&fit=crop',
    backUrl: 'https://images.unsplash.com/photo-1568219656418-15c329312bf1?q=80&w=1200&auto=format&fit=crop',
    lastUpdated: '05 Nov 2024'
  },
  {
    id: 'aura-4-insurance',
    category: 'fleet',
    vehiclePlate: 'MP09BH7647',
    vehicleName: 'Hyundai Aura (CNG)',
    driverName: 'Aaryan Vernekar',
    docType: 'insurance',
    orderIndex: 4,
    title: '4. Vehicle Insurance (Commercial Taxi)',
    docNumber: 'BA-COMM-2024-77412',
    authority: 'Bajaj Allianz General Insurance',
    validTill: '28 Feb 2027',
    status: 'valid',
    frontUrl: 'https://images.unsplash.com/photo-1450133064473-71024230f91b?q=80&w=1200&auto=format&fit=crop',
    lastUpdated: '01 Mar 2024'
  },
  {
    id: 'aura-5-puc',
    category: 'fleet',
    vehiclePlate: 'MP09BH7647',
    vehicleName: 'Hyundai Aura (CNG)',
    driverName: 'Aaryan Vernekar',
    docType: 'puc',
    orderIndex: 5,
    title: '5. Vehicle PUC (Pollution Certificate)',
    docNumber: 'PUC-MP09-88124',
    authority: 'RTO Authorized Emission Test Centre',
    validTill: '15 Aug 2027',
    status: 'valid',
    frontUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?q=80&w=1200&auto=format&fit=crop',
    lastUpdated: '16 Aug 2024'
  },
  {
    id: 'aura-6-invoice',
    category: 'fleet',
    vehiclePlate: 'MP09BH7647',
    vehicleName: 'Hyundai Aura (CNG)',
    driverName: 'Aaryan Vernekar',
    docType: 'vehicle_invoice',
    orderIndex: 6,
    title: '6. Vehicle Purchase Invoice',
    docNumber: 'INV-HYU-2024-5519',
    authority: 'Hyundai Commercial Hub, Indore',
    validTill: 'Permanent Record',
    status: 'valid',
    frontUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?q=80&w=1200&auto=format&fit=crop',
    lastUpdated: '04 Nov 2024'
  },
  {
    id: 'aura-7-quotation',
    category: 'fleet',
    vehiclePlate: 'MP09BH7647',
    vehicleName: 'Hyundai Aura (CNG)',
    driverName: 'Aaryan Vernekar',
    docType: 'quotation',
    orderIndex: 7,
    title: '7. Vehicle Quotation Sheet',
    docNumber: 'QUOT-HYU-4431',
    authority: 'Commercial Taxi Pricing Desk',
    validTill: 'Original Record',
    status: 'valid',
    frontUrl: 'https://images.unsplash.com/photo-1568219656418-15c329312bf1?q=80&w=1200&auto=format&fit=crop',
    lastUpdated: '28 Oct 2024'
  },
  {
    id: 'aura-8-invoices',
    category: 'fleet',
    vehiclePlate: 'MP09BH7647',
    vehicleName: 'Hyundai Aura (CNG)',
    driverName: 'Aaryan Vernekar',
    docType: 'invoice_lists',
    orderIndex: 8,
    title: '8. Vehicle Maintenance & Invoice Lists',
    docNumber: 'MAINT-AURA-2026',
    authority: 'Scheduled Service Log Registry',
    validTill: 'Active Ledger',
    status: 'valid',
    frontUrl: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?q=80&w=1200&auto=format&fit=crop',
    lastUpdated: 'Today'
  },

  // ================= DRIVER DOCUMENTS (6 MANDATORY PAPERS PER DRIVER) =================
  // Vinay Dobre (Driver: Swift Dzire)
  {
    id: 'vinay-1-aadhar',
    category: 'driver',
    vehiclePlate: 'DRIVER_VINAY',
    vehicleName: 'Driver: Vinay Dobre',
    driverName: 'Vinay Dobre (Swift Dzire MP09DS6685)',
    docType: 'aadhar',
    orderIndex: 1,
    title: '1. Aadhar Card',
    docNumber: 'XXXX-XXXX-4912',
    authority: 'UIDAI Government of India',
    validTill: 'Lifetime Valid',
    status: 'valid',
    frontUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?q=80&w=1200&auto=format&fit=crop',
    backUrl: 'https://images.unsplash.com/photo-1568219656418-15c329312bf1?q=80&w=1200&auto=format&fit=crop',
    lastUpdated: '10 Feb 2023'
  },
  {
    id: 'vinay-2-pan',
    category: 'driver',
    vehiclePlate: 'DRIVER_VINAY',
    vehicleName: 'Driver: Vinay Dobre',
    driverName: 'Vinay Dobre (Swift Dzire MP09DS6685)',
    docType: 'pan',
    orderIndex: 2,
    title: '2. PAN Card',
    docNumber: 'BKOPD8821F',
    authority: 'Income Tax Department, Govt of India',
    validTill: 'Lifetime Valid',
    status: 'valid',
    frontUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?q=80&w=1200&auto=format&fit=crop',
    lastUpdated: '15 Jan 2022'
  },
  {
    id: 'vinay-3-dl',
    category: 'driver',
    vehiclePlate: 'DRIVER_VINAY',
    vehicleName: 'Driver: Vinay Dobre',
    driverName: 'Vinay Dobre (Swift Dzire MP09DS6685)',
    docType: 'dl',
    orderIndex: 3,
    title: '3. Commercial Driving License',
    docNumber: 'MP09-2018-0091823',
    authority: 'Licensing Authority Indore RTO',
    validTill: '14 May 2038',
    status: 'valid',
    frontUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?q=80&w=1200&auto=format&fit=crop',
    lastUpdated: '14 May 2018'
  },
  {
    id: 'vinay-4-voter',
    category: 'driver',
    vehiclePlate: 'DRIVER_VINAY',
    vehicleName: 'Driver: Vinay Dobre',
    driverName: 'Vinay Dobre (Swift Dzire MP09DS6685)',
    docType: 'voter_id',
    orderIndex: 4,
    title: '4. Voter ID Card',
    docNumber: 'EPIC-MP-09-551921',
    authority: 'Election Commission of India',
    validTill: 'Lifetime Valid',
    status: 'valid',
    frontUrl: 'https://images.unsplash.com/photo-1568219656418-15c329312bf1?q=80&w=1200&auto=format&fit=crop',
    lastUpdated: '12 Aug 2021'
  },
  {
    id: 'vinay-5-joining',
    category: 'driver',
    vehiclePlate: 'DRIVER_VINAY',
    vehicleName: 'Driver: Vinay Dobre',
    driverName: 'Vinay Dobre (Swift Dzire MP09DS6685)',
    docType: 'joining_form',
    orderIndex: 5,
    title: '5. Joining Duty Form & Agreement',
    docNumber: 'AGR-DUTY-2024-01',
    authority: 'Enterprise Fleet Operations',
    validTill: 'Active Contract',
    status: 'valid',
    frontUrl: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?q=80&w=1200&auto=format&fit=crop',
    lastUpdated: '01 Jan 2024'
  },
  {
    id: 'vinay-6-police',
    category: 'driver',
    vehiclePlate: 'DRIVER_VINAY',
    vehicleName: 'Driver: Vinay Dobre',
    driverName: 'Vinay Dobre (Swift Dzire MP09DS6685)',
    docType: 'police_verification',
    orderIndex: 6,
    title: '6. Police Verification Certificate',
    docNumber: 'POL-VER-IND-99182',
    authority: 'Superintendent of Police, Indore',
    validTill: 'Verified Clearance',
    status: 'valid',
    frontUrl: 'https://images.unsplash.com/photo-1450133064473-71024230f91b?q=80&w=1200&auto=format&fit=crop',
    lastUpdated: '10 Jan 2024'
  },

  // Aaryan Vernekar (Driver: Hyundai Aura)
  {
    id: 'aaryan-1-aadhar',
    category: 'driver',
    vehiclePlate: 'DRIVER_AARYAN',
    vehicleName: 'Driver: Aaryan Vernekar',
    driverName: 'Aaryan Vernekar (Hyundai Aura MP09BH7647)',
    docType: 'aadhar',
    orderIndex: 1,
    title: '1. Aadhar Card',
    docNumber: 'XXXX-XXXX-8823',
    authority: 'UIDAI Government of India',
    validTill: 'Lifetime Valid',
    status: 'valid',
    frontUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?q=80&w=1200&auto=format&fit=crop',
    backUrl: 'https://images.unsplash.com/photo-1568219656418-15c329312bf1?q=80&w=1200&auto=format&fit=crop',
    lastUpdated: '04 Jun 2023'
  },
  {
    id: 'aaryan-2-pan',
    category: 'driver',
    vehiclePlate: 'DRIVER_AARYAN',
    vehicleName: 'Driver: Aaryan Vernekar',
    driverName: 'Aaryan Vernekar (Hyundai Aura MP09BH7647)',
    docType: 'pan',
    orderIndex: 2,
    title: '2. PAN Card',
    docNumber: 'CVKPV9912L',
    authority: 'Income Tax Department, Govt of India',
    validTill: 'Lifetime Valid',
    status: 'valid',
    frontUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?q=80&w=1200&auto=format&fit=crop',
    lastUpdated: '18 Nov 2022'
  },
  {
    id: 'aaryan-3-dl',
    category: 'driver',
    vehiclePlate: 'DRIVER_AARYAN',
    vehicleName: 'Driver: Aaryan Vernekar',
    driverName: 'Aaryan Vernekar (Hyundai Aura MP09BH7647)',
    docType: 'dl',
    orderIndex: 3,
    title: '3. Commercial Driving License',
    docNumber: 'MP09-2019-0044512',
    authority: 'Licensing Authority Indore RTO',
    validTill: '22 Aug 2039',
    status: 'valid',
    frontUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?q=80&w=1200&auto=format&fit=crop',
    lastUpdated: '22 Aug 2019'
  },
  {
    id: 'aaryan-4-voter',
    category: 'driver',
    vehiclePlate: 'DRIVER_AARYAN',
    vehicleName: 'Driver: Aaryan Vernekar',
    driverName: 'Aaryan Vernekar (Hyundai Aura MP09BH7647)',
    docType: 'voter_id',
    orderIndex: 4,
    title: '4. Voter ID Card',
    docNumber: 'EPIC-MP-09-881249',
    authority: 'Election Commission of India',
    validTill: 'Lifetime Valid',
    status: 'valid',
    frontUrl: 'https://images.unsplash.com/photo-1568219656418-15c329312bf1?q=80&w=1200&auto=format&fit=crop',
    lastUpdated: '05 May 2021'
  },
  {
    id: 'aaryan-5-joining',
    category: 'driver',
    vehiclePlate: 'DRIVER_AARYAN',
    vehicleName: 'Driver: Aaryan Vernekar',
    driverName: 'Aaryan Vernekar (Hyundai Aura MP09BH7647)',
    docType: 'joining_form',
    orderIndex: 5,
    title: '5. Joining Duty Form & Agreement',
    docNumber: 'AGR-DUTY-2024-02',
    authority: 'Enterprise Fleet Operations',
    validTill: 'Active Contract',
    status: 'valid',
    frontUrl: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?q=80&w=1200&auto=format&fit=crop',
    lastUpdated: '01 Feb 2024'
  },
  {
    id: 'aaryan-6-police',
    category: 'driver',
    vehiclePlate: 'DRIVER_AARYAN',
    vehicleName: 'Driver: Aaryan Vernekar',
    driverName: 'Aaryan Vernekar (Hyundai Aura MP09BH7647)',
    docType: 'police_verification',
    orderIndex: 6,
    title: '6. Police Verification Certificate',
    docNumber: 'POL-VER-IND-77812',
    authority: 'Superintendent of Police, Indore',
    validTill: 'Verified Clearance',
    status: 'valid',
    frontUrl: 'https://images.unsplash.com/photo-1450133064473-71024230f91b?q=80&w=1200&auto=format&fit=crop',
    lastUpdated: '15 Feb 2024'
  }
]

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<SmartDoc[]>([])
  const [activeTab, setActiveTab] = useState<string>('all')
  const [viewMode, setViewMode] = useState<'thumbnail' | 'list'>('thumbnail')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedDoc, setSelectedDoc] = useState<SmartDoc | null>(null)
  const [previewTab, setPreviewTab] = useState<'front' | 'back'>('front')
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [uploading, setUploading] = useState(false)

  // Upload Form State
  const [formData, setFormData] = useState({
    category: 'fleet' as 'fleet' | 'driver',
    vehiclePlate: 'MP09DS6685',
    docType: 'fitness',
    title: '',
    docNumber: '',
    authority: '',
    validTill: '',
    frontUrl: ''
  })

  // Load from localStorage or initialize with full 8+6 spec
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('fleet_master_documents_v2')
      if (saved) {
        try {
          const parsed = JSON.parse(saved)
          if (Array.isArray(parsed) && parsed.length >= 20) {
            setDocuments(parsed)
            return
          }
        } catch (e) {
          console.error('Error loading documents', e)
        }
      }
      setDocuments(INITIAL_DOCUMENTS)
      localStorage.setItem('fleet_master_documents_v2', JSON.stringify(INITIAL_DOCUMENTS))
    }
  }, [])

  const saveDocuments = (newDocs: SmartDoc[]) => {
    setDocuments(newDocs)
    if (typeof window !== 'undefined') {
      localStorage.setItem('fleet_master_documents_v2', JSON.stringify(newDocs))
    }
  }

  // Filtered documents
  const filteredDocs = useMemo(() => {
    return documents.filter(doc => {
      const matchesTab = 
        activeTab === 'all' ? true :
        activeTab === 'swift' ? doc.vehiclePlate === 'MP09DS6685' :
        activeTab === 'aura' ? doc.vehiclePlate === 'MP09BH7647' :
        activeTab === 'driver' ? doc.category === 'driver' : true

      const matchesSearch = searchQuery === '' || 
        doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doc.docNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doc.authority.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (doc.driverName && doc.driverName.toLowerCase().includes(searchQuery.toLowerCase()))

      return matchesTab && matchesSearch
    })
  }, [documents, activeTab, searchQuery])

  // Count metrics
  const totalCount = documents.length
  const fleetCount = documents.filter(d => d.category === 'fleet').length
  const driverCount = documents.filter(d => d.category === 'driver').length
  const swiftCount = documents.filter(d => d.vehiclePlate === 'MP09DS6685').length
  const auraCount = documents.filter(d => d.vehiclePlate === 'MP09BH7647').length

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    const fd = new FormData()
    fd.append('file', file)
    fd.append('category', 'vehicle_docs')

    try {
      const res = await fetch('/api/upload', { method: 'POST', body: fd })
      const data = await res.json()
      if (res.ok && data.url) {
        setFormData(prev => ({ ...prev, frontUrl: data.url }))
      }
    } catch (err) {
      console.error('Upload failed', err)
    } finally {
      setUploading(false)
    }
  }

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const vehicleNames: Record<string, string> = {
      'MP09DS6685': 'Maruti Suzuki Swift Dzire (CNG)',
      'MP09BH7647': 'Hyundai Aura (CNG)',
      'DRIVER_VINAY': 'Vinay Dobre (Driver)',
      'DRIVER_AARYAN': 'Aaryan Vernekar (Driver)'
    }

    const newDoc: SmartDoc = {
      id: `doc-${Date.now()}`,
      category: formData.category,
      vehiclePlate: formData.vehiclePlate,
      vehicleName: vehicleNames[formData.vehiclePlate] || 'Fleet Vehicle',
      driverName: formData.category === 'driver' 
        ? (formData.vehiclePlate.includes('VINAY') ? 'Vinay Dobre' : 'Aaryan Vernekar')
        : (formData.vehiclePlate === 'MP09DS6685' ? 'Vinay Dobre' : 'Aaryan Vernekar'),
      docType: formData.docType as any,
      orderIndex: 9,
      title: formData.title || `${formData.docType.toUpperCase()} Document`,
      docNumber: formData.docNumber || 'DOC-' + Math.floor(1000 + Math.random() * 9000),
      authority: formData.authority || 'RTO Indore, Madhya Pradesh',
      validTill: formData.validTill || '31 Dec 2027',
      status: 'valid',
      frontUrl: formData.frontUrl || 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?q=80&w=1200&auto=format&fit=crop',
      lastUpdated: 'Just now'
    }

    const updated = [newDoc, ...documents]
    saveDocuments(updated)
    setShowUploadModal(false)
    setFormData({
      category: 'fleet',
      vehiclePlate: 'MP09DS6685',
      docType: 'fitness',
      title: '',
      docNumber: '',
      authority: '',
      validTill: '',
      frontUrl: ''
    })
  }

  const getDocIcon = (type: string) => {
    switch (type) {
      case 'fitness': return Shield
      case 'permit': return FileCheck
      case 'rc': return FileText
      case 'insurance': return ShieldCheck
      case 'puc': return FileText
      case 'vehicle_invoice': return Receipt
      case 'quotation': return FileCode
      case 'invoice_lists': return FileSpreadsheet
      case 'aadhar': return CreditCard
      case 'pan': return CreditCard
      case 'dl': return User
      case 'voter_id': return CreditCard
      case 'joining_form': return FileCheck
      case 'police_verification': return ShieldCheck
      default: return FileText
    }
  }

  // Helper component for standard rectangle document preview
  const DocumentPreviewBox = ({ doc, isModal = false }: { doc: SmartDoc; isModal?: boolean }) => {
    const isCustom = doc.frontUrl && (doc.frontUrl.startsWith('data:') || doc.frontUrl.startsWith('/uploads/') || doc.frontUrl.startsWith('blob:'))
    const isFleet = doc.category === 'fleet'

    if (isCustom) {
      return (
        <div 
          className={cn(
            "w-full relative overflow-hidden bg-slate-900 border border-outline/15 shadow-xs flex items-center justify-center",
            isModal ? "h-72 sm:h-80" : "h-36 sm:h-40"
          )}
          style={{ borderRadius: isModal ? '12px' : '10px' }}
        >
          <img 
            src={doc.frontUrl} 
            alt={doc.title} 
            className="w-full h-full object-contain"
            style={{ borderRadius: isModal ? '12px' : '10px' }} 
          />
        </div>
      )
    }

    return (
      <div 
        className={cn(
          "w-full relative overflow-hidden border border-outline/20 select-none flex flex-col justify-between transition-all",
          isModal ? "h-72 sm:h-80 p-5 bg-white dark:bg-slate-900" : "h-36 sm:h-40 p-3 bg-white dark:bg-slate-900 shadow-xs",
          doc.docType === 'rc' ? 'bg-gradient-to-br from-amber-50/70 via-white to-slate-50 dark:from-slate-900 dark:via-slate-850 dark:to-slate-900' :
          doc.docType === 'fitness' ? 'bg-gradient-to-br from-emerald-50/70 via-white to-slate-50 dark:from-slate-900 dark:via-slate-850 dark:to-slate-900' :
          doc.docType === 'permit' ? 'bg-gradient-to-br from-indigo-50/70 via-white to-slate-50 dark:from-slate-900 dark:via-slate-850 dark:to-slate-900' :
          doc.docType === 'insurance' ? 'bg-gradient-to-br from-blue-50/70 via-white to-slate-50 dark:from-slate-900 dark:via-slate-850 dark:to-slate-900' :
          doc.docType === 'puc' ? 'bg-gradient-to-br from-teal-50/70 via-white to-slate-50 dark:from-slate-900 dark:via-slate-850 dark:to-slate-900' :
          doc.docType === 'aadhar' ? 'bg-gradient-to-br from-orange-50/60 via-white to-emerald-50/50 dark:from-slate-900 dark:via-slate-850 dark:to-slate-900' :
          doc.docType === 'pan' ? 'bg-gradient-to-br from-sky-50/70 via-white to-slate-50 dark:from-slate-900 dark:via-slate-850 dark:to-slate-900' :
          doc.docType === 'dl' ? 'bg-gradient-to-br from-yellow-50/70 via-white to-slate-50 dark:from-slate-900 dark:via-slate-850 dark:to-slate-900' :
          'bg-gradient-to-br from-slate-50 via-white to-slate-100/70 dark:from-slate-900 dark:via-slate-850 dark:to-slate-900'
        )}
        style={{ borderRadius: isModal ? '12px' : '10px' }}
      >
        {/* Top Header Strip */}
        <div className="flex items-center justify-between border-b border-black/10 dark:border-white/10 pb-1.5">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <p className="text-[9px] sm:text-[10px] font-extrabold uppercase tracking-tight text-on-surface line-clamp-1">
              {doc.docType === 'rc' ? 'Govt of Madhya Pradesh · Transport Dept' :
               doc.docType === 'fitness' ? 'Regional Transport Office, Indore (M.P.)' :
               doc.docType === 'permit' ? 'State Transport Authority · Madhya Pradesh' :
               doc.docType === 'insurance' ? 'Commercial Taxi Insurance Policy' :
               doc.docType === 'puc' ? 'Govt of M.P. · Transport Dept (PUC)' :
               doc.docType === 'vehicle_invoice' ? 'Commercial Vehicle Tax Invoice' :
               doc.docType === 'quotation' ? 'Commercial Fleet Quotation Sheet' :
               doc.docType === 'invoice_lists' ? 'Maintenance Logs & Invoices Ledger' :
               doc.docType === 'aadhar' ? 'Govt of India · UIDAI (Aadhaar)' :
               doc.docType === 'pan' ? 'Income Tax Department · Govt of India' :
               doc.docType === 'dl' ? 'Indian Union Driving Licence · MP RTO' :
               doc.docType === 'voter_id' ? 'Election Commission of India' :
               doc.docType === 'joining_form' ? 'Enterprise Fleet Operations Agreement' :
               'Office of SP Indore (Police Verification)'}
            </p>
          </div>

          <span className="text-[8px] sm:text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/10 text-on-surface-variant">
            {doc.docType.toUpperCase()}
          </span>
        </div>

        {/* Center Card Body */}
        <div className="my-auto py-1 space-y-1">
          <p className="text-[11px] sm:text-xs font-bold text-on-surface leading-tight line-clamp-1">
            {doc.title.replace(/^\d+\.\s*/, '')}
          </p>

          <div className="flex items-center gap-2">
            {isFleet ? (
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-slate-900 text-white shadow-xs">
                <span className="text-[8px] font-black text-amber-400">IND</span>
                <span className="font-mono text-[10px] sm:text-xs font-bold tracking-wider">
                  {doc.vehiclePlate}
                </span>
              </div>
            ) : (
              <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
                <span className="font-mono text-[10px] sm:text-[11px] font-bold">
                  {doc.docNumber}
                </span>
              </div>
            )}

            <span className="text-[10px] text-on-surface-variant/80 truncate">
              {doc.driverName || doc.vehicleName}
            </span>
          </div>

          {isModal && (
            <p className="text-xs text-on-surface-variant font-medium pt-1">
              Issuing Body: <strong>{doc.authority}</strong> · Valid Till: <strong className="text-emerald-600 font-mono">{doc.validTill}</strong>
            </p>
          )}
        </div>

        {/* Bottom Verification & Validity Strip */}
        <div className="flex items-center justify-between border-t border-black/10 dark:border-white/10 pt-1.5 text-[9px] sm:text-[10px]">
          <div className="flex items-center gap-1 text-emerald-600 font-bold">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            <span>VERIFIED RECORD</span>
          </div>

          <span className="font-medium text-on-surface-variant/80">
            Valid: <strong className="font-mono text-on-surface">{doc.validTill}</strong>
          </span>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10">
      {/* 1. Clean Minimal Header with List/Thumbnail Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-outline/10">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-on-surface tracking-tight">Fleet & Driver Documents</h1>
            <Badge className="bg-emerald-500/15 text-emerald-600 border border-emerald-500/20 text-[10px] font-bold">100% Papers Valid</Badge>
          </div>
          <p className="text-xs text-on-surface-variant font-medium mt-0.5">
            8 Vehicle Papers (Fitness, Permit, RC, Insurance, PUC, Invoice, Quotation, Invoices) · 6 Driver KYC Papers
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* List vs Thumbnail View Toggle */}
          <div className="flex items-center bg-surface-container-low p-1 rounded-xl border border-outline/10">
            <Button
              size="sm"
              variant={viewMode === 'thumbnail' ? 'default' : 'ghost'}
              onClick={() => setViewMode('thumbnail')}
              className={cn(
                "h-8 px-2.5 rounded-lg text-xs font-bold gap-1.5 transition-all",
                viewMode === 'thumbnail' ? 'bg-primary text-white shadow-sm' : 'text-on-surface-variant hover:text-on-surface'
              )}
              title="Thumbnail View"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Thumbnail</span>
            </Button>
            <Button
              size="sm"
              variant={viewMode === 'list' ? 'default' : 'ghost'}
              onClick={() => setViewMode('list')}
              className={cn(
                "h-8 px-2.5 rounded-lg text-xs font-bold gap-1.5 transition-all",
                viewMode === 'list' ? 'bg-primary text-white shadow-sm' : 'text-on-surface-variant hover:text-on-surface'
              )}
              title="List View"
            >
              <List className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">List View</span>
            </Button>
          </div>

          <Button
            onClick={() => setShowUploadModal(true)}
            className="rounded-xl bg-primary hover:bg-primary/90 text-white font-bold h-10 px-4 text-xs shadow-md shadow-primary/20 gap-1.5"
          >
            <Plus className="h-4 w-4" /> Upload Document
          </Button>
        </div>
      </div>

      {/* 2. Top 4 Document Health & Compliance KPI Cards (Simplified Clean Font Style) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Total Documents */}
        <div className="bg-surface rounded-2xl p-4 sm:p-5 border border-outline/10 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[11px] font-bold uppercase tracking-wider">Total Documents</span>
            <FileText className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="mt-2">
            <p className="text-2xl font-bold tracking-tight text-on-surface">{totalCount}</p>
            <p className="text-xs text-emerald-600 font-semibold mt-0.5">16 Fleet + 12 Driver KYC</p>
          </div>
        </div>

        {/* Fleet Vehicle Papers */}
        <div className="bg-surface rounded-2xl p-4 sm:p-5 border border-outline/10 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[11px] font-bold uppercase tracking-wider">Fleet Papers</span>
            <Car className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2">
            <p className="text-xl sm:text-2xl font-bold tracking-tight text-emerald-600 whitespace-nowrap">8 Per Cab</p>
            <p className="text-xs text-on-surface-variant font-medium mt-0.5 truncate">Fitness, Permit, RC, Ins, PUC...</p>
          </div>
        </div>

        {/* Taxi Permits & Fitness */}
        <div className="bg-surface rounded-2xl p-4 sm:p-5 border border-outline/10 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[11px] font-bold uppercase tracking-wider">RTO Compliance</span>
            <ShieldCheck className="w-4 h-4 text-primary" />
          </div>
          <div className="mt-2">
            <p className="text-xl sm:text-2xl font-bold tracking-tight text-primary whitespace-nowrap">All MP Valid</p>
            <p className="text-xs text-on-surface-variant font-medium mt-0.5 truncate">Indore RTO Authorized</p>
          </div>
        </div>

        {/* Driver KYC */}
        <div className="bg-surface rounded-2xl p-4 sm:p-5 border border-outline/10 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[11px] font-bold uppercase tracking-wider">Driver KYC Papers</span>
            <User className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-2">
            <p className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface whitespace-nowrap">6 Per Driver</p>
            <p className="text-xs text-on-surface-variant font-medium mt-0.5 truncate">Aadhar, PAN, DL, Voter, Duty, Police</p>
          </div>
        </div>
      </div>

      {/* 3. Navigation Filter Tabs & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface rounded-2xl p-2.5 sm:p-3 border border-outline/10">
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            size="sm"
            variant={activeTab === 'all' ? 'default' : 'ghost'}
            onClick={() => setActiveTab('all')}
            className={cn("h-8 rounded-xl font-bold text-xs px-3", activeTab === 'all' ? 'bg-primary text-white' : 'text-on-surface-variant')}
          >
            All Papers ({totalCount})
          </Button>

          <Button
            size="sm"
            variant={activeTab === 'swift' ? 'default' : 'ghost'}
            onClick={() => setActiveTab('swift')}
            className={cn("h-8 rounded-xl font-bold text-xs px-3 gap-1.5", activeTab === 'swift' ? 'bg-primary text-white' : 'text-on-surface-variant')}
          >
            <Car className="w-3.5 h-3.5" /> Swift Dzire ({swiftCount})
          </Button>

          <Button
            size="sm"
            variant={activeTab === 'aura' ? 'default' : 'ghost'}
            onClick={() => setActiveTab('aura')}
            className={cn("h-8 rounded-xl font-bold text-xs px-3 gap-1.5", activeTab === 'aura' ? 'bg-primary text-white' : 'text-on-surface-variant')}
          >
            <Car className="w-3.5 h-3.5" /> Hyundai Aura ({auraCount})
          </Button>

          <Button
            size="sm"
            variant={activeTab === 'driver' ? 'default' : 'ghost'}
            onClick={() => setActiveTab('driver')}
            className={cn("h-8 rounded-xl font-bold text-xs px-3 gap-1.5", activeTab === 'driver' ? 'bg-primary text-white' : 'text-on-surface-variant')}
          >
            <User className="w-3.5 h-3.5" /> Driver KYC ({driverCount})
          </Button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 text-on-surface-variant/50 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search RC, Fitness, Insurance, DL..."
            className="h-8 pl-8 text-xs rounded-xl bg-surface-container-low border-0"
          />
        </div>
      </div>

      {/* 4A. THUMBNAIL / GRID VIEW */}
      {viewMode === 'thumbnail' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredDocs.map((doc) => {
            const Icon = getDocIcon(doc.docType)
            const isFleet = doc.category === 'fleet'

            return (
              <div
                key={doc.id}
                className="bg-surface rounded-2xl p-4 sm:p-5 border border-outline/10 shadow-sm hover:border-primary/30 transition-all flex flex-col justify-between space-y-3.5 group"
              >
                <div>
                  {/* Header Strip */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-bold text-sm text-on-surface group-hover:text-primary transition-colors leading-snug">
                          {doc.title}
                        </h3>
                        <div className="flex items-center gap-1.5 mt-1">
                          {isFleet ? (
                            <span className="font-mono text-[10px] font-bold px-1.5 py-0.2 rounded bg-slate-900 text-white">
                              {doc.vehiclePlate}
                            </span>
                          ) : (
                            <span className="font-mono text-[10px] font-bold text-primary bg-primary/10 px-1.5 py-0.2 rounded">
                              Driver KYC
                            </span>
                          )}
                          <span className="text-on-surface-variant/40">·</span>
                          <span className="text-[11px] text-on-surface-variant font-medium truncate max-w-[140px]">
                            {doc.driverName || doc.vehicleName}
                          </span>
                        </div>
                      </div>
                    </div>

                    <Badge className="bg-emerald-500/15 text-emerald-600 border-0 text-[10px] font-bold shrink-0">
                      Valid ✓
                    </Badge>
                  </div>

                  {/* Standard Rectangle Image Preview Box with Explicit Border Radius */}
                  <div 
                    onClick={() => setSelectedDoc(doc)}
                    className="mt-3 relative w-full cursor-pointer group/thumb shadow-xs"
                    style={{ borderRadius: '10px' }}
                  >
                    <DocumentPreviewBox doc={doc} />
                    <div 
                      className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover/thumb:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-bold gap-1.5"
                      style={{ borderRadius: '10px' }}
                    >
                      <Eye className="w-4 h-4" /> Click to Preview
                    </div>
                  </div>

                  {/* Metadata Details Box */}
                  <div className="mt-3 pt-2.5 border-t border-outline/10 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-on-surface-variant/70 font-medium">Doc / Policy No:</span>
                      <span className="font-mono font-bold text-on-surface text-[11px]">{doc.docNumber}</span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-on-surface-variant/70 font-medium">Valid Till:</span>
                      <span className="font-bold text-emerald-600 font-mono text-[11px] flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-emerald-600" />
                        {doc.validTill}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="pt-2 border-t border-outline/10 flex items-center justify-between gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setSelectedDoc(doc)}
                    className="h-8 px-3 rounded-lg border-outline/20 font-bold text-xs gap-1.5 hover:bg-primary/5 hover:text-primary flex-1"
                  >
                    <Eye className="w-3.5 h-3.5 text-primary" /> View Document
                  </Button>

                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setSelectedDoc(doc)
                    }}
                    className="h-8 px-2.5 rounded-lg text-xs font-bold text-on-surface-variant hover:text-primary hover:bg-surface-container-high"
                    title="Update / Replace"
                  >
                    <Upload className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        /* 4B. LIST VIEW (CLEAN, 100% WIDTH TABLE, ZERO HORIZONTAL SCROLL) */
        <div className="bg-surface rounded-2xl border border-outline/10 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-surface-container-low/60 border-b border-outline/10">
                <tr>
                  <th className="px-4 py-3 font-bold uppercase text-[11px] text-on-surface-variant/70 tracking-wider">Document Name</th>
                  <th className="px-4 py-3 font-bold uppercase text-[11px] text-on-surface-variant/70 tracking-wider">Assigned Unit</th>
                  <th className="px-4 py-3 font-bold uppercase text-[11px] text-on-surface-variant/70 tracking-wider">Doc / Policy No</th>
                  <th className="px-4 py-3 font-bold uppercase text-[11px] text-on-surface-variant/70 tracking-wider">Issuing Authority</th>
                  <th className="px-4 py-3 font-bold uppercase text-[11px] text-on-surface-variant/70 tracking-wider">Validity</th>
                  <th className="px-4 py-3 font-bold uppercase text-[11px] text-on-surface-variant/70 tracking-wider">Status</th>
                  <th className="px-4 py-3 font-bold uppercase text-[11px] text-on-surface-variant/70 tracking-wider text-right w-36">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline/10">
                {filteredDocs.map((doc) => {
                  const Icon = getDocIcon(doc.docType)
                  const isFleet = doc.category === 'fleet'

                  return (
                    <tr key={doc.id} className="hover:bg-surface-container-low/40 transition-colors">
                      {/* Title */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                            <Icon className="w-4 h-4" />
                          </div>
                          <span className="font-bold text-on-surface text-xs">{doc.title}</span>
                        </div>
                      </td>

                      {/* Assigned Unit */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          {isFleet ? (
                            <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-900 text-white">
                              {doc.vehiclePlate}
                            </span>
                          ) : (
                            <span className="font-mono text-[10px] font-bold text-primary bg-primary/10 px-1.5 py-0.5 rounded">
                              Driver KYC
                            </span>
                          )}
                          <span className="text-on-surface-variant text-[11px]">{doc.driverName || doc.vehicleName}</span>
                        </div>
                      </td>

                      {/* Doc No */}
                      <td className="px-4 py-3 whitespace-nowrap font-mono font-bold text-on-surface text-xs">
                        {doc.docNumber}
                      </td>

                      {/* Authority */}
                      <td className="px-4 py-3 whitespace-nowrap text-on-surface-variant text-[11px] max-w-[180px] truncate" title={doc.authority}>
                        {doc.authority}
                      </td>

                      {/* Validity */}
                      <td className="px-4 py-3 whitespace-nowrap font-mono font-bold text-emerald-600 text-[11px]">
                        {doc.validTill}
                      </td>

                      {/* Status */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Badge className="bg-emerald-500/15 text-emerald-600 border-0 text-[10px] font-bold">
                          Valid ✓
                        </Badge>
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setSelectedDoc(doc)}
                            className="h-8 px-2.5 rounded-lg text-xs font-bold text-primary hover:bg-primary/10"
                          >
                            <Eye className="w-3.5 h-3.5 mr-1" /> View
                          </Button>
                          <a
                            href={doc.frontUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 w-8 p-0 rounded-lg text-on-surface-variant hover:text-primary"
                              title="Download Original"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </Button>
                          </a>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. Document Full Screen Preview Lightbox Modal */}
      <Dialog open={!!selectedDoc} onOpenChange={(open) => {
        if (!open) {
          setSelectedDoc(null)
          setPreviewTab('front')
        }
      }}>
        <DialogContent 
          className="w-[96vw] max-w-[96vw] sm:max-w-[96vw] md:max-w-[96vw] lg:max-w-[96vw] xl:max-w-[96vw] h-[94vh] max-h-[94vh] rounded-2xl p-4 sm:p-6 bg-surface border border-outline/15 shadow-2xl flex flex-col justify-between overflow-hidden gap-3.5"
          showCloseButton={true}
        >
          {selectedDoc && (() => {
            const Icon = getDocIcon(selectedDoc.docType)
            const isFleet = selectedDoc.category === 'fleet'
            const isCustom = selectedDoc.frontUrl && (selectedDoc.frontUrl.startsWith('data:') || selectedDoc.frontUrl.startsWith('/uploads/') || selectedDoc.frontUrl.startsWith('blob:'))
            const activeImageUrl = previewTab === 'back' && selectedDoc.backUrl ? selectedDoc.backUrl : selectedDoc.frontUrl

            return (
              <div className="flex flex-col h-full justify-between gap-3 overflow-hidden">
                {/* Header Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-outline/10 shrink-0">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <DialogTitle className="text-lg sm:text-2xl font-bold text-on-surface">
                          {selectedDoc.title}
                        </DialogTitle>
                        <Badge className="bg-emerald-500/15 text-emerald-600 border border-emerald-500/20 text-xs font-bold px-2 py-0.5">
                          Verified Valid ✓
                        </Badge>
                      </div>
                      <DialogDescription className="text-xs text-on-surface-variant font-medium mt-0.5">
                        {isFleet ? (
                          <>Fleet Asset: <strong className="text-on-surface">{selectedDoc.vehicleName}</strong> · Plate: <strong className="font-mono text-on-surface">{selectedDoc.vehiclePlate}</strong> · Custodian: <strong className="text-on-surface">{selectedDoc.driverName}</strong></>
                        ) : (
                          <>Driver: <strong className="text-on-surface">{selectedDoc.driverName}</strong> · Commercial Personnel</>
                        )}
                      </DialogDescription>
                    </div>
                  </div>

                  {/* Right Actions */}
                  <div className="flex items-center gap-2 pr-8">
                    {selectedDoc.backUrl && (
                      <div className="flex items-center bg-surface-container-low p-1 rounded-xl border border-outline/10 mr-1">
                        <Button
                          size="sm"
                          variant={previewTab === 'front' ? 'default' : 'ghost'}
                          onClick={() => setPreviewTab('front')}
                          className={cn("h-7 px-2.5 rounded-lg text-xs font-bold", previewTab === 'front' ? 'bg-primary text-white' : 'text-on-surface-variant')}
                        >
                          Front Side
                        </Button>
                        <Button
                          size="sm"
                          variant={previewTab === 'back' ? 'default' : 'ghost'}
                          onClick={() => setPreviewTab('back')}
                          className={cn("h-7 px-2.5 rounded-lg text-xs font-bold", previewTab === 'back' ? 'bg-primary text-white' : 'text-on-surface-variant')}
                        >
                          Back Side
                        </Button>
                      </div>
                    )}

                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => window.print()}
                      className="h-8 rounded-xl text-xs font-bold gap-1.5 border-outline/20"
                      title="Print or Save PDF"
                    >
                      <Printer className="w-3.5 h-3.5 text-primary" /> Print / Save
                    </Button>
                    <a
                      href={activeImageUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Button size="sm" variant="outline" className="h-8 rounded-xl text-xs font-bold gap-1.5 border-outline/20">
                        <ExternalLink className="w-3.5 h-3.5 text-primary" /> Open Link
                      </Button>
                    </a>
                  </div>
                </div>

                {/* Horizontal Key Metadata Summary Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-surface-container-low p-3.5 rounded-xl text-xs shrink-0 border border-outline/10">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-on-surface-variant/70">Document / Policy No.</span>
                    <p className="font-mono font-bold text-on-surface text-sm mt-0.5">{selectedDoc.docNumber}</p>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-on-surface-variant/70">Validity Status</span>
                    <p className="font-mono font-bold text-emerald-600 text-sm mt-0.5 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                      {selectedDoc.validTill}
                    </p>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-on-surface-variant/70">Issuing Body</span>
                    <p className="font-medium text-on-surface text-xs truncate mt-0.5" title={selectedDoc.authority}>
                      {selectedDoc.authority}
                    </p>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-on-surface-variant/70">RTO / Compliance</span>
                    <p className="font-bold text-primary text-xs mt-0.5 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-primary" />
                      Indore Commercial Active
                    </p>
                  </div>
                </div>

                {/* Full-Screen Document Viewing Canvas (flex-1) */}
                <div className="flex-1 w-full min-h-0 rounded-2xl border border-outline/20 overflow-hidden relative shadow-sm flex flex-col justify-between p-6 sm:p-8 bg-gradient-to-br from-slate-50 via-white to-slate-100 dark:from-slate-900 dark:via-slate-850 dark:to-slate-950">
                  {isCustom ? (
                    <div className="w-full h-full flex items-center justify-center bg-slate-950/80 rounded-xl p-4 overflow-auto">
                      <img
                        src={activeImageUrl}
                        alt={selectedDoc.title}
                        className="max-h-full max-w-full object-contain mx-auto rounded-lg shadow-xl"
                      />
                    </div>
                  ) : (
                    <div className="flex flex-col justify-between h-full space-y-4">
                      {/* Official Government / Authority Top Banner */}
                      <div className="flex items-center justify-between border-b-2 border-slate-300 dark:border-slate-700 pb-3">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-xl bg-slate-900 text-white flex items-center justify-center font-bold text-lg shadow-sm">
                            {selectedDoc.docType === 'aadhar' ? '🇮🇳' : isFleet ? 'MP' : 'KYC'}
                          </div>
                          <div>
                            <p className="text-xs sm:text-sm font-black uppercase tracking-wider text-on-surface">
                              {isFleet ? 'Government of Madhya Pradesh · Transport Department' : 'Government of India · Identity & Verification Division'}
                            </p>
                            <p className="text-[11px] text-on-surface-variant font-medium">
                              Office of Regional Transport Officer, Indore (Commercial Passenger Fleet)
                            </p>
                          </div>
                        </div>

                        <div className="text-right">
                          <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-md bg-emerald-500/15 text-emerald-600 border border-emerald-500/30">
                            DIGITIZED RECORD · VALID
                          </span>
                        </div>
                      </div>

                      {/* Main Full-Size Document Body */}
                      <div className="my-auto py-2 space-y-4 max-w-4xl mx-auto w-full">
                        <div className="text-center space-y-1">
                          <h2 className="text-2xl sm:text-3xl font-black text-on-surface tracking-tight uppercase">
                            {selectedDoc.title.replace(/^\d+\.\s*/, '')}
                          </h2>
                          <p className="text-xs text-on-surface-variant font-medium">
                            Official Commercial Certificate Registered Under Central Motor Vehicles Rules
                          </p>
                        </div>

                        {/* Large Registration / ID Plate Banner */}
                        <div className="flex items-center justify-center">
                          {isFleet ? (
                            <div className="inline-flex items-center gap-3 px-5 py-2.5 rounded-xl bg-slate-900 text-white shadow-md border-2 border-slate-700">
                              <span className="text-xs font-black text-amber-400">IND</span>
                              <span className="font-mono text-xl sm:text-3xl font-black tracking-widest">
                                {selectedDoc.vehiclePlate}
                              </span>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-primary/10 text-primary border border-primary/20">
                              <span className="font-mono text-xl sm:text-2xl font-bold tracking-wider">
                                {selectedDoc.docNumber}
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Full Specifications Grid */}
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-white/80 dark:bg-slate-800/80 p-4 sm:p-5 rounded-xl border border-outline/10 text-xs shadow-xs">
                          <div>
                            <span className="text-[10px] uppercase font-bold text-on-surface-variant/70">Vehicle / Person</span>
                            <p className="font-bold text-on-surface mt-0.5">{selectedDoc.vehicleName}</p>
                          </div>
                          <div>
                            <span className="text-[10px] uppercase font-bold text-on-surface-variant/70">Assigned Driver</span>
                            <p className="font-bold text-on-surface mt-0.5">{selectedDoc.driverName || 'Authorized Fleet Driver'}</p>
                          </div>
                          <div>
                            <span className="text-[10px] uppercase font-bold text-on-surface-variant/70">Commercial Category</span>
                            <p className="font-bold text-emerald-600 mt-0.5">Commercial Cab (LMV - Taxi)</p>
                          </div>
                          <div>
                            <span className="text-[10px] uppercase font-bold text-on-surface-variant/70">Registration Date</span>
                            <p className="font-mono font-bold text-on-surface mt-0.5">{selectedDoc.lastUpdated}</p>
                          </div>
                          <div>
                            <span className="text-[10px] uppercase font-bold text-on-surface-variant/70">Expiry / Renewal</span>
                            <p className="font-mono font-bold text-emerald-600 mt-0.5">{selectedDoc.validTill}</p>
                          </div>
                          <div>
                            <span className="text-[10px] uppercase font-bold text-on-surface-variant/70">Roadworthiness</span>
                            <p className="font-bold text-emerald-600 mt-0.5 flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              Pass & Active
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Official Verification Watermark Strip */}
                      <div className="flex items-center justify-between border-t border-slate-300 dark:border-slate-700 pt-3 text-xs">
                        <div className="flex items-center gap-2 text-emerald-600 font-bold">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          <span>REGIONAL TRANSPORT OFFICE INDORE · CERTIFIED OFFICIAL RECORD</span>
                        </div>

                        <div className="text-right font-mono text-[11px] text-on-surface-variant">
                          Security Hash: <strong className="text-on-surface">{selectedDoc.docNumber}-VERIFIED-MP</strong>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Bottom Footer Action Bar */}
                <div className="flex items-center justify-between pt-2 border-t border-outline/10 shrink-0">
                  <div className="flex items-center gap-2 text-xs text-on-surface-variant font-medium">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>Official Digitized Vehicle & Driver Fleet Record · 100% Valid</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      onClick={() => setSelectedDoc(null)}
                      className="h-9 rounded-xl bg-primary hover:bg-primary/90 text-white font-bold px-6 text-xs shadow-md shadow-primary/20"
                    >
                      Done
                    </Button>
                  </div>
                </div>
              </div>
            )
          })()}
        </DialogContent>
      </Dialog>

      {/* 6. Upload / Replace Document Modal */}
      <Dialog open={showUploadModal} onOpenChange={setShowUploadModal}>
        <DialogContent className="max-w-lg rounded-3xl p-6 bg-surface border border-outline/10">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-on-surface">Upload Fleet / Driver Document</DialogTitle>
            <DialogDescription className="text-xs text-on-surface-variant font-medium">
              Upload digitized papers for Swift Dzire, Hyundai Aura, or Driver KYC.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAddSubmit} className="space-y-4 pt-2 text-xs">
            {/* Category Select */}
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-on-surface">Category</Label>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant={formData.category === 'fleet' ? 'default' : 'outline'}
                  onClick={() => setFormData(p => ({ ...p, category: 'fleet', vehiclePlate: 'MP09DS6685', docType: 'fitness' }))}
                  className="h-9 text-xs font-bold"
                >
                  <Car className="w-3.5 h-3.5 mr-1.5" /> Fleet Document
                </Button>
                <Button
                  type="button"
                  variant={formData.category === 'driver' ? 'default' : 'outline'}
                  onClick={() => setFormData(p => ({ ...p, category: 'driver', vehiclePlate: 'DRIVER_VINAY', docType: 'aadhar' }))}
                  className="h-9 text-xs font-bold"
                >
                  <User className="w-3.5 h-3.5 mr-1.5" /> Driver Document
                </Button>
              </div>
            </div>

            {/* Target Select */}
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-on-surface">Assign To</Label>
              <Select
                value={formData.vehiclePlate}
                onValueChange={(val) => setFormData(prev => ({ ...prev, vehiclePlate: val }))}
              >
                <SelectTrigger className="h-10 rounded-xl bg-surface-container-low border-0 font-bold">
                  <SelectValue placeholder="Select Vehicle / Driver" />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  {formData.category === 'fleet' ? (
                    <>
                      <SelectItem value="MP09DS6685">Swift Dzire (MP09DS6685 - Vinay Dobre)</SelectItem>
                      <SelectItem value="MP09BH7647">Hyundai Aura (MP09BH7647 - Aaryan Vernekar)</SelectItem>
                    </>
                  ) : (
                    <>
                      <SelectItem value="DRIVER_VINAY">Vinay Dobre (Swift Dzire)</SelectItem>
                      <SelectItem value="DRIVER_AARYAN">Aaryan Vernekar (Hyundai Aura)</SelectItem>
                    </>
                  )}
                </SelectContent>
              </Select>
            </div>

            {/* Document Type Dropdown */}
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-on-surface">Document Type</Label>
              <Select
                value={formData.docType}
                onValueChange={(val) => setFormData(prev => ({ ...prev, docType: val }))}
              >
                <SelectTrigger className="h-10 rounded-xl bg-surface-container-low border-0 font-bold">
                  <SelectValue placeholder="Select Type" />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  {formData.category === 'fleet' ? (
                    <>
                      <SelectItem value="fitness">1. Vehicle Fitness Certificate</SelectItem>
                      <SelectItem value="permit">2. Vehicle Permit</SelectItem>
                      <SelectItem value="rc">3. Vehicle RC (Registration Certificate)</SelectItem>
                      <SelectItem value="insurance">4. Vehicle Insurance</SelectItem>
                      <SelectItem value="puc">5. Vehicle PUC (Pollution Certificate)</SelectItem>
                      <SelectItem value="vehicle_invoice">6. Vehicle Invoice</SelectItem>
                      <SelectItem value="quotation">7. Quotation Sheet</SelectItem>
                      <SelectItem value="invoice_lists">8. Invoice Lists</SelectItem>
                    </>
                  ) : (
                    <>
                      <SelectItem value="aadhar">1. Aadhar Card</SelectItem>
                      <SelectItem value="pan">2. PAN Card</SelectItem>
                      <SelectItem value="dl">3. Driving License</SelectItem>
                      <SelectItem value="voter_id">4. Voter ID</SelectItem>
                      <SelectItem value="joining_form">5. Joining Duty Form</SelectItem>
                      <SelectItem value="police_verification">6. Police Verification</SelectItem>
                    </>
                  )}
                </SelectContent>
              </Select>
            </div>

            {/* Document Number & Title */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-on-surface">Document / Policy No.</Label>
                <Input
                  value={formData.docNumber}
                  onChange={(e) => setFormData(prev => ({ ...prev, docNumber: e.target.value }))}
                  placeholder="e.g. POL-99214 or RC-123"
                  required
                  className="h-10 rounded-xl bg-surface-container-low border-0 font-mono text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-on-surface">Valid Till / Expiry</Label>
                <Input
                  type="date"
                  value={formData.validTill}
                  onChange={(e) => setFormData(prev => ({ ...prev, validTill: e.target.value }))}
                  className="h-10 rounded-xl bg-surface-container-low border-0 text-xs font-bold"
                />
              </div>
            </div>

            {/* Issuing Authority */}
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-on-surface">Issuing Authority / Insurer</Label>
              <Input
                value={formData.authority}
                onChange={(e) => setFormData(prev => ({ ...prev, authority: e.target.value }))}
                placeholder="e.g. ICICI Lombard or Indore RTO"
                className="h-10 rounded-xl bg-surface-container-low border-0 text-xs"
              />
            </div>

            {/* File Upload Box */}
            <div className="space-y-1.5 pt-1">
              <Label className="text-xs font-bold text-on-surface">Upload Document File (PDF / JPG / PNG)</Label>
              <div className="border-2 border-dashed border-outline/20 rounded-2xl p-4 text-center hover:bg-surface-container-low transition-colors">
                {formData.frontUrl ? (
                  <div className="flex items-center justify-between">
                    <span className="text-emerald-600 font-bold text-xs flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" /> File Uploaded Ready
                    </span>
                    <label className="cursor-pointer text-primary font-bold hover:underline text-xs">
                      Change File
                      <input type="file" className="hidden" accept="image/*,application/pdf" onChange={handleFileUpload} />
                    </label>
                  </div>
                ) : (
                  <label className="cursor-pointer flex flex-col items-center gap-2">
                    <Upload className="w-6 h-6 text-on-surface-variant/40" />
                    <span className="text-xs font-bold text-on-surface">
                      {uploading ? 'Uploading to secure vault...' : 'Click to select document file'}
                    </span>
                    <span className="text-[10px] text-on-surface-variant font-medium">Max size: 10MB</span>
                    <input type="file" className="hidden" accept="image/*,application/pdf" onChange={handleFileUpload} disabled={uploading} />
                  </label>
                )}
              </div>
            </div>

            {/* Submit */}
            <div className="pt-2 flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setShowUploadModal(false)}
                className="h-10 rounded-xl text-xs font-bold"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="h-10 rounded-xl bg-primary hover:bg-primary/90 text-white font-bold text-xs px-5 shadow-md shadow-primary/20"
              >
                Save Document
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
