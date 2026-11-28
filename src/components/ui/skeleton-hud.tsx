import { cn } from "@/lib/utils"

export function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("animate-pulse rounded-md bg-slate-200/60", className)}
      {...props}
    />
  )
}

export function SkeletonHUD() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="bg-white p-6 rounded-2xl border border-slate-100 flex flex-col justify-between h-40">
          <div className="flex justify-between items-start">
            <Skeleton className="w-10 h-10 rounded-xl" />
            <Skeleton className="w-12 h-5 rounded-md" />
          </div>
          <div className="space-y-2">
            <Skeleton className="w-24 h-3" />
            <Skeleton className="w-32 h-8" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function SkeletonTable() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
        <Skeleton className="w-48 h-6" />
        <Skeleton className="w-32 h-10 rounded-xl" />
      </div>
      <div className="p-6 space-y-6">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="flex items-center justify-between">
             <div className="flex items-center gap-4">
                <Skeleton className="w-10 h-10 rounded-full" />
                <div className="space-y-2">
                   <Skeleton className="w-32 h-4" />
                   <Skeleton className="w-24 h-3" />
                </div>
             </div>
             <Skeleton className="w-20 h-4" />
             <Skeleton className="w-24 h-6 rounded-full" />
             <Skeleton className="w-20 h-8 rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  )
}
