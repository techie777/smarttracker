'use client'

import { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import { 
  Sheet, 
  SheetContent, 
  SheetDescription, 
  SheetHeader, 
  SheetTitle, 
  SheetTrigger 
} from '@/components/ui/sheet'
import { 
  Plus, 
  Minus,
  Calculator,
  Trash2, 
  ChefHat, 
  UtensilsCrossed, 
  Clock, 
  Users, 
  Flame, 
  Image as ImageIcon,
  Save,
  PlusCircle,
  X,
  Pencil,
  Play as Youtube,
  CheckCircle,
  AlertCircle,
  Link,
  Printer,
  ArrowLeft,
  Sparkles,
  ExternalLink
} from 'lucide-react'



import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { useSyncRegistry } from '@/hooks/use-sync'
import { mergeWithMock } from '@/lib/mock-cache'

interface DescriptionBlock {
  title: string
  text: string
  image?: string
}

interface OtherBlock {
  title: string
  text: string
  image?: string
  videoUrl?: string
}

interface RecipeField {
  label: string
  value: string
}

interface RecipeVideo {
  label: string
  url: string
}

interface Recipe {
  _id: string
  title: string
  description: string
  image: string
  fields: RecipeField[]
  dos: string[]
  donts: string[]
  videos: RecipeVideo[]
  descriptions?: DescriptionBlock[]
  others?: OtherBlock[]
  createdAt: string
}

const renderStepText = (text: string) => {
  if (!text) return null;
  const lines = text.split('\n');
  let currentList: { type: 'ol' | 'ul'; items: string[] } | null = null;
  const elements: React.ReactNode[] = [];

  const flushList = (key: number) => {
    if (currentList) {
      if (currentList.type === 'ol') {
        elements.push(
          <ol key={`list-${key}`} className="list-decimal pl-6 my-2 space-y-1 font-medium text-sm text-on-surface-variant leading-relaxed">
            {currentList.items.map((item, itemIdx) => (
              <li key={itemIdx}>{item}</li>
            ))}
          </ol>
        );
      } else {
        elements.push(
          <ul key={`list-${key}`} className="list-disc pl-6 my-2 space-y-1 font-medium text-sm text-on-surface-variant leading-relaxed">
            {currentList.items.map((item, itemIdx) => (
              <li key={itemIdx}>{item}</li>
            ))}
          </ul>
        );
      }
      currentList = null;
    }
  };

  lines.forEach((line, index) => {
    const trimmed = line.trim();
    const numberedMatch = trimmed.match(/^(\d+)\.\s*(.*)$/);
    const bulletMatch = trimmed.match(/^([-*•])\s*(.*)$/);

    if (numberedMatch) {
      if (currentList && currentList.type !== 'ol') {
        flushList(index);
      }
      if (!currentList) {
        currentList = { type: 'ol', items: [] };
      }
      currentList.items.push(numberedMatch[2]);
    } else if (bulletMatch) {
      if (currentList && currentList.type !== 'ul') {
        flushList(index);
      }
      if (!currentList) {
        currentList = { type: 'ul', items: [] };
      }
      currentList.items.push(bulletMatch[2]);
    } else {
      flushList(index);
      if (trimmed) {
        elements.push(
          <p key={index} className="mb-2 leading-relaxed text-sm font-medium text-on-surface-variant">
            {line}
          </p>
        );
      }
    }
  });

  flushList(lines.length);
  return elements;
};

const formatPdfStepText = (text: string): string => {
  if (!text) return '';
  const lines = text.split('\n');
  let currentList: { type: 'ol' | 'ul'; items: string[] } | null = null;
  let html = '';

  const flushList = () => {
    if (currentList) {
      if (currentList.type === 'ol') {
        html += `<ol style="margin: 8px 0; padding-left: 20px; font-size: 13px; color: #43474e;">${currentList.items.map(item => `<li style="list-style-type: decimal; margin-bottom: 4px; padding-left: 0; color: #43474e;">${item}</li>`).join('')}</ol>`;
      } else {
        html += `<ul style="margin: 8px 0; padding-left: 20px; font-size: 13px; color: #43474e;">${currentList.items.map(item => `<li style="list-style-type: disc; margin-bottom: 4px; padding-left: 0; color: #43474e;">${item}</li>`).join('')}</ul>`;
      }
      currentList = null;
    }
  };

  lines.forEach(line => {
    const trimmed = line.trim();
    const numberedMatch = trimmed.match(/^(\d+)\.\s*(.*)$/);
    const bulletMatch = trimmed.match(/^([-*•])\s*(.*)$/);

    if (numberedMatch) {
      if (currentList && currentList.type !== 'ol') {
        flushList();
      }
      if (!currentList) {
        currentList = { type: 'ol', items: [] };
      }
      currentList.items.push(numberedMatch[2]);
    } else if (bulletMatch) {
      if (currentList && currentList.type !== 'ul') {
        flushList();
      }
      if (!currentList) {
        currentList = { type: 'ul', items: [] };
      }
      currentList.items.push(bulletMatch[2]);
    } else {
      flushList();
      if (trimmed) {
        html += `<p style="margin-bottom: 8px; font-size: 13px; color: #43474e; line-height: 1.7;">${line}</p>`;
      }
    }
  });

  flushList();
  return html;
};

const getIngredientsForRecipe = (title: string, servings: number) => {
  const isPasta = title.toLowerCase().includes('pasta') || title.includes('पास्ता')
  const isButterChicken = title.toLowerCase().includes('butter chicken') || title.includes('makhani')

  if (isPasta) {
    return [
      { name: 'Penne / Macaroni Pasta (पेने या मैकरोनी पास्ता)', baseQty: 80, unit: 'g', costPerUnit: 0.15 },
      { name: 'Onion (बारीक कटा प्याज)', baseQty: 30, unit: 'g', costPerUnit: 0.04 },
      { name: 'Bell Pepper / Shimla Mirch (शिमला मिर्च)', baseQty: 30, unit: 'g', costPerUnit: 0.10 },
      { name: 'Carrot (कटी हुई गाजर)', baseQty: 20, unit: 'g', costPerUnit: 0.06 },
      { name: 'Sweet Corn (स्वीट कॉर्न)', baseQty: 15, unit: 'g', costPerUnit: 0.12 },
      { name: 'Fresh Ginger-Garlic Paste (अदरक-लहसुन पेस्ट)', baseQty: 5, unit: 'g', costPerUnit: 0.20 },
      { name: 'Tomato Puree (ताजा टमाटर प्यूरी)', baseQty: 80, unit: 'g', costPerUnit: 0.05 },
      { name: 'Schezwan Sauce - Secret (सेजवान सॉस)', baseQty: 15, unit: 'g', costPerUnit: 0.25 },
      { name: 'Red Chili Sauce (रेड चिली सॉस)', baseQty: 5, unit: 'g', costPerUnit: 0.20 },
      { name: 'Tomato Ketchup (टोमैटो केचप)', baseQty: 15, unit: 'g', costPerUnit: 0.10 },
      { name: 'Garam Masala (गरम मसाला)', baseQty: 2, unit: 'g', costPerUnit: 0.50 },
      { name: 'Chili Flakes & Oregano (चिली फ्लेक्स/ओरिगेनो)', baseQty: 2, unit: 'g', costPerUnit: 0.80 },
      { name: 'Amul Butter (अमूल बटर)', baseQty: 15, unit: 'g', costPerUnit: 0.40 },
      { name: 'Grated Mozzarella Cheese (मोजरेला चीज)', baseQty: 25, unit: 'g', costPerUnit: 0.50 },
    ].map(item => ({
      ...item,
      scaledQty: item.baseQty * servings,
      totalCost: item.baseQty * servings * item.costPerUnit
    }))
  }

  if (isButterChicken) {
    return [
      { name: 'Boneless Chicken (चिकन boneless)', baseQty: 150, unit: 'g', costPerUnit: 0.28 },
      { name: 'Fresh Curd / Yogurt (ताजा दही)', baseQty: 40, unit: 'g', costPerUnit: 0.05 },
      { name: 'Ginger-Garlic Paste (अदरक-लहसुन पेस्ट)', baseQty: 10, unit: 'g', costPerUnit: 0.20 },
      { name: 'Kashmiri Chili Powder (कश्मीरी मिर्च)', baseQty: 4, unit: 'g', costPerUnit: 0.40 },
      { name: 'Lemon Juice (नींबू का रस)', baseQty: 5, unit: 'ml', costPerUnit: 0.30 },
      { name: 'Amul Butter (अमूल बटर)', baseQty: 30, unit: 'g', costPerUnit: 0.40 },
      { name: 'Fresh Tomato Puree (टमाटर प्यूरी)', baseQty: 100, unit: 'g', costPerUnit: 0.05 },
      { name: 'Cashew Nut Paste (काजू पेस्ट)', baseQty: 15, unit: 'g', costPerUnit: 0.80 },
      { name: 'Heavy Whipping Cream (ताजा क्रीम)', baseQty: 25, unit: 'ml', costPerUnit: 0.30 },
      { name: 'Kasturi Methi (कसूरी मेथी)', baseQty: 1, unit: 'g', costPerUnit: 1.00 },
      { name: 'Honey / Sugar (शहद/चीनी)', baseQty: 2.5, unit: 'g', costPerUnit: 0.20 },
      { name: 'Garam Masala (गरम मसाला)', baseQty: 1, unit: 'g', costPerUnit: 0.50 }
    ].map(item => ({
      ...item,
      scaledQty: item.baseQty * servings,
      totalCost: item.baseQty * servings * item.costPerUnit
    }))
  }

  return [
    { name: 'Main Protein / Base Ingredient', baseQty: 120, unit: 'g', costPerUnit: 0.20 },
    { name: 'Fresh Veggies / Aromatics', baseQty: 60, unit: 'g', costPerUnit: 0.08 },
    { name: 'House Sauce Blend / Puree', baseQty: 80, unit: 'g', costPerUnit: 0.12 },
    { name: 'Butter / Oil Emulsion', baseQty: 15, unit: 'g', costPerUnit: 0.35 },
    { name: 'Secret Spice Premix', baseQty: 5, unit: 'g', costPerUnit: 0.60 }
  ].map(item => ({
    ...item,
    scaledQty: item.baseQty * servings,
    totalCost: item.baseQty * servings * item.costPerUnit
  }))
}

const CATEGORY_TABS = [
  { id: 'all', label: 'सभी श्रेणियां', icon: '🍽️' },
  { id: 'फास्ट फूड व पास्ता', label: 'फास्ट फूड व पास्ता', icon: '🍝' },
  { id: 'मेनकोर्स व ग्रेवी', label: 'मेनकोर्स व ग्रेवी', icon: '🍛' },
  { id: 'विशेष रेसिपी', label: 'अन्य विशेष रेसिपी', icon: '✨' },
]

const getCategory = (title: string) => {
  if (!title) return 'विशेष रेसिपी'
  const t = title.toLowerCase()
  if (t.includes('pasta') || t.includes('पास्ता') || t.includes('noodle') || t.includes('pizza') || t.includes('burger') || t.includes('sandwich') || t.includes('fast food') || t.includes('मसाला पास्ता')) {
    return 'फास्ट फूड व पास्ता'
  }
  if (t.includes('chicken') || t.includes('makhani') || t.includes('paneer') || t.includes('curry') || t.includes('dal') || t.includes('gravy') || t.includes('biryani') || t.includes('rice') || t.includes('roti') || t.includes('मखनी')) {
    return 'मेनकोर्स व ग्रेवी'
  }
  return 'विशेष रेसिपी'
}

const getCleanDescription = (recipe: Recipe) => {
  if (!recipe.description) return 'क्लाउड किचन मानकीकृत रेसिपी, सटीक सामग्री नाप व चरणबद्ध कुकिंग गाइड।'
  const firstLine = recipe.description.split('\n')[0].trim()
  if (firstLine.match(/^\d+\.\s/)) {
    return 'क्लाउड किचन मानकीकृत रेसिपी, सटीक सामग्री नाप व चरणबद्ध कुकिंग गाइड।'
  }
  return recipe.description.split('\n\n')[0].trim()
}

export default function FoodRecipePage() {
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [loading, setLoading] = useState(true)
  const isInitialLoad = useRef(true)
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [saving, setSaving] = useState(false)
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null)
  const [viewingRecipe, setViewingRecipe] = useState<Recipe | null>(null)
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [activeDetailTab, setActiveDetailTab] = useState<'steps' | 'ingredients' | 'tips' | 'sop'>('steps')

  const filteredRecipes = useMemo(() => {
    if (selectedCategory === 'all') return recipes
    return recipes.filter(r => getCategory(r.title) === selectedCategory)
  }, [recipes, selectedCategory])
  
  // Servings scale state
  const [servingsCount, setServingsCount] = useState<number>(1)

  useEffect(() => {
    if (viewingRecipe) {
      setServingsCount(1)
      setActiveDetailTab('steps')
    }
  }, [viewingRecipe])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && viewingRecipe) {
        setViewingRecipe(null)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [viewingRecipe])
  
  // Confirmation state
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    image: '',
    fields: [
      { label: 'Cook Time', value: '' },
      { label: 'Servings', value: '' }
    ] as RecipeField[],
    dos: [''] as string[],
    donts: [''] as string[],
    videos: [
      { label: 'Whole Tutorial', url: '' },
      { label: 'Recipe Reference', url: '' },
      { label: 'Vegetable Chopping', url: '' },
      { label: 'Decoration Video', url: '' }
    ] as RecipeVideo[],
    descriptions: [
      { title: '', text: '', image: '' }
    ] as DescriptionBlock[],
    others: [] as OtherBlock[]
  })


  const fetchRecipes = useCallback(async () => {
    if (isInitialLoad.current) {
      setLoading(true)
    }
    try {
      const res = await fetch('/api/recipes')
      const data = await res.json()
      const isDemo = res.headers.get('X-Is-Demo-Data') === 'true'
      const merged = mergeWithMock('recipes', data, isDemo)
      setRecipes(merged)
      isInitialLoad.current = false
    } catch (error) {
      console.error('Failed to fetch recipes:', error)
      const merged = mergeWithMock('recipes', [])
      setRecipes(merged)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchRecipes()
  }, [fetchRecipes])

  // SENIOR FIX: Live-Sync Registration
  useSyncRegistry(fetchRecipes, ['recipes'])


  const addField = () => {
    setFormData({
      ...formData,
      fields: [...formData.fields, { label: '', value: '' }]
    })
  }

  const removeField = (index: number) => {
    const newFields = [...formData.fields]
    newFields.splice(index, 1)
    setFormData({ ...formData, fields: newFields })
  }

  const updateField = (index: number, key: 'label' | 'value', val: string) => {
    const newFields = [...formData.fields]
    newFields[index][key] = val
    setFormData({ ...formData, fields: newFields })
  }

  const addDo = () => setFormData({ ...formData, dos: [...formData.dos, ''] })
  const removeDo = (index: number) => {
    const newDos = [...formData.dos]; newDos.splice(index, 1); setFormData({ ...formData, dos: newDos })
  }
  const updateDo = (index: number, val: string) => {
    const newDos = [...formData.dos]; newDos[index] = val; setFormData({ ...formData, dos: newDos })
  }

  const addDont = () => setFormData({ ...formData, donts: [...formData.donts, ''] })
  const removeDont = (index: number) => {
    const newDonts = [...formData.donts]; newDonts.splice(index, 1); setFormData({ ...formData, donts: newDonts })
  }
  const updateDont = (index: number, val: string) => {
    const newDonts = [...formData.donts]; newDonts[index] = val; setFormData({ ...formData, donts: newDonts })
  }

  const addVideo = () => setFormData({ ...formData, videos: [...formData.videos, { label: '', url: '' }] })
  const removeVideo = (index: number) => {
    const newVideos = [...formData.videos]; newVideos.splice(index, 1); setFormData({ ...formData, videos: newVideos })
  }
  const updateVideo = (index: number, key: 'label' | 'url', val: string) => {
    const newVideos = [...formData.videos]; newVideos[index][key] = val; setFormData({ ...formData, videos: newVideos })
  }

  const addDescriptionBlock = () => {
    setFormData({
      ...formData,
      descriptions: [...(formData.descriptions || []), { title: '', text: '', image: '' }]
    })
  }

  const removeDescriptionBlock = (index: number) => {
    const newDescs = [...(formData.descriptions || [])]
    newDescs.splice(index, 1)
    setFormData({ ...formData, descriptions: newDescs })
  }

  const updateDescriptionBlock = (index: number, key: 'title' | 'text' | 'image', val: string) => {
    const newDescs = [...(formData.descriptions || [])]
    if (newDescs[index]) {
      newDescs[index] = { ...newDescs[index], [key]: val }
    }
    setFormData({ ...formData, descriptions: newDescs })
  }

  const addOtherBlock = () => {
    setFormData({
      ...formData,
      others: [...(formData.others || []), { title: '', text: '', image: '', videoUrl: '' }]
    })
  }

  const removeOtherBlock = (index: number) => {
    const newOthers = [...(formData.others || [])]
    newOthers.splice(index, 1)
    setFormData({ ...formData, others: newOthers })
  }

  const updateOtherBlock = (index: number, key: 'title' | 'text' | 'image' | 'videoUrl', val: string) => {
    const newOthers = [...(formData.others || [])]
    if (newOthers[index]) {
      newOthers[index] = { ...newOthers[index], [key]: val }
    }
    setFormData({ ...formData, others: newOthers })
  }

  const handleOtherImageUpload = (e: React.ChangeEvent<HTMLInputElement>, index: number) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onloadend = () => {
      const base64String = reader.result as string
      setFormData(prev => {
        const newOthers = [...(prev.others || [])]
        if (newOthers[index]) {
          newOthers[index] = { ...newOthers[index], image: base64String }
        }
        return { ...prev, others: newOthers }
      })
    }
    reader.readAsDataURL(file)
  }

  const handleOtherImageClear = (index: number) => {
    setFormData(prev => {
      const newOthers = [...(prev.others || [])]
      if (newOthers[index]) {
        newOthers[index] = { ...newOthers[index], image: '' }
      }
      return { ...prev, others: newOthers }
    })
  }

  const renderStepText = (text: string) => {
    if (!text) return null
    const lines = text.split('\n')
    let currentListType: 'ol' | 'ul' | null = null
    let listItems: React.ReactNode[] = []
    const renderedElements: React.ReactNode[] = []

    const flushList = (key: string | number) => {
      if (currentListType === 'ol') {
        renderedElements.push(
          <ol key={`list-ol-${key}`} className="list-decimal pl-6 my-3 space-y-1.5 font-semibold text-on-surface-variant list-outside">
            {listItems}
          </ol>
        )
      } else if (currentListType === 'ul') {
        renderedElements.push(
          <ul key={`list-ul-${key}`} className="list-disc pl-6 my-3 space-y-1.5 font-semibold text-on-surface-variant list-outside">
            {listItems}
          </ul>
        )
      }
      listItems = []
      currentListType = null
    }

    lines.forEach((line, idx) => {
      const trimmed = line.trim()
      if (!trimmed) {
        flushList(idx)
        renderedElements.push(<div key={`br-${idx}`} className="h-2" />)
        return
      }

      const numberMatch = line.match(/^\s*(\d+)\.\s+(.*)/)
      const bulletMatch = line.match(/^\s*[-*•]\s+(.*)/)

      if (numberMatch) {
        if (currentListType !== 'ol') {
          flushList(idx)
          currentListType = 'ol'
        }
        listItems.push(
          <li key={`li-${idx}`} className="pl-1 leading-relaxed">
            {numberMatch[2]}
          </li>
        )
      } else if (bulletMatch) {
        if (currentListType !== 'ul') {
          flushList(idx)
          currentListType = 'ul'
        }
        listItems.push(
          <li key={`li-${idx}`} className="pl-1 leading-relaxed">
            {bulletMatch[1]}
          </li>
        )
      } else {
        flushList(idx)
        renderedElements.push(
          <p key={`p-${idx}`} className="leading-relaxed mb-2 font-medium">
            {line}
          </p>
        )
      }
    })

    flushList('end')
    return <div className="space-y-1">{renderedElements}</div>
  }

  const formatPdfStepText = (text: string) => {
    if (!text) return ''
    const lines = text.split('\n')
    let currentListType: 'ol' | 'ul' | null = null
    let listHtml = ''
    const renderedParts: string[] = []

    const flushList = () => {
      if (currentListType === 'ol') {
        renderedParts.push(`<ol style="list-style-type: decimal; padding-left: 24px; margin: 12px 0;">${listHtml}</ol>`)
      } else if (currentListType === 'ul') {
        renderedParts.push(`<ul style="list-style-type: disc; padding-left: 24px; margin: 12px 0;">${listHtml}</ul>`)
      }
      listHtml = ''
      currentListType = null
    }

    lines.forEach((line) => {
      const trimmed = line.trim()
      if (!trimmed) {
        flushList()
        renderedParts.push('<div style="height: 8px;"></div>')
        return
      }

      const numberMatch = line.match(/^\s*(\d+)\.\s+(.*)/)
      const bulletMatch = line.match(/^\s*[-*•]\s+(.*)/)

      if (numberMatch) {
        if (currentListType !== 'ol') {
          flushList()
          currentListType = 'ol'
        }
        listHtml += `<li style="margin-bottom: 6px; padding-left: 4px; font-weight: 500;">${numberMatch[2]}</li>`
      } else if (bulletMatch) {
        if (currentListType !== 'ul') {
          flushList()
          currentListType = 'ul'
        }
        listHtml += `<li style="margin-bottom: 6px; padding-left: 4px; font-weight: 500;">${bulletMatch[1]}</li>`
      } else {
        flushList()
        renderedParts.push(`<p style="margin-bottom: 8px; font-weight: 500; font-family: 'Noto Sans Devanagari', sans-serif;">${line}</p>`)
      }
    })

    flushList()
    return renderedParts.join('')
  }

  const exportRecipePDF = (recipe: Recipe) => {
    const printWindow = window.open('', '_blank')
    if (!printWindow) return

    const dosList = recipe.dos?.filter(d => d.trim()).map(d => `<li>${d}</li>`).join('') || '<li>कोई निर्देश नहीं</li>'
    const dontsList = recipe.donts?.filter(d => d.trim()).map(d => `<li>${d}</li>`).join('') || '<li>कोई निर्देश नहीं</li>'

    const specs = recipe.fields?.map(f => `
      <div class="spec-card">
        <div class="spec-label">${f.label}</div>
        <div class="spec-value">${f.value}</div>
      </div>
    `).join('') || ''

    const steps = (recipe.descriptions || []).map((step, idx) => {
      const stepImgHtml = step.image 
        ? `<img class="step-img" src="${step.image}" alt="${step.title || 'Step'}" />` 
        : ''
      const stepTitleHtml = step.title 
        ? `<div class="step-title">${step.title}</div>` 
        : `<div class="step-title">चरण ${idx + 1}</div>`
      const stepTextHtml = `<div class="step-text">${formatPdfStepText(step.text)}</div>`
      
      return `
        <div class="step-card">
          ${stepTitleHtml}
          ${stepTextHtml}
          ${stepImgHtml}
        </div>
      `
    }).join('')

    const othersHtml = (recipe.others || []).map((step) => {
      const stepImgHtml = step.image 
        ? `<img class="step-img" src="${step.image}" alt="${step.title || 'Step'}" />` 
        : ''
      const stepTitleHtml = `
        <div class="step-title" style="display: flex; justify-content: space-between; align-items: center;">
          <span>${step.title}</span>
          ${step.videoUrl ? `<span style="font-size: 10px; color: #6750a4; font-weight: bold; background: #f0f4f9; padding: 2px 8px; border-radius: 12px; font-family: sans-serif; text-transform: none;">YouTube Link: ${step.videoUrl}</span>` : ''}
        </div>
      `
      const stepTextHtml = `<div class="step-text">${formatPdfStepText(step.text)}</div>`
      
      return `
        <div class="step-card">
          ${stepTitleHtml}
          ${stepTextHtml}
          ${stepImgHtml}
        </div>
      `
    }).join('')

    const othersSectionHtml = recipe.others && recipe.others.length > 0
      ? `
        <div class="section-title">अन्य महत्वपूर्ण निर्देश व टिप्स (Additional Details)</div>
        <div class="steps-container">
          ${othersHtml}
        </div>
      `
      : ''

    const coverImageHtml = recipe.image 
      ? `<img class="cover-img" src="${recipe.image}" alt="${recipe.title}" />` 
      : ''

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>${recipe.title} - Recipe PDF</title>
        <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;500;700;800;900&family=Outfit:wght@400;600;700;900&display=swap" rel="stylesheet">
        <style>
          * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
          }
          body {
            font-family: 'Outfit', 'Noto Sans Devanagari', sans-serif;
            background: #ffffff;
            color: #1a1c1e;
            line-height: 1.6;
            padding: 40px;
          }
          .container {
            max-width: 800px;
            margin: 0 auto;
          }
          .header {
            text-align: center;
            margin-bottom: 30px;
            border-bottom: 4px solid #6750a4;
            padding-bottom: 20px;
          }
          .logo {
            font-size: 11px;
            font-weight: 900;
            text-transform: uppercase;
            letter-spacing: 0.25em;
            color: #6750a4;
            margin-bottom: 10px;
          }
          .title {
            font-family: 'Noto Sans Devanagari', 'Outfit', sans-serif;
            font-size: 32px;
            font-weight: 900;
            color: #1a1c1e;
            margin-bottom: 10px;
          }
          .description {
            font-size: 14px;
            color: #43474e;
            max-width: 600px;
            margin: 0 auto;
            font-weight: 500;
          }
          .cover-img {
            width: 100%;
            height: 320px;
            object-fit: cover;
            border-radius: 24px;
            margin-bottom: 30px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.08);
          }
          .specs-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
            gap: 15px;
            margin-bottom: 40px;
          }
          .spec-card {
            background: #f0f4f9;
            padding: 15px 20px;
            border-radius: 16px;
            border-left: 4px solid #6750a4;
          }
          .spec-label {
            font-size: 9px;
            font-weight: 900;
            text-transform: uppercase;
            letter-spacing: 0.1em;
            color: #43474e;
            margin-bottom: 4px;
          }
          .spec-value {
            font-size: 14px;
            font-weight: 700;
            color: #1a1c1e;
          }
          .section-title {
            font-family: 'Noto Sans Devanagari', 'Outfit', sans-serif;
            font-size: 18px;
            font-weight: 900;
            text-transform: uppercase;
            letter-spacing: 0.1em;
            color: #6750a4;
            margin-bottom: 20px;
            border-bottom: 1px solid #e1e2ec;
            padding-bottom: 8px;
            page-break-after: avoid;
          }
          .guidelines-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 25px;
            margin-bottom: 40px;
            page-break-inside: avoid;
          }
          .dos-box {
            background: #e8f5e9;
            border-radius: 20px;
            padding: 20px;
            border: 1px solid #c8e6c9;
          }
          .donts-box {
            background: #ffebee;
            border-radius: 20px;
            padding: 20px;
            border: 1px solid #ffcdd2;
          }
          .box-title {
            font-family: 'Noto Sans Devanagari', sans-serif;
            font-size: 14px;
            font-weight: 900;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            margin-bottom: 12px;
          }
          .dos-box .box-title { color: #2e7d32; }
          .donts-box .box-title { color: #c62828; }
          ul {
            list-style-type: none;
          }
          li {
            font-size: 13px;
            margin-bottom: 10px;
            position: relative;
            padding-left: 20px;
            color: #1a1c1e;
            font-weight: 500;
          }
          .dos-box li::before {
            content: "✓";
            position: absolute;
            left: 0;
            color: #2e7d32;
            font-weight: 900;
          }
          .donts-box li::before {
            content: "✗";
            position: absolute;
            left: 0;
            color: #c62828;
            font-weight: 900;
          }
          .steps-container {
            margin-bottom: 40px;
          }
          .step-card {
            background: #faf9fd;
            border: 1px solid #e1e2ec;
            border-radius: 24px;
            padding: 25px;
            margin-bottom: 25px;
            page-break-inside: avoid;
          }
          .step-title {
            font-family: 'Noto Sans Devanagari', sans-serif;
            font-size: 15px;
            font-weight: 900;
            color: #6750a4;
            margin-bottom: 12px;
            text-transform: uppercase;
            letter-spacing: 0.05em;
          }
          .step-text {
            font-family: 'Noto Sans Devanagari', sans-serif;
            font-size: 13px;
            color: #43474e;
            line-height: 1.7;
            margin-bottom: 15px;
            font-weight: 500;
          }
          .step-img {
            width: 100%;
            max-height: 250px;
            object-fit: cover;
            border-radius: 16px;
            border: 1px solid #e1e2ec;
          }
          .footer {
            text-align: center;
            margin-top: 50px;
            border-top: 1px solid #e1e2ec;
            padding-top: 20px;
            font-size: 10px;
            color: #74777f;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.1em;
          }
          @media print {
            body {
              padding: 0;
            }
            .step-card {
              box-shadow: none;
            }
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="logo">SmartTracker Cloud Kitchen SOP</div>
            <div class="title">${recipe.title}</div>
            <div class="description">${getCleanDescription(recipe)}</div>
          </div>
          
          ${coverImageHtml}
          
          <div class="specs-grid">
            ${specs}
          </div>
          
          <div class="section-title">गाइडलाइन्स (Dos & Don'ts)</div>
          <div class="guidelines-grid">
            <div class="dos-box">
              <div class="box-title">क्या करें (Dos)</div>
              <ul>${dosList}</ul>
            </div>
            <div class="donts-box">
              <div class="box-title">क्या न करें (Don'ts)</div>
              <ul>${dontsList}</ul>
            </div>
          </div>
          
          <div class="section-title">पकाने की विधि (Step-by-Step Instructions)</div>
          <div class="steps-container">
            ${steps}
          </div>
          
          ${othersSectionHtml}
          
          <div class="footer">
            © ${new Date().getFullYear()} SmartTracker Cloud Kitchen SOP - Confidential Intellectual Property
          </div>
        </div>
        <script>
          window.onload = function() {
            setTimeout(function() {
              window.print();
            }, 600);
          }
        </script>
      </body>
      </html>
    `)
    printWindow.document.close()
  }

  const handleImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    type: 'cover' | 'step',
    stepIndex?: number
  ) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onloadend = () => {
      const base64String = reader.result as string
      if (type === 'cover') {
        setFormData(prev => ({ ...prev, image: base64String }))
      } else if (type === 'step' && stepIndex !== undefined) {
        setFormData(prev => {
          const newDescs = [...(prev.descriptions || [])]
          if (newDescs[stepIndex]) {
            newDescs[stepIndex] = { ...newDescs[stepIndex], image: base64String }
          }
          return { ...prev, descriptions: newDescs }
        })
      }
    }
    reader.readAsDataURL(file)
  }

  const handleImageClear = (type: 'cover' | 'step', stepIndex?: number) => {
    if (type === 'cover') {
      setFormData(prev => ({ ...prev, image: '' }))
    } else if (type === 'step' && stepIndex !== undefined) {
      const newDescs = [...(formData.descriptions || [])]
      if (newDescs[stepIndex]) {
        newDescs[stepIndex] = { ...newDescs[stepIndex], image: '' }
      }
      setFormData(prev => ({ ...prev, descriptions: newDescs }))
    }
  }


  const editRecipe = (recipe: Recipe) => {
    setEditingRecipe(recipe)
    setFormData({
      title: recipe.title,
      description: recipe.description,
      image: recipe.image,
      fields: [...recipe.fields],
      dos: recipe.dos?.length ? [...recipe.dos] : [''],
      donts: recipe.donts?.length ? [...recipe.donts] : [''],
      videos: recipe.videos?.length ? [...recipe.videos] : [
        { label: 'Whole Tutorial', url: '' },
        { label: 'Recipe Reference', url: '' },
        { label: 'Vegetable Chopping', url: '' },
        { label: 'Decoration Video', url: '' }
      ],
      descriptions: recipe.descriptions?.length 
        ? [...recipe.descriptions] 
        : [{ title: '', text: recipe.description || '', image: '' }],
      others: recipe.others?.length ? [...recipe.others] : []
    })

    setShowAddDialog(true)
  }

  const handleDelete = async () => {
    if (!deletingId) return
    try {
      await fetch(`/api/recipes/${deletingId}`, { method: 'DELETE' })
      setRecipes(recipes.filter(r => r._id !== deletingId))
      setShowDeleteConfirm(false)
      setDeletingId(null)
    } catch (error) {
      console.error('Failed to delete recipe:', error)
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const url = editingRecipe ? `/api/recipes/${editingRecipe._id}` : '/api/recipes'
      const method = editingRecipe ? 'PUT' : 'POST'
      
      const fallbackDesc = formData.descriptions?.map(d => `${d.title ? d.title + '\n' : ''}${d.text}`).join('\n\n') || formData.description;
      const payload = {
        ...formData,
        description: fallbackDesc
      }
      
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      const savedData = await res.json()
      
      if (editingRecipe) {
        setRecipes(recipes.map(r => r._id === editingRecipe._id ? { ...r, ...savedData } : r))
      } else {
        setRecipes([savedData, ...recipes])
      }
      
      setShowAddDialog(false)
      resetForm()
    } catch (error) {
      console.error('Failed to save recipe:', error)
    } finally {
      setSaving(false)
    }
  }

  const resetForm = () => {
    setEditingRecipe(null)
    setFormData({
      title: '',
      description: '',
      image: '',
      fields: [{ label: 'Cook Time', value: '' }, { label: 'Servings', value: '' }],
      dos: [''],
      donts: [''],
      videos: [
        { label: 'Whole Tutorial', url: '' },
        { label: 'Recipe Reference', url: '' },
        { label: 'Vegetable Chopping', url: '' },
        { label: 'Decoration Video', url: '' }
      ],
      descriptions: [{ title: '', text: '', image: '' }],
      others: []
    })
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
        <div className="h-12 w-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
        <p className="text-on-surface-variant/60 font-bold uppercase tracking-widest text-xs">Loading Secret Recipes...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-16">
      <Sheet open={showAddDialog} onOpenChange={(open) => {
        setShowAddDialog(open)
        if (!open) resetForm()
      }}>
          <SheetContent side="right" className="sm:max-w-xl border-l border-outline/10 bg-surface/95 backdrop-blur-xl shadow-2xl overflow-y-auto">
            <SheetHeader className="mb-8">
              <SheetTitle className="text-3xl font-black tracking-tight text-on-surface">
                {editingRecipe ? 'Edit Recipe' : 'Add New Recipe'}
              </SheetTitle>
              <SheetDescription className="text-on-surface-variant/60 font-medium text-base">
                {editingRecipe ? 'Modify the details of your documented recipe.' : 'Document your culinary discovery. Include measurements, temperatures, and shelf life.'}
              </SheetDescription>
            </SheetHeader>
            
            <form onSubmit={handleSave} className="space-y-8 pb-12">
              <div className="space-y-6">
                <div className="space-y-2">
                  <Label className="text-[11px] font-black uppercase tracking-[0.2em] text-on-surface-variant/50 ml-1">Recipe Heading</Label>
                  <Input 
                    placeholder="e.g. Signature Truffle Pasta" 
                    value={formData.title}
                    onChange={e => setFormData({ ...formData, title: e.target.value })}
                    required
                    className="h-14 rounded-2xl bg-surface-container-low border-none focus:ring-2 focus:ring-primary/20 text-on-surface transition-all px-5"
                  />
                </div>

                {/* Dynamic Paragraphs Description Block */}
                <div className="pt-4 border-t border-outline/5">
                  <div className="flex items-center justify-between mb-4">
                    <Label className="text-[11px] font-black uppercase tracking-[0.2em] text-primary">Description & Instructions</Label>
                    <Button 
                      type="button" 
                      variant="ghost" 
                      size="sm" 
                      onClick={addDescriptionBlock}
                      className="text-primary hover:bg-primary/10 rounded-full h-8 px-3 font-bold text-[10px] uppercase tracking-wider"
                    >
                      <Plus className="h-3.5 w-3.5 mr-1.5" /> Add Paragraph
                    </Button>
                  </div>

                  <div className="space-y-4">
                    {formData.descriptions?.map((block, index) => (
                      <div key={index} className="space-y-3 p-4 rounded-2xl bg-surface-container-low border border-outline/5 relative group animate-in slide-in-from-right-2 duration-300">
                        {formData.descriptions.length > 1 && (
                          <Button 
                            type="button" 
                            variant="ghost" 
                            size="icon" 
                            onClick={() => removeDescriptionBlock(index)}
                            className="absolute top-2 right-2 h-8 w-8 rounded-full text-error hover:bg-error/10 opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        )}
                        
                        <div className="space-y-1">
                          <Label className="text-[9px] font-black uppercase tracking-[0.1em] text-on-surface-variant/40 ml-1">Paragraph Title / Step</Label>
                          <Input 
                            placeholder="e.g. 1. The Art of Boiling" 
                            value={block.title}
                            onChange={e => updateDescriptionBlock(index, 'title', e.target.value)}
                            className="h-10 rounded-xl bg-surface border-none focus:ring-2 focus:ring-primary/20 text-xs font-bold px-3.5"
                          />
                        </div>

                        <div className="space-y-1">
                          <Label className="text-[9px] font-black uppercase tracking-[0.1em] text-on-surface-variant/40 ml-1">Instruction Text</Label>
                          <Textarea 
                            placeholder="Detail your instruction or paragraph here..." 
                            value={block.text}
                            onChange={e => updateDescriptionBlock(index, 'text', e.target.value)}
                            required
                            className="min-h-[80px] rounded-xl bg-surface border-none focus:ring-2 focus:ring-primary/20 text-xs transition-all px-3.5 py-2.5 resize-none"
                          />
                        </div>

                        <div className="space-y-1">
                          <Label className="text-[9px] font-black uppercase tracking-[0.1em] text-on-surface-variant/40 ml-1">Step Image (Optional Offline Upload)</Label>
                          {block.image ? (
                            <div className="relative rounded-xl overflow-hidden aspect-video border border-outline/10 shadow-sm group mt-1">
                              <img src={block.image} alt={`Step ${index + 1} Preview`} className="w-full h-full object-cover" />
                              <div className="absolute inset-0 bg-black/45 backdrop-blur-[1px] opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                                <label className="h-8 px-3 rounded-lg bg-white text-primary font-black text-[9px] uppercase tracking-wider flex items-center justify-center cursor-pointer shadow-sm hover:scale-105 transition-transform">
                                  Change
                                  <input 
                                    type="file" 
                                    accept="image/*" 
                                    className="hidden" 
                                    onChange={e => handleImageUpload(e, 'step', index)} 
                                  />
                                </label>
                                <Button 
                                  type="button" 
                                  variant="ghost" 
                                  onClick={() => handleImageClear('step', index)} 
                                  className="h-8 px-3 rounded-lg bg-error text-white font-black text-[9px] uppercase tracking-wider shadow-sm hover:scale-105 transition-transform hover:bg-error/90 p-0"
                                >
                                  Remove
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <label className="flex flex-col items-center justify-center aspect-video rounded-xl bg-surface border border-dashed border-outline/20 hover:border-primary/50 transition-all cursor-pointer group py-4 mt-1">
                              <div className="h-8 w-8 rounded-full bg-primary/10 text-primary flex items-center justify-center group-hover:scale-110 transition-transform mb-2">
                                <ImageIcon className="h-4 w-4" />
                              </div>
                              <p className="text-[9px] font-black uppercase tracking-wider text-on-surface">Upload Step Image</p>
                              <input 
                                type="file" 
                                accept="image/*" 
                                className="hidden" 
                                onChange={e => handleImageUpload(e, 'step', index)} 
                              />
                            </label>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-[11px] font-black uppercase tracking-[0.2em] text-on-surface-variant/50 ml-1">Recipe Cover Image (Offline Upload)</Label>
                  {formData.image ? (
                    <div className="relative rounded-2xl overflow-hidden aspect-video border border-outline/10 shadow-lg group">
                      <img src={formData.image} alt="Cover Preview" className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/45 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                        <label className="h-10 px-4 rounded-xl bg-white text-primary font-bold text-xs uppercase tracking-wider flex items-center justify-center cursor-pointer shadow-md hover:scale-105 transition-transform">
                          Change Image
                          <input 
                            type="file" 
                            accept="image/*" 
                            className="hidden" 
                            onChange={e => handleImageUpload(e, 'cover')} 
                          />
                        </label>
                        <Button 
                          type="button" 
                          variant="ghost" 
                          onClick={() => handleImageClear('cover')} 
                          className="h-10 px-4 rounded-xl bg-error text-white font-bold text-xs uppercase tracking-wider shadow-md hover:scale-105 transition-transform hover:bg-error/90"
                        >
                          Remove
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center aspect-video rounded-2xl bg-surface-container-low border-2 border-dashed border-outline/20 hover:border-primary/50 transition-all cursor-pointer group py-6">
                      <div className="h-12 w-12 rounded-full bg-primary/10 text-primary flex items-center justify-center group-hover:scale-110 transition-transform mb-3">
                        <ImageIcon className="h-6 w-6" />
                      </div>
                      <p className="text-xs font-black uppercase tracking-wider text-on-surface">Upload Cover Photo</p>
                      <p className="text-[10px] font-bold text-on-surface-variant/40 mt-1 uppercase tracking-widest">PNG, JPG, WEBP up to 5MB</p>
                      <input 
                        type="file" 
                        accept="image/*" 
                        className="hidden" 
                        onChange={e => handleImageUpload(e, 'cover')} 
                      />
                    </label>
                  )}
                </div>

                <div className="pt-4 border-t border-outline/5">
                  <div className="flex items-center justify-between mb-6">
                    <Label className="text-[11px] font-black uppercase tracking-[0.2em] text-primary">Technical Specifications</Label>
                    <Button 
                      type="button" 
                      variant="ghost" 
                      size="sm" 
                      onClick={addField}
                      className="text-primary hover:bg-primary/10 rounded-full h-8 px-3 font-bold text-[10px] uppercase tracking-wider"
                    >
                      <PlusCircle className="h-3.5 w-3.5 mr-1.5" /> Add Field
                    </Button>
                  </div>

                  <div className="space-y-3">
                    {formData.fields.map((field, index) => (
                      <div key={index} className="flex gap-2 group animate-in slide-in-from-right-2 duration-300">
                        <Input 
                          placeholder="Label (e.g. Temp)" 
                          value={field.label}
                          onChange={e => updateField(index, 'label', e.target.value)}
                          className="h-12 rounded-xl bg-surface-container-low border-none focus:ring-2 focus:ring-primary/20 text-sm font-bold"
                        />
                        <Input 
                          placeholder="Value (e.g. 180°C)" 
                          value={field.value}
                          onChange={e => updateField(index, 'value', e.target.value)}
                          className="h-12 rounded-xl bg-surface-container-low border-none focus:ring-2 focus:ring-primary/20 text-sm"
                        />
                        <Button 
                          type="button" 
                          variant="ghost" 
                          size="icon" 
                          onClick={() => removeField(index)}
                          className="h-12 w-12 rounded-xl text-error hover:bg-error/10 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Dos and Don'ts */}
                <div className="pt-6 border-t border-outline/5 grid grid-cols-2 gap-6">
                   <div className="space-y-4">
                      <div className="flex items-center justify-between">
                         <Label className="text-[11px] font-black uppercase tracking-[0.2em] text-emerald-500">The Dos (Best Practices)</Label>
                         <Button type="button" variant="ghost" size="sm" onClick={addDo} className="text-emerald-500 hover:bg-emerald-50 rounded-full h-6 w-6 p-0"><PlusCircle className="h-3.5 w-3.5" /></Button>
                      </div>
                      <div className="space-y-2">
                         {formData.dos.map((item, idx) => (
                           <div key={idx} className="flex gap-2 group">
                              <Input 
                                placeholder="Do..." 
                                value={item} 
                                onChange={e => updateDo(idx, e.target.value)}
                                className="h-10 rounded-xl bg-emerald-50/50 border-none text-xs font-medium"
                              />
                              <Button type="button" variant="ghost" size="sm" onClick={() => removeDo(idx)} className="h-10 w-8 p-0 text-emerald-200 hover:text-emerald-500 opacity-0 group-hover:opacity-100 transition-opacity"><X className="h-3.5 w-3.5" /></Button>
                           </div>
                         ))}
                      </div>
                   </div>
                   <div className="space-y-4">
                      <div className="flex items-center justify-between">
                         <Label className="text-[11px] font-black uppercase tracking-[0.2em] text-rose-500">The Don'ts (Avoid These)</Label>
                         <Button type="button" variant="ghost" size="sm" onClick={addDont} className="text-rose-500 hover:bg-rose-50 rounded-full h-6 w-6 p-0"><PlusCircle className="h-3.5 w-3.5" /></Button>
                      </div>
                      <div className="space-y-2">
                         {formData.donts.map((item, idx) => (
                           <div key={idx} className="flex gap-2 group">
                              <Input 
                                placeholder="Don't..." 
                                value={item} 
                                onChange={e => updateDont(idx, e.target.value)}
                                className="h-10 rounded-xl bg-rose-50/50 border-none text-xs font-medium"
                              />
                              <Button type="button" variant="ghost" size="sm" onClick={() => removeDont(idx)} className="h-10 w-8 p-0 text-rose-200 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity"><X className="h-3.5 w-3.5" /></Button>
                           </div>
                         ))}
                      </div>
                   </div>
                </div>

                {/* Video Tutorials */}
                 <div className="pt-6 border-t border-outline/5">
                    <div className="flex items-center justify-between mb-4">
                       <Label className="text-[11px] font-black uppercase tracking-[0.2em] text-primary flex items-center gap-2"><Youtube className="h-3.5 w-3.5" /> Video Tutorial Library</Label>
                       <Button type="button" variant="ghost" size="sm" onClick={addVideo} className="text-primary hover:bg-primary/5 rounded-full h-8 px-3 font-bold text-[10px] uppercase tracking-wider"><PlusCircle className="h-3.5 w-3.5 mr-1.5" /> Add Video Reference</Button>
                    </div>
                    <div className="space-y-3">
                       {formData.videos.map((video, idx) => (
                         <div key={idx} className="grid grid-cols-5 gap-2 group p-4 rounded-2xl bg-surface-container-low/50 border border-transparent hover:border-primary/20 transition-all">
                            <div className="col-span-2">
                               <Label className="text-[9px] font-black text-on-surface-variant/40 uppercase mb-1.5 block">Tutorial Title</Label>
                               <Input 
                                 placeholder="e.g. Whole Tutorial" 
                                 value={video.label}
                                 onChange={e => updateVideo(idx, 'label', e.target.value)}
                                 className="h-10 rounded-xl bg-surface border-none text-xs font-bold"
                               />
                            </div>
                            <div className="col-span-2">
                               <Label className="text-[9px] font-black text-on-surface-variant/40 uppercase mb-1.5 block">YouTube Link</Label>
                               <div className="relative">
                                  <Link className="absolute left-3 top-1/2 -translate-y-1/2 h-3 w-3 text-on-surface-variant/30" />
                                  <Input 
                                     placeholder="https://youtu.be/..." 
                                     value={video.url}
                                     onChange={e => updateVideo(idx, 'url', e.target.value)}
                                     className="h-10 rounded-xl bg-surface border-none text-xs pl-8"
                                  />
                               </div>
                            </div>
                            <div className="flex items-end justify-center">
                               <Button type="button" variant="ghost" size="sm" onClick={() => removeVideo(idx)} className="h-10 w-10 text-on-surface-variant/20 hover:text-error rounded-xl"><Trash2 className="h-4 w-4" /></Button>
                            </div>
                         </div>
                       ))}
                    </div>
                 </div>

                {/* Dynamic Others / Tips / Packaging Block */}
                <div className="pt-6 border-t border-outline/5">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <Label className="text-[11px] font-black uppercase tracking-[0.2em] text-primary">Other Tips, Prep & Packaging (Others)</Label>
                      <p className="text-[10px] font-bold text-on-surface-variant/40 mt-0.5 uppercase tracking-wide">Add customized storage, delivery packaging or extra SOP details</p>
                    </div>
                    <Button 
                      type="button" 
                      variant="ghost" 
                      size="sm" 
                      onClick={addOtherBlock}
                      className="text-primary hover:bg-primary/10 rounded-full h-8 px-3 font-bold text-[10px] uppercase tracking-wider shrink-0"
                    >
                      <Plus className="h-3.5 w-3.5 mr-1.5" /> Add Block
                    </Button>
                  </div>

                  <div className="space-y-4">
                    {formData.others?.map((block, index) => (
                      <div key={index} className="space-y-3 p-4 rounded-2xl bg-surface-container-low border border-outline/5 relative group animate-in slide-in-from-right-2 duration-300">
                        <Button 
                          type="button" 
                          variant="ghost" 
                          size="icon" 
                          onClick={() => removeOtherBlock(index)}
                          className="absolute top-2 right-2 h-8 w-8 rounded-full text-error hover:bg-error/10 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                        
                        <div className="space-y-1">
                          <Label className="text-[9px] font-black uppercase tracking-[0.1em] text-on-surface-variant/40 ml-1">Section Title</Label>
                          <Input 
                            placeholder="e.g. How to make tomato puree for long storage" 
                            value={block.title}
                            onChange={e => updateOtherBlock(index, 'title', e.target.value)}
                            required
                            className="h-10 rounded-xl bg-surface border-none focus:ring-2 focus:ring-primary/20 text-xs font-bold px-3.5"
                          />
                        </div>

                        <div className="space-y-1">
                          <Label className="text-[9px] font-black uppercase tracking-[0.1em] text-on-surface-variant/40 ml-1">Description / Instructions</Label>
                          <Textarea 
                            placeholder="Describe how to execute this step..." 
                            value={block.text}
                            onChange={e => updateOtherBlock(index, 'text', e.target.value)}
                            required
                            className="min-h-[80px] rounded-xl bg-surface border-none focus:ring-2 focus:ring-primary/20 text-xs transition-all px-3.5 py-2.5 resize-none"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <Label className="text-[9px] font-black uppercase tracking-[0.1em] text-on-surface-variant/40 ml-1">Video Reference Link (Optional)</Label>
                            <Input 
                              placeholder="e.g. YouTube Video Link" 
                              value={block.videoUrl || ''}
                              onChange={e => updateOtherBlock(index, 'videoUrl', e.target.value)}
                              className="h-10 rounded-xl bg-surface border-none focus:ring-2 focus:ring-primary/20 text-xs px-3.5"
                            />
                          </div>

                          <div className="space-y-1">
                            <Label className="text-[9px] font-black uppercase tracking-[0.1em] text-on-surface-variant/40 ml-1">Reference Image (Optional Offline)</Label>
                            {block.image ? (
                              <div className="relative rounded-xl overflow-hidden aspect-video border border-outline/10 shadow-sm group">
                                <img src={block.image} alt="Block Preview" className="w-full h-full object-cover" />
                                <div className="absolute inset-0 bg-black/45 backdrop-blur-[1px] opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                                  <label className="h-7 px-2 rounded bg-white text-primary font-black text-[9px] uppercase tracking-wider flex items-center justify-center cursor-pointer shadow-sm hover:scale-105 transition-transform">
                                    Change
                                    <input 
                                      type="file" 
                                      accept="image/*" 
                                      className="hidden" 
                                      onChange={e => handleOtherImageUpload(e, index)} 
                                    />
                                  </label>
                                  <Button 
                                    type="button" 
                                    variant="ghost" 
                                    onClick={() => handleOtherImageClear(index)} 
                                    className="h-7 px-2 rounded bg-error text-white font-black text-[9px] uppercase tracking-wider shadow-sm hover:scale-105 transition-transform hover:bg-error/90 p-0"
                                  >
                                    Remove
                                  </Button>
                                </div>
                              </div>
                            ) : (
                              <label className="flex flex-col items-center justify-center aspect-video rounded-xl bg-surface border border-dashed border-outline/20 hover:border-primary/50 transition-all cursor-pointer group py-2">
                                <div className="h-6 w-6 rounded-full bg-primary/10 text-primary flex items-center justify-center group-hover:scale-110 transition-transform mb-1">
                                  <ImageIcon className="h-3.5 w-3.5" />
                                </div>
                                <p className="text-[8px] font-black uppercase tracking-wider text-on-surface">Upload Image</p>
                                <input 
                                  type="file" 
                                  accept="image/*" 
                                  className="hidden" 
                                  onChange={e => handleOtherImageUpload(e, index)} 
                                />
                              </label>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

              </div>

              <div className="flex flex-col gap-3 pt-6">
                <Button 
                  type="submit" 
                  disabled={saving}
                  className="h-16 rounded-2xl bg-primary hover:bg-primary-dim text-white font-black uppercase tracking-widest text-sm shadow-xl shadow-primary/20 transition-all active:scale-[0.98]"
                >
                  {saving ? 'Archiving Secret...' : <><Save className="mr-2 h-5 w-5" /> Save Recipe</>}
                </Button>
                <Button 
                  type="button" 
                  variant="ghost" 
                  onClick={() => setShowAddDialog(false)}
                  className="h-14 rounded-2xl text-on-surface-variant font-bold uppercase tracking-widest text-[10px]"
                >
                  Discard Changes
                </Button>
              </div>
            </form>
          </SheetContent>
        </Sheet>

      {/* Main Page: Category-Based Card View */}
      <div className="space-y-6 max-w-7xl mx-auto">
        {/* Top Header & Fast Actions */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-surface p-4 sm:p-5 rounded-3xl border border-outline/10 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <ChefHat className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-on-surface tracking-tight">Food Recipes</h1>
                <Badge className="bg-primary/10 text-primary border-primary/20 text-[10px] font-bold">Cloud Kitchen SOP</Badge>
              </div>
              <p className="text-xs text-on-surface-variant/60 font-medium">मानकीकृत रेसिपी, सामग्री अनुपात व किचन संचालन निर्देश</p>
            </div>
          </div>

          <Button 
            onClick={() => {
              resetForm()
              setShowAddDialog(true)
            }}
            className="rounded-xl h-10 px-4 bg-primary hover:bg-primary-dim text-white font-black uppercase tracking-wider text-xs shadow-md shadow-primary/20 shrink-0"
          >
            <Plus className="mr-1.5 h-4 w-4" /> नई रेसिपी जोड़ें
          </Button>
        </div>

        {/* Category Filter Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {CATEGORY_TABS.map((tab) => {
            const count = tab.id === 'all' 
              ? recipes.length 
              : recipes.filter(r => getCategory(r.title) === tab.id).length
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedCategory(tab.id)}
                className={cn(
                  "px-4 py-2 rounded-2xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-2 border",
                  selectedCategory === tab.id
                    ? "bg-primary text-white border-primary shadow-sm shadow-primary/20 font-black"
                    : "bg-surface text-on-surface-variant hover:text-on-surface hover:bg-surface-container border-outline/10"
                )}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
                <span className={cn(
                  "px-2 py-0.5 rounded-full text-[10px] font-black",
                  selectedCategory === tab.id
                    ? "bg-white/20 text-white"
                    : "bg-surface-container-high text-on-surface-variant"
                )}>
                  {count}
                </span>
              </button>
            )
          })}
        </div>

        {/* Recipe Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredRecipes.map((recipe) => {
            const category = getCategory(recipe.title)
            const cookTime = recipe.fields.find(f => f.label.toLowerCase().includes('cook'))?.value || '15-20 min'
            const servings = recipe.fields.find(f => f.label.toLowerCase().includes('serv'))?.value || '1-2'
            const stepCount = recipe.descriptions?.length || 0

            return (
              <Card 
                key={recipe._id} 
                onClick={() => setViewingRecipe(recipe)}
                className="group border border-outline/10 bg-surface shadow-xs hover:shadow-xl hover:border-primary/40 transition-all duration-300 rounded-3xl overflow-hidden flex flex-col h-full cursor-pointer"
              >
                {/* Card Cover Image */}
                <div className="h-48 w-full overflow-hidden relative shrink-0 bg-surface-container-low">
                  {recipe.image ? (
                    <img 
                      src={recipe.image} 
                      alt={recipe.title} 
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <UtensilsCrossed className="h-10 w-10 text-on-surface-variant/20" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />
                  
                  {/* Category Badge over image */}
                  <div className="absolute top-3 left-3">
                    <Badge className="bg-black/60 backdrop-blur-md text-white border-white/20 text-[10px] font-bold px-2.5 py-0.5">
                      {category}
                    </Badge>
                  </div>

                  {/* Edit & Delete over image */}
                  <div className="absolute top-3 right-3 flex gap-1.5 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                    <Button 
                      size="icon" 
                      variant="secondary" 
                      onClick={(e) => {
                        e.stopPropagation()
                        editRecipe(recipe)
                      }}
                      className="h-8 w-8 rounded-full bg-white text-primary hover:bg-primary hover:text-white border-0 shadow-md"
                      title="एडिट रेसिपी"
                    >
                      <Pencil className="h-3.5 w-3.5" /> 
                    </Button>
                    <Button 
                      size="icon" 
                      variant="secondary" 
                      onClick={(e) => {
                        e.stopPropagation()
                        setDeletingId(recipe._id)
                        setShowDeleteConfirm(true)
                      }}
                      className="h-8 w-8 rounded-full bg-white text-error hover:bg-error hover:text-white border-0 shadow-md"
                      title="डिलीट रेसिपी"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>

                  {/* Quick Specs bottom overlay */}
                  <div className="absolute bottom-3 left-3 right-3 flex items-center gap-2 text-white text-[11px] font-bold">
                    <span className="bg-black/50 backdrop-blur-md px-2 py-0.5 rounded-lg flex items-center gap-1 border border-white/10">
                      <Clock className="h-3 w-3 text-primary-200" /> {cookTime}
                    </span>
                    <span className="bg-black/50 backdrop-blur-md px-2 py-0.5 rounded-lg flex items-center gap-1 border border-white/10">
                      <Users className="h-3 w-3 text-emerald-300" /> {servings}
                    </span>
                    {stepCount > 0 && (
                      <span className="bg-black/50 backdrop-blur-md px-2 py-0.5 rounded-lg ml-auto border border-white/10 text-amber-300">
                        {stepCount} चरण
                      </span>
                    )}
                  </div>
                </div>

                {/* Card Content */}
                <CardContent className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <h3 className="text-base font-black text-on-surface tracking-tight group-hover:text-primary transition-colors line-clamp-1">
                      {recipe.title}
                    </h3>
                    <p className="text-on-surface-variant/70 text-xs line-clamp-2 font-medium leading-relaxed">
                      {getCleanDescription(recipe)}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-outline/10 space-y-2.5">
                    <div className="flex items-center justify-between text-[11px] text-on-surface-variant/60 font-semibold">
                      <span>कच्चा माल व माप:</span>
                      <span className="font-bold text-primary">मानकीकृत SOP</span>
                    </div>

                    <Button 
                      onClick={() => setViewingRecipe(recipe)}
                      className="w-full rounded-xl h-10 font-black text-xs bg-primary/10 hover:bg-primary text-primary hover:text-white transition-all gap-1.5 shadow-none"
                    >
                      <span>रेसिपी विवरण व सामग्री देखें</span>
                      <span className="text-base leading-none">→</span>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}

          {filteredRecipes.length === 0 && (
            <div className="col-span-full py-16 flex flex-col items-center justify-center text-center bg-surface rounded-3xl border border-outline/10 p-8">
              <div className="h-16 w-16 rounded-2xl bg-surface-container-low flex items-center justify-center mb-3">
                <UtensilsCrossed className="h-8 w-8 text-on-surface-variant/30" />
              </div>
              <h3 className="text-base font-black text-on-surface">इस श्रेणी में कोई रेसिपी नहीं मिली</h3>
              <p className="text-on-surface-variant/60 max-w-sm mt-1 text-xs font-medium">
                कृपया दूसरी श्रेणी चुनें या नई रेसिपी जोड़ें।
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedCategory('all')}
                className="mt-4 rounded-xl text-xs font-bold"
              >
                सभी श्रेणियां देखें
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* True Full-Page Dedicated View for Recipe Details */}
      {viewingRecipe && (
        <div 
          className="fixed inset-0 z-50 w-full h-full bg-surface flex flex-col overflow-hidden animate-in fade-in duration-200"
        >
          {/* Top Edge-to-Edge Sticky Navigation Bar */}
          <header className="w-full border-b border-outline/10 bg-surface/95 backdrop-blur-md sticky top-0 z-30 shrink-0">
            <div className="max-w-6xl mx-auto px-3 sm:px-6 py-3 sm:py-3.5 flex items-center justify-between gap-2 sm:gap-4">
              {/* Left: Back Button & Title */}
              <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setViewingRecipe(null)}
                  className="rounded-xl h-9 sm:h-10 px-2.5 sm:px-3.5 text-xs font-bold gap-1.5 border-outline/20 hover:bg-primary/10 hover:text-primary transition-all shrink-0"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span className="hidden sm:inline">वापस सभी रेसिपी</span>
                  <span className="sm:hidden">वापस</span>
                </Button>

                <div className="h-4 w-px bg-outline/20 hidden sm:block" />

                <div className="min-w-0 flex items-center gap-2">
                  <Badge className="bg-primary/10 text-primary border-primary/20 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 shrink-0 hidden md:inline-flex">
                    {getCategory(viewingRecipe.title)}
                  </Badge>
                  <h2 className="text-sm sm:text-base md:text-lg font-black text-on-surface truncate">
                    {viewingRecipe.title}
                  </h2>
                </div>
              </div>

              {/* Right: Actions */}
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <Button 
                  onClick={() => exportRecipePDF(viewingRecipe)}
                  size="sm"
                  className="rounded-xl h-9 px-2.5 sm:px-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs gap-1.5 shadow-sm"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Export PDF</span>
                </Button>
                <Button 
                  onClick={() => editRecipe(viewingRecipe)}
                  variant="outline"
                  size="sm"
                  className="rounded-xl h-9 px-2.5 sm:px-3 border-outline/20 hover:bg-primary/10 hover:text-primary font-bold text-xs gap-1.5"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">एडिट</span>
                </Button>
                <Button 
                  onClick={() => setViewingRecipe(null)}
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9 rounded-full bg-surface-container-high text-on-surface hover:bg-error/10 hover:text-error transition-colors"
                  title="बंद करें (Close)"
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>
            </div>

            {/* Mobile Sub-Header specs bar */}
            <div className="max-w-6xl mx-auto px-4 pb-2 flex md:hidden items-center gap-2 text-[11px] font-bold text-on-surface-variant/70 overflow-x-auto no-scrollbar">
              <span className="bg-primary/10 text-primary px-2 py-0.5 rounded text-[10px] font-black shrink-0">
                {getCategory(viewingRecipe.title)}
              </span>
              <span>⏱️ {viewingRecipe.fields.find(f => f.label.toLowerCase().includes('cook'))?.value || '15 min'}</span>
              <span>•</span>
              <span>👥 {viewingRecipe.fields.find(f => f.label.toLowerCase().includes('serv'))?.value || '1-2'}</span>
              <span>•</span>
              <span className="text-primary font-bold">📋 {viewingRecipe.descriptions?.length || 0} स्टेप्स</span>
            </div>

            {/* Navigation Tabs Bar */}
            <div className="border-t border-outline/10 bg-surface-container-low/90 backdrop-blur-xs">
              <div className="max-w-6xl mx-auto px-3 sm:px-6 flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar py-2">
                <button
                  type="button"
                  onClick={() => setActiveDetailTab('steps')}
                  className={cn(
                    "px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 sm:gap-2 shrink-0",
                    activeDetailTab === 'steps'
                      ? "bg-primary text-white shadow-xs font-black"
                      : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container"
                  )}
                >
                  <span>👨‍🍳</span>
                  <span>1. विधि (Step-by-Step)</span>
                  <span className={cn(
                    "px-1.5 py-0.2 rounded-full text-[10px] font-black",
                    activeDetailTab === 'steps' ? "bg-white/20 text-white" : "bg-surface-container-high text-on-surface-variant"
                  )}>
                    {viewingRecipe.descriptions?.length || 0}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveDetailTab('ingredients')}
                  className={cn(
                    "px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 sm:gap-2 shrink-0",
                    activeDetailTab === 'ingredients'
                      ? "bg-primary text-white shadow-xs font-black"
                      : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container"
                  )}
                >
                  <span>📋</span>
                  <span>2. सामग्री व नाप (Scaler)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveDetailTab('tips')}
                  className={cn(
                    "px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 sm:gap-2 shrink-0",
                    activeDetailTab === 'tips'
                      ? "bg-primary text-white shadow-xs font-black"
                      : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container"
                  )}
                >
                  <span>💡</span>
                  <span>3. सीक्रेट टिप्स व सावधानियां</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveDetailTab('sop')}
                  className={cn(
                    "px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 sm:gap-2 shrink-0",
                    activeDetailTab === 'sop'
                      ? "bg-primary text-white shadow-xs font-black"
                      : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container"
                  )}
                >
                  <span>📦</span>
                  <span>4. पैकेजिंग व वीडियो</span>
                </button>
              </div>
            </div>
          </header>

          {/* Full Page Scrollable Content */}
          <main className="flex-1 overflow-y-auto w-full">
            <div className="max-w-5xl mx-auto px-4 sm:px-6 md:px-8 py-5 sm:py-8 space-y-6">
              {/* Compact Overview Card */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-6 p-4 sm:p-5 rounded-3xl bg-surface-container-low border border-outline/10">
                <div className="w-full sm:w-48 h-48 sm:h-36 rounded-2xl overflow-hidden relative shrink-0 bg-surface shadow-xs">
                  {viewingRecipe.image ? (
                    <img src={viewingRecipe.image} alt={viewingRecipe.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <UtensilsCrossed className="h-8 w-8 text-on-surface-variant/20" />
                    </div>
                  )}
                  <div className="absolute bottom-2 left-2 right-2 bg-black/60 backdrop-blur-xs text-white text-[10px] font-bold px-2.5 py-0.5 rounded-lg text-center">
                    📸 प्रस्तुति स्टैंडर्ड
                  </div>
                </div>

                <div className="flex-1 min-w-0 space-y-2">
                  <h3 className="text-lg sm:text-xl font-black text-on-surface">{viewingRecipe.title}</h3>
                  <p className="text-xs sm:text-sm text-on-surface-variant/80 font-medium leading-relaxed">
                    {getCleanDescription(viewingRecipe)}
                  </p>
                  <div className="flex items-center gap-2 flex-wrap pt-1">
                    {viewingRecipe.fields.map((f, idx) => (
                      <span key={idx} className="bg-surface px-2.5 py-1 rounded-lg text-[11px] font-bold border border-outline/10 text-on-surface">
                        <span className="text-on-surface-variant/60">{f.label}:</span> <span className="text-primary">{f.value}</span>
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Tab 1: Step-by-Step Cooking Instructions */}
              {activeDetailTab === 'steps' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-2 border-b border-outline/10">
                    <h4 className="text-sm font-black uppercase tracking-wider text-on-surface flex items-center gap-2">
                      <UtensilsCrossed className="h-4 w-4 text-primary" /> क्रमवार बनाने की विधि (Step-by-Step Method)
                    </h4>
                    <span className="text-xs font-bold text-on-surface-variant/60">
                      कुल {viewingRecipe.descriptions?.length || 0} स्टेप्स
                    </span>
                  </div>

                  {viewingRecipe.descriptions && viewingRecipe.descriptions.length > 0 ? (
                    <div className="space-y-5">
                      {viewingRecipe.descriptions.map((block, idx) => (
                        <div 
                          key={idx} 
                          className="p-5 sm:p-6 rounded-3xl bg-surface border border-outline/10 shadow-xs space-y-4 hover:border-primary/30 transition-all"
                        >
                          {/* Step Header */}
                          <div className="flex items-start sm:items-center justify-between gap-3 pb-3 border-b border-outline/10 flex-wrap">
                            <div className="flex items-center gap-2.5">
                              <span className="h-7 w-7 rounded-full bg-primary text-white flex items-center justify-center text-xs font-black shrink-0">
                                {idx + 1}
                              </span>
                              <h5 className="text-sm sm:text-base font-black text-on-surface">
                                {block.title || `स्टेप ${idx + 1}`}
                              </h5>
                            </div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-primary bg-primary/10 px-2.5 py-0.5 rounded-full">
                              Step {idx + 1} of {viewingRecipe.descriptions?.length}
                            </span>
                          </div>

                          {/* Left: Image, Right: Text Description */}
                          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                            {block.image ? (
                              <div className="md:col-span-5 w-full">
                                <div className="aspect-[4/3] sm:aspect-video md:aspect-[4/3] w-full rounded-2xl overflow-hidden border border-outline/10 shadow-xs relative group bg-surface-container-low">
                                  <img 
                                    src={block.image} 
                                    alt={block.title || `Step ${idx + 1}`} 
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                                  />
                                  <div className="absolute bottom-2 left-2 bg-black/60 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded-lg">
                                    📸 स्टेप {idx + 1}
                                  </div>
                                </div>
                              </div>
                            ) : null}

                            <div className={cn(
                              "space-y-2",
                              block.image ? "md:col-span-7" : "md:col-span-12"
                            )}>
                              <div className="text-on-surface-variant text-xs sm:text-sm font-medium leading-relaxed">
                                {renderStepText(block.text)}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-6 rounded-3xl bg-surface border border-outline/10 text-on-surface-variant text-sm font-medium leading-relaxed">
                      {renderStepText(viewingRecipe.description)}
                    </div>
                  )}
                </div>
              )}

              {/* Tab 2: Ingredients & Portion Scaler */}
              {activeDetailTab === 'ingredients' && (
                <div className="space-y-5">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 sm:p-5 rounded-3xl bg-surface-container-low border border-outline/10">
                    <div>
                      <h4 className="text-sm font-black uppercase tracking-wider text-primary flex items-center gap-2">
                        <Calculator className="h-4 w-4" /> पोर्शन व नाप स्केलर (Portion Scaler)
                      </h4>
                      <p className="text-[11px] font-semibold text-on-surface-variant/60 mt-0.5">
                        सर्विंग संख्या बदलें — कच्चा माल व लागत अपने आप कैलकुलेट होगी
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <div className="flex items-center gap-1">
                        {[1, 2, 4, 10].map(n => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => setServingsCount(n)}
                            className={cn(
                              "px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all",
                              servingsCount === n
                                ? "bg-primary text-white font-black shadow-xs"
                                : "bg-surface hover:bg-surface-container text-on-surface border border-outline/10"
                            )}
                          >
                            {n}P
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center bg-surface p-1 rounded-xl border border-outline/10">
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => setServingsCount(prev => Math.max(1, prev - 1))}
                          className="h-8 w-8 rounded-lg text-on-surface-variant hover:text-primary"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </Button>
                        <span className="text-xs font-black text-on-surface px-3 min-w-[2.5rem] text-center">
                          {servingsCount} {servingsCount === 1 ? 'प्लेट' : 'प्लेट्स'}
                        </span>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => setServingsCount(prev => prev + 1)}
                          className="h-8 w-8 rounded-lg text-on-surface-variant hover:text-primary"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-3xl border border-outline/10 overflow-hidden bg-surface shadow-xs">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-surface-container-low border-b border-outline/10 text-[10px] font-black uppercase tracking-wider text-on-surface-variant/60">
                            <th className="py-3 px-4">सामग्री (Ingredient)</th>
                            <th className="py-3 px-3 text-right">1 पोर्शन नाप</th>
                            <th className="py-3 px-3 text-right">कुल नाप ({servingsCount} प्लेट)</th>
                            <th className="py-3 px-4 text-right">अनुमानित लागत</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-outline/5 font-semibold text-on-surface">
                          {getIngredientsForRecipe(viewingRecipe.title, servingsCount).map((ing, idx) => (
                            <tr key={idx} className="hover:bg-surface-container-low/50 transition-colors">
                              <td className="py-2.5 px-4 text-on-surface font-medium">{ing.name}</td>
                              <td className="py-2.5 px-3 text-right text-on-surface-variant/60 text-[11px]">{ing.baseQty}{ing.unit}</td>
                              <td className="py-2.5 px-3 text-right text-primary font-black text-xs">{ing.scaledQty}{ing.unit}</td>
                              <td className="py-2.5 px-4 text-right text-emerald-600 font-extrabold text-xs">₹{ing.totalCost.toFixed(1)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:gap-4">
                    <div className="bg-surface-container-low p-4 rounded-3xl border border-outline/10 text-center">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant/60 block">कुल बैच वजन (Total Weight)</span>
                      <span className="text-base sm:text-lg font-black text-on-surface mt-0.5 block">
                        {(getIngredientsForRecipe(viewingRecipe.title, servingsCount).reduce((acc, i) => acc + i.scaledQty, 0) / 1000).toFixed(2)} kg
                      </span>
                    </div>
                    <div className="bg-emerald-50 dark:bg-emerald-950/30 p-4 rounded-3xl border border-emerald-200/50 text-center">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-400 block">कुल सामग्री लागत (Estimated Cost)</span>
                      <span className="text-base sm:text-lg font-black text-emerald-600 dark:text-emerald-400 mt-0.5 block">
                        ₹{getIngredientsForRecipe(viewingRecipe.title, servingsCount).reduce((acc, i) => acc + i.totalCost, 0).toFixed(0)}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 3: Dos & Don'ts */}
              {activeDetailTab === 'tips' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="p-5 sm:p-6 rounded-3xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200/70 space-y-3">
                    <h4 className="text-xs font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-400 flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-emerald-600" /> सर्वोत्तम अभ्यास (The Dos - अवश्य करें)
                    </h4>
                    <div className="space-y-2.5">
                      {(viewingRecipe.dos || []).filter(d => d.trim()).map((item, idx) => (
                        <div key={idx} className="flex items-start gap-2.5 text-xs font-medium text-emerald-950 dark:text-emerald-200 leading-relaxed">
                          <span className="h-4 w-4 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0 text-[10px] font-black mt-0.5">✓</span>
                          <span>{item}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="p-5 sm:p-6 rounded-3xl bg-rose-50/70 dark:bg-rose-950/20 border border-rose-200/70 space-y-3">
                    <h4 className="text-xs font-black uppercase tracking-wider text-rose-800 dark:text-rose-400 flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 text-rose-600" /> सावधानियां व गलतियां (The Don'ts - न करें)
                    </h4>
                    <div className="space-y-2.5">
                      {(viewingRecipe.donts || []).filter(d => d.trim()).map((item, idx) => (
                        <div key={idx} className="flex items-start gap-2.5 text-xs font-medium text-rose-950 dark:text-rose-200 leading-relaxed">
                          <span className="h-4 w-4 rounded-full bg-rose-500 text-white flex items-center justify-center shrink-0 text-[10px] font-black mt-0.5">✗</span>
                          <span>{item}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 4: Packaging SOPs & Video Tutorials */}
              {activeDetailTab === 'sop' && (
                <div className="space-y-6">
                  {viewingRecipe.others && viewingRecipe.others.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="text-sm font-black uppercase tracking-wider text-on-surface flex items-center gap-2">
                        <Sparkles className="h-4 w-4 text-amber-500" /> पैकेजिंग व क्लाउड किचन SOP निर्देश
                      </h4>
                      <div className="space-y-3">
                        {viewingRecipe.others.map((block, idx) => (
                          <div key={idx} className="p-5 rounded-3xl bg-surface border border-outline/10 space-y-3">
                            <div className="flex items-center justify-between gap-3 pb-2 border-b border-outline/10">
                              <h5 className="text-xs sm:text-sm font-black text-primary">{block.title}</h5>
                              {block.videoUrl && (
                                <a href={block.videoUrl} target="_blank" rel="noopener noreferrer" className="text-[10px] font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1">
                                  <Youtube className="h-3 w-3" /> वीडियो लिंक
                                </a>
                              )}
                            </div>
                            
                            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                              {block.image ? (
                                <div className="md:col-span-5 w-full">
                                  <div className="aspect-[4/3] sm:aspect-video md:aspect-[4/3] w-full rounded-2xl overflow-hidden border border-outline/10">
                                    <img src={block.image} alt={block.title} className="w-full h-full object-cover" />
                                  </div>
                                </div>
                              ) : null}
                              <div className={cn("space-y-2", block.image ? "md:col-span-7" : "md:col-span-12")}>
                                <div className="text-xs sm:text-sm text-on-surface-variant font-medium leading-relaxed">
                                  {renderStepText(block.text)}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {viewingRecipe.videos?.some(v => v.url.trim()) && (
                    <div className="space-y-3">
                      <h4 className="text-sm font-black uppercase tracking-wider text-on-surface flex items-center gap-2">
                        <Youtube className="h-4 w-4 text-rose-600" /> वीडियो मास्टरक्लास (Video Tutorials)
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {viewingRecipe.videos.filter(v => v.url.trim()).map((video, idx) => (
                          <a
                            key={idx}
                            href={video.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-3 p-4 rounded-2xl bg-surface border border-outline/10 hover:border-rose-300 hover:shadow-sm transition-all group"
                          >
                            <div className="h-10 w-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center group-hover:bg-rose-600 group-hover:text-white transition-all shrink-0">
                              <Youtube className="h-5 w-5" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-black text-on-surface truncate">{video.label || 'Video Tutorial'}</p>
                              <p className="text-[10px] font-bold text-on-surface-variant/50 flex items-center gap-1 mt-0.5">
                                <span>YouTube पर देखें</span>
                                <ExternalLink className="h-3 w-3" />
                              </p>
                            </div>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </main>

          {/* Bottom Edge-to-Edge Sticky Action Bar */}
          <footer className="w-full border-t border-outline/10 bg-surface/95 backdrop-blur-md px-4 sm:px-6 py-2.5 sm:py-3 shrink-0">
            <div className="max-w-5xl mx-auto flex items-center justify-between gap-3 w-full">
              <div className="text-xs font-bold text-on-surface-variant/60 hidden sm:block">
                SmartTracker Cloud Kitchen Master Recipe SOP
              </div>
              <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto">
                <Button
                  onClick={() => setViewingRecipe(null)}
                  variant="outline"
                  size="sm"
                  className="rounded-xl h-9 sm:h-10 px-4 text-xs font-bold gap-1.5 flex-1 sm:flex-initial"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>वापस रेसिपी लिस्ट</span>
                </Button>
                <Button
                  onClick={() => exportRecipePDF(viewingRecipe)}
                  size="sm"
                  className="rounded-xl h-9 sm:h-10 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs gap-1.5 flex-1 sm:flex-initial"
                >
                  <Printer className="h-4 w-4" />
                  <span>प्रिंट / PDF</span>
                </Button>
              </div>
            </div>
          </footer>
        </div>
      )}
      {/* Delete Confirmation Sheet */}
      <Sheet open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <SheetContent side="bottom" className="h-[280px] border-t bg-surface shadow-2xl rounded-t-[32px]">
          <SheetHeader className="sr-only">
            <SheetTitle>Discard Recipe</SheetTitle>
            <SheetDescription>Permanently remove this recipe from the kitchen records.</SheetDescription>
          </SheetHeader>
          <div className="max-w-md mx-auto h-full flex flex-col justify-center space-y-8 p-6 text-center">
             <div className="space-y-2">
                <h3 className="text-2xl font-black text-on-surface">Discard Recipe?</h3>
                <p className="text-sm font-bold text-on-surface-variant/60">This will permanently delete the secret recipe and its history.</p>
             </div>
             <div className="grid grid-cols-2 gap-4">
                <Button variant="ghost" className="h-14 rounded-2xl font-bold" onClick={() => setShowDeleteConfirm(false)}>
                   Retain Recipe
                </Button>
                <Button className="h-14 rounded-2xl bg-error text-white font-black uppercase tracking-widest text-xs hover:bg-error/90 shadow-lg shadow-error/20" onClick={handleDelete}>
                   Confirm Discard
                </Button>
             </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}