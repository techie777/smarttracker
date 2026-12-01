import { SidebarProvider } from '@/components/layout/sidebar-context'
import { Sidebar } from '@/components/layout/sidebar'
import { Header } from '@/components/layout/header'
import { GlobalAlerts } from '@/components/ui/global-alerts'

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <SidebarProvider>
      <div className="min-h-screen bg-background text-on-surface flex relative overflow-x-clip">
        {/* Sidebar */}
        <Sidebar />
        
        {/* Main Content Area */}
        <div className="flex-1 flex flex-col lg:ml-72 min-w-0">
          {/* Top Bar - 100% Fixed upon scroll */}
          <Header />
          
          {/* Content with top padding matching fixed header height */}
          <main className="flex-1 pt-14 sm:pt-16">
            <section className="px-3 sm:px-8 py-3 sm:py-5 pb-16 max-w-[1400px] mx-auto w-full">
              {children}
            </section>
          </main>
        </div>
        <GlobalAlerts />
      </div>
    </SidebarProvider>
  )
}
