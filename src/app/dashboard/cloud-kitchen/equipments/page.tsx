'use client'

import { useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { 
  Plus, 
  Minus, 
  Trash2, 
  Wrench, 
  CookingPot, 
  AlertTriangle, 
  CheckCircle,
  Building,
  Calculator,
  PlusCircle,
  DollarSign
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

interface EquipmentItem {
  id: string
  name: string
  category: 'Hot Kitchen' | 'Prep Station' | 'Beverage Station' | 'Cold Storage'
  have: number
  required: number
  estUnitCost: number
}

const initialEquipments: EquipmentItem[] = [
  { id: '1', name: 'Commercial Deck Pizza Oven (380°C)', category: 'Hot Kitchen', have: 1, required: 2, estUnitCost: 85000 },
  { id: '2', name: 'Flat-Top Cast Iron Smash Griddle', category: 'Hot Kitchen', have: 1, required: 1, estUnitCost: 35000 },
  { id: '3', name: 'Sound Enclosure High-Speed Blender', category: 'Beverage Station', have: 1, required: 2, estUnitCost: 24000 },
  { id: '4', name: 'Ribbed Double Contact Grill Press', category: 'Hot Kitchen', have: 2, required: 2, estUnitCost: 18000 },
  { id: '5', name: 'Commercial Under-counter Chiller', category: 'Cold Storage', have: 1, required: 2, estUnitCost: 65000 },
  { id: '6', name: 'Heavy-Duty 304 Stainless Prep Table', category: 'Prep Station', have: 2, required: 3, estUnitCost: 12000 },
  { id: '7', name: 'Heavy-Duty Commercial Deep Fryer (8L)', category: 'Hot Kitchen', have: 1, required: 2, estUnitCost: 15000 },
  { id: '8', name: 'Blast Freezer (-24°C)', category: 'Cold Storage', have: 0, required: 1, estUnitCost: 95000 }
]

export default function KitchenEquipments() {
  const [equipments, setEquipments] = useState<EquipmentItem[]>(initialEquipments)
  const [activeFilter, setActiveFilter] = useState<string>('all')
  
  // Form State
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [newName, setNewName] = useState('')
  const [newCategory, setNewCategory] = useState<'Hot Kitchen' | 'Prep Station' | 'Beverage Station' | 'Cold Storage'>('Hot Kitchen')
  const [newHave, setNewHave] = useState(0)
  const [newRequired, setNewRequired] = useState(1)
  const [newCost, setNewCost] = useState(10000)

  const handleIncrement = (id: string, field: 'have' | 'required') => {
    setEquipments(prev => prev.map(item => {
      if (item.id === id) {
        return { ...item, [field]: item[field] + 1 }
      }
      return item
    }))
  }

  const handleDecrement = (id: string, field: 'have' | 'required') => {
    setEquipments(prev => prev.map(item => {
      if (item.id === id && item[field] > 0) {
        return { ...item, [field]: item[field] - 1 }
      }
      return item
    }))
  }

  const handleDelete = (id: string) => {
    setEquipments(prev => prev.filter(item => item.id !== id))
  }

  const handleAddEquipment = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newName.trim()) return

    const newItem: EquipmentItem = {
      id: Date.now().toString(),
      name: newName,
      category: newCategory,
      have: newHave,
      required: newRequired,
      estUnitCost: newCost
    }

    setEquipments(prev => [...prev, newItem])
    setNewName('')
    setNewHave(0)
    setNewRequired(1)
    setNewCost(10000)
    setIsAddOpen(false)
  }

  const filteredEquipments = activeFilter === 'all' 
    ? equipments 
    : equipments.filter(item => item.category === activeFilter)

  // Calculations
  const totalRequired = equipments.reduce((acc, item) => acc + item.required, 0)
  const totalHave = equipments.reduce((acc, item) => acc + item.have, 0)
  const totalDeficitCount = equipments.reduce((acc, item) => {
    const diff = item.required - item.have
    return acc + (diff > 0 ? diff : 0)
  }, 0)

  const totalProcurementBudget = equipments.reduce((acc, item) => {
    const diff = item.required - item.have
    return acc + (diff > 0 ? diff * item.estUnitCost : 0)
  }, 0)

  const fulfillmentRate = totalRequired > 0 
    ? Math.round((totalHave / totalRequired) * 100) 
    : 100

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2 text-sm font-semibold text-primary shadow-sm mb-4">
            <Wrench className="h-4 w-4" /> Capital Assets SOP
          </div>
          <h1 className="text-4xl font-black text-on-surface tracking-tight">Kitchen Equipments Planner</h1>
          <p className="text-on-surface-variant/60 max-w-2xl mt-2 font-medium">
            Monitor and audit kitchen physical asset requirements. Track your inventory gap to scale production efficiently.
          </p>
        </div>

        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button className="rounded-2xl h-14 px-8 bg-primary hover:bg-primary-dim text-white font-black uppercase tracking-widest text-xs shadow-lg shadow-primary/20 transition-all active:scale-[0.98]">
              <PlusCircle className="mr-2 h-5 w-5" />
              Add Equipment
            </Button>
          </DialogTrigger>
          <DialogContent className="rounded-3xl border border-outline/10 p-8 shadow-2xl bg-surface sm:max-w-md">
            <DialogHeader className="mb-6">
              <DialogTitle className="text-2xl font-black tracking-tight text-on-surface">New Asset Spec</DialogTitle>
              <DialogDescription className="text-on-surface-variant/60 font-semibold text-xs uppercase tracking-wider mt-1">Include specs, quantities and unit cost</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleAddEquipment} className="space-y-5">
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant/50 ml-1">Asset Name</Label>
                <Input 
                  placeholder="e.g. Ribbed Panini Grill Press" 
                  value={newName} 
                  onChange={e => setNewName(e.target.value)} 
                  required
                  className="h-12 rounded-xl bg-surface-container-low border-none text-xs font-bold"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant/50 ml-1">Station Category</Label>
                <select 
                  value={newCategory} 
                  onChange={e => setNewCategory(e.target.value as any)}
                  className="w-full h-12 rounded-xl bg-surface-container-low border-none text-xs font-bold px-3 text-on-surface focus:ring-2 focus:ring-primary/20 outline-none"
                >
                  <option value="Hot Kitchen">Hot Kitchen</option>
                  <option value="Prep Station">Prep Station</option>
                  <option value="Beverage Station">Beverage Station</option>
                  <option value="Cold Storage">Cold Storage</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant/50 ml-1">What we Have</Label>
                  <Input 
                    type="number" 
                    min="0" 
                    value={newHave} 
                    onChange={e => setNewHave(parseInt(e.target.value) || 0)} 
                    className="h-12 rounded-xl bg-surface-container-low border-none text-xs font-bold"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant/50 ml-1">What is Required</Label>
                  <Input 
                    type="number" 
                    min="1" 
                    value={newRequired} 
                    onChange={e => setNewRequired(parseInt(e.target.value) || 1)} 
                    className="h-12 rounded-xl bg-surface-container-low border-none text-xs font-bold"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant/50 ml-1">Est. Unit Cost (₹)</Label>
                <Input 
                  type="number" 
                  min="0" 
                  value={newCost} 
                  onChange={e => setNewCost(parseInt(e.target.value) || 0)} 
                  className="h-12 rounded-xl bg-surface-container-low border-none text-xs font-bold"
                />
              </div>

              <DialogFooter className="pt-4 grid grid-cols-2 gap-3">
                <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)} className="rounded-xl h-12 font-bold text-xs bg-surface text-on-surface border-outline/10 hover:bg-surface-container-high transition-all">Cancel</Button>
                <Button type="submit" className="rounded-xl h-12 font-bold text-xs bg-primary text-white hover:bg-primary-dim border-0 shadow-lg shadow-primary/20 transition-all">Add to List</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Analytics Summaries */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="p-6 rounded-[2rem] border-outline/10 bg-surface/50 backdrop-blur-md flex items-center justify-between">
          <div>
            <span className="text-[9px] font-black uppercase tracking-wider text-on-surface-variant/40 block">Inventory Fulfillment</span>
            <span className="text-3xl font-black text-on-surface mt-1 block">{fulfillmentRate}%</span>
          </div>
          <div className="h-12 w-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shadow-sm">
            <CheckCircle className="h-6 w-6" />
          </div>
        </Card>

        <Card className="p-6 rounded-[2rem] border-outline/10 bg-surface/50 backdrop-blur-md flex items-center justify-between">
          <div>
            <span className="text-[9px] font-black uppercase tracking-wider text-on-surface-variant/40 block">Total Items (Owned)</span>
            <span className="text-3xl font-black text-on-surface mt-1 block">{totalHave} <span className="text-xs text-on-surface-variant/50 font-bold">/ {totalRequired}</span></span>
          </div>
          <div className="h-12 w-12 rounded-2xl bg-sky-500/10 text-sky-500 flex items-center justify-center shadow-sm">
            <CookingPot className="h-6 w-6" />
          </div>
        </Card>

        <Card className="p-6 rounded-[2rem] border-outline/10 bg-surface/50 backdrop-blur-md flex items-center justify-between">
          <div>
            <span className="text-[9px] font-black uppercase tracking-wider text-on-surface-variant/40 block">Procurement Deficit</span>
            <span className="text-3xl font-black text-error mt-1 block">-{totalDeficitCount} <span className="text-xs text-on-surface-variant/50 font-bold">Units</span></span>
          </div>
          <div className="h-12 w-12 rounded-2xl bg-error/10 text-error flex items-center justify-center shadow-sm">
            <AlertTriangle className="h-6 w-6" />
          </div>
        </Card>

        <Card className="p-6 rounded-[2rem] border-outline/10 bg-surface/50 backdrop-blur-md flex items-center justify-between">
          <div>
            <span className="text-[9px] font-black uppercase tracking-wider text-on-surface-variant/40 block">Est. Fulfill Cost</span>
            <span className="text-3xl font-black text-primary mt-1 block">₹{(totalProcurementBudget / 1000).toFixed(0)}k</span>
          </div>
          <div className="h-12 w-12 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shadow-sm">
            <Calculator className="h-6 w-6" />
          </div>
        </Card>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2.5 overflow-x-auto pb-1 shrink-0">
        {['all', 'Hot Kitchen', 'Prep Station', 'Beverage Station', 'Cold Storage'].map(cat => (
          <button
            key={cat}
            onClick={() => setActiveFilter(cat)}
            className={`px-5 py-2.5 rounded-full font-black text-[10px] uppercase tracking-wider border transition-all shrink-0 ${
              activeFilter === cat 
                ? 'bg-primary text-white border-primary shadow-md shadow-primary/10' 
                : 'bg-surface hover:bg-surface-container-low text-on-surface-variant border-outline/10'
            }`}
          >
            {cat === 'all' ? 'All Stations' : cat}
          </button>
        ))}
      </div>

      {/* Main Inventory Gap Board */}
      <Card className="rounded-[2.5rem] border-outline/10 bg-surface/50 backdrop-blur-md overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[900px]">
            <thead>
              <tr className="border-b border-outline/5 bg-surface-container-low/50">
                <th className="py-5 px-8 text-[10px] font-black uppercase tracking-wider text-on-surface-variant/40">Equipment Spec</th>
                <th className="py-5 px-6 text-[10px] font-black uppercase tracking-wider text-on-surface-variant/40">Station</th>
                <th className="py-5 px-8 text-center text-[10px] font-black uppercase tracking-wider text-on-surface-variant/40">What we Have</th>
                <th className="py-5 px-8 text-center text-[10px] font-black uppercase tracking-wider text-on-surface-variant/40">What is Required</th>
                <th className="py-5 px-6 text-center text-[10px] font-black uppercase tracking-wider text-on-surface-variant/40">Status Gap</th>
                <th className="py-5 px-6 text-right text-[10px] font-black uppercase tracking-wider text-on-surface-variant/40">Est. Unit Cost</th>
                <th className="py-5 px-8 text-center text-[10px] font-black uppercase tracking-wider text-on-surface-variant/40">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline/5">
              {filteredEquipments.map((item) => {
                const deficit = item.required - item.have
                const isFulfilled = deficit <= 0
                
                return (
                  <tr key={item.id} className="hover:bg-surface-container-low/30 transition-colors group">
                    <td className="py-4 px-8">
                      <span className="text-sm font-bold text-on-surface block">{item.name}</span>
                    </td>
                    <td className="py-4 px-6">
                      <Badge className="bg-primary/5 text-primary text-[9px] uppercase font-black tracking-widest px-2.5 py-0.5 rounded-full border-none shadow-none">
                        {item.category}
                      </Badge>
                    </td>
                    
                    {/* What we Have */}
                    <td className="py-4 px-8">
                      <div className="flex items-center justify-center gap-3">
                        <Button 
                          size="icon" 
                          variant="ghost" 
                          onClick={() => handleDecrement(item.id, 'have')}
                          className="h-8 w-8 rounded-lg text-on-surface-variant/40 hover:bg-primary/5 hover:text-primary transition-all shrink-0"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </Button>
                        <span className="text-sm font-black text-on-surface w-6 text-center">{item.have}</span>
                        <Button 
                          size="icon" 
                          variant="ghost" 
                          onClick={() => handleIncrement(item.id, 'have')}
                          className="h-8 w-8 rounded-lg text-on-surface-variant/40 hover:bg-primary/5 hover:text-primary transition-all shrink-0"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>

                    {/* What is Required */}
                    <td className="py-4 px-8">
                      <div className="flex items-center justify-center gap-3">
                        <Button 
                          size="icon" 
                          variant="ghost" 
                          onClick={() => handleDecrement(item.id, 'required')}
                          className="h-8 w-8 rounded-lg text-on-surface-variant/40 hover:bg-primary/5 hover:text-primary transition-all shrink-0"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </Button>
                        <span className="text-sm font-black text-on-surface w-6 text-center">{item.required}</span>
                        <Button 
                          size="icon" 
                          variant="ghost" 
                          onClick={() => handleIncrement(item.id, 'required')}
                          className="h-8 w-8 rounded-lg text-on-surface-variant/40 hover:bg-primary/5 hover:text-primary transition-all shrink-0"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>

                    {/* Status Badge */}
                    <td className="py-4 px-6 text-center">
                      {isFulfilled ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-wider text-emerald-600 bg-emerald-500/10 border border-emerald-500/10 shadow-sm shrink-0">
                          ✓ Fulfilled
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-wider text-error bg-error/10 border border-error/10 shadow-sm shrink-0 animate-pulse">
                          ⚠ Deficit: -{deficit}
                        </span>
                      )}
                    </td>

                    <td className="py-4 px-6 text-right">
                      <span className="text-xs font-black text-on-surface-variant">₹{item.estUnitCost.toLocaleString()}</span>
                    </td>

                    <td className="py-4 px-8 text-center">
                      <Button 
                        size="icon" 
                        variant="ghost" 
                        onClick={() => handleDelete(item.id)}
                        className="h-9 w-9 rounded-xl text-on-surface-variant/20 hover:text-error hover:bg-error/5 transition-all opacity-0 group-hover:opacity-100 shrink-0"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                )
              })}

              {filteredEquipments.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-24 text-center">
                    <div className="h-16 w-16 bg-surface-container-high rounded-full flex items-center justify-center mx-auto mb-4">
                      <Wrench className="h-8 w-8 text-on-surface-variant/20" />
                    </div>
                    <span className="text-sm font-black text-on-surface block">No Equipments Configured</span>
                    <span className="text-xs font-bold text-on-surface-variant/40 mt-1 block uppercase tracking-wider">Click "Add Equipment" to audit custom assets</span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
