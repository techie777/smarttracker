'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { 
  BookOpen, Plus, Trash2, FileText, Download, 
  Search, Eye, Printer, ExternalLink, Calendar, 
  CheckCircle2, AlertCircle, Sparkles, BookMarked, 
  Upload, X, ZoomIn, ZoomOut, Maximize2, ShieldCheck,
  Milk, Wheat, Award
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { cn } from '@/lib/utils'

export interface DairyResearchNote {
  id: string
  title: string
  category: 'आहार व पोषण' | 'रोग व उपचार' | 'बछड़ा पालन' | 'प्रबंधन व तकनीक'
  date: string
  author: string
  content: string
  keyPoints: string[]
}

export interface DairyDocumentPDF {
  id: string
  title: string
  fileName: string
  category: 'वेटरनरी गाइड' | 'आहार चार्ट' | 'टीकाकरण' | 'पशु रसीद व प्रमाण पत्र'
  fileSize: string
  date: string
  fileUrl: string
  description: string
  summaryInHindi: string
}

// 5 आवश्यक वेटरनरी व डेयरी अनुसंधान नोट्स (Practical High-Yield Dairy Notes)
const INITIAL_NOTES: DairyResearchNote[] = [
  {
    id: 'note-1',
    title: 'दूध की मात्रा व फैट (Fat %) बढ़ाने का संतुलित आहार फॉर्मूला',
    category: 'आहार व पोषण',
    date: '2026-11-20',
    author: 'सौरभ सिंह परमार / डेयरी विशेषज्ञ',
    content: `भैंस में 7% से 8% फैट और 10-12 लीटर दूध बनाए रखने के लिए केवल भूसा या केवल हरा चारा पर्याप्त नहीं होता। पशु के वजन और दूध उत्पादन के अनुसार दाना मिश्रण का सही अनुपात होना आवश्यक है।

1. संतुलित दाना मिश्रण (प्रति 100 किलो):
• मक्का / जौ / गेहूं का दलिया: 35 किलो (ऊर्जा के लिए)
• सरसों की खली / बिनौला खल: 35 किलो (प्रोटीन व फैट के लिए)
• गेहूं का चोकर / चना चूरी: 25 किलो (पाचन व फाइबर)
• मिनरल मिक्सचर (विटामिन युक्त): 3 किलो
• साधारण आयोडीन नमक: 2 किलो

2. खिलाने का नियम:
• शरीर रखरखाव के लिए: 1.5 से 2 किलो दाना रोज।
• दूध उत्पादन पर: प्रति 2 लीटर दूध पर 1 किलो अतिरिक्त दाना। (अर्थात 10 लीटर दूध वाली भैंस को रोजाना लगभग 5 से 5.5 किलो दाना देना चाहिए)।
• दाने को पानी में भिगोकर या दलिया बनाकर ही दें।`,
    keyPoints: [
      'बिनौला खल व सरसों खली से दूध में प्राकृतिक फैट बढ़ता है।',
      'प्रतिदिन 50 ग्राम मिनरल मिक्सचर जरूर दें।',
      'दाना हमेशा सुबह और शाम दो भागों में बांटकर दें।'
    ]
  },
  {
    id: 'note-2',
    title: 'हरा चारा, सूखा चारा व साइलेज (Silage) का सही अनुपात',
    category: 'आहार व पोषण',
    date: '2026-11-18',
    author: 'डेयरी अनुसंधान विंग',
    content: `पशु के पेट (Rumen) का स्वास्थ्य तभी सही रहता है जब उसे सूखे चारे और हरे चारे का सही संतुलन मिले। अधिक हरा चारा देने से दस्त हो सकते हैं और केवल सूखा भूसा देने से दूध कम हो जाता है।

1. आदर्श दैनिक चारा मात्रा (प्रति भैंस):
• हरा चारा (बरसीम / नेपियर / ज्वार / मक्का): 20 से 25 किलो प्रतिदिन।
• सूखा चारा (गेहूं का भूसा / कड़बी): 4 से 6 किलो प्रतिदिन।
• चारे को हमेशा कुट्टी काटकर और मिलाकर (TMR - Total Mixed Ration) दें।

2. पानी की उपलब्धता:
• 10 लीटर दूध देने वाली भैंस को दिनभर में 60 से 80 लीटर साफ और ताजा पानी चाहिए।
• दूध निकालने से 1 घंटे पहले पशु को पेट भरकर पानी अवश्य पिलाएं।`,
    keyPoints: [
      'सूखे भूसे को हरे चारे में मिलाकर खिलाने से जुगाली बेहतर होती है।',
      'सड़ा-गला या फफूंद लगा चारा कभी न खिलाएं।'
    ]
  },
  {
    id: 'note-3',
    title: 'थन रोग (Mastitis) से बचाव के 5 सबसे जरूरी नियम',
    category: 'रोग व उपचार',
    date: '2026-11-15',
    author: 'वेटरनरी डॉक्टर परामर्श',
    content: `डेयरी फार्म में सबसे बड़ा आर्थिक नुकसान थन रोग (मस्टाइटिस) से होता है। अगर एक बार थन खराब हो जाए तो भैंस की कीमत आधी रह जाती है।

1. बचाव के 5 स्वर्णिम नियम:
• दूध निकालने के तुरंत बाद पशु को कम से कम 20-30 मिनट तक नीचे न बैठने दें। (दूध निकालने के बाद थन का मुंह खुला रहता है, नीचे बैठने पर कीटाणु अंदर चले जाते हैं। इसके लिए दूध निकालने के बाद तुरंत हरा चारा सामने डाल दें ताकि पशु खड़ा रहकर खाता रहे)।
• थन को दूध निकालने से पहले और बाद में पोटेशियम परमैंगनेट (लाल दवा) या आयोडीन घोल से धोएं।
• पूरा दूध साफ हाथों से अंगूठा अंदर मोड़कर नहीं, बल्कि चारों उंगलियों से मुट्ठी बांधकर निकालें।
• फर्श को सूखा व साफ रखें, फर्श पर चूने का छिड़काव सप्ताह में दो बार अवश्य करें।`,
    keyPoints: [
      'दूध निकालने के बाद पशु को 30 मिनट तक खड़ा रखें।',
      'अंगूठे से दूध निकालने पर थन में गांठ पड़ सकती है, हमेशा मुट्ठी विधि अपनाएं।',
      'दूध में हल्का भी छिछड़ा दिखे तो तुरंत डॉक्टर को दिखाएं।'
    ]
  },
  {
    id: 'note-4',
    title: 'कटड़ी (Female Calf) का पोषण व 2 साल में तैयार करने का प्लान',
    category: 'बछड़ा पालन',
    date: '2026-11-12',
    author: 'सौरभ सिंह परमार',
    content: `हमारी दोनों भैंसों के नीचे 1-1 कटड़ी (मादा बछिया) है। ये दोनों भविष्य की दूध देने वाली भैंस बनेंगी। अगर इन्हें पहले दिन से सही पोषण दिया जाए तो 24 से 28 महीने में ये पहली बार गाभिन होकर तैयार हो जाती हैं।

1. जन्म से 3 महीने तक:
• पहले 3 दिन मां का पहला गाढ़ा दूध (खीस/कोलोस्ट्रम) जरूर पिलाएं।
• प्रतिदिन 1 से 1.5 लीटर दूध नियमित पिलाएं।
• 15 दिन बाद थोड़ा-सा काफ़ स्टार्टर (मुलायम दाना) और नरम हरा चारा सामने रखना शुरू करें।

2. 3 महीने के बाद:
• दूध धीरे-धीरे बंद करें और संतुलित दाना (काफ़ ग्रोथ मील) 1 से 1.5 किलो प्रतिदिन शुरू करें।
• हर 3 महीने में पेट के कीड़े की दवा (Deworming) अनिवार्य रूप से दें।`,
    keyPoints: [
      'कटड़ी फार्म की भविष्य की पूंजी है, दूध पिलाने में कंजूसी न करें।',
      'नियमित कीड़े की दवा देने से बछिया तेजी से बढ़ती है।'
    ]
  },
  {
    id: 'note-5',
    title: 'गर्मी व उमस में भैंस का दूध घटने से रोकने के उपाय',
    category: 'प्रबंधन व तकनीक',
    date: '2026-11-05',
    author: 'डेयरी प्रबंधन केंद्र',
    content: `भैंस का रंग काला होने और पसीने की ग्रंथियां कम होने के कारण उसे गाय की तुलना में गर्मी ज्यादा लगती है। तापमान बढ़ने पर भैंस खाना कम कर देती है और दूध 25-30% तक घट जाता है।

1. गर्मी प्रबंधन के उपाय:
• दिन में 2 बार (दोपहर 12 बजे और शाम 4 बजे) भैंस को ताजे ठंडे पानी से नहलाएं।
• शेड में पंखे या फॉगर्स चालू रखें।
• दिन के तेज धूप के समय भारी दाना देने के बजाय सुबह 5 बजे और रात 8 बजे ठंडे समय चारा-दाना खिलाएं।
• पीने के पानी में थोड़ा नमक और इलेक्ट्रोलाइट या गुड़ का पानी दोपहर में दें।`,
    keyPoints: [
      'दोपहर में नहलाने से भैंस का तनाव कम होता है और दूध बरकरार रहता है।',
      'छायादार व हवादार शेड का तापमान सामान्य से 5 डिग्री कम रहता है।'
    ]
  }
]

