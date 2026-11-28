'use client'

import { useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { 
  Lightbulb, 
  TrendingUp, 
  Target, 
  DollarSign, 
  CheckCircle2, 
  XCircle, 
  Plus, 
  Minus,
  Sparkles,
  ArrowRight,
  TrendingDown,
  Layers,
  Percent,
  Clock,
  ShieldCheck,
  ShoppingBag
} from 'lucide-react'

export default function CloudKitchenBusiness() {
  // Profit Calculator State
  const [ordersPerDay, setOrdersPerDay] = useState(80)
  const [avgOrderValue, setAvgOrderValue] = useState(250)

  // Calculations
  const dailyRevenue = ordersPerDay * avgOrderValue
  const monthlyRevenue = dailyRevenue * 30
  
  const foodCostRatio = 0.28 // 28%
  const commissionRatio = 0.22 // 22%
  const packagingRatio = 0.07 // 7%
  
  const monthlyFoodCost = Math.round(monthlyRevenue * foodCostRatio)
  const monthlyCommission = Math.round(monthlyRevenue * commissionRatio)
  const monthlyPackaging = Math.round(monthlyRevenue * packagingRatio)
  
  const fixedRent = 20000 // ₹20k for home/small cloud kitchen setup
  const fixedUtilities = 8000 // ₹8k for gas, electric, water
  const staffSalaries = 30000 // ₹30k for kitchen assistants
  const marketingSpends = 12000 // ₹12k for hyperlocal promos
  
  const totalMonthlyExpenses = monthlyFoodCost + monthlyCommission + monthlyPackaging + fixedRent + fixedUtilities + staffSalaries + marketingSpends
  const netMonthlyProfit = Math.max(0, monthlyRevenue - totalMonthlyExpenses)
  const profitMarginPercentage = monthlyRevenue > 0 ? Math.round((netMonthlyProfit / monthlyRevenue) * 100) : 0

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-primary/10 via-purple-500/5 to-transparent border border-outline/10 p-8 sm:p-12 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="space-y-4 max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2 text-sm font-semibold text-primary shadow-sm">
            <Lightbulb className="h-4 w-4" /> Cloud Kitchen Business Model
          </div>
          <h1 className="text-4xl sm:text-5xl font-black text-on-surface tracking-tight leading-tight">
            The Digital Culinary Revolution
          </h1>
          <p className="text-on-surface-variant/70 font-semibold text-sm sm:text-base leading-relaxed">
            Unlocking high-margin, low-overhead restaurant scaling. Leverage localized digital ordering platforms, standardized thermal packaging, and zero front-of-house operating costs.
          </p>
        </div>
        <div className="flex gap-4 shrink-0">
          <div className="h-24 w-24 rounded-3xl bg-surface-container-high/60 backdrop-blur-md flex flex-col items-center justify-center border border-outline/10 shadow-sm">
            <span className="text-[10px] font-black uppercase text-on-surface-variant/40 tracking-wider">Est. Margin</span>
            <span className="text-2xl font-black text-emerald-600 mt-1">35%+</span>
          </div>
          <div className="h-24 w-24 rounded-3xl bg-surface-container-high/60 backdrop-blur-md flex flex-col items-center justify-center border border-outline/10 shadow-sm">
            <span className="text-[10px] font-black uppercase text-on-surface-variant/40 tracking-wider">Setup Time</span>
            <span className="text-2xl font-black text-primary mt-1">15 Days</span>
          </div>
        </div>
      </div>

      {/* Core Philosophy & Concept Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="rounded-[2rem] border-outline/10 bg-surface/40 backdrop-blur-md p-6 space-y-4">
          <div className="h-12 w-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shadow-inner">
            <Layers className="h-6 w-6" />
          </div>
          <h3 className="text-lg font-black tracking-tight text-on-surface uppercase">The Core Concept</h3>
          <p className="text-xs font-semibold text-on-surface-variant/80 leading-relaxed">
            A delivery-only restaurant setup completely stripped of dine-in seating, hostesses, and expensive retail real-estate leases. All customer orders are generated online and prepared in highly optimized commercial micro-kitchens.
          </p>
        </Card>

        <Card className="rounded-[2rem] border-outline/10 bg-surface/40 backdrop-blur-md p-6 space-y-4">
          <div className="h-12 w-12 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center shadow-inner">
            <Sparkles className="h-6 w-6" />
          </div>
          <h3 className="text-lg font-black tracking-tight text-on-surface uppercase">The Scalable Idea</h3>
          <p className="text-xs font-semibold text-on-surface-variant/80 leading-relaxed">
            Launching multiple virtual food brands (e.g. Italian Pasta Hub, Thin Crust Pizza Co., Gourmet Smash Burgers) from the exact same physical space using mutual ingredients, maximizing inventory turnover and utility rate.
          </p>
        </Card>

        <Card className="rounded-[2rem] border-outline/10 bg-surface/40 backdrop-blur-md p-6 space-y-4">
          <div className="h-12 w-12 rounded-2xl bg-purple-500/10 text-purple-600 flex items-center justify-center shadow-inner">
            <Target className="h-6 w-6" />
          </div>
          <h3 className="text-lg font-black tracking-tight text-on-surface uppercase">The Strategic Vision</h3>
          <p className="text-xs font-semibold text-on-surface-variant/80 leading-relaxed">
            Transitioning the business model from a standalone local kitchen to a localized network of micro-franchises. Supported by real-time inventory management, automated vendor sync, and predictive order forecasting tools.
          </p>
        </Card>
      </div>

      {/* Interactive Earning Benefits Calculator */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 pt-4">
        
        {/* Input variables */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="rounded-[2.5rem] border-outline/10 bg-surface/50 backdrop-blur-md p-8 space-y-8">
            <div>
              <Badge className="bg-primary/10 text-primary font-black uppercase text-[8px] tracking-widest border-none mb-2">
                Operational ROI modeling
              </Badge>
              <h3 className="text-xl font-black text-on-surface tracking-tight">Earnings Calculator</h3>
              <p className="text-[10px] font-bold text-on-surface-variant/40 mt-1 uppercase tracking-wide">Adjust sliders to test monthly income scenarios</p>
            </div>

            {/* Daily Orders Variable */}
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-xs font-black uppercase tracking-wider text-on-surface-variant/70">Daily Delivery Orders</span>
                <span className="text-lg font-black text-primary">{ordersPerDay} Orders</span>
              </div>
              <div className="flex items-center gap-3">
                <Button 
                  size="icon" 
                  variant="outline" 
                  onClick={() => setOrdersPerDay(prev => Math.max(10, prev - 5))}
                  className="h-10 w-10 rounded-xl border-outline/10 text-on-surface hover:bg-surface-container-high shrink-0 animate-none hover:bg-transparent"
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <input 
                  type="range" 
                  min="10" 
                  max="300" 
                  step="5"
                  value={ordersPerDay} 
                  onChange={e => setOrdersPerDay(parseInt(e.target.value))}
                  className="flex-1 accent-primary h-2 bg-surface-container-high rounded-lg cursor-pointer"
                />
                <Button 
                  size="icon" 
                  variant="outline" 
                  onClick={() => setOrdersPerDay(prev => Math.min(300, prev + 5))}
                  className="h-10 w-10 rounded-xl border-outline/10 text-on-surface hover:bg-surface-container-high shrink-0 animate-none hover:bg-transparent"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Average Order Value Variable */}
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-xs font-black uppercase tracking-wider text-on-surface-variant/70">Avg. Order Value (AOV)</span>
                <span className="text-lg font-black text-primary">₹{avgOrderValue}</span>
              </div>
              <div className="flex items-center gap-3">
                <Button 
                  size="icon" 
                  variant="outline" 
                  onClick={() => setAvgOrderValue(prev => Math.max(100, prev - 10))}
                  className="h-10 w-10 rounded-xl border-outline/10 text-on-surface hover:bg-surface-container-high shrink-0 animate-none hover:bg-transparent"
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <input 
                  type="range" 
                  min="100" 
                  max="600" 
                  step="10"
                  value={avgOrderValue} 
                  onChange={e => setAvgOrderValue(parseInt(e.target.value))}
                  className="flex-1 accent-primary h-2 bg-surface-container-high rounded-lg cursor-pointer"
                />
                <Button 
                  size="icon" 
                  variant="outline" 
                  onClick={() => setAvgOrderValue(prev => Math.min(600, prev + 10))}
                  className="h-10 w-10 rounded-xl border-outline/10 text-on-surface hover:bg-surface-container-high shrink-0 animate-none hover:bg-transparent"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-surface-container-low border border-outline/5 text-[10px] font-bold text-on-surface-variant/60 leading-relaxed">
              💡 <span className="font-extrabold text-on-surface">Calculated Ratios:</span> Food Cost (28%), Aggregator Fee (22%), Packaging Materials (7%), and structured kitchen operational budgets pre-factored.
            </div>
          </Card>
        </div>

        {/* Output Financial Sheet */}
        <div className="lg:col-span-3">
          <Card className="rounded-[2.5rem] border-outline/10 bg-surface/50 backdrop-blur-md p-8 h-full flex flex-col justify-between">
            <div className="space-y-6">
              <div className="flex justify-between items-center border-b border-outline/5 pb-4">
                <h4 className="text-sm font-black uppercase tracking-wider text-on-surface">Monthly Financial Breakdown</h4>
                <Badge className="bg-emerald-500/10 text-emerald-600 font-extrabold px-3 py-1 border-none rounded-full">
                  ₹{dailyRevenue} Gross Daily Rev
                </Badge>
              </div>

              {/* Expense Table */}
              <div className="space-y-3.5 text-xs">
                <div className="flex justify-between items-center text-on-surface-variant font-semibold">
                  <span>Gross Monthly Sales (₹{avgOrderValue} x {ordersPerDay} x 30)</span>
                  <span className="font-extrabold text-on-surface">₹{monthlyRevenue.toLocaleString('en-IN')}</span>
                </div>
                
                <div className="flex justify-between items-center text-rose-500 font-semibold pl-3 border-l-2 border-rose-200">
                  <span>Standard Food Cost (28%)</span>
                  <span>- ₹{monthlyFoodCost.toLocaleString('en-IN')}</span>
                </div>

                <div className="flex justify-between items-center text-rose-500 font-semibold pl-3 border-l-2 border-rose-200">
                  <span>Aggregator Commission (22%)</span>
                  <span>- ₹{monthlyCommission.toLocaleString('en-IN')}</span>
                </div>

                <div className="flex justify-between items-center text-rose-500 font-semibold pl-3 border-l-2 border-rose-200">
                  <span>Thermal Packaging SOP Cost (7%)</span>
                  <span>- ₹{monthlyPackaging.toLocaleString('en-IN')}</span>
                </div>

                <div className="flex justify-between items-center text-rose-500 font-semibold pl-3 border-l-2 border-rose-200">
                  <span>Rent & Commercial Utilities</span>
                  <span>- ₹{(fixedRent + fixedUtilities).toLocaleString('en-IN')}</span>
                </div>

                <div className="flex justify-between items-center text-rose-500 font-semibold pl-3 border-l-2 border-rose-200">
                  <span>Kitchen Staff Salaries & Marketing</span>
                  <span>- ₹{(staffSalaries + marketingSpends).toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>

            {/* Total Take-home highlight */}
            <div className="mt-8 bg-emerald-500/5 p-6 rounded-[2rem] border border-emerald-500/10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-emerald-600 block">Take-Home Monthly Net Profit</span>
                <span className="text-3xl font-black text-emerald-600 mt-1 block">
                  ₹{netMonthlyProfit.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="text-right">
                <Badge className="bg-emerald-600 text-white font-black text-xs px-3.5 py-2 border-none rounded-xl shadow-md shadow-emerald-600/10">
                  {profitMarginPercentage}% Net Margin
                </Badge>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Advantage vs Disadvantage Matrix */}
      <div className="space-y-6 pt-4">
        <div>
          <h2 className="text-2xl font-black text-on-surface tracking-tight">Advantages vs Disadvantages</h2>
          <p className="text-xs font-semibold text-on-surface-variant/50 uppercase tracking-widest mt-1">Detailed operational trade-offs and mitigation strategies</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Advantages List */}
          <Card className="rounded-[2.5rem] border-emerald-500/10 bg-emerald-500/[0.01] p-8 space-y-6">
            <h3 className="text-base font-black text-emerald-600 uppercase tracking-wider flex items-center gap-2.5">
              <CheckCircle2 className="h-5 w-5 text-emerald-500" /> Strategic Advantages (फायदे)
            </h3>
            
            <div className="space-y-4">
              <div className="flex gap-4 p-4 rounded-2xl bg-white/40 dark:bg-black/10 border border-outline/5">
                <div className="h-6 w-6 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0 font-black text-xs">1</div>
                <div>
                  <h4 className="text-xs font-black text-on-surface uppercase">Low Capital Expenditure (कम खर्च)</h4>
                  <p className="text-[11px] font-semibold text-on-surface-variant/80 leading-normal mt-1">
                    No interior designers, furniture, glass facade setups, or prime street-front leases. Setup cost is 80% lower than traditional restaurants.
                  </p>
                </div>
              </div>

              <div className="flex gap-4 p-4 rounded-2xl bg-white/40 dark:bg-black/10 border border-outline/5">
                <div className="h-6 w-6 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0 font-black text-xs">2</div>
                <div>
                  <h4 className="text-xs font-black text-on-surface uppercase">Infinite Multi-Brand Elasticity (एक जगह, कई ब्रांड)</h4>
                  <p className="text-[11px] font-semibold text-on-surface-variant/80 leading-normal mt-1">
                    Operate multiple menus (Pasta, Pizza, Burger, Smoothies) under distinct names from a single kitchen layout, using shared storage and staff.
                  </p>
                </div>
              </div>

              <div className="flex gap-4 p-4 rounded-2xl bg-white/40 dark:bg-black/10 border border-outline/5">
                <div className="h-6 w-6 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0 font-black text-xs">3</div>
                <div>
                  <h4 className="text-xs font-black text-on-surface uppercase">Unmatched Menu Agility (आसान बदलाव)</h4>
                  <p className="text-[11px] font-semibold text-on-surface-variant/80 leading-normal mt-1">
                    Test food concepts, adjust ingredient pricing, and add or retire items on digital platform menus instantly based on order conversion rates.
                  </p>
                </div>
              </div>
            </div>
          </Card>

          {/* Disadvantages List & Solutions */}
          <Card className="rounded-[2.5rem] border-rose-500/10 bg-rose-500/[0.01] p-8 space-y-6">
            <h3 className="text-base font-black text-rose-500 uppercase tracking-wider flex items-center gap-2.5">
              <XCircle className="h-5 w-5 text-rose-500" /> Operational Redlines (नुकसान व समाधान)
            </h3>
            
            <div className="space-y-4">
              <div className="flex gap-4 p-4 rounded-2xl bg-white/40 dark:bg-black/10 border border-outline/5">
                <div className="h-6 w-6 rounded-full bg-rose-500/10 text-rose-500 flex items-center justify-center shrink-0 font-black text-xs">1</div>
                <div>
                  <h4 className="text-xs font-black text-on-surface uppercase">No Foot Traffic / High Platform Cost</h4>
                  <p className="text-[11px] font-semibold text-on-surface-variant/80 leading-normal mt-1">
                    Lack of physical walk-ins requires dependency on Zomato/Swiggy visibility and high advertising commission.
                  </p>
                  <div className="mt-2.5 p-2 rounded-xl bg-emerald-500/5 text-[10px] font-bold text-emerald-800 border border-emerald-500/10">
                    🟢 <span className="font-black">Mitigation:</span> Launch targeted direct-ordering rewards via WhatsApp Business & SMS campaigns with zero platform fees.
                  </div>
                </div>
              </div>

              <div className="flex gap-4 p-4 rounded-2xl bg-white/40 dark:bg-black/10 border border-outline/5">
                <div className="h-6 w-6 rounded-full bg-rose-500/10 text-rose-500 flex items-center justify-center shrink-0 font-black text-xs">2</div>
                <div>
                  <h4 className="text-xs font-black text-on-surface uppercase">Delivery Quality Control & Sogginess</h4>
                  <p className="text-[11px] font-semibold text-on-surface-variant/80 leading-normal mt-1">
                    Prepared food remains in transit for 20-30 minutes, leading to heat loss, structural collapsing, or soggy crusts.
                  </p>
                  <div className="mt-2.5 p-2 rounded-xl bg-emerald-500/5 text-[10px] font-bold text-emerald-800 border border-emerald-500/10">
                    🟢 <span className="font-black">Mitigation:</span> Restrict menus to dry/semi-dry emulsions, standardise clay-coated boxes with micro-vents, and use dual-foil linings.
                  </div>
                </div>
              </div>
            </div>
          </Card>
          
        </div>
      </div>
      
    </div>
  )
}
