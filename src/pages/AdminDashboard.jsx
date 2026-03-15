import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

export default function AdminDashboard() {
  const { user } = useAuth()
  const [stats, setStats]         = useState({ doctors:0, patients:0, todayRevenue:0, monthRevenue:0, appointments:0, newPatients:0, followups:0, oldPatients:0 })
  const [monthlyData, setMonthly] = useState([])
  const [conditions, setConditions] = useState([])
  const [recentPayments, setRecentPayments] = useState([])
  const [doctors, setDoctors]     = useState([])
  const [filter, setFilter]       = useState('all')
  const [filteredPatients, setFilteredPatients] = useState([])
  const [loading, setLoading]     = useState(true)
  const today = new Date().toISOString().slice(0,10)
  const thisMonth = new Date().toISOString().slice(0,7)

  useEffect(() => { loadAll() }, [])

  const loadAll = async () => {
    const cid = user.clinic_id
    const [dRes, pRes, todayPayRes, monthPayRes, apptRes, visitRes, docRes] = await Promise.all([
      supabase.from('doctors').select('*').eq('clinic_id', cid).eq('is_active', true),
      supabase.from('patients').select('*').eq('clinic_id', cid).order('created_at', { ascending:false }),
      supabase.from('payments').select('amount').eq('clinic_id', cid).eq('payment_date', today),
      supabase.from('payments').select('amount,payment_date,payment_method').eq('clinic_id', cid).gte('payment_date', thisMonth + '-01'),
      supabase.from('appointments').select('*,doctors(name)').eq('clinic_id', cid).eq('appointment_date', today).order('time_slot'),
      supabase.from('visits').select('diagnosis,created_at').eq('clinic_id', cid),
      supabase.from('doctors').select('id,name,status,speciality,consultation_fee').eq('clinic_id', cid).eq('is_active', true),
    ])

    const patients = pRes.data || []
    const todayRev = (todayPayRes.data||[]).reduce((s,p)=>s+p.amount,0)
    const monthRev = (monthPayRes.data||[]).reduce((s,p)=>s+p.amount,0)

    // Monthly revenue last 6 months
    const monthly = []
    for (let i = 5; i >= 0; i--) {
      const d = new Date(); d.setMonth(d.getMonth() - i)
      const ym = d.toISOString().slice(0,7)
      const { data } = await supabase.from('payments').select('amount').eq('clinic_id', cid).gte('payment_date', ym+'-01').lte('payment_date', ym+'-31')
      monthly.push({ month: MONTHS[d.getMonth()], revenue: (data||[]).reduce((s,p)=>s+p.amount,0) })
    }

    // Condition frequency from diagnoses
    const diagMap = {}
    ;(visitRes.data||[]).forEach(v => {
      if (v.diagnosis) {
        const key = v.diagnosis.split(' ')[0]
        diagMap[key] = (diagMap[key]||0) + 1
      }
    })
    const condArr = Object.entries(diagMap).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([k,v])=>({name:k,count:v}))

    setStats({
      doctors: (dRes.data||[]).length,
      patients: patients.length,
      todayRevenue: todayRev,
      monthRevenue: monthRev,
      appointments: (apptRes.data||[]).length,
      newPatients: patients.filter(p=>p.patient_type==='New Patient').length,
      followups: patients.filter(p=>p.patient_type==='Follow-up').length,
      oldPatients: patients.filter(p=>p.patient_type==='Old Patient').length,
    })
    setMonthly(monthly)
    setConditions(condArr)
    setRecentPayments((monthPayRes.data||[]).slice(0,5))
    setDoctors(docRes.data||[])
    setFilteredPatients(patients.slice(0,8))
    setLoading(false)
  }

  const maxRev = Math.max(...monthlyData.map(m=>m.revenue), 1)

  const StatCard = ({icon,value,label,sub,color,delay}) => (
    <motion.div initial={{opacity:0,y:20}} animate={{opacity:1,y:0}} transition={{delay}}
      className="card hover:-translate-y-1 transition-all cursor-default">
      <div className="flex justify-between items-start">
        <div>
          <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">{label}</p>
          <p className={`text-2xl font-black ${color}`} style={{fontFamily:'Playfair Display,serif'}}>{value}</p>
          {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
        </div>
        <div className="text-3xl">{icon}</div>
      </div>
    </motion.div>
  )

  const hour = new Date().getHours()
  const greeting = hour<12?'Good Morning':hour<17?'Good Afternoon':'Good Evening'

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex justify-between items-start flex-wrap gap-3">
        <div>
          <p className="text-xs font-bold text-teal tracking-widest uppercase mb-1">Admin Overview</p>
          <h1 className="text-navy font-bold text-2xl">{greeting}, {user?.name} 👋</h1>
          <p className="text-gray-400 text-sm mt-1">{new Date().toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</p>
        </div>
        <div className="flex gap-2">
          <div className="bg-green-50 border border-green-200 px-4 py-2 rounded-xl text-xs font-bold text-green-700">🟢 System Online</div>
          <div className="bg-white border px-4 py-2 rounded-xl text-xs font-bold text-gray-500">{new Date().toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit',hour12:true})}</div>
        </div>
      </div>

      {/* Top stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon="🩺" value={loading?'...':stats.doctors}     label="Total Doctors"       color="text-teal"        sub="Active in clinic"     delay={0}   />
        <StatCard icon="👥" value={loading?'...':stats.patients}    label="Total Patients"      color="text-blue-600"    sub="All time registered"  delay={0.1} />
        <StatCard icon="💰" value={loading?'...':'₹'+stats.todayRevenue.toLocaleString('en-IN')} label="Today's Revenue" color="text-green-600" sub="Cash + Online"      delay={0.2} />
        <StatCard icon="📅" value={loading?'...':stats.appointments} label="Today's Appointments" color="text-purple-600" sub="Scheduled visits"    delay={0.3} />
      </div>

      {/* Patient breakdown */}
      <div className="grid grid-cols-3 gap-4">
        {[
          {icon:'🆕',val:stats.newPatients,lbl:'New Patients',cls:'text-teal',bg:'bg-teal/5 border-teal/20'},
          {icon:'🔁',val:stats.followups,lbl:'Follow-ups',cls:'text-purple-600',bg:'bg-purple-50 border-purple-200'},
          {icon:'👤',val:stats.oldPatients,lbl:'Old Patients',cls:'text-blue-600',bg:'bg-blue-50 border-blue-200'},
        ].map(s=>(
          <motion.div key={s.lbl} initial={{opacity:0}} animate={{opacity:1}} className={`card border text-center py-4 ${s.bg}`}>
            <div className="text-2xl mb-1">{s.icon}</div>
            <div className={`text-2xl font-black ${s.cls}`} style={{fontFamily:'Playfair Display,serif'}}>{loading?'...':s.val}</div>
            <div className="text-xs text-gray-500 font-bold mt-1">{s.lbl}</div>
          </motion.div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        {/* Monthly Revenue Chart */}
        <motion.div initial={{opacity:0,x:-20}} animate={{opacity:1,x:0}} transition={{delay:0.3}} className="card">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h3 className="font-bold text-navy">Monthly Revenue</h3>
              <p className="text-xs text-gray-400">Last 6 months</p>
            </div>
            <div className="text-right">
              <p className="text-lg font-black text-green-600" style={{fontFamily:'Playfair Display,serif'}}>₹{stats.monthRevenue.toLocaleString('en-IN')}</p>
              <p className="text-xs text-gray-400">This month</p>
            </div>
          </div>
          <div className="flex items-end gap-3 h-32">
            {monthlyData.map((m,i) => (
              <div key={m.month} className="flex-1 flex flex-col items-center gap-1">
                <span className="text-xs text-gray-500 font-bold">₹{m.revenue>999?Math.round(m.revenue/1000)+'k':m.revenue}</span>
                <motion.div
                  initial={{height:0}} animate={{height: `${(m.revenue/maxRev)*100}%`}}
                  transition={{delay: i*0.1, duration:0.5}}
                  className={`w-full rounded-t-lg min-h-[4px] ${i===monthlyData.length-1?'bg-gradient-to-t from-teal to-teal2':'bg-gradient-to-t from-gray-200 to-gray-300'}`}
                  style={{minHeight:'4px'}}
                />
                <span className="text-xs text-gray-400 font-bold">{m.month}</span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Doctor Status */}
        <motion.div initial={{opacity:0,x:20}} animate={{opacity:1,x:0}} transition={{delay:0.3}} className="card">
          <h3 className="font-bold text-navy mb-1">Doctor Status</h3>
          <p className="text-xs text-gray-400 mb-4">Live availability</p>
          <div className="space-y-3">
            {loading ? <p className="text-center text-gray-400 py-4">Loading...</p>
            : doctors.length === 0 ? <p className="text-center text-gray-400 py-4">No doctors added yet</p>
            : doctors.map(doc => (
              <div key={doc.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                <div className="w-10 h-10 bg-gradient-to-br from-navy to-teal rounded-full flex items-center justify-center text-lg flex-shrink-0">👨‍⚕️</div>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-sm text-navy truncate">{doc.name}</div>
                  <div className="text-xs text-gray-400 truncate">{doc.speciality}</div>
                </div>
                <div className="text-right flex-shrink-0">
                  <span className={`text-xs font-bold px-2 py-1 rounded-full ${doc.status==='available'?'bg-green-100 text-green-700':doc.status==='busy'?'bg-yellow-100 text-yellow-700':'bg-red-100 text-red-600'}`}>
                    {doc.status==='available'?'🟢':doc.status==='busy'?'🟡':'🔴'} {doc.status}
                  </span>
                  <div className="text-xs text-gray-400 mt-0.5">₹{doc.consultation_fee}</div>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Top Health Conditions */}
        <motion.div initial={{opacity:0,x:-20}} animate={{opacity:1,x:0}} transition={{delay:0.4}} className="card">
          <h3 className="font-bold text-navy mb-1">Top Health Conditions</h3>
          <p className="text-xs text-gray-400 mb-4">Most common diagnoses</p>
          {conditions.length === 0
            ? <p className="text-center text-gray-400 py-6 text-sm">No visit data yet — add patient visits to see conditions</p>
            : <div className="space-y-3">
                {conditions.map((c,i) => (
                  <div key={c.name} className="flex items-center gap-3">
                    <span className="w-5 h-5 bg-teal2/10 text-teal2 rounded-full flex items-center justify-center text-xs font-black flex-shrink-0">{i+1}</span>
                    <div className="flex-1">
                      <div className="flex justify-between mb-1">
                        <span className="text-xs font-bold text-navy">{c.name}</span>
                        <span className="text-xs text-gray-400">{c.count} cases</span>
                      </div>
                      <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <motion.div initial={{width:0}} animate={{width:`${(c.count/conditions[0].count)*100}%`}}
                          transition={{delay:0.5+i*0.1}} className="h-full bg-gradient-to-r from-teal2 to-teal rounded-full"/>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
          }
        </motion.div>

        {/* Recent Payments */}
        <motion.div initial={{opacity:0,x:20}} animate={{opacity:1,x:0}} transition={{delay:0.4}} className="card">
          <h3 className="font-bold text-navy mb-1">Recent Payments</h3>
          <p className="text-xs text-gray-400 mb-4">This month's transactions</p>
          {recentPayments.length === 0
            ? <p className="text-center text-gray-400 py-6 text-sm">No payments this month</p>
            : <div className="space-y-2">
                {recentPayments.map((p,i) => (
                  <div key={i} className="flex items-center gap-3 p-2.5 bg-gray-50 rounded-xl">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm flex-shrink-0 ${p.payment_method==='Cash'?'bg-green-100':'bg-blue-100'}`}>
                      {p.payment_method==='Cash'?'💵':'📱'}
                    </div>
                    <div className="flex-1">
                      <div className="text-xs font-bold text-navy">{p.payment_method} Payment</div>
                      <div className="text-xs text-gray-400">{p.payment_date}</div>
                    </div>
                    <div className={`font-black text-sm ${p.payment_method==='Cash'?'text-green-600':'text-blue-600'}`}>₹{p.amount}</div>
                  </div>
                ))}
              </div>
          }
        </motion.div>
      </div>
    </div>
  )
}
