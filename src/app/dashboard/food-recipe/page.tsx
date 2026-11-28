'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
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
  Printer
} from 'lucide-react'



import { Badge } from '@/components/ui/badge'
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

export default function FoodRecipePage() {
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [loading, setLoading] = useState(true)
  const isInitialLoad = useRef(true)
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [saving, setSaving] = useState(false)
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null)
  const [viewingRecipe, setViewingRecipe] = useState<Recipe | null>(null)
  const [showViewSheet, setShowViewSheet] = useState(false)
  
  // Servings scale state
  const [servingsCount, setServingsCount] = useState<number>(1)

  useEffect(() => {
    if (viewingRecipe) {
      setServingsCount(1)
    }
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
      setRecipes(mergeWithMock('recipes', data, isDemo))
      isInitialLoad.current = false
    } catch (error) {
      console.error('Failed to fetch recipes:', error)
      setRecipes(mergeWithMock('recipes', []))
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
            <div class="description">${recipe.description}</div>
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
    <div className="space-y-8 animate-in fade-in duration-700">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2 text-sm font-semibold text-primary shadow-sm mb-4">
            <ChefHat className="h-4 w-4" /> Cloud Kitchen
          </div>
          <h1 className="text-4xl font-black text-on-surface tracking-tight">Food Recipes</h1>
          <p className="text-on-surface-variant/60 max-w-2xl mt-2 font-medium">
            Manage your kitchen's intellectual property. Research, refine, and document the perfect measurements and cooking techniques.
          </p>
        </div>
        
        <Sheet open={showAddDialog} onOpenChange={(open) => {
          setShowAddDialog(open)
          if (!open) resetForm()
        }}>
          <SheetTrigger asChild>
            <Button 
              onClick={resetForm}
              className="rounded-2xl h-14 px-8 bg-primary hover:bg-primary-dim text-white font-black uppercase tracking-widest text-xs shadow-lg shadow-primary/25 transition-all active:scale-[0.98]"
            >
              <Plus className="mr-2 h-5 w-5" />
              New Recipe
            </Button>
          </SheetTrigger>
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

        {/* View Recipe Detail Sheet */}
        <Sheet open={showViewSheet} onOpenChange={setShowViewSheet}>
          <SheetContent side="right" className="sm:max-w-xl border-l border-outline/10 bg-surface shadow-2xl overflow-y-auto p-0">
            <SheetHeader className="sr-only">
              <SheetTitle>Recipe Details</SheetTitle>
              <SheetDescription>View complete instructions, method, best practices and packaging steps for this recipe.</SheetDescription>
            </SheetHeader>
            {viewingRecipe && (
              <div className="flex flex-col h-full">
                <div className="aspect-video relative overflow-hidden shrink-0">
                  {viewingRecipe.image ? (
                    <img src={viewingRecipe.image} alt={viewingRecipe.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-surface-container-high flex items-center justify-center">
                      <UtensilsCrossed className="h-16 w-16 text-on-surface-variant/20" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-surface via-transparent to-transparent" />
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    onClick={() => setShowViewSheet(false)}
                    className="absolute top-6 right-6 h-10 w-10 rounded-full bg-white/20 backdrop-blur-md text-white hover:bg-white/40 border-0"
                  >
                    <X className="h-5 w-5" />
                  </Button>
                </div>

                <div className="p-6 sm:p-10 space-y-6 sm:space-y-8 flex-1">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                      <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-[10px] font-black text-primary uppercase tracking-widest mb-4">
                        Secret Recipe
                      </div>
                      <h2 className="text-2xl sm:text-4xl font-black text-on-surface tracking-tight leading-tight">{viewingRecipe.title}</h2>
                    </div>
                    <Button 
                      onClick={() => exportRecipePDF(viewingRecipe)}
                      className="rounded-2xl h-11 px-5 bg-emerald-600 hover:bg-emerald-700 text-white font-black uppercase tracking-widest text-[10px] shadow-lg shadow-emerald-600/20 transition-all hover:scale-105 shrink-0 flex items-center gap-2 w-full sm:w-auto justify-center"
                    >
                      <Printer className="h-4 w-4" /> Export Hindi PDF
                    </Button>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    {viewingRecipe.fields.map((field, idx) => (
                      <div key={idx} className="bg-surface-container-low p-4 rounded-3xl border border-outline/5">
                        <p className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant/40 mb-1">{field.label}</p>
                        <p className="text-sm font-bold text-on-surface">{field.value}</p>
                      </div>
                    ))}
                  </div>

                  {/* Dynamic Portion & Ingredient Cost Scaler */}
                  <div className="p-6 rounded-[2.5rem] bg-primary/5 border border-primary/10 space-y-6">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                      <div>
                        <h3 className="text-xs font-black uppercase tracking-[0.2em] text-primary flex items-center gap-2">
                          <Calculator className="h-4 w-4 text-primary" /> Portion & Ingredient Scaler
                        </h3>
                        <p className="text-[9px] font-bold text-on-surface-variant/50 uppercase mt-1 tracking-wider">
                          Perfect measurement scaling optimized for {viewingRecipe.title}
                        </p>
                      </div>
                      
                      {/* Portion Counter Controls */}
                      <div className="flex items-center bg-white/60 dark:bg-black/20 p-1.5 rounded-2xl border border-outline/5 shrink-0">
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => setServingsCount(prev => Math.max(1, prev - 1))}
                          className="h-8 w-8 rounded-xl text-on-surface-variant hover:text-primary transition-all shrink-0 animate-none hover:bg-transparent"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </Button>
                        <span className="text-sm font-black text-on-surface px-4 text-center min-w-[2.5rem]">
                          {servingsCount} {servingsCount === 1 ? 'Person' : 'People'}
                        </span>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => setServingsCount(prev => prev + 1)}
                          className="h-8 w-8 rounded-xl text-on-surface-variant hover:text-primary transition-all shrink-0 animate-none hover:bg-transparent"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>

                    {/* Ingredients Table */}
                    <div className="bg-surface rounded-3xl border border-outline/5 overflow-hidden shadow-sm">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-surface-container-low/50 border-b border-outline/5 text-[9px] font-black uppercase tracking-wider text-on-surface-variant/40">
                              <th className="py-3 px-4">Ingredient Spec</th>
                              <th className="py-3 px-4 text-right">Base / Portion</th>
                              <th className="py-3 px-4 text-right">Scaled Total</th>
                              <th className="py-3 px-4 text-right">Est Cost</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-outline/5 font-bold text-on-surface">
                            {getIngredientsForRecipe(viewingRecipe.title, servingsCount).map((ing, idx) => (
                              <tr key={idx} className="hover:bg-surface-container-low/30 transition-colors">
                                <td className="py-2.5 px-4 font-semibold text-on-surface-variant">{ing.name}</td>
                                <td className="py-2.5 px-4 text-right text-on-surface-variant/60">{ing.baseQty}{ing.unit}</td>
                                <td className="py-2.5 px-4 text-right text-primary font-black">{ing.scaledQty}{ing.unit}</td>
                                <td className="py-2.5 px-4 text-right text-emerald-600 font-extrabold">₹{ing.totalCost.toFixed(1)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Operational Metrics summary */}
                    <div className="grid grid-cols-2 gap-4 pt-2">
                      <div className="bg-white/40 dark:bg-black/10 p-3 rounded-2xl border border-outline/5">
                        <span className="text-[9px] font-black uppercase tracking-wider text-on-surface-variant/40 block">Total Batch weight</span>
                        <span className="text-xs font-black text-on-surface mt-1 block">
                          {(getIngredientsForRecipe(viewingRecipe.title, servingsCount).reduce((acc, i) => acc + i.scaledQty, 0) / 1000).toFixed(2)} kg
                        </span>
                      </div>
                      <div className="bg-white/40 dark:bg-black/10 p-3 rounded-2xl border border-outline/5">
                        <span className="text-[9px] font-black uppercase tracking-wider text-on-surface-variant/40 block">Est. Cost to Procure</span>
                        <span className="text-xs font-black text-emerald-600 mt-1 block">
                          ₹{getIngredientsForRecipe(viewingRecipe.title, servingsCount).reduce((acc, i) => acc + i.totalCost, 0).toFixed(0)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <h3 className="text-xs font-black uppercase tracking-[0.2em] text-primary">Instructions & Method</h3>
                    {viewingRecipe.descriptions && viewingRecipe.descriptions.length > 0 ? (
                      <div className="space-y-6">
                        {viewingRecipe.descriptions.map((block, idx) => (
                          <div key={idx} className="space-y-3 p-5 rounded-[2rem] bg-surface-container-low border border-outline/5">
                            {block.title && (
                              <h4 className="text-sm font-black text-primary uppercase tracking-wider">{block.title}</h4>
                            )}
                            <div className="text-on-surface-variant leading-relaxed font-medium text-sm">
                              {renderStepText(block.text)}
                            </div>
                            {block.image && (
                              <div className="mt-3 aspect-video rounded-2xl overflow-hidden border border-outline/5 shadow-md">
                                <img src={block.image} alt={block.title || 'Instruction Image'} className="w-full h-full object-cover hover:scale-105 transition-transform duration-500" />
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-on-surface-variant leading-relaxed font-medium">
                        {renderStepText(viewingRecipe.description)}
                      </div>
                    )}
                  </div>

                  {/* Dos and Don'ts Display */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
                    {viewingRecipe.dos?.some(d => d.trim()) && (
                      <div className="space-y-4">
                        <h3 className="text-xs font-black uppercase tracking-[0.2em] text-emerald-500 flex items-center gap-2">
                           <CheckCircle className="h-3 w-3" /> Best Practices (Dos)
                        </h3>
                        <div className="space-y-3">
                          {viewingRecipe.dos.filter(d => d.trim()).map((item, idx) => (
                            <div key={idx} className="flex gap-3 p-3 rounded-2xl bg-emerald-50/30 border border-emerald-100/20 text-xs font-bold text-emerald-900 leading-tight">
                               <div className="h-4 w-4 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0 text-[10px]">✓</div>
                               {item}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {viewingRecipe.donts?.some(d => d.trim()) && (
                      <div className="space-y-4">
                        <h3 className="text-xs font-black uppercase tracking-[0.2em] text-rose-500 flex items-center gap-2">
                           <AlertCircle className="h-3 w-3" /> Critical Redlines (Don'ts)
                        </h3>
                        <div className="space-y-3">
                          {viewingRecipe.donts.filter(d => d.trim()).map((item, idx) => (
                            <div key={idx} className="flex gap-3 p-3 rounded-2xl bg-rose-50/30 border border-rose-100/20 text-xs font-bold text-rose-900 leading-tight">
                               <div className="h-4 w-4 rounded-full bg-rose-500 text-white flex items-center justify-center shrink-0 text-[10px]">×</div>
                               {item}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Dynamic Others SOP Blocks Display */}
                  {viewingRecipe.others && viewingRecipe.others.length > 0 && (
                    <div className="space-y-6 pt-4">
                      <h3 className="text-xs font-black uppercase tracking-[0.2em] text-primary">Other tips, Prep & packaging (Others)</h3>
                      <div className="space-y-4">
                        {viewingRecipe.others.map((block, idx) => (
                          <div key={idx} className="space-y-3 p-5 rounded-[2rem] bg-surface-container-low border border-outline/5 relative">
                            <div className="flex justify-between items-start gap-4">
                              <h4 className="text-sm font-black text-primary uppercase tracking-wider">{block.title}</h4>
                              {block.videoUrl && (
                                <a 
                                  href={block.videoUrl} 
                                  target="_blank" 
                                  rel="noopener noreferrer" 
                                  className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-primary bg-primary/10 hover:bg-primary/20 px-2.5 py-1 rounded-full transition-all"
                                >
                                  <Youtube className="h-3 w-3" /> YouTube Video
                                </a>
                              )}
                            </div>
                            <div className="text-on-surface-variant leading-relaxed font-medium text-sm">
                              {renderStepText(block.text)}
                            </div>
                            {block.image && (
                              <div className="mt-3 aspect-video rounded-2xl overflow-hidden border border-outline/5 shadow-md">
                                <img src={block.image} alt={block.title} className="w-full h-full object-cover hover:scale-105 transition-transform duration-500" />
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Video Tutorials Display */}
                  {viewingRecipe.videos?.some(v => v.url.trim()) && (
                    <div className="space-y-4 pt-6">
                      <h3 className="text-xs font-black uppercase tracking-[0.2em] text-primary flex items-center gap-2">
                         <Youtube className="h-3 w-3" /> Video Masterclasses
                      </h3>
                      <div className="grid grid-cols-1 gap-3">
                        {viewingRecipe.videos.filter(v => v.url.trim()).map((video, idx) => (
                          <a 
                            key={idx} 
                            href={video.url} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="flex items-center justify-between p-4 rounded-2xl bg-surface-container-low hover:bg-primary/5 border border-outline/5 hover:border-primary/20 transition-all group"
                          >
                            <div className="flex items-center gap-4">
                               <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-all">
                                  <Youtube className="h-5 w-5" />
                               </div>
                               <div>
                                  <p className="text-xs font-black text-on-surface">{video.label || 'Tutorial Reference'}</p>
                                  <p className="text-[10px] font-bold text-on-surface-variant/40 mt-0.5">Click to view on YouTube</p>
                               </div>
                            </div>
                            <Link className="h-4 w-4 text-on-surface-variant/20 group-hover:text-primary transition-colors" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="p-8 border-t border-outline/5 bg-surface-container-lowest flex gap-3">
                  <Button 
                    onClick={() => {
                      setShowViewSheet(false)
                      editRecipe(viewingRecipe)
                    }}
                    className="flex-1 h-14 rounded-2xl bg-primary text-white font-black uppercase tracking-widest text-xs shadow-lg shadow-primary/20"
                  >
                    <Pencil className="mr-2 h-4 w-4" /> Edit Details
                  </Button>
                  <Button 
                    variant="outline" 
                    onClick={() => setShowViewSheet(false)}
                    className="h-14 px-8 rounded-2xl border-outline/10 font-black uppercase tracking-widest text-[10px]"
                  >
                    Close
                  </Button>
                </div>
              </div>
            )}
          </SheetContent>
        </Sheet>
      </div>

      {/* Recipes Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
        {recipes.map((recipe) => (
          <Card 
            key={recipe._id} 
            onClick={() => {
              setViewingRecipe(recipe)
              setShowViewSheet(true)
            }}
            className="group border-outline/10 bg-surface/50 backdrop-blur-md shadow-md hover:shadow-xl hover:translate-y-[-4px] transition-all duration-500 rounded-3xl overflow-hidden flex flex-col h-full cursor-pointer"
          >
            <div className="h-36 w-full overflow-hidden relative shrink-0">
              {recipe.image ? (
                <img 
                  src={recipe.image} 
                  alt={recipe.title} 
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
              ) : (
                <div className="w-full h-full bg-surface-container-high flex items-center justify-center">
                  <UtensilsCrossed className="h-8 w-8 text-on-surface-variant/20" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent opacity-60" />
              <div className="absolute top-3 right-3 flex gap-1.5 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-300">
                <Button 
                  size="icon" 
                  variant="secondary" 
                  onClick={(e) => {
                    e.stopPropagation()
                    editRecipe(recipe)
                  }}
                  className="h-8 w-8 rounded-full bg-white/90 backdrop-blur-md text-primary hover:bg-primary hover:text-white border-0 shadow-md transition-all active:scale-95"
                >
                  <Pencil className="h-4 w-4" /> 
                </Button>
                <Button 
                  size="icon" 
                  variant="secondary" 
                  onClick={(e) => {
                    e.stopPropagation()
                    setDeletingId(recipe._id)
                    setShowDeleteConfirm(true)
                  }}
                  className="h-8 w-8 rounded-full bg-white/90 backdrop-blur-md text-error hover:bg-error hover:text-white border-0 shadow-md transition-all active:scale-95"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <CardContent className="p-5 flex-1 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between items-start gap-2">
                  <h3 className="text-base font-black text-on-surface tracking-tight group-hover:text-primary transition-colors duration-300 line-clamp-1">{recipe.title}</h3>
                  {recipe.descriptions && recipe.descriptions.length > 0 && (
                    <Badge variant="secondary" className="bg-primary/5 text-primary text-[8px] uppercase font-black tracking-widest px-2 py-0.5 rounded-full shrink-0">
                      {recipe.descriptions.length} {recipe.descriptions.length === 1 ? 'Step' : 'Steps'}
                    </Badge>
                  )}
                </div>
                <p className="text-on-surface-variant/60 text-xs line-clamp-2 font-medium leading-relaxed">
                  {recipe.description}
                </p>
              </div>

              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  {recipe.fields.slice(0, 2).map((field, idx) => (
                    <div key={idx} className="bg-surface-container-low/40 p-2 rounded-xl border border-outline/5 flex flex-col justify-center">
                      <span className="text-[8px] font-black uppercase tracking-wider text-on-surface-variant/40 line-clamp-1">{field.label}</span>
                      <span className="text-[11px] font-bold text-on-surface mt-0.5 truncate">{field.value}</span>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-outline/5">
                  <div className="flex -space-x-1.5">
                    {[1, 2, 3].map(i => (
                      <div key={i} className="h-6 w-6 rounded-full border border-surface bg-primary/10 flex items-center justify-center text-[8px] font-bold text-primary">
                        {String.fromCharCode(64 + i)}
                      </div>
                    ))}
                  </div>
                  
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => {
                      setViewingRecipe(recipe)
                      setShowViewSheet(true)
                    }}
                    className="rounded-lg h-8 px-3 font-black uppercase tracking-wider text-[9px] text-primary hover:bg-primary/10 transition-all"
                  >
                    View Tutorial
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}

        {recipes.length === 0 && (
          <div className="col-span-full py-32 flex flex-col items-center justify-center text-center">
            <div className="h-24 w-24 rounded-full bg-surface-container-low flex items-center justify-center mb-6">
              <UtensilsCrossed className="h-10 w-10 text-on-surface-variant/20" />
            </div>
            <h3 className="text-2xl font-black text-on-surface">No Recipes Found</h3>
            <p className="text-on-surface-variant/60 max-w-sm mt-2 font-medium">
              Start documenting your kitchen's secret sauce by clicking 'New Recipe' above.
            </p>
          </div>
        )}
      </div>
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