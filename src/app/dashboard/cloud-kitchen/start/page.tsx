'use client'

import { useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { 
  ChefHat, 
  Flame, 
  Clock, 
  CheckCircle,
  TrendingUp,
  ShoppingBag,
  Coffee,
  Sparkles,
  UtensilsCrossed,
  DollarSign,
  ArrowRight,
  BookOpen,
  Pencil
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface DishDetails {
  id: string
  name: string
  category: string
  icon: any
  prepTime: string
  foodCost: number
  sellPrice: number
  description: string
  specifications: string[]
  packaging: string
  checklist: string[]
  theme: string
}

const dishes: DishDetails[] = [
  {
    id: 'pasta',
    name: 'Masala Pasta',
    category: 'Pasta',
    icon: Flame,
    prepTime: '15 Mins',
    foodCost: 35,
    sellPrice: 120,
    description: 'Vibrant street-style comfort food customized for high-volume delivery. Features perfectly parboiled penne tossed in a custom spiced tomato-onion puree with butter emulsion.',
    specifications: [
      'Al Dente Boil SOP: 80-85% cooked in salted water (1% salinity)',
      'Storage: Parboiled pasta oiled and chilled up to 24 hours',
      'Sauce base: Onion-tomato emulsion with custom garam masala and cream',
      'Finishing: Fresh cilantro and optional Mozzarella grating on top'
    ],
    packaging: 'Packed in a 450ml eco-friendly leakproof aluminum container. Sealed with cardboard lid to maintain thermal mass during transport.',
    checklist: [
      'Source heavy-duty aluminum containers with custom logo stickers',
      'Standardize the masala premix weight per serving (12g)',
      'Configure parboiling timers on commercial pasta boilers',
      'Perform leak-proof seal transport test via driver portal'
    ],
    theme: 'from-orange-500/10 to-amber-500/10 text-orange-500 border-orange-500/20'
  },
  {
    id: 'pizza',
    name: 'Artisanal Thin Pizza',
    category: 'Pizza',
    icon: ChefHat,
    prepTime: '20 Mins',
    foodCost: 65,
    sellPrice: 240,
    description: 'High-margin wood-fired style thin crust pizza optimized for rapid commercial deck ovens. Topped with sweet marinara and fresh stretchy mozzarella cheese.',
    specifications: [
      'Dough SOP: 24-hour cold fermentation (62% hydration) for maximum flavor',
      'Standard size: 10-inch hand-stretched base (never rolled)',
      'Oven temp: 380°C in electric deck oven for 3.5 minutes',
      'Topping ratio: 60g sauce, 80g Mozzarella cheese block, fresh basil leaves'
    ],
    packaging: 'Corrugated clay-coated pizza box (10-inch) with greaseproof paper liner and steam release vents to prevent crust sogginess.',
    checklist: [
      'Season the commercial clay deck ovens before first service',
      'Establish a weekly flour procurement contract (high-protein maida)',
      'Designate cold fermentation dough tray racks in walk-in chiller',
      'Train kitchen assistants on hand-stretching tossing SOP'
    ],
    theme: 'from-red-500/10 to-rose-500/10 text-red-500 border-red-500/20'
  },
  {
    id: 'burger',
    name: 'Gourmet Smash Burger',
    category: 'Burger',
    icon: UtensilsCrossed,
    prepTime: '12 Mins',
    foodCost: 40,
    sellPrice: 150,
    description: 'Premium smashed vegetable/meat patty with an ultra-crisp outer crust and juicy center. Housed inside toasted, pillow-soft butter brioche buns.',
    specifications: [
      'Patty SOP: Smashed thin on hot flat-top griddle (220°C) with cast-iron weight',
      'Bun toast: Toasted in clarified butter on griddle until golden brown',
      'Sauce: Acidic mayonnaise-pickle emulsion (Secret Sauce) on both sides',
      'Cheese: Processed cheddar slice melted directly onto hot patty on griddle'
    ],
    packaging: 'Wrapped in high-grade greaseproof wax paper, then placed in a ventilated kraft board box to keep the bun soft but prevent sweating.',
    checklist: [
      'Procure heavy-duty flat-top cast iron griddle (3-phase power)',
      'Source heavy cast-iron burger patty presses (minimum 1.2kg)',
      'Tie up with artisanal brioche bakery for daily fresh bun deliveries',
      'Calibrate internal temperature probe to verify food safety'
    ],
    theme: 'from-amber-600/10 to-yellow-600/10 text-amber-600 border-amber-600/20'
  },
  {
    id: 'sandwich',
    name: 'Premium Grilled Sandwich',
    category: 'Sandwich',
    icon: Sparkles,
    prepTime: '8 Mins',
    foodCost: 25,
    sellPrice: 99,
    description: 'Crispy jumbo sandwich stuffed with a spiced paneer and bell pepper filling, brushed with garlic herb butter and grilled to golden perfection.',
    specifications: [
      'Bread: Jumbo sandwich sourdough or milk bread slices',
      'Spreads: Spicy mint chutney on bottom, garlic-herb spread on top',
      'Grill time: 3.5 minutes under a heavy grooved sandwich press (180°C)',
      'Filling ratio: 90g stuffing per sandwich distributed evenly to edges'
    ],
    packaging: 'Wrapped tightly in parchment butter paper, sliced diagonally, and placed in a custom triangular sandwich sleeve box.',
    checklist: [
      'Purchase heavy-duty ribbed contact grill (double griddle style)',
      'Prepare weekly batches of shelf-stable mint chutney paste',
      'Standardize paneer cubes sizing (5mm) for even griddle heating',
      'Create sandwich slicer jig to guarantee symmetrical cutting'
    ],
    theme: 'from-emerald-500/10 to-teal-500/10 text-emerald-500 border-emerald-500/20'
  },
  {
    id: 'coffee',
    name: 'Classic Cold Coffee',
    category: 'Cold Coffee',
    icon: Coffee,
    prepTime: '5 Mins',
    foodCost: 28,
    sellPrice: 130,
    description: 'Ultra-creamy, frothy milk beverage blended with premium chicory-free espresso decoction. Optimized to retain its thick head during hot summer delivery cycles.',
    specifications: [
      'Decoction SOP: Cold brew concentrate steep (18 hours) or double espresso shot',
      'Milk: Full-cream buffalo milk boiled, chilled, and blended cold',
      'Thickener: 1 scoop premium vanilla bean ice cream to emulsify fat',
      'Blend SOP: Pulse in sound-enclosure high-speed commercial blender (45s)'
    ],
    packaging: 'Poured into a premium double-walled insulated paper cup or biodegradable PLA cup. Sealed with heat-shrink film and dome lid.',
    checklist: [
      'Procure high-speed professional blender with sound enclosure',
      'Acquire commercial plastic cup heat-sealing machine',
      'Source double-walled insulated cups to preserve sub-zero temp',
      'Calibrate coffee grinding burrs for cold brew extraction profiles'
    ],
    theme: 'from-sky-500/10 to-blue-500/10 text-sky-500 border-sky-500/20'
  },
  {
    id: 'smoothie',
    name: 'Nutella Banana Smoothie',
    category: 'Smoothies',
    icon: Sparkles,
    prepTime: '6 Mins',
    foodCost: 32,
    sellPrice: 140,
    description: 'Thick, premium smoothie blending frozen bananas, roasted almonds, oat milk, and rich hazelnut Nutella spread. Zero added sugar.',
    specifications: [
      'Bananas SOP: Ripe bananas peeled, sliced, and deep-frozen (-18°C) for 12 hours',
      'Liquid base: Chilled oat milk or soy milk to cater to modern dairy-free preferences',
      'Sweetener: Natural dates paste blended fine (no sucrose allowed)',
      'Emulsion: 15g pure Nutella spread drizzled inside cup glass walls'
    ],
    packaging: 'Deep PLA transparent cup showing the beautiful Nutella swirl. Sealed tight with a spill-proof flat silicon plug lid.',
    checklist: [
      'Setup a banana ripening and blast-freezing workflow in kitchen',
      'Procure raw organic dates and almonds in wholesale volumes',
      'Design custom branded glass-style PLA cups and paper straws',
      'Establish dairy-free milk inventory counts in warehouse stock'
    ],
    theme: 'from-purple-500/10 to-indigo-500/10 text-purple-500 border-purple-500/20'
  }
]

export default function StartCloudKitchen() {
  const [dishesList, setDishesList] = useState<DishDetails[]>(dishes)
  const [activeTab, setActiveTab] = useState<string>('pasta')
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({})

  // Edit State
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [editDish, setEditDish] = useState<DishDetails | null>(null)
  const [editName, setEditName] = useState('')
  const [editPrepTime, setEditPrepTime] = useState('')
  const [editFoodCost, setEditFoodCost] = useState(0)
  const [editSellPrice, setEditSellPrice] = useState(0)
  const [editDescription, setEditDescription] = useState('')
  const [editSpecs, setEditSpecs] = useState<string[]>([])
  const [editPackaging, setEditPackaging] = useState('')
  const [editChecklist, setEditChecklist] = useState<string[]>([])

  const currentDish = dishesList.find(d => d.id === activeTab) || dishesList[0]
  const Icon = currentDish.icon

  const profit = currentDish.sellPrice - currentDish.foodCost
  const marginPercentage = Math.round((profit / currentDish.sellPrice) * 100)

  const toggleCheck = (id: string, index: number) => {
    const key = `${id}-${index}`
    setCheckedItems(prev => ({ ...prev, [key]: !prev[key] }))
  }

  const openEditModal = (dish: DishDetails) => {
    setEditDish(dish)
    setEditName(dish.name)
    setEditPrepTime(dish.prepTime)
    setEditFoodCost(dish.foodCost)
    setEditSellPrice(dish.sellPrice)
    setEditDescription(dish.description)
    setEditSpecs([...dish.specifications])
    setEditPackaging(dish.packaging)
    setEditChecklist([...dish.checklist])
    setIsEditOpen(true)
  }

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!editDish) return

    const updatedDish: DishDetails = {
      ...editDish,
      name: editName,
      prepTime: editPrepTime,
      foodCost: editFoodCost,
      sellPrice: editSellPrice,
      description: editDescription,
      specifications: editSpecs.filter(Boolean),
      packaging: editPackaging,
      checklist: editChecklist.filter(Boolean)
    }

    setDishesList(prev => prev.map(d => d.id === editDish.id ? updatedDish : d))
    setIsEditOpen(false)
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      {/* Header */}
      <div>
        <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2 text-sm font-semibold text-primary shadow-sm mb-4">
          <ChefHat className="h-4 w-4" /> Cloud Kitchen Operations
        </div>
        <h1 className="text-4xl font-black text-on-surface tracking-tight">Start Your Cloud Kitchen</h1>
        <p className="text-on-surface-variant/60 max-w-2xl mt-2 font-medium">
          Deploy and launch high-fidelity, high-margin delivery products. Track commercial checklists, packaging regulations, and step-by-step SOPs.
        </p>
      </div>

      {/* Navigation tabs */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 pt-2">
        {dishesList.map((dish) => {
          const DishIcon = dish.icon
          const isActive = dish.id === activeTab
          return (
            <button
              key={dish.id}
              onClick={() => setActiveTab(dish.id)}
              className={`p-4 rounded-3xl border flex flex-col items-center justify-center gap-2 transition-all duration-300 ${
                isActive 
                  ? 'bg-primary text-white border-primary shadow-lg shadow-primary/20 scale-[1.03]' 
                  : 'bg-surface hover:bg-surface-container-low text-on-surface border-outline/10'
              }`}
            >
              <DishIcon className={`h-5 w-5 ${isActive ? 'text-white' : 'text-on-surface-variant'}`} />
              <span className="text-xs font-black uppercase tracking-wider">{dish.category}</span>
            </button>
          )
        })}
      </div>

      {/* Main content grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Side: Recipe Overview & Financial Blueprint */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="rounded-[2rem] border-outline/10 bg-surface/50 backdrop-blur-md overflow-hidden">
            <div className={`p-8 bg-gradient-to-br ${currentDish.theme} border-b border-outline/5 shrink-0 flex items-center justify-between`}>
              <div className="flex items-center gap-4">
                <div className="h-14 w-14 rounded-2xl bg-white/95 backdrop-blur-md flex items-center justify-center shadow-md">
                  <Icon className="h-7 w-7 text-primary" />
                </div>
                <div>
                  <Badge className="bg-primary/10 text-primary font-black uppercase tracking-widest text-[8px] mb-1.5 border-none">
                    {currentDish.category} Blueprint
                  </Badge>
                  <div className="flex items-center gap-3">
                    <h2 className="text-2xl font-black text-on-surface tracking-tight">{currentDish.name}</h2>
                    <Button 
                      size="icon" 
                      variant="ghost" 
                      onClick={() => openEditModal(currentDish)}
                      className="h-8 w-8 rounded-full bg-white/50 hover:bg-white/80 text-primary border border-outline/10 shadow-sm transition-all"
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant/40 block">Est. Prep Time</span>
                <span className="text-lg font-black text-on-surface flex items-center justify-end gap-1.5 mt-0.5"><Clock className="h-4 w-4 text-primary" /> {currentDish.prepTime}</span>
              </div>
            </div>

            <CardContent className="p-8 space-y-8">
              {/* Description */}
              <div className="space-y-2">
                <h3 className="text-xs font-black uppercase tracking-[0.2em] text-primary">SOP Concept & Formulation</h3>
                <p className="text-on-surface-variant leading-relaxed text-sm font-medium">{currentDish.description}</p>
              </div>

              {/* Specifications */}
              <div className="space-y-4 pt-4 border-t border-outline/5">
                <h3 className="text-xs font-black uppercase tracking-[0.2em] text-primary">Standard Operating Guidelines (SOP)</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {currentDish.specifications.map((spec, index) => (
                    <div key={index} className="flex gap-3 p-4 rounded-2xl bg-surface-container-low border border-outline/5">
                      <div className="h-6 w-6 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0 text-xs font-black">{index + 1}</div>
                      <span className="text-xs font-bold text-on-surface leading-normal">{spec}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Packaging */}
              <div className="space-y-3 pt-4 border-t border-outline/5">
                <h3 className="text-xs font-black uppercase tracking-[0.2em] text-primary flex items-center gap-2">
                  <ShoppingBag className="h-4 w-4" /> Thermal Packaging Strategy
                </h3>
                <div className="p-5 rounded-2xl bg-amber-500/5 border border-amber-500/10 text-xs font-bold text-on-surface leading-relaxed">
                  {currentDish.packaging}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Side: Commercial Financials & Launch Checklist */}
        <div className="space-y-6">
          
          {/* Financial calculations card */}
          <Card className="rounded-[2.5rem] border-outline/10 bg-surface/50 backdrop-blur-md overflow-hidden p-6 space-y-6">
            <div className="flex items-center gap-3">
              <TrendingUp className="h-5 w-5 text-primary" />
              <h3 className="text-sm font-black uppercase tracking-wider text-on-surface">Financial Modeling</h3>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-surface-container-low p-4 rounded-2xl border border-outline/5">
                <span className="text-[9px] font-black uppercase tracking-wider text-on-surface-variant/40 block">Est. Food Cost</span>
                <span className="text-2xl font-black text-on-surface mt-1 block">₹{currentDish.foodCost}</span>
              </div>
              <div className="bg-surface-container-low p-4 rounded-2xl border border-outline/5">
                <span className="text-[9px] font-black uppercase tracking-wider text-on-surface-variant/40 block">Target Sell Price</span>
                <span className="text-2xl font-black text-primary mt-1 block">₹{currentDish.sellPrice}</span>
              </div>
            </div>

            <div className="bg-primary/5 p-4 rounded-2xl border border-primary/10 flex items-center justify-between">
              <div>
                <span className="text-[9px] font-black uppercase tracking-wider text-primary block">Net Profit Margin</span>
                <span className="text-xl font-black text-primary mt-0.5 block">₹{profit} / portion</span>
              </div>
              <Badge className="bg-primary text-white font-black text-sm rounded-xl px-3 py-1.5 border-none shadow-md shadow-primary/20">
                {marginPercentage}% ROI
              </Badge>
            </div>
          </Card>

          {/* Action launch checklist */}
          <Card className="rounded-[2.5rem] border-outline/10 bg-surface/50 backdrop-blur-md overflow-hidden p-6 space-y-6">
            <div>
              <h3 className="text-sm font-black uppercase tracking-wider text-on-surface">Kitchen Launch Checklist</h3>
              <p className="text-[10px] font-bold text-on-surface-variant/40 mt-1 uppercase tracking-wide">Procurement & staff training tasks</p>
            </div>

            <div className="space-y-3">
              {currentDish.checklist.map((task, index) => {
                const isChecked = !!checkedItems[`${currentDish.id}-${index}`]
                return (
                  <div 
                    key={index} 
                    onClick={() => toggleCheck(currentDish.id, index)}
                    className={`flex items-start gap-3 p-4 rounded-2xl border transition-all duration-200 cursor-pointer ${
                      isChecked 
                        ? 'bg-emerald-500/5 border-emerald-500/25 text-emerald-950/40 line-through' 
                        : 'bg-surface-container-low border-outline/5 hover:border-primary/20'
                    }`}
                  >
                    <div className={`h-5 w-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors mt-0.5 ${
                      isChecked ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-outline/30'
                    }`}>
                      {isChecked && <CheckCircle className="h-3.5 w-3.5 text-white" />}
                    </div>
                    <span className={`text-xs font-semibold leading-snug ${isChecked ? 'text-on-surface-variant/40' : 'text-on-surface'}`}>{task}</span>
                  </div>
                )
              })}
            </div>

            <Button 
              className="w-full h-12 rounded-xl bg-primary text-white font-black uppercase tracking-widest text-xs shadow-md shadow-primary/10 mt-2 flex items-center justify-center gap-2 hover:scale-[1.01] transition-transform"
              onClick={() => alert(`Operational flow initialized for ${currentDish.name} Cloud Kitchen Module!`)}
            >
              Initialize Module <ArrowRight className="h-4 w-4" />
            </Button>
          </Card>
        </div>

      </div>

      {/* Edit Blueprint Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="rounded-3xl border border-outline/10 p-8 shadow-2xl bg-surface sm:max-w-2xl overflow-y-auto max-h-[85vh]">
          <DialogHeader className="mb-6">
            <DialogTitle className="text-2xl font-black tracking-tight text-on-surface">Edit {editDish?.category} Blueprint</DialogTitle>
            <DialogDescription className="text-on-surface-variant/60 font-semibold text-xs uppercase tracking-wider mt-1">Update operational, financial and standard specifications</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="space-y-5">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant/50 ml-1">Blueprint Title</Label>
                <Input 
                  value={editName} 
                  onChange={e => setEditName(e.target.value)} 
                  required
                  className="h-12 rounded-xl bg-surface-container-low border-none text-xs font-bold"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant/50 ml-1">Est. Prep Time</Label>
                <Input 
                  value={editPrepTime} 
                  onChange={e => setEditPrepTime(e.target.value)} 
                  required
                  className="h-12 rounded-xl bg-surface-container-low border-none text-xs font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant/50 ml-1">Est. Food Cost (₹)</Label>
                <Input 
                  type="number"
                  min="0"
                  value={editFoodCost} 
                  onChange={e => setEditFoodCost(parseInt(e.target.value) || 0)} 
                  required
                  className="h-12 rounded-xl bg-surface-container-low border-none text-xs font-bold"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant/50 ml-1">Target Selling Price (₹)</Label>
                <Input 
                  type="number"
                  min="0"
                  value={editSellPrice} 
                  onChange={e => setEditSellPrice(parseInt(e.target.value) || 0)} 
                  required
                  className="h-12 rounded-xl bg-surface-container-low border-none text-xs font-bold"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant/50 ml-1">Concept & Formulation</Label>
              <textarea 
                value={editDescription} 
                onChange={e => setEditDescription(e.target.value)} 
                required
                rows={3}
                className="w-full rounded-xl bg-surface-container-low border-none text-xs font-bold p-3 text-on-surface focus:ring-2 focus:ring-primary/20 outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant/50 ml-1">Guidelines SOP (one per line)</Label>
                <textarea 
                  value={editSpecs.join('\n')}
                  onChange={e => setEditSpecs(e.target.value.split('\n'))}
                  rows={4}
                  className="w-full rounded-xl bg-surface-container-low border-none text-xs font-semibold p-3 text-on-surface focus:ring-2 focus:ring-primary/20 outline-none"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant/50 ml-1">Launch Checklist (one per line)</Label>
                <textarea 
                  value={editChecklist.join('\n')}
                  onChange={e => setEditChecklist(e.target.value.split('\n'))}
                  rows={4}
                  className="w-full rounded-xl bg-surface-container-low border-none text-xs font-semibold p-3 text-on-surface focus:ring-2 focus:ring-primary/20 outline-none"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant/50 ml-1">Thermal Packaging Strategy</Label>
              <textarea 
                value={editPackaging} 
                onChange={e => setEditPackaging(e.target.value)} 
                required
                rows={2}
                className="w-full rounded-xl bg-surface-container-low border-none text-xs font-bold p-3 text-on-surface focus:ring-2 focus:ring-primary/20 outline-none"
              />
            </div>

            <DialogFooter className="pt-4 grid grid-cols-2 gap-3">
              <Button type="button" variant="outline" onClick={() => setIsEditOpen(false)} className="rounded-xl h-12 font-bold text-xs bg-surface text-on-surface border-outline/10 hover:bg-surface-container-high transition-all">Cancel</Button>
              <Button type="submit" className="rounded-xl h-12 font-bold text-xs bg-primary text-white hover:bg-primary-dim border-0 shadow-lg shadow-primary/20 transition-all">Save Changes</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

    </div>
  )
}