// 5 प्रारंभिक रिसर्च व वेटरनरी पीडीएफ दस्तावेज (Preloaded Documents)
const INITIAL_DOCS: DairyDocumentPDF[] = [
  {
    id: 'doc-1',
    title: 'मुर्राह भैंस आहार प्रबंधन व पोषण चार्ट (Murrah Nutrition SOP)',
    fileName: 'Murrah_Buffalo_Nutrition_Guide.pdf',
    category: 'आहार चार्ट',
    fileSize: '2.4 MB',
    date: '2026-11-20',
    fileUrl: '/uploads/Murrah_Buffalo_Nutrition_Guide.pdf',
    description: '10 से 15 लीटर दूध उत्पादन वाली भैंसों के लिए प्रतिदिन सूखा चारा, हरा चारा, खली और खनिज लवण की सम्पूर्ण वैज्ञानिक खुराक तालिका।',
    summaryInHindi: `इस दस्तावेज में भारतीय कृषि अनुसंधान परिषद (ICAR) व राष्ट्रीय डेरी अनुसंधान संस्थान (NDRI) द्वारा अनुशंसित खुराक चार्ट शामिल है। 

मुख्य तालिका:
• शरीर भार: 500-550 किलो
• हरा चारा: 25 किलो (बरसीम / मक्का साइलेज)
• सूखा भूसा: 5 किलो
• दाना मिश्रण: 5.5 किलो (सरसों खली + मक्का + चोकर)
• मिनरल मिक्सचर: 50 ग्राम
• अपेक्षित फैट: 7.2% से 7.8%`
  },
  {
    id: 'doc-2',
    title: 'पशु टीकाकरण व कृमिनाशक स्वास्थ्य कैलेंडर (Vaccination Schedule)',
    fileName: 'Livestock_Vaccination_Deworming_Calendar.pdf',
    category: 'टीकाकरण',
    fileSize: '1.8 MB',
    date: '2026-11-15',
    fileUrl: '/uploads/Livestock_Vaccination_Deworming_Calendar.pdf',
    description: 'गलघोंटू (HS), लंगड़ा बुखार (BQ), खुरपका-मुँहपका (FMD) से बचाव हेतु वार्षिक टीकाकरण समय-सारणी।',
    summaryInHindi: `टीकाकरण कार्यक्रम:
1. गलघोंटू (HS): मानसून से पूर्व (मई-जून)
2. खुरपका-मुँहपका (FMD): वर्ष में दो बार (मार्च व सितंबर)
3. कृमिनाशक (पेट के कीड़े की दवा): हर 3 माह पर मौसम परिवर्तन के समय दवा बदल-बदल कर दें (Albendazole, Fenbendazole, Ivermectin)।`
  },
  {
    id: 'doc-3',
    title: 'संतुलित पशुआहार व साइलेज मेकिंग गाइड (Silage Making SOP)',
    fileName: 'Balanced_Cattle_Feed_Formulation.pdf',
    category: 'आहार चार्ट',
    fileSize: '3.1 MB',
    date: '2026-11-10',
    fileUrl: '/uploads/Balanced_Cattle_Feed_Formulation.pdf',
    description: 'मक्का और ज्वार से गड्ढे में साइलेज (हरे चारे का अचार) तैयार करने की पूरी विधि और लागत बचत फॉर्मूला।',
    summaryInHindi: `साइलेज बनाने की विधि:
• मक्का की फसल जब दाना दूधिया अवस्था में हो (दूधिया भुट्टा), तब कटाई करें।
• 1 से 2 इंच आकार की कुट्टी काटें।
• हवा रहित बंकर में दबा-दबाकर भरें और ऊपर से प्लास्टिक शीट व मिट्टी से 45 दिनों के लिए सील कर दें।
• इससे गर्मियों में जब हरा चारा नहीं होता, तब भी भरपूर पौष्टिक रसीला चारा मिलता है।`
  },
  {
    id: 'doc-4',
    title: 'थन रोग (Mastitis) पहचान व प्राथमिक उपचार नियम',
    fileName: 'Mastitis_Prevention_and_Care.pdf',
    category: 'वेटरनरी गाइड',
    fileSize: '1.5 MB',
    date: '2026-11-05',
    fileUrl: '/uploads/Mastitis_Prevention_and_Care.pdf',
    description: 'कैलिफोर्निया मैस्टाइटिस टेस्ट (CMT) द्वारा थन रोग की शुरुआती पहचान, एंटीबायोटिक व हर्बल स्प्रे उपचार।',
    summaryInHindi: `प्राथमिक उपचार नियम:
• दूध निकालने से पहले थन में सूजन, गर्मी या दर्द की जांच करें।
• स्ट्रिप कप में शुरुआती 2 धार दूध लेकर देखें।
• थन लाल या कड़ा होने पर तुरंत बर्फ की सिकाई करें और पशु चिकित्सक से परामर्श लेकर इंट्रा-मैमरी ट्यूब का प्रयोग करें।`
  },
  {
    id: 'doc-5',
    title: '2 भैंस खरीद रसीद व वेटरनरी स्वास्थ्य प्रमाण पत्र (Herd Records)',
    fileName: 'Herd_Purchase_Receipts_and_Health_Cert.pdf',
    category: 'पशु रसीद व प्रमाण पत्र',
    fileSize: '1.2 MB',
    date: '2026-10-28',
    fileUrl: '/uploads/Herd_Purchase_Receipts_and_Health_Cert.pdf',
    description: 'कुल ₹2,00,000 पूंजी निवेश के तहत खरीदी गई 2 भैंसों व 2 कटड़ियों की खरीद रसीद, स्वास्थ्य फिटनेस व वेटरनरी प्रमाण पत्र।',
    summaryInHindi: `फार्म परिसंपत्ति रिकॉर्ड:
• 1st भैंस: मुर्राह नस्ल (दैनिक 10L दूध) + 1 मादा कटड़ी
• 2nd भैंस: मुर्राह क्रॉस (दैनिक 5-6L दूध) + 1 मादा कटड़ी
• निवेश: ₹2,00,000 (प्रथम शेयर: ₹1,50,000 | द्वितीय शेयर: ₹50,000 सौरभ सिंह परमार)
• स्वास्थ्य स्थिति: पूर्णतः स्वस्थ, टीकाकरण पूर्ण, रोगमुक्त।`
  }
]

