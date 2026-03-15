import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

export default function ReceptionistDashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [stats, setStats] = useState({ waiting:0, appointments:0, cashToday:0, tokenIssued:0 })
  const [appointments, setAppointments] = useState([])
  const [queue, setQueue] = useState([])
  const [loading, setLoading] = useState(true)
  const today = new Date().toISOString().slice(0,10)

  useEffect(() => { loadData(); const t = setInterval(loadData, 30000); return ()=>clearInterval(t) }, [])

  const loadData = async () => {
    const cid = user.clinic_id
    const [aRes, tkRes, pyRes] = await Promise.all([
      supabase.from('appointments').select('*,doctors(name)').eq('clinic_id',cid).eq('appointment_date',today).order('time_slot'),
      supabase.from('tokens').select('*,doctors(name)').eq('clinic_id',cid).eq('token_date',today).order('token_number'),
      supabase.from('payments').select('amount,payment_method').eq('clinic_id',cid).eq('payment_date',today),
    ])
    const payments = pyRes.data||[]
    const tokens = tkRes.data||[]
    setStats({
      waiting: tokens.filter(t=>t.status==='waiting').length,
      appointments: (aRes.data||[]).length,
      cashToday: payments.reduce((s,p)=>s+p.amount,0),
      tokenIssued: tokens.length,
    })
    setAppointments(aRes.data||[])
    setQueue(tokens.filter(t=>t.status!=='done').slice(0,6))
    setLoading(false)
  }

  const hour = new Date().getHours()
  const greeting = hour<12?'Good Morning':hour<17?'Good Afternoon':'Good Evening'

  const quickActions = [
    { icon:'💰', label:'Collect Payment', sub:'Issue token to patient', path:'/payment', color:'bg-green-50 border-green-200 hover:border-green-400' },
    { icon:'📅', label:'Book Appointment', sub:'Schedule a new visit', path:'/appointments', color:'bg-blue-50 border-blue-200 hover:border-blue-400' },
    { icon:'🔢', label:'Manage Queue', sub:'Call next patient', path:'/queue', color:'bg-yellow-50 border-yellow-200 hover:border-yellow-400' },
    { icon:'📋', label:'Patient Records', sub:'Search / Register patient', path:'/records', color:'bg-purple-50 border-purple-200 hover:border-purple-400' },
    { icon:'🟢', label:'Doctor Status', sub:'Update availability', path:'/availability', color:'bg-teal-50 border-teal-200 hover:border-teal-400' },
    { icon:'💬', label:'Send Reminder', sub:'WhatsApp patient', path:'/reminders', color:'bg-orange-50 border-orange-200 hover:border-orange-400' },
  ]

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-gradient-to-r from-navy to-[#163354] rounded-2xl p-5 text-white">
        <div className="flex justify-between items-start flex-wrap gap-3">
          <div>
            <p className="text-white/50 text-xs font-bold uppercase tracking-wider mb-1">Reception Desk</p>
            <h1 className="font-bold text-xl" style={{fontFamily:'Playfair Display,serif'}}>{greeting}, {user?.name} 👋</h1>
            <p className="text-white/50 text-xs mt-1">{new Date().toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long'})}</p>
          </div>
          <div className="text-right">
            <div className="text-2xl font-black text-teal2" style={{fontFamily:'Playfair Display,serif'}}>{new Date().toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit',hour12:true})}</div>
            <div className="flex gap-2 mt-1">
              <div className="text-xs bg-white/10 px-2 py-1 rounded-lg">{stats.waiting} waiting</div>
              <div className="text-xs bg-white/10 px-2 py-1 rounded-lg">{stats.appointments} apts today</div>
            </div>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {icon:'⏳',val:loading?'...':stats.waiting,     lbl:'Patients Waiting', cls:'text-yellow-600'},
          {icon:'📅',val:loading?'...':stats.appointments,lbl:"Today's Appointments",cls:'text-blue-600'},
          {icon:'💰',val:loading?'...':'₹'+stats.cashToday.toLocaleString('en-IN'),lbl:'Cash Collected',cls:'text-green-600'},
          {icon:'🎟️',val:loading?'...':stats.tokenIssued, lbl:'Tokens Issued',    cls:'text-purple-600'},
        ].map((s,i)=>(
          <motion.div key={s.lbl} initial={{opacity:0,y:20}} animate={{opacity:1,y:0}} transition={{delay:i*0.1}} className="card text-center py-3">
            <div className="text-2xl mb-1">{s.icon}</div>
            <div className={`text-xl font-black ${s.cls}`} style={{fontFamily:'Playfair Display,serif'}}>{s.val}</div>
            <div className="text-xs text-gray-400 font-bold mt-0.5">{s.lbl}</div>
          </motion.div>
        ))}
      </div>

      {/* Quick Actions */}
      <div>
        <h3 className="font-bold text-navy mb-3">Quick Actions</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {quickActions.map((a,i)=>(
            <motion.button key={a.path} initial={{opacity:0,scale:0.95}} animate={{opacity:1,scale:1}} transition={{delay:i*0.05}}
              onClick={()=>navigate(a.path)}
              className={`card border-2 text-left transition-all hover:-translate-y-1 cursor-pointer ${a.color}`}>
              <div className="text-2xl mb-2">{a.icon}</div>
              <div className="font-bold text-sm text-navy">{a.label}</div>
              <div className="text-xs text-gray-400 mt-0.5">{a.sub}</div>
            </motion.button>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        {/* Today appointments */}
        <div className="card">
          <div className="flex justify-between items-center mb-4">
            <div><h3 className="font-bold text-navy">Today's Appointments</h3><p className="text-xs text-gray-400">{stats.appointments} scheduled</p></div>
            <button onClick={()=>navigate('/appointments')} className="text-xs text-teal font-bold hover:underline">View all →</button>
          </div>
          {loading ? <p className="text-center text-gray-400 py-4">Loading...</p>
          : appointments.length === 0 ? <p className="text-center text-gray-400 py-6 text-sm">No appointments today</p>
          : <div className="space-y-2 max-h-52 overflow-y-auto scrollbar-thin">
              {appointments.map((a,i)=>(
                <div key={a.id} className="flex items-center gap-3 p-2.5 bg-gray-50 rounded-xl">
                  <div className="w-7 h-7 bg-gradient-to-br from-teal2 to-teal rounded-lg flex items-center justify-center text-white text-xs font-black flex-shrink-0">{String(i+1).padStart(2,'0')}</div>
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-xs text-navy truncate">{a.patient_name}</div>
                    <div className="text-xs text-gray-400">{a.time_slot} · {a.doctors?.name}</div>
                  </div>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${a.status==='done'?'bg-green-100 text-green-700':a.status==='in-room'?'bg-blue-100 text-blue-700':'bg-yellow-100 text-yellow-700'}`}>{a.status}</span>
                </div>
              ))}
            </div>
          }
        </div>

        {/* Live Queue */}
        <div className="card">
          <div className="flex justify-between items-center mb-4">
            <div><h3 className="font-bold text-navy">Live Token Queue</h3><p className="text-xs text-gray-400">{stats.waiting} patients waiting</p></div>
            <button onClick={()=>navigate('/queue')} className="text-xs text-teal font-bold hover:underline">Manage →</button>
          </div>
          {loading ? <p className="text-center text-gray-400 py-4">Loading...</p>
          : queue.length === 0 ? <p className="text-center text-gray-400 py-6 text-sm">No patients in queue</p>
          : <div className="space-y-2">
              {queue.map(t=>(
                <div key={t.id} className={`flex items-center gap-3 p-2.5 rounded-xl border ${t.status==='in-room'?'bg-blue-50 border-blue-200':'bg-gray-50 border-gray-100'}`}>
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-black text-xs flex-shrink-0 ${t.status==='in-room'?'bg-blue-500 text-white':'bg-yellow-400 text-white'}`}>{String(t.token_number).padStart(2,'0')}</div>
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-xs text-navy truncate">{t.patient_name}</div>
                    <div className="text-xs text-gray-400">{t.doctors?.name}</div>
                  </div>
                  <span className={`text-xs font-bold ${t.status==='in-room'?'text-blue-600':'text-yellow-600'}`}>{t.status==='in-room'?'In Room':'Waiting'}</span>
                </div>
              ))}
            </div>
          }
        </div>
      </div>
    </div>
  )
}
