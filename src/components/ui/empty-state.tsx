import { Info, Plus } from 'lucide-react'
import { Button } from './button'

interface EmptyStateProps {
  title: string
  description: string
  actionLabel?: string
  onAction?: () => void
  icon?: any
}

export function EmptyState({ 
  title, 
  description, 
  actionLabel, 
  onAction, 
  icon: Icon = Info 
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-20 px-8 text-center bg-white rounded-3xl border-2 border-dashed border-slate-100">
      <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mb-6">
        <Icon className="w-8 h-8 text-slate-300" />
      </div>
      <h3 className="text-lg font-black text-slate-900 uppercase tracking-widest">{title}</h3>
      <p className="text-sm font-medium text-slate-400 mt-2 max-w-xs">{description}</p>
      
      {actionLabel && onAction && (
        <Button 
          onClick={onAction} 
          className="mt-8 h-12 px-6 rounded-xl bg-slate-900 text-white font-bold gap-2 shadow-lg hover:shadow-slate-200 transition-all"
        >
          <Plus className="w-4 h-4" />
          {actionLabel}
        </Button>
      )}
    </div>
  )
}
