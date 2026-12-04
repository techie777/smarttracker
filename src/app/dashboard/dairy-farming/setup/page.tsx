'use client'

import { useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { 
  ClipboardList, 
  Clock, 
  Plus, 
  Trash2, 
  CheckCircle,
  Building,
  Activity,
  Heart,
  Droplet,
  ShieldCheck,
  Coins,
  Milk,
  Wheat
} from 'lucide-react'

interface SetupItem {
  id: string
  name: string
  category: string
  isDone: boolean
  importance: 'अति आवश्यक' | 'आवश्यक' | 'वैकल्पिक'
}

interface RoutineTask {
  id: string
  time: string
  task: string
  operator: string
  notes: string
}

export default function DairySetupPage() {
  // सेटअप चेकलिस्ट (सरल हिंदी)
  const [setupItems, setSetupItems] = useState<SetupItem[]>([
    { 
      id: '1', 
      name: 'ऊंची छत वाला हवादार शेड और रबर मैट', 
      category: 'बुनियादी ढांचा',
      isDone: true, 
      importance: 'अति आवश्यक'
    },
    { 
      id: '2', 
      name: 'स्वच्छ पानी की नांद व स्वचालित पीने की व्यवस्था', 
      category: 'बुनियादी ढांचा',
      isDone: true, 
      importance: 'अति आवश्यक'
    },
    { 
      id: '3', 
      name: 'कुट्टी काटने की मशीन (Chaff Cutter) व सूखा भूसा गोदाम', 
      category: 'चारा तैयारी',
      isDone: true, 
      importance: 'अति आवश्यक'
    },
    { 
      id: '4', 
      name: 'फॉगर्स (पानी की फुहार वाले पंखे) व गर्मी बचाव व्यवस्था', 
      category: 'गर्मी प्रबंधन',
      isDone: false, 
      importance: 'आवश्यक'
    },
    { 
      id: '5', 
      name: 'पशु चिकित्सा प्राथमिक बॉक्स (लाल दवा, थन स्प्रे, थर्मामीटर)', 
      category: 'स्वास्थ्य व सुरक्षा',
      isDone: true, 
      importance: 'अति आवश्यक'
    },
    { 
      id: '6', 
      name: 'स्टेनलेस स्टील दूध की कैन (40L) व छलनी', 
      category: 'दूध उपकरण',
      isDone: true, 
      importance: 'आवश्यक'
    }
  ])

  // 24 घंटे की दिनचर्या (Daily Routine SOP)
  const [routine, setRoutine] = useState<RoutineTask[]>([
    { 
      id: '1', 
      time: '05:00 AM', 
      task: 'सुबह का दूध निकालना (Morning Milking)', 
      operator: 'सौरभ सिंह परमार', 
      notes: 'थन को लाल दवा से साफ करें, दूध निकालने के बाद 30 मिनट खड़ा रखें'
    },
    { 
      id: '2', 
      time: '06:30 AM', 
      task: 'सुबह का दाना व हरा-सूखा चारा डालना', 
      operator: 'सौरभ सिंह परमार', 
      notes: 'दाना भिगोकर दें, 50 ग्राम मिनरल मिक्सचर मिलाएं'
    },
    { 
      id: '3', 
      time: '08:00 AM', 
      task: 'कटड़ियों (Calves) को दूध पिलाना व शेड सफाई', 
      operator: 'सौरभ सिंह परमार', 
      notes: 'दोनों कटड़ियों को 1-1.5 लीटर दूध पिलाएं'
    },
    { 
      id: '4', 
      time: '12:30 PM', 
      task: 'दोपहर में नहलाना व ताजा पानी पिलाना', 
      operator: 'सौरभ सिंह परमार', 
      notes: 'गर्मी के तनाव से बचाने के लिए ठंडे पानी से नहलाएं'
    },
    { 
      id: '5', 
      time: '05:00 PM', 
      task: 'शाम का दूध निकालना (Evening Milking)', 
      operator: 'सौरभ सिंह परमार', 
      notes: 'दूध की मात्रा मापकर बहीखाता में दर्ज करें'
    },
    { 
      id: '6', 
      time: '06:30 PM', 
      task: 'शाम का चारा-दाना व रात्रि विश्राम', 
      operator: 'सौरभ सिंह परमार', 
      notes: 'सूखा व हरा चारा मिलाकर रात के लिए नांद में डालें'
    }
  ])

  // नया टास्क फ़ॉर्म
  const [newTime, setNewTime] = useState('')
  const [newTask, setNewTask] = useState('')
  const [newOperator, setNewOperator] = useState('सौरभ सिंह परमार')
  const [newNotes, setNewNotes] = useState('')

  const toggleSetup = (id: string) => {
    setSetupItems(prev => prev.map(item => item.id === id ? { ...item, isDone: !item.isDone } : item))
  }

  const handleAddRoutine = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTime || !newTask) return
    const newTaskObj: RoutineTask = {
      id: Date.now().toString(),
      time: newTime,
      task: newTask,
      operator: newOperator || 'सौरभ सिंह परमार',
      notes: newNotes
    }
    setRoutine(prev => [...prev, newTaskObj].sort((a, b) => a.time.localeCompare(b.time)))
    setNewTime('')
    setNewTask('')
    setNewNotes('')
  }

  const handleDeleteRoutine = (id: string) => {
    setRoutine(prev => prev.filter(t => t.id !== id))
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* हेडर */}
      <div className="pb-3 border-b border-outline/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-on-surface tracking-tight">2 भैंस सेटअप व दिनचर्या नियम</h1>
            <Badge className="bg-emerald-500/15 text-emerald-600 border-0 text-xs font-bold">
              फार्म प्रबंधन
            </Badge>
          </div>
          <p className="text-xs text-on-surface-variant font-medium mt-0.5">
            कुल ₹2,00,000 निवेश, 2 भैंस + 2 कटड़ियों का बुनियादी ढांचा व दैनिक 24 घंटे का कार्य चक्र
          </p>
        </div>
      </div>

      {/* पूंजी व पशु परिसंपत्ति कार्ड */}
      <div className="bg-surface rounded-2xl p-5 border border-outline/10 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="space-y-1.5 md:border-r border-outline/10 md:pr-5">
          <span className="text-xs font-bold text-on-surface-variant uppercase tracking-wider block">
            कुल पूंजी निवेश (Capital)
          </span>
          <p className="text-3xl font-extrabold text-on-surface tracking-tight">₹2,00,000</p>
          <div className="text-xs space-y-0.5 text-on-surface-variant pt-1">
            <p>मेरा निवेश (आपका): <strong className="text-primary font-bold">₹1,50,000</strong></p>
            <p>सौरभ सिंह परमार: <strong className="text-amber-600 font-bold">₹50,000</strong></p>
            <p className="text-[11px] text-emerald-700 font-bold pt-0.5">मुनाफ़ा (खर्च बाद): 40% आपका / 60% सौरभ</p>
          </div>
        </div>

        <div className="space-y-1.5 md:border-r border-outline/10 md:pr-5">
          <span className="text-xs font-bold text-on-surface-variant uppercase tracking-wider block">
            पशु स्थिति (2 भैंस + 2 कटड़ी)
          </span>
          <div className="text-xs space-y-1.5 pt-1">
            <div className="bg-surface-container-low p-2 rounded-xl flex items-center justify-between">
              <span>भैंस #1: <strong>~10L/दिन</strong> (5L+5L)</span>
              <Badge className="bg-emerald-500/15 text-emerald-700 border-0 text-[10px] font-bold">+1 मादा कटड़ी</Badge>
            </div>
            <div className="bg-surface-container-low p-2 rounded-xl flex items-center justify-between">
              <span>भैंस #2: <strong>~5-6L/दिन</strong> (2.5L+2.5L)</span>
              <Badge className="bg-emerald-500/15 text-emerald-700 border-0 text-[10px] font-bold">+1 मादा कटड़ी</Badge>
            </div>
          </div>
        </div>

        <div className="space-y-1.5 flex flex-col justify-between">
          <div>
            <span className="text-xs font-bold text-on-surface-variant uppercase tracking-wider block">
              दूध बिक्री व फार्म लीड
            </span>
            <p className="text-2xl font-bold text-emerald-600 tracking-tight mt-1">₹60.00 / लीटर</p>
            <p className="text-xs text-on-surface-variant mt-0.5">
              औसत बिक्री: <strong>14 – 15 लीटर/दिन</strong>
            </p>
          </div>
          <div className="bg-surface-container-low px-3 py-1.5 rounded-xl text-xs flex items-center justify-between">
            <span className="text-on-surface-variant">फार्म संचालक:</span>
            <strong className="text-amber-700">सौरभ सिंह परमार</strong>
          </div>
        </div>
      </div>

      {/* मुख्य 2 कॉलम ग्रिड: बायां = चेकलिस्ट, दायां = 24 घंटे की दिनचर्या */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* बायां कॉलम: फार्म चेकलिस्ट */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-surface rounded-2xl p-5 border border-outline/10 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-on-surface">फार्म जरूरी व्यवस्था चेकलिस्ट</h3>
                <p className="text-xs text-on-surface-variant font-medium">तैयार व्यवस्थाओं पर टिक करें</p>
              </div>
              <Badge className="bg-primary/10 text-primary border-0 text-xs font-bold">
                {setupItems.filter(i => i.isDone).length}/{setupItems.length} पूर्ण
              </Badge>
            </div>

            <div className="space-y-2">
              {setupItems.map((item) => (
                <div 
                  key={item.id}
                  onClick={() => toggleSetup(item.id)}
                  className={`flex items-start gap-3 p-3 rounded-xl border transition-all cursor-pointer ${
                    item.isDone 
                      ? 'bg-emerald-500/5 border-emerald-500/20 text-on-surface/50' 
                      : 'bg-surface-container-low border-outline/10 hover:border-primary/20'
                  }`}
                >
                  <div className={`h-4 w-4 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 ${
                    item.isDone ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-outline/30'
                  }`}>
                    {item.isDone && <CheckCircle className="h-3 w-3 text-white" />}
                  </div>
                  <div className="space-y-0.5 flex-1">
                    <span className={`text-xs font-bold block ${item.isDone ? 'line-through text-on-surface-variant/40' : 'text-on-surface'}`}>
                      {item.name}
                    </span>
                    <div className="flex items-center gap-2 text-[10px]">
                      <span className="text-on-surface-variant">{item.category}</span>
                      <span>·</span>
                      <span className="font-bold text-emerald-700">{item.importance}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* दायां कॉलम: 24 घंटे की दिनचर्या (Daily Routine SOP) */}
        <div className="lg:col-span-3 space-y-4">
          <div className="bg-surface rounded-2xl p-5 border border-outline/10 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-on-surface">दैनिक 24 घंटे का कार्य चक्र (Routine SOP)</h3>
                <p className="text-xs text-on-surface-variant font-medium">समय अनुसार दूध निकालने व चारा डालने का नियम</p>
              </div>
              <Badge className="bg-emerald-500/15 text-emerald-700 border-0 text-xs font-bold">
                संचालक: सौरभ सिंह
              </Badge>
            </div>

            <div className="space-y-2.5">
              {routine.map((task) => (
                <div key={task.id} className="p-3.5 rounded-xl bg-surface-container-low/70 border border-outline/10 flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="px-2 py-1 rounded-lg bg-primary/10 text-primary font-mono font-bold text-xs shrink-0">
                      {task.time}
                    </div>
                    <div className="space-y-0.5">
                      <h4 className="font-bold text-xs text-on-surface">{task.task}</h4>
                      <p className="text-[11px] text-on-surface-variant">{task.notes}</p>
                    </div>
                  </div>

                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleDeleteRoutine(task.id)}
                    className="h-7 w-7 p-0 text-on-surface-variant/40 hover:text-rose-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              ))}
            </div>

            {/* नया टास्क जोड़ें */}
            <form onSubmit={handleAddRoutine} className="pt-3 border-t border-outline/10 grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
              <Input
                placeholder="समय (05:00 AM)"
                value={newTime}
                onChange={(e) => setNewTime(e.target.value)}
                className="h-8 rounded-lg bg-surface-container-low border-0 text-xs"
              />
              <Input
                placeholder="कार्य का नाम"
                value={newTask}
                onChange={(e) => setNewTask(e.target.value)}
                className="h-8 rounded-lg bg-surface-container-low border-0 text-xs sm:col-span-2"
              />
              <Button type="submit" size="sm" className="h-8 rounded-lg bg-primary text-white text-xs font-bold">
                + जोड़ें
              </Button>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}
