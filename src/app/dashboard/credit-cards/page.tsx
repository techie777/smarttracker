'use client'

import { useState, useEffect, useCallback, Suspense } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Plus, Edit, Trash2, CreditCard, AlertCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { mergeWithMock, saveMockRecord, deleteMockRecord, getMockRecords } from '@/lib/mock-cache'
import { useSyncRegistry } from '@/hooks/use-sync'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

interface CreditCardRecord {
  _id: string
  cardName: string
  bankName: string
  statementDate: number
  dueDate: number
  creditLimit: number
  annualCharges?: string
}

export default function CreditCardsPage() {
  return (
    <Suspense fallback={<div className="flex justify-center items-center h-64 text-slate-400 font-bold uppercase tracking-widest animate-pulse">Syncing Cards...</div>}>
      <CreditCardsContent />
    </Suspense>
  )
}

function CreditCardsContent() {
  const [cards, setCards] = useState<CreditCardRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddDialog, setShowAddDialog] = useState(false)
  
  const [editingCard, setEditingCard] = useState<CreditCardRecord | null>(null)
  const [showEditDialog, setShowEditDialog] = useState(false)
  
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  const [formData, setFormData] = useState({
    cardName: '',
    bankName: '',
    statementDate: '',
    dueDate: '',
    creditLimit: '',
    annualCharges: ''
  })

  const fetchCards = useCallback(async () => {
    try {
      const response = await fetch('/api/credit-cards')
      const data = await response.json()
      const isDemo = response.headers.get('X-Is-Demo-Data') === 'true'
      const merged = mergeWithMock('credit_cards', data, isDemo)
      setCards(merged)
    } catch (error) {
      console.error('Failed to fetch cards:', error)
      setCards(mergeWithMock('credit_cards', []))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchCards()
    
    if (typeof window !== 'undefined') {
      const mockCards = getMockRecords('credit_cards')
      if (mockCards.length > 0) {
        mockCards.forEach(l => deleteMockRecord('credit_cards', l._id))
        fetchCards()
      }
    }
  }, [fetchCards])

  useSyncRegistry(fetchCards, ['credit_cards'])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      const response = await fetch('/api/credit-cards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      if (response.ok) {
        const newCard = await response.json()
        saveMockRecord('credit_cards', newCard)
        setCards(prev => [newCard, ...prev])
        setShowAddDialog(false)
        setFormData({
          cardName: '',
          bankName: '',
          statementDate: '',
          dueDate: '',
          creditLimit: '',
          annualCharges: ''
        })
      }
    } catch (error) {
      console.error('Failed to create card:', error)
    }
  }

  const handleEditCard = (card: CreditCardRecord) => {
    setEditingCard(card)
    setShowEditDialog(true)
  }

  const handleUpdateCard = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingCard) return

    try {
      const response = await fetch(`/api/credit-cards/${editingCard._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingCard),
      })

      if (response.ok) {
        const updated = await response.json()
        saveMockRecord('credit_cards', updated)
        setCards(prev => prev.map(c => c._id === updated._id ? updated : c))
        setShowEditDialog(false)
        setEditingCard(null)
      }
    } catch (error) {
      console.error('Failed to update card:', error)
    }
  }

  const handleDeleteCard = async () => {
    if (!deletingId) return

    try {
      const response = await fetch(`/api/credit-cards/${deletingId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        deleteMockRecord('credit_cards', deletingId)
        setCards(prev => prev.filter(c => c._id !== deletingId))
        setShowDeleteConfirm(false)
        setDeletingId(null)
      }
    } catch (error) {
      console.error('Failed to delete card:', error)
    }
  }

  const formatCurrency = (amount: any) => {
    const val = Number(amount) || 0
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val)
  }

  const getReminders = (card: CreditCardRecord) => {
    const today = new Date().getDate()
    const stmtDiff = card.statementDate - today
    const dueDiff = card.dueDate - today

    const reminders = []
    
    // Normalize differences for end of month overlaps
    const getDiff = (target: number, current: number) => {
        let diff = target - current
        if (diff < -15) diff += 30 // Approx assumption it's next month
        return diff
    }

    const sDiff = getDiff(card.statementDate, today)
    if (sDiff >= 0 && sDiff <= 3) {
      reminders.push({ type: 'statement', days: sDiff, text: sDiff === 0 ? 'Statement Today' : `Statement in ${sDiff} days`, color: 'bg-blue-50 text-blue-600' })
    }

    const dDiff = getDiff(card.dueDate, today)
    if (dDiff >= 0 && dDiff <= 5) {
      reminders.push({ type: 'due', days: dDiff, text: dDiff === 0 ? 'Due Today!' : `Due in ${dDiff} days`, color: 'bg-error/10 text-error' })
    } else if (dDiff < 0 && dDiff > -5) {
      reminders.push({ type: 'overdue', days: Math.abs(dDiff), text: `Overdue by ${Math.abs(dDiff)} days!`, color: 'bg-error text-white' })
    }

    return reminders
  }

  if (loading) {
    return <div className="flex justify-center items-center h-64">Loading...</div>
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h1 className="text-2xl font-bold text-on-surface tracking-tight">Credit Cards</h1>
          <p className="text-sm text-on-surface-variant">Manage your credit card statements and due dates</p>
        </div>
        
        <Sheet open={showAddDialog} onOpenChange={setShowAddDialog}>
          <SheetTrigger asChild>
            <Button size="sm" className="rounded-xl shadow-lumina-button">
              <Plus className="mr-2 h-4 w-4" />
              Add Card
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="sm:max-w-md border-l bg-surface-container-low shadow-2xl">
            <SheetHeader className="mb-8">
              <SheetTitle className="text-2xl font-bold tracking-tight text-on-surface">Add New Credit Card</SheetTitle>
              <SheetDescription className="text-on-surface-variant">
                Enter your card details to set up automatic reminders.
              </SheetDescription>
            </SheetHeader>
            
            <form onSubmit={handleSubmit} className="space-y-6 pt-2">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="cardName" className="text-xs font-bold uppercase tracking-wider text-slate-400">Card Name</Label>
                  <Input
                    id="cardName"
                    placeholder="e.g. Amazon Pay ICICI"
                    value={formData.cardName}
                    onChange={(e) => setFormData({ ...formData, cardName: e.target.value })}
                    required
                    className="rounded-xl h-12 border-slate-200 bg-white"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="bankName" className="text-xs font-bold uppercase tracking-wider text-slate-400">Bank Name</Label>
                  <Input
                    id="bankName"
                    placeholder="e.g. ICICI Bank"
                    value={formData.bankName}
                    onChange={(e) => setFormData({ ...formData, bankName: e.target.value })}
                    required
                    className="rounded-xl h-12 border-slate-200 bg-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="statementDate" className="text-xs font-bold uppercase tracking-wider text-slate-400">Statement Date</Label>
                    <Input
                      id="statementDate"
                      type="number"
                      min="1"
                      max="31"
                      placeholder="e.g. 15"
                      value={formData.statementDate}
                      onChange={(e) => setFormData({ ...formData, statementDate: e.target.value })}
                      required
                      className="rounded-xl h-12 border-slate-200 bg-white"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="dueDate" className="text-xs font-bold uppercase tracking-wider text-slate-400">Due Date</Label>
                    <Input
                      id="dueDate"
                      type="number"
                      min="1"
                      max="31"
                      placeholder="e.g. 5"
                      value={formData.dueDate}
                      onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                      required
                      className="rounded-xl h-12 border-slate-200 bg-white"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="creditLimit" className="text-xs font-bold uppercase tracking-wider text-slate-400">Credit Limit (INR)</Label>
                    <Input
                      id="creditLimit"
                      type="number"
                      placeholder="e.g. 200000"
                      value={formData.creditLimit}
                      onChange={(e) => setFormData({ ...formData, creditLimit: e.target.value })}
                      className="rounded-xl h-12 border-slate-200 bg-white"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="annualCharges" className="text-xs font-bold uppercase tracking-wider text-slate-400">Annual Charges</Label>
                    <Input
                      id="annualCharges"
                      placeholder="e.g. LIFETIME FREE"
                      value={formData.annualCharges}
                      onChange={(e) => setFormData({ ...formData, annualCharges: e.target.value })}
                      className="rounded-xl h-12 border-slate-200 bg-white"
                    />
                  </div>
                </div>
              </div>
              
              <div className="flex flex-col gap-3 pt-8 pb-10">
                <Button type="submit" className="h-12 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-base shadow-lg shadow-primary/20">
                  Save Card
                </Button>
              </div>
            </form>
          </SheetContent>
        </Sheet>
      </div>

      {/* Edit Dialog */}
      <Sheet open={showEditDialog} onOpenChange={setShowEditDialog}>
        <SheetContent side="right" className="sm:max-w-md border-l bg-surface-container-low shadow-2xl">
          <SheetHeader className="mb-8">
            <SheetTitle className="text-2xl font-bold tracking-tight text-on-surface">Edit Card</SheetTitle>
          </SheetHeader>

          {editingCard && (
            <form onSubmit={handleUpdateCard} className="space-y-6 pt-2">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="editCardName" className="text-xs font-bold uppercase tracking-wider text-slate-400">Card Name</Label>
                  <Input
                    id="editCardName"
                    value={editingCard.cardName}
                    onChange={(e) => setEditingCard({ ...editingCard, cardName: e.target.value })}
                    required
                    className="rounded-xl h-12 border-slate-200 bg-white"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="editBankName" className="text-xs font-bold uppercase tracking-wider text-slate-400">Bank Name</Label>
                  <Input
                    id="editBankName"
                    value={editingCard.bankName}
                    onChange={(e) => setEditingCard({ ...editingCard, bankName: e.target.value })}
                    required
                    className="rounded-xl h-12 border-slate-200 bg-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="editStatementDate" className="text-xs font-bold uppercase tracking-wider text-slate-400">Statement Date</Label>
                    <Input
                      id="editStatementDate"
                      type="number"
                      min="1"
                      max="31"
                      value={editingCard.statementDate}
                      onChange={(e) => setEditingCard({ ...editingCard, statementDate: Number(e.target.value) })}
                      required
                      className="rounded-xl h-12 border-slate-200 bg-white"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="editDueDate" className="text-xs font-bold uppercase tracking-wider text-slate-400">Due Date</Label>
                    <Input
                      id="editDueDate"
                      type="number"
                      min="1"
                      max="31"
                      value={editingCard.dueDate}
                      onChange={(e) => setEditingCard({ ...editingCard, dueDate: Number(e.target.value) })}
                      required
                      className="rounded-xl h-12 border-slate-200 bg-white"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="editCreditLimit" className="text-xs font-bold uppercase tracking-wider text-slate-400">Credit Limit (INR)</Label>
                    <Input
                      id="editCreditLimit"
                      type="number"
                      value={editingCard.creditLimit}
                      onChange={(e) => setEditingCard({ ...editingCard, creditLimit: Number(e.target.value) })}
                      className="rounded-xl h-12 border-slate-200 bg-white"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="editAnnualCharges" className="text-xs font-bold uppercase tracking-wider text-slate-400">Annual Charges</Label>
                    <Input
                      id="editAnnualCharges"
                      value={editingCard.annualCharges || ''}
                      onChange={(e) => setEditingCard({ ...editingCard, annualCharges: e.target.value })}
                      className="rounded-xl h-12 border-slate-200 bg-white"
                    />
                  </div>
                </div>
              </div>
              <div className="flex flex-col gap-3 pt-8 pb-10">
                <Button type="submit" className="h-12 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-base shadow-lg shadow-primary/20">
                  Update Card
                </Button>
              </div>
            </form>
          )}
        </SheetContent>
      </Sheet>

      {/* Main Table */}
      <div className="bg-surface rounded-xl shadow-lumina-card border border-outline/10 overflow-hidden">
        <div className="p-6 border-b border-outline/10 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-on-surface">All Credit Cards</h2>
            <p className="text-sm text-on-surface-variant">Your active credit card directory</p>
          </div>
        </div>
        <div className="p-0">
          {cards.length === 0 ? (
            <div className="text-center py-12">
              <CreditCard className="mx-auto h-12 w-12 text-slate-300" />
              <h3 className="mt-2 text-sm font-medium text-slate-900">No cards</h3>
              <p className="mt-1 text-sm text-slate-500">Get started by adding your first credit card.</p>
              <div className="mt-6">
                <Button variant="outline" size="sm" onClick={() => setShowAddDialog(true)} className="rounded-xl">
                  <Plus className="mr-2 h-4 w-4" />
                  Add Card
                </Button>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto scrollbar-thin scrollbar-thumb-outline/10">
              <table className="w-full min-w-[1000px] text-sm text-left border-collapse">
                <thead>
                  <tr className="border-b border-outline/10 bg-surface-container-low/50">
                    <th className="px-6 h-10 text-xs uppercase tracking-wider font-semibold text-on-surface-variant">Card Name</th>
                    <th className="px-6 h-10 text-xs uppercase tracking-wider font-semibold text-on-surface-variant">Bank</th>
                    <th className="px-6 h-10 text-xs uppercase tracking-wider font-semibold text-on-surface-variant text-right">Credit Limit</th>
                    <th className="px-6 h-10 text-xs uppercase tracking-wider font-semibold text-on-surface-variant text-center">Annual Charges</th>
                    <th className="px-6 h-10 text-xs uppercase tracking-wider font-semibold text-on-surface-variant text-center">Statement Date</th>
                    <th className="px-6 h-10 text-xs uppercase tracking-wider font-semibold text-on-surface-variant text-center">Due Date</th>
                    <th className="px-6 h-10 text-xs uppercase tracking-wider font-semibold text-on-surface-variant">Status</th>
                    <th className="px-6 h-10 w-16"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {cards.map((card) => {
                    const reminders = getReminders(card)
                    return (
                      <tr key={card._id} className="h-14 hover:bg-surface-container-low transition-colors group">
                        <td className="px-6 font-medium text-on-surface">
                          <div className="flex items-center gap-2">
                            <CreditCard className="w-4 h-4 text-slate-400" />
                            {card.cardName}
                          </div>
                        </td>
                        <td className="px-6 text-on-surface-variant">{card.bankName}</td>
                        <td className="px-6 font-mono text-on-surface text-right">{card.creditLimit > 0 ? formatCurrency(card.creditLimit) : '-'}</td>
                        <td className="px-6 font-mono text-on-surface text-center">
                           <Badge variant="secondary" className="px-2 py-0.5 rounded-md border-0 bg-primary/5 text-primary">
                             {card.annualCharges || 'LIFETIME FREE'}
                           </Badge>
                        </td>
                        <td className="px-6 font-mono text-on-surface text-center">
                           <Badge variant="outline" className="px-2 py-0.5 rounded-md border-slate-200">
                             {card.statementDate}th
                           </Badge>
                        </td>
                        <td className="px-6 font-mono text-on-surface text-center">
                           <Badge variant="outline" className="px-2 py-0.5 rounded-md border-slate-200 bg-slate-50">
                             {card.dueDate}th
                           </Badge>
                        </td>
                        <td className="px-6">
                          <div className="flex flex-col gap-1 items-start">
                            {reminders.length > 0 ? reminders.map((r, i) => (
                                <Badge key={i} className={cn("text-[10px] px-2 py-0.5 font-bold tracking-wide rounded-md border-0 shadow-none", r.color)}>
                                    {r.type === 'due' || r.type === 'overdue' ? <AlertCircle className="w-3 h-3 mr-1 inline-block" /> : null}
                                    {r.text}
                                </Badge>
                            )) : (
                                <Badge variant="secondary" className="bg-slate-100 text-slate-500 text-[10px] px-2 py-0.5 font-bold tracking-wide rounded-md border-0">
                                    No immediate dues
                                </Badge>
                            )}
                          </div>
                        </td>
                        <td className="px-6">
                          <div className="flex items-center justify-end gap-2">
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={() => handleEditCard(card)}
                              className="h-8 w-8 p-0 hover:bg-slate-100 rounded-lg"
                            >
                              <Edit className="h-4 w-4 text-slate-400" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="h-8 w-8 p-0 hover:bg-error/10 text-error rounded-lg" 
                              onClick={(e) => {
                                e.stopPropagation()
                                setDeletingId(card._id)
                                setShowDeleteConfirm(true)
                              }}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <DialogContent className="rounded-3xl border border-outline/10 p-8 shadow-2xl bg-surface">
          <DialogHeader className="flex flex-col items-center gap-4">
            <div className="h-16 w-16 bg-error/10 text-error rounded-full flex items-center justify-center">
              <Trash2 className="h-8 w-8" />
            </div>
            <DialogTitle className="text-xl font-bold text-on-surface">Delete Card?</DialogTitle>
            <DialogDescription className="text-center text-on-surface-variant/60">
              Are you sure you want to remove this credit card from your tracking list? This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="grid grid-cols-2 gap-4 mt-6">
            <Button variant="outline" onClick={() => setShowDeleteConfirm(false)} className="rounded-xl h-12 bg-surface">Cancel</Button>
            <Button variant="destructive" onClick={handleDeleteCard} className="rounded-xl h-12 font-bold">Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