export default function DairyLearnPage() {
  const [activeTab, setActiveTab] = useState<'notes' | 'pdfs'>('notes')
  const [notes, setNotes] = useState<DairyResearchNote[]>([])
  const [documents, setDocuments] = useState<DairyDocumentPDF[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  
  // रीडर मोडल स्टेट (In-Browser Document Reader)
  const [readingDoc, setReadingDoc] = useState<DairyDocumentPDF | null>(null)
  const [readingNote, setReadingNote] = useState<DairyResearchNote | null>(null)
  
  // नया नोट मोडल स्टेट
  const [showAddNoteModal, setShowAddNoteModal] = useState(false)
  const [newNote, setNewNote] = useState({
    title: '',
    category: 'आहार व पोषण' as DairyResearchNote['category'],
    author: 'सौरभ सिंह परमार',
    content: '',
    keyPointsText: ''
  })

  // नया PDF अपलोड मोडल स्टेट
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [newDoc, setNewDoc] = useState({
    title: '',
    fileName: '',
    category: 'आहार चार्ट' as DairyDocumentPDF['category'],
    description: '',
    summaryInHindi: '',
    fileUrl: ''
  })
  const [uploading, setUploading] = useState(false)

  // स्थानीय स्टोरेज से लोड करें
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedNotes = localStorage.getItem('smarttracker_dairy_notes_v1')
      const savedDocs = localStorage.getItem('smarttracker_dairy_docs_v1')

      if (savedNotes) {
        try {
          const parsed = JSON.parse(savedNotes)
          if (Array.isArray(parsed) && parsed.length > 0) setNotes(parsed)
          else setNotes(INITIAL_NOTES)
        } catch (e) {
          setNotes(INITIAL_NOTES)
        }
      } else {
        setNotes(INITIAL_NOTES)
        localStorage.setItem('smarttracker_dairy_notes_v1', JSON.stringify(INITIAL_NOTES))
      }

      if (savedDocs) {
        try {
          const parsed = JSON.parse(savedDocs)
          if (Array.isArray(parsed) && parsed.length > 0) setDocuments(parsed)
          else setDocuments(INITIAL_DOCS)
        } catch (e) {
          setDocuments(INITIAL_DOCS)
        }
      } else {
        setDocuments(INITIAL_DOCS)
        localStorage.setItem('smarttracker_dairy_docs_v1', JSON.stringify(INITIAL_DOCS))
      }
    }
  }, [])

  const saveNotes = (updated: DairyResearchNote[]) => {
    setNotes(updated)
    if (typeof window !== 'undefined') {
      localStorage.setItem('smarttracker_dairy_notes_v1', JSON.stringify(updated))
    }
  }

  const saveDocs = (updated: DairyDocumentPDF[]) => {
    setDocuments(updated)
    if (typeof window !== 'undefined') {
      localStorage.setItem('smarttracker_dairy_docs_v1', JSON.stringify(updated))
    }
  }

  // नया नोट जोड़ें
  const handleCreateNote = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newNote.title || !newNote.content) return

    const points = newNote.keyPointsText
      ? newNote.keyPointsText.split('\n').filter(p => p.trim().length > 0)
      : []

    const noteObj: DairyResearchNote = {
      id: `note-${Date.now()}`,
      title: newNote.title,
      category: newNote.category,
      date: new Date().toISOString().split('T')[0],
      author: newNote.author || 'सौरभ सिंह परमार',
      content: newNote.content,
      keyPoints: points
    }

    const updated = [noteObj, ...notes]
    saveNotes(updated)
    setShowAddNoteModal(false)
    setNewNote({
      title: '',
      category: 'आहार व पोषण',
      author: 'सौरभ सिंह परमार',
      content: '',
      keyPointsText: ''
    })
  }

  // फ़ाइल अपलोड हैंडलर
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploading(true)
    const fd = new FormData()
    fd.append('file', file)
    fd.append('category', 'dairy_research_docs')

    try {
      const res = await fetch('/api/upload', { method: 'POST', body: fd })
      const data = await res.json()
      if (res.ok && data.url) {
        setNewDoc(prev => ({
          ...prev,
          fileName: file.name,
          title: prev.title || file.name.replace(/\.[^/.]+$/, ""),
          fileUrl: data.url
        }))
      }
    } catch (err) {
      console.error('Upload failed', err)
    } finally {
      setUploading(false)
    }
  }

  // नया PDF जोड़ें
  const handleAddDocument = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newDoc.title) return

    const docObj: DairyDocumentPDF = {
      id: `doc-${Date.now()}`,
      title: newDoc.title,
      fileName: newDoc.fileName || `${newDoc.title.replace(/\s+/g, '_')}.pdf`,
      category: newDoc.category,
      fileSize: '1.5 MB',
      date: new Date().toISOString().split('T')[0],
      fileUrl: newDoc.fileUrl || '/uploads/sample_dairy_guide.pdf',
      description: newDoc.description || 'डेयरी फार्म अनुसंधान व वेटरनरी दस्तावेज।',
      summaryInHindi: newDoc.summaryInHindi || newDoc.description
    }

    const updated = [docObj, ...documents]
    saveDocs(updated)
    setShowUploadModal(false)
    setNewDoc({
      title: '',
      fileName: '',
      category: 'आहार चार्ट',
      description: '',
      summaryInHindi: '',
      fileUrl: ''
    })
  }

  // फ़िल्टर किए गए नोट्स व दस्तावेज
  const filteredNotes = notes.filter(n => {
    return searchQuery === '' || 
      n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      n.content.toLowerCase().includes(searchQuery.toLowerCase())
  })

  const filteredDocs = documents.filter(d => {
    return searchQuery === '' || 
      d.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.description.toLowerCase().includes(searchQuery.toLowerCase())
  })

  return (
    <div className="space-y-5 max-w-7xl mx-auto pb-12">
      {/* 1. हेडर (Header) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-outline/10">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-on-surface tracking-tight">डेयरी ज्ञान व R&D केंद्र</h1>
            <Badge className="bg-indigo-500/15 text-indigo-600 border-0 text-xs font-bold">
              अनुसंधान व PDF लाइब्रेरी
            </Badge>
          </div>
          <p className="text-xs text-on-surface-variant font-medium mt-0.5">
            पशुआहार फॉर्मूला, वेटरनरी नोट्स व रिसर्च PDF दस्तावेज · सीधे वेब ब्राउज़र में पढ़ें
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'notes' ? (
            <Button
              onClick={() => setShowAddNoteModal(true)}
              className="h-9 rounded-xl bg-primary hover:bg-primary/90 text-white font-bold px-4 text-xs shadow-sm gap-1.5"
            >
              <Plus className="w-4 h-4" /> + नया अनुसंधान नोट लिखें
            </Button>
          ) : (
            <Button
              onClick={() => setShowUploadModal(true)}
              className="h-9 rounded-xl bg-primary hover:bg-primary/90 text-white font-bold px-4 text-xs shadow-sm gap-1.5"
            >
              <Upload className="w-4 h-4" /> + PDF दस्तावेज अपलोड करें
            </Button>
          )}
        </div>
      </div>

      {/* 2. मुख्य टैब व सर्च बार (Tabs & Search) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface rounded-2xl p-2.5 border border-outline/10">
        <div className="flex items-center gap-1.5">
          <Button
            size="sm"
            variant={activeTab === 'notes' ? 'default' : 'ghost'}
            onClick={() => setActiveTab('notes')}
            className={cn(
              "h-8 rounded-xl font-bold text-xs px-3.5 gap-1.5",
              activeTab === 'notes' ? 'bg-primary text-white' : 'text-on-surface-variant'
            )}
          >
            <BookMarked className="w-3.5 h-3.5" /> महत्वपूर्ण नोट्स ({notes.length})
          </Button>

          <Button
            size="sm"
            variant={activeTab === 'pdfs' ? 'default' : 'ghost'}
            onClick={() => setActiveTab('pdfs')}
            className={cn(
              "h-8 rounded-xl font-bold text-xs px-3.5 gap-1.5",
              activeTab === 'pdfs' ? 'bg-primary text-white' : 'text-on-surface-variant'
            )}
          >
            <FileText className="w-3.5 h-3.5" /> PDF व दस्तावेज ({documents.length})
          </Button>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-on-surface-variant/50 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="नोट्स या PDF खोजें..."
            className="h-8 pl-8 text-xs rounded-xl bg-surface-container-low border-0"
          />
        </div>
      </div>

      {/* 3A. महत्वपूर्ण नोट्स सेक्शन (Notes View) */}
      {activeTab === 'notes' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredNotes.map((note) => (
            <div
              key={note.id}
              className="bg-surface rounded-2xl p-5 border border-outline/10 shadow-sm hover:border-primary/30 transition-all flex flex-col justify-between space-y-3.5 group"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <Badge className="bg-primary/10 text-primary border-0 text-[10px] font-bold">
                    {note.category}
                  </Badge>
                  <span className="text-[11px] text-on-surface-variant font-medium flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> {note.date}
                  </span>
                </div>

                <h3 className="text-base font-bold text-on-surface group-hover:text-primary transition-colors leading-snug">
                  {note.title}
                </h3>

                <p className="text-xs text-on-surface-variant line-clamp-3 leading-relaxed">
                  {note.content}
                </p>

                {note.keyPoints && note.keyPoints.length > 0 && (
                  <div className="bg-surface-container-low/70 p-2.5 rounded-xl border border-outline/5 space-y-1 text-[11px]">
                    <span className="font-bold text-on-surface block text-[10px] uppercase text-emerald-700">मुख्य सूत्र:</span>
                    {note.keyPoints.slice(0, 2).map((pt, i) => (
                      <div key={i} className="flex items-start gap-1.5 text-on-surface-variant">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{pt}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-outline/10 flex items-center justify-between">
                <span className="text-[11px] text-on-surface-variant">लेखक: <strong>{note.author}</strong></span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setReadingNote(note)}
                  className="h-8 rounded-lg text-xs font-bold gap-1 text-primary border-primary/20 hover:bg-primary/5"
                >
                  <Eye className="w-3.5 h-3.5" /> पूरा नोट पढ़ें
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 3B. PDF व दस्तावेज लाइब्रेरी (PDF Documents View with In-Browser Reader) */}
      {activeTab === 'pdfs' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredDocs.map((doc) => (
            <div
              key={doc.id}
              className="bg-surface rounded-2xl p-5 border border-outline/10 shadow-sm hover:border-primary/30 transition-all flex flex-col justify-between space-y-3.5 group"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <Badge className="bg-emerald-500/10 text-emerald-700 border-0 text-[10px] font-bold">
                    {doc.category}
                  </Badge>
                  <span className="text-[10px] font-mono text-on-surface-variant">
                    {doc.fileSize}
                  </span>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-600 flex items-center justify-center shrink-0 font-bold text-xs">
                    PDF
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-on-surface group-hover:text-primary transition-colors leading-snug">
                      {doc.title}
                    </h3>
                    <p className="text-[11px] font-mono text-on-surface-variant/70 mt-0.5 truncate max-w-[200px]">
                      {doc.fileName}
                    </p>
                  </div>
                </div>

                <p className="text-xs text-on-surface-variant line-clamp-2 leading-relaxed">
                  {doc.description}
                </p>
              </div>

              <div className="pt-2 border-t border-outline/10 flex items-center justify-between gap-2">
                <Button
                  size="sm"
                  onClick={() => setReadingDoc(doc)}
                  className="h-8 rounded-xl bg-primary hover:bg-primary/90 text-white font-bold text-xs gap-1.5 flex-1"
                >
                  <Eye className="w-3.5 h-3.5" /> दस्तावेज पढ़ें (Read)
                </Button>

                <a
                  href={doc.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  download
                >
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 w-8 p-0 rounded-xl border-outline/20 text-on-surface-variant"
                    title="डाउनलोड करें"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </Button>
                </a>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 4. FULL-SCREEN IN-BROWSER PDF & DOCUMENT READER (वेब ब्राउज़र रीडर) */}
      <Dialog open={!!readingDoc} onOpenChange={(open) => !open && setReadingDoc(null)}>
        <DialogContent 
          className="w-[96vw] max-w-[96vw] sm:max-w-[96vw] md:max-w-[96vw] lg:max-w-[96vw] xl:max-w-[96vw] h-[94vh] max-h-[94vh] rounded-2xl p-0 bg-surface border border-outline/15 shadow-2xl flex flex-col justify-between overflow-hidden gap-0"
          showCloseButton={false}
        >
          {readingDoc && (
            <div className="flex flex-col h-full justify-between overflow-hidden">
              {/* रीडर हेडर बार */}
              <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-outline/10 bg-surface shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-rose-500/10 text-rose-600 flex items-center justify-center shrink-0 font-bold text-xs">
                    PDF
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <DialogTitle className="text-base sm:text-lg font-bold text-on-surface">
                        {readingDoc.title}
                      </DialogTitle>
                      <Badge className="bg-emerald-500/15 text-emerald-600 border-0 text-[10px] font-bold">
                        {readingDoc.category}
                      </Badge>
                    </div>
                    <p className="text-xs text-on-surface-variant font-medium mt-0.5">
                      फ़ाइल: <strong className="font-mono text-on-surface">{readingDoc.fileName}</strong> · आकार: {readingDoc.fileSize}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => window.print()}
                    className="h-8 rounded-xl text-xs font-bold gap-1.5 border-outline/20 hidden sm:inline-flex"
                  >
                    <Printer className="w-3.5 h-3.5 text-primary" /> प्रिंट
                  </Button>

                  <a
                    href={readingDoc.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Button size="sm" variant="outline" className="h-8 rounded-xl text-xs font-bold gap-1.5 border-outline/20">
                      <ExternalLink className="w-3.5 h-3.5 text-primary" /> मूल फ़ाइल
                    </Button>
                  </a>

                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setReadingDoc(null)}
                    className="h-8 w-8 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high ml-1"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {/* मुख्य पढ़ने का कैनवस (In-Browser Interactive Reading Canvas) */}
              <div className="flex-1 w-full min-h-0 overflow-y-auto p-4 sm:p-6 space-y-4 bg-surface text-on-surface">
                <div className="bg-surface-container-low p-4 rounded-xl border border-outline/10 space-y-1.5">
                  <span className="text-xs font-bold text-primary uppercase tracking-wider block">
                    दस्तावेज का संक्षिप्त विवरण:
                  </span>
                  <p className="text-sm font-semibold text-on-surface leading-relaxed">
                    {readingDoc.description}
                  </p>
                </div>

                {/* मुख्य गाइड सामग्री */}
                <div className="bg-surface p-5 sm:p-6 rounded-2xl border border-outline/10 shadow-xs space-y-4">
                  <div className="flex items-center justify-between border-b border-outline/10 pb-2.5">
                    <h3 className="text-lg font-bold text-on-surface flex items-center gap-2">
                      <BookOpen className="w-5 h-5 text-emerald-600" />
                      {readingDoc.title}
                    </h3>
                    <span className="text-xs text-on-surface-variant font-medium">
                      वेटरनरी व अनुसंधान गाइड
                    </span>
                  </div>

                  <div className="text-xs sm:text-sm text-on-surface whitespace-pre-line leading-relaxed font-sans space-y-3">
                    {readingDoc.summaryInHindi}
                  </div>

                  {/* अंतर्निहित पीडीएफ पूर्वावलोकन फ्रेम */}
                  <div className="pt-3 border-t border-outline/10">
                    <div className="h-60 sm:h-72 w-full rounded-xl overflow-hidden bg-slate-950/90 border border-outline/20 flex flex-col items-center justify-center p-4 text-center space-y-2">
                      <FileText className="w-10 h-10 text-rose-500" />
                      <span className="text-xs font-bold text-white">
                        वेब ब्राउज़र इन-लाइन पीडीएफ रेंडरर ({readingDoc.fileName})
                      </span>
                      <p className="text-[11px] text-slate-400 max-w-md">
                        दस्तावेज को सीधे डिजिटल स्वरूप में ब्राउज़ किया जा सकता है।
                      </p>
                      <a
                        href={readingDoc.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Button size="sm" className="h-8 rounded-xl bg-primary text-white font-bold text-xs gap-1.5 mt-2">
                          <ExternalLink className="w-3.5 h-3.5" /> नए टैब में पूरा PDF खोलें
                        </Button>
                      </a>
                    </div>
                  </div>
                </div>
              </div>

              {/* फुटर पट्टी */}
              <div className="flex items-center justify-between px-4 sm:px-6 py-3 border-t border-outline/10 bg-surface shrink-0">
                <span className="text-xs text-on-surface-variant font-medium">
                  डेयरी R&D डिजिटल आर्काइव · सुरक्षित दस्तावेज
                </span>

                <Button
                  size="sm"
                  onClick={() => setReadingDoc(null)}
                  className="h-9 rounded-xl bg-primary hover:bg-primary/90 text-white font-bold px-6 text-xs"
                >
                  बंद करें (Close)
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* 5. FULL-SCREEN IN-BROWSER NOTE READER (पूरा नोट पढ़ने का मोडल) */}
      <Dialog open={!!readingNote} onOpenChange={(open) => !open && setReadingNote(null)}>
        <DialogContent 
          className="w-[92vw] max-w-[92vw] sm:max-w-3xl h-[90vh] max-h-[90vh] rounded-2xl p-0 bg-surface border border-outline/15 shadow-2xl flex flex-col justify-between overflow-hidden gap-0"
          showCloseButton={false}
        >
          {readingNote && (
            <div className="flex flex-col h-full justify-between overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-outline/10 bg-surface shrink-0">
                <div>
                  <Badge className="bg-primary/10 text-primary border-0 text-[10px] font-bold mb-1">
                    {readingNote.category}
                  </Badge>
                  <DialogTitle className="text-lg sm:text-xl font-bold text-on-surface">
                    {readingNote.title}
                  </DialogTitle>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    लेखक: <strong>{readingNote.author}</strong> · तारीख: {readingNote.date}
                  </p>
                </div>

                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setReadingNote(null)}
                  className="h-8 w-8 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>

              {/* स्क्रॉल करने योग्य सामग्री */}
              <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs sm:text-sm text-on-surface leading-relaxed whitespace-pre-line">
                <div className="bg-surface-container-low p-4 sm:p-5 rounded-xl border border-outline/10 font-sans">
                  {readingNote.content}
                </div>

                {readingNote.keyPoints && readingNote.keyPoints.length > 0 && (
                  <div className="bg-emerald-500/5 p-4 rounded-xl border border-emerald-500/20 space-y-2">
                    <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider block">
                      अति महत्वपूर्ण ध्यान देने योग्य बातें (Key Highlights):
                    </span>
                    <ul className="space-y-1.5">
                      {readingNote.keyPoints.map((pt, i) => (
                        <li key={i} className="flex items-start gap-2 text-xs text-on-surface">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end px-5 py-3 border-t border-outline/10 bg-surface shrink-0">
                <Button
                  size="sm"
                  onClick={() => setReadingNote(null)}
                  className="h-9 rounded-xl bg-primary text-white font-bold px-6 text-xs"
                >
                  समझ गया (Close)
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* 6. नया अनुसंधान नोट लिखने का मोडल (Roomy Responsive Modal) */}
      <Dialog open={showAddNoteModal} onOpenChange={setShowAddNoteModal}>
        <DialogContent 
          className="w-[92vw] max-w-[92vw] sm:max-w-2xl max-h-[90vh] rounded-2xl p-0 bg-surface border border-outline/15 shadow-2xl flex flex-col justify-between overflow-hidden gap-0"
          showCloseButton={false}
        >
          <div className="px-5 py-3.5 border-b border-outline/10 bg-surface shrink-0 flex items-center justify-between">
            <div>
              <DialogTitle className="text-lg font-bold text-on-surface">
                + नया डेयरी अनुसंधान नोट जोड़ें
              </DialogTitle>
              <DialogDescription className="text-xs text-on-surface-variant font-medium">
                पशुआहार, दूध बढ़ाने के नुस्खे, बीमारी के लक्षण व उपचार के नियम दर्ज करें।
              </DialogDescription>
            </div>

            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowAddNoteModal(false)}
              className="h-8 w-8 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>

          <form onSubmit={handleCreateNote} className="flex-1 overflow-y-auto flex flex-col justify-between">
            <div className="p-5 space-y-3.5 text-xs">
              <div>
                <Label className="text-xs font-bold text-on-surface">नोट का शीर्षक (Title)</Label>
                <Input
                  value={newNote.title}
                  onChange={(e) => setNewNote(p => ({ ...p, title: e.target.value }))}
                  placeholder="उदा. दूध में फैट बढ़ाने का दाना फॉर्मूला"
                  required
                  className="h-9 rounded-xl bg-surface-container-low border-0 mt-1 font-bold text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs font-bold text-on-surface">श्रेणी (Category)</Label>
                  <select
                    value={newNote.category}
                    onChange={(e) => setNewNote(p => ({ ...p, category: e.target.value as any }))}
                    className="w-full h-9 rounded-xl bg-surface-container-low border-0 text-xs font-bold mt-1 px-3"
                  >
                    <option value="आहार व पोषण">आहार व पोषण</option>
                    <option value="रोग व उपचार">रोग व उपचार</option>
                    <option value="बछड़ा पालन">बछड़ा पालन</option>
                    <option value="प्रबंधन व तकनीक">प्रबंधन व तकनीक</option>
                  </select>
                </div>

                <div>
                  <Label className="text-xs font-bold text-on-surface">लेखक / परामर्शदाता</Label>
                  <Input
                    value={newNote.author}
                    onChange={(e) => setNewNote(p => ({ ...p, author: e.target.value }))}
                    className="h-9 rounded-xl bg-surface-container-low border-0 mt-1 text-xs"
                  />
                </div>
              </div>

              <div>
                <Label className="text-xs font-bold text-on-surface">नोट का विस्तृत विवरण (Content)</Label>
                <textarea
                  value={newNote.content}
                  onChange={(e) => setNewNote(p => ({ ...p, content: e.target.value }))}
                  placeholder="यहाँ पूरा फॉर्मूला, मात्रा व नियम विस्तार से लिखें..."
                  rows={5}
                  required
                  className="w-full rounded-xl bg-surface-container-low border-0 p-3 text-xs mt-1"
                />
              </div>

              <div>
                <Label className="text-xs font-bold text-on-surface">मुख्य बिंदु (Key Points - प्रति पंक्ति 1 बिंदु)</Label>
                <textarea
                  value={newNote.keyPointsText}
                  onChange={(e) => setNewNote(p => ({ ...p, keyPointsText: e.target.value }))}
                  placeholder="प्रतिदिन 50 ग्राम मिनरल मिक्सचर दें&#10;दूध निकालने के बाद 30 मिनट तक बैठाएं नहीं"
                  rows={2}
                  className="w-full rounded-xl bg-surface-container-low border-0 p-3 text-xs mt-1 font-mono"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-outline/10 bg-surface shrink-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowAddNoteModal(false)}
                className="h-9 rounded-xl text-xs font-bold"
              >
                रद्द करें
              </Button>
              <Button
                type="submit"
                className="h-9 rounded-xl bg-primary text-white font-bold px-5 text-xs shadow-sm"
              >
                नोट सुरक्षित करें
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* 7. नया PDF अपलोड करने का मोडल (Roomy Responsive Modal) */}
      <Dialog open={showUploadModal} onOpenChange={setShowUploadModal}>
        <DialogContent 
          className="w-[92vw] max-w-[92vw] sm:max-w-xl max-h-[90vh] rounded-2xl p-0 bg-surface border border-outline/15 shadow-2xl flex flex-col justify-between overflow-hidden gap-0"
          showCloseButton={false}
        >
          <div className="px-5 py-3.5 border-b border-outline/10 bg-surface shrink-0 flex items-center justify-between">
            <div>
              <DialogTitle className="text-lg font-bold text-on-surface">
                + नया PDF / वेटरनरी दस्तावेज अपलोड करें
              </DialogTitle>
              <DialogDescription className="text-xs text-on-surface-variant font-medium">
                वेटरनरी गाइड, टीकाकरण चार्ट या रसीद अपलोड करें।
              </DialogDescription>
            </div>

            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowUploadModal(false)}
              className="h-8 w-8 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>

          <form onSubmit={handleAddDocument} className="flex-1 overflow-y-auto flex flex-col justify-between">
            <div className="p-5 space-y-3.5 text-xs">
              <div>
                <Label className="text-xs font-bold text-on-surface">दस्तावेज का नाम (Title)</Label>
                <Input
                  value={newDoc.title}
                  onChange={(e) => setNewDoc(p => ({ ...p, title: e.target.value }))}
                  placeholder="उदा. भैंस आहार पोषण गाइड 2026"
                  required
                  className="h-9 rounded-xl bg-surface-container-low border-0 mt-1 font-bold text-xs"
                />
              </div>

              <div>
                <Label className="text-xs font-bold text-on-surface">श्रेणी (Category)</Label>
                <select
                  value={newDoc.category}
                  onChange={(e) => setNewDoc(p => ({ ...p, category: e.target.value as any }))}
                  className="w-full h-9 rounded-xl bg-surface-container-low border-0 text-xs font-bold mt-1 px-3"
                >
                  <option value="आहार चार्ट">आहार चार्ट</option>
                  <option value="वेटरनरी गाइड">वेटरनरी गाइड</option>
                  <option value="टीकाकरण">टीकाकरण</option>
                  <option value="पशु रसीद व प्रमाण पत्र">पशु रसीद व प्रमाण पत्र</option>
                </select>
              </div>

              <div>
                <Label className="text-xs font-bold text-on-surface">संक्षिप्त विवरण (Description)</Label>
                <Input
                  value={newDoc.description}
                  onChange={(e) => setNewDoc(p => ({ ...p, description: e.target.value }))}
                  placeholder="दस्तावेज में क्या जानकारी है..."
                  className="h-9 rounded-xl bg-surface-container-low border-0 mt-1 text-xs"
                />
              </div>

              {/* फ़ाइल चयन */}
              <div className="space-y-1">
                <Label className="text-xs font-bold text-on-surface">PDF फ़ाइल चुनें</Label>
                <div className="border-2 border-dashed border-outline/20 rounded-xl p-4 text-center hover:bg-surface-container-low transition-colors">
                  {newDoc.fileName ? (
                    <div className="flex items-center justify-between">
                      <span className="text-emerald-600 font-bold text-xs flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" /> {newDoc.fileName}
                      </span>
                      <label className="cursor-pointer text-primary font-bold hover:underline text-xs">
                        बदलें
                        <input type="file" className="hidden" accept="application/pdf,image/*" onChange={handleFileUpload} />
                      </label>
                    </div>
                  ) : (
                    <label className="cursor-pointer flex flex-col items-center gap-1.5">
                      <Upload className="w-5 h-5 text-on-surface-variant/40" />
                      <span className="text-xs font-bold text-on-surface">
                        {uploading ? 'अपलोड हो रहा है...' : 'PDF फ़ाइल चुनने के लिए यहाँ क्लिक करें'}
                      </span>
                      <span className="text-[10px] text-on-surface-variant">अधिकतम 15 MB (PDF, JPG, PNG)</span>
                      <input type="file" className="hidden" accept="application/pdf,image/*" onChange={handleFileUpload} />
                    </label>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-outline/10 bg-surface shrink-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowUploadModal(false)}
                className="h-9 rounded-xl text-xs font-bold"
              >
                रद्द करें
              </Button>
              <Button
                type="submit"
                className="h-9 rounded-xl bg-primary text-white font-bold px-5 text-xs shadow-sm"
              >
                अपलोड व सुरक्षित करें
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
