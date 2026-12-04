'use client'

import { useState, useEffect, useMemo } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { HeartHandshake } from 'lucide-react'

export default function DairyTargetsPage() {
  const [dairyLogs, setDairyLogs] = useState<any[]>([])

  useEffect(() => {
    fetch('/api/dairy')
      .then(r => r.ok ? r.json() : { logs: [] })
      .then(d => {
        if (d.success && Array.isArray(d.logs)) setDairyLogs(d.logs)
      })
      .catch(() => {})
  }, [])

  const currentStats = useMemo(() => {
    if (dairyLogs.length === 0) {
      return { latestYield: 0, latestSold: 0, latestRevenue: 0, latestCost: 0, latestProfit: 0, monthProfit: 0 }
    }
    const latest = dairyLogs[0]
    const monthPrefix = new Date().toISOString().slice(0, 7)
    const monthProfit = dairyLogs
      .filter(l => (l.date || '').startsWith(monthPrefix))
      .reduce((s, l) => s + (Number(l.netProfit) || 0), 0)
    return {
      latestYield: Number(latest.totalYield || latest.totalLiters || 0),
      latestSold: Number(latest.soldMilk || 0),
      latestRevenue: Number(latest.grossRevenue || 0),
      latestCost: Number(latest.totalDailyCost || latest.totalExpense || 0),
      latestProfit: Number(latest.netProfit || 0),
      monthProfit
    }
  }, [dairyLogs])

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* 1. सरल हेडर (Clean Header) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-outline/10">
        <div>
          <h1 className="text-2xl font-bold text-on-surface tracking-tight">
            डेयरी लक्ष्य व स्थिति
          </h1>
          <p className="text-xs text-on-surface-variant font-medium mt-0.5">
            वर्तमान स्थिति बनाम आगामी 1 साल का विस्तार लक्ष्य
          </p>
        </div>
      </div>

      {/* 2. पंक्ति 1: वर्तमान डेयरी स्थिति (ROW 1: CURRENT STATUS - Clean Rectangles) */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-on-surface">1. वर्तमान स्थिति (Current Status)</h2>
            <Badge className="bg-emerald-500/15 text-emerald-700 border-0 font-bold text-[10px] py-0.5 px-2 rounded-md">
              चालू स्थिति (Active)
            </Badge>
          </div>
          <span className="text-[11px] text-on-surface-variant font-medium">2 भैंस व 2 कटड़ी फ़ार्म पर</span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {/* वर्तमान पशु */}
          <div className="bg-surface rounded-lg p-4 border border-outline/10 shadow-xs space-y-1.5">
            <span className="text-[11px] font-bold text-on-surface-variant uppercase">वर्तमान पशु</span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-black text-on-surface">2</span>
              <span className="text-xs font-semibold text-on-surface-variant">दुधारू भैंस</span>
            </div>
            <p className="text-[11px] text-emerald-700 font-bold">+2 मादा कटड़ी (बछिया)</p>
          </div>

          {/* वर्तमान दूध */}
          <div className="bg-surface rounded-lg p-4 border border-outline/10 shadow-xs space-y-1.5">
            <span className="text-[11px] font-bold text-on-surface-variant uppercase">दैनिक दूध</span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-black text-sky-700">{currentStats.latestYield}</span>
              <span className="text-xs font-semibold text-on-surface-variant">लीटर / दिन</span>
            </div>
            <p className="text-[11px] text-on-surface-variant font-medium">
              {dairyLogs.length > 0 ? `${currentStats.latestSold}L बिक्री @ ₹60/L` : 'कोई लॉग दर्ज नहीं'}
            </p>
          </div>

          {/* वर्तमान दैनिक कमाई */}
          <div className="bg-surface rounded-lg p-4 border border-outline/10 shadow-xs space-y-1.5">
            <span className="text-[11px] font-bold text-on-surface-variant uppercase">दैनिक कमाई</span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-black text-emerald-700 font-mono">₹{currentStats.latestRevenue.toLocaleString('en-IN')}</span>
              <span className="text-xs font-semibold text-on-surface-variant">/ दिन</span>
            </div>
            <p className="text-[11px] text-rose-600 font-medium">दैनिक चारा खर्च: ₹{currentStats.latestCost.toLocaleString('en-IN')}</p>
          </div>

          {/* वर्तमान मासिक मुनाफा */}
          <div className="bg-surface rounded-lg p-4 border border-outline/10 shadow-xs space-y-1.5">
            <span className="text-[11px] font-bold text-on-surface-variant uppercase">मासिक मुनाफा</span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-black text-purple-700 font-mono">₹{currentStats.monthProfit.toLocaleString('en-IN')}</span>
              <span className="text-xs font-semibold text-on-surface-variant">/ माह</span>
            </div>
            <p className="text-[11px] text-primary font-bold">दैनिक शुद्ध बचत: +₹{currentStats.latestProfit.toLocaleString('en-IN')}</p>
          </div>
        </div>
      </div>

      {/* 3. पंक्ति 2: आगामी 1 साल का लक्ष्य (ROW 2: UPCOMING 1-YEAR TARGET - Clean Rectangles) */}
      <div className="space-y-2.5 pt-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-on-surface">2. आगामी 1 साल का लक्ष्य (Upcoming 1-Year Target)</h2>
            <Badge className="bg-primary/10 text-primary border-0 font-bold text-[10px] py-0.5 px-2 rounded-md">
              1 साल का रोडमैप
            </Badge>
          </div>
          <span className="text-[11px] text-primary font-bold">लक्ष्य: 8 पशु · 60L दूध</span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {/* लक्ष्य पशु */}
          <div className="bg-surface rounded-lg p-4 border border-primary/20 shadow-xs space-y-2">
            <span className="text-[11px] font-bold text-primary uppercase">कुल पशु लक्ष्य</span>
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-black text-on-surface">8</span>
                <span className="text-xs font-semibold text-on-surface-variant">दुधारू पशु</span>
              </div>
              <p className="text-[11px] text-primary font-bold mt-0.5">+6 नए पशु जोड़ने हैं</p>
            </div>
            <div className="w-full h-1.5 bg-surface-container-high rounded-xs overflow-hidden">
              <div className="h-full bg-primary rounded-xs w-1/4" title="25% पूर्ण" />
            </div>
          </div>

          {/* लक्ष्य दूध */}
          <div className="bg-surface rounded-lg p-4 border border-sky-500/20 shadow-xs space-y-2">
            <span className="text-[11px] font-bold text-sky-700 uppercase">दैनिक दूध लक्ष्य</span>
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-black text-sky-700">60+</span>
                <span className="text-xs font-semibold text-on-surface-variant">लीटर / दिन</span>
              </div>
              <p className="text-[11px] text-sky-600 font-bold mt-0.5">4× उत्पादन वृद्धि</p>
            </div>
            <div className="w-full h-1.5 bg-surface-container-high rounded-xs overflow-hidden">
              <div className="h-full bg-sky-600 rounded-xs w-1/4" title="25% पूर्ण" />
            </div>
          </div>

          {/* लक्ष्य दैनिक कमाई */}
          <div className="bg-surface rounded-lg p-4 border border-emerald-500/20 shadow-xs space-y-2">
            <span className="text-[11px] font-bold text-emerald-800 uppercase">दैनिक कमाई लक्ष्य</span>
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-black text-emerald-700 font-mono">₹3,600</span>
                <span className="text-xs font-semibold text-on-surface-variant">/ दिन</span>
              </div>
              <p className="text-[11px] text-emerald-600 font-bold mt-0.5">60L × ₹60 भाव</p>
            </div>
            <div className="w-full h-1.5 bg-surface-container-high rounded-xs overflow-hidden">
              <div className="h-full bg-emerald-600 rounded-xs w-[23%]" title="23% पूर्ण" />
            </div>
          </div>

          {/* लक्ष्य मासिक मुनाफा */}
          <div className="bg-surface rounded-lg p-4 border border-purple-500/20 shadow-xs space-y-2">
            <span className="text-[11px] font-bold text-purple-700 uppercase">मासिक मुनाफा लक्ष्य</span>
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-black text-purple-700 font-mono">₹48,000</span>
                <span className="text-xs font-semibold text-on-surface-variant">/ माह</span>
              </div>
              <p className="text-[11px] text-purple-600 font-bold mt-0.5">दैनिक बचत: ₹1,600</p>
            </div>
            <div className="w-full h-1.5 bg-surface-container-high rounded-xs overflow-hidden">
              <div className="h-full bg-purple-600 rounded-xs w-[31%]" title="31% पूर्ण" />
            </div>
          </div>
        </div>
      </div>

      {/* 4. 1-साल के लक्ष्य का आय-व्यय व 50-50 बंटवारा (Rectangular Cards with Little Rounded Corners) */}
      <div className="bg-surface rounded-xl p-4 sm:p-5 border border-outline/10 shadow-xs space-y-3.5">
        <div className="flex items-center justify-between pb-2 border-b border-outline/10">
          <h2 className="text-sm font-bold text-on-surface">1-साल लक्ष्य का आय-व्यय गणित</h2>
          <span className="text-xs font-bold text-emerald-700 font-mono">शुद्ध बचत: ₹1,600 / दिन</span>
        </div>

        {/* 3 रेक्टेंगल बॉक्स (Little Corner Rounded Rectangles) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="bg-emerald-500/5 rounded-lg p-3.5 border border-emerald-500/20">
            <span className="text-[11px] font-bold text-emerald-800 uppercase block">दैनिक कमाई</span>
            <p className="text-xl font-black text-emerald-700 font-mono mt-0.5">₹3,600</p>
            <p className="text-[11px] text-on-surface-variant mt-0.5">60 लीटर × ₹60 भाव</p>
          </div>

          <div className="bg-rose-500/5 rounded-lg p-3.5 border border-rose-500/20">
            <span className="text-[11px] font-bold text-rose-800 uppercase block">दैनिक खर्च</span>
            <p className="text-xl font-black text-rose-700 font-mono mt-0.5">₹2,000</p>
            <p className="text-[11px] text-on-surface-variant mt-0.5">चारा, दाना व रखरखाव</p>
          </div>

          <div className="bg-primary/5 rounded-lg p-3.5 border border-primary/20">
            <span className="text-[11px] font-bold text-primary uppercase block">दैनिक शुद्ध लाभ</span>
            <p className="text-xl font-black text-primary font-mono mt-0.5">+₹1,600</p>
            <p className="text-[11px] text-emerald-700 font-bold mt-0.5">30 दिन = ₹48,000 / महीना</p>
          </div>
        </div>

        {/* 40-60 बंटवारा रेक्टेंगल पट्टी (सभी खर्चों के बाद) */}
        <div className="bg-surface-container-low rounded-lg p-3.5 border border-outline/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <HeartHandshake className="w-4 h-4 text-primary shrink-0" />
            <div>
              <span className="text-xs font-bold text-on-surface block">
                40% - 60% शुद्ध मुनाफा बंटवारा (सभी खर्चों के बाद)
              </span>
              <p className="text-[11px] text-on-surface-variant">मासिक ₹48,000 में आपका 40% व सौरभ सिंह का 60% हिस्सा (निवेश: ₹1,50,000 / ₹50,000)</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="bg-surface px-3 py-1.5 rounded-md border border-primary/20 text-center">
              <span className="text-[10px] text-on-surface-variant block">आपका 40%</span>
              <strong className="text-sm font-bold text-primary font-mono">₹19,200 <span className="text-[10px] font-normal">/माह</span></strong>
            </div>
            <div className="bg-surface px-3 py-1.5 rounded-md border border-amber-500/20 text-center">
              <span className="text-[10px] text-on-surface-variant block">सौरभ 60%</span>
              <strong className="text-sm font-bold text-amber-700 font-mono">₹28,800 <span className="text-[10px] font-normal">/माह</span></strong>
            </div>
          </div>
        </div>
      </div>

      {/* 5. 4 तिमाही चरण (Rectangular 4-Step Roadmap with Little Rounded Corners) */}
      <div className="bg-surface rounded-xl p-4 sm:p-5 border border-outline/10 shadow-xs space-y-3">
        <h2 className="text-sm font-bold text-on-surface">4 चरणों में 8 पशु विस्तार रोडमैप</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
          <div className="bg-emerald-500/5 border border-emerald-500/25 rounded-lg p-3 space-y-1">
            <div className="flex justify-between items-center">
              <strong className="text-emerald-900">चरण 1 [चालू]</strong>
              <Badge className="bg-emerald-600 text-white text-[9px] py-0 px-1.5 rounded-md">सक्रिय</Badge>
            </div>
            <p className="font-bold text-on-surface">2 भैंस · 15L दूध</p>
            <p className="text-on-surface-variant text-[11px]">दैनिक लाभ: <strong>₹500</strong></p>
          </div>

          <div className="bg-surface-container-low border border-outline/10 rounded-lg p-3 space-y-1">
            <strong className="text-on-surface">चरण 2 (माह 4–6)</strong>
            <p className="font-bold text-on-surface">4 भैंस (+2) · 30L दूध</p>
            <p className="text-on-surface-variant text-[11px]">दैनिक लाभ: <strong>₹800</strong> (₹24k/माह)</p>
          </div>

          <div className="bg-surface-container-low border border-outline/10 rounded-lg p-3 space-y-1">
            <strong className="text-on-surface">चरण 3 (माह 7–9)</strong>
            <p className="font-bold text-on-surface">6 भैंस (+2) · 45L दूध</p>
            <p className="text-on-surface-variant text-[11px]">दैनिक लाभ: <strong>₹1,200</strong> (₹36k/माह)</p>
          </div>

          <div className="bg-primary/5 border border-primary/25 rounded-lg p-3 space-y-1">
            <div className="flex justify-between items-center">
              <strong className="text-primary font-bold">चरण 4 (माह 10–12)</strong>
              <Badge className="bg-primary text-white text-[9px] py-0 px-1.5 rounded-md">लक्ष्य</Badge>
            </div>
            <p className="font-bold text-primary">8 पशु · 60L+ दूध</p>
            <p className="text-on-surface-variant text-[11px]">दैनिक लाभ: <strong className="text-primary">₹1,600</strong> (₹48k/माह)</p>
          </div>
        </div>
      </div>

      {/* 6. मुख्य कार्य (Rectangular Action Points with Little Rounded Corners) */}
      <div className="bg-surface rounded-xl p-4 border border-outline/10 shadow-xs space-y-2">
        <h2 className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">ज़रूरी कदम</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
          <div className="bg-surface-container-low p-2.5 rounded-lg border border-outline/5 font-medium">
            🏡 8 पशुओं हेतु शेड विस्तार
          </div>
          <div className="bg-surface-container-low p-2.5 rounded-lg border border-outline/5 font-medium">
            🌾 1 एकड़ नेपियर हरा चारा
          </div>
          <div className="bg-surface-container-low p-2.5 rounded-lg border border-outline/5 font-medium">
            🐄 2 कटड़ियों का पोषण
          </div>
          <div className="bg-surface-container-low p-2.5 rounded-lg border border-outline/5 font-medium">
            🥛 ₹60 भाव पर 30-40 परिवार
          </div>
        </div>
      </div>
    </div>
  )
}
