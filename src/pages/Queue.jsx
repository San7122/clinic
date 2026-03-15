import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

export default function Queue() {
  const { user } = useAuth()
  const [tokens, setTokens] = useState([])
  const [doctors, setDoctors] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedDoc, setSelectedDoc] = useState('all')
  const today = new Date().toISOString().slice(0,10)

  useEffect(() => { loadData(); const interval = setInterval(loadData, 30000); return () => clearInterval(interval) }, [])

  const loadData = async () => {
    const [tRes, dRes] = await Promise.all([
      supabase.from('tokens').select('*, doctors(name)').eq('clinic_id', user.clinic_id).eq('token_date', today).order('token_number'),
      supabase.from('doctors').select('id,name,status').eq('clinic_id', user.clinic_id).eq('is_active', true)
    ])
    setTokens(tRes.data || [])
    setDoctors(dRes.data || [])
    setLoading(false)
  }

  const updateToken = async (id, status) => {
    await supabase.from('tokens').update({ status }).eq('id', id)
    setTokens(prev => prev.map(t => t.id === id ? { ...t, status } : t))
    toast.success(`Token updated → ${status}`)
  }

  const callNext = async (doctorId) => {
    const waiting = tokens.filter(t => t.doctor_id === doctorId && t.status === 'waiting')
    if (waiting.length === 0) { toast('✅ No more patients waiting!'); return }
    // Mark current in-room as done
    const current = tokens.find(t => t.doctor_id === doctorId && t.status === 'in-room')
    if (current) await updateToken(current.id, 'done')
    // Call next
    await updateToken(waiting[0].id, 'in-room')
    toast.success(`📢 Token ${String(waiting[0].token_number).padStart(2,'0')} — ${waiting[0].patient_name} called!`)
  }

  const filtered = selectedDoc === 'all' ? tokens : tokens.filter(t => t.doctor_id === selectedDoc)
  const currentlyIn = tokens.filter(t => t.status === 'in-room')
  const waitingCount = tokens.filter(t => t.status === 'waiting').length
  const doneCount = tokens.filter(t => t.status === 'done').length

  const statusCfg = {
    waiting:  { cls:'bg-yellow-50 border-yellow-200',  badge:'badge-gold',   label:'Waiting' },
    'in-room':{ cls:'bg-blue-50 border-blue-200',     badge:'badge-blue',   label:'In Room' },
    done:     { cls:'bg-green-50 border-green-200',   badge:'badge-green',  label:'Done' },
    skipped:  { cls:'bg-red-50 border-red-200',       badge:'badge-red',    label:'Skipped' },
  }

  return (
    <div>
      <div className="flex justify-between items-start mb-6 flex-wrap gap-3">
        <div>
          <p className="text-xs font-bold text-teal tracking-widest uppercase mb-1">Live Queue</p>
          <h1 className="text-navy font-bold text-2xl">Token Queue</h1>
        </div>
        <button onClick={loadData} className="btn-outline text-sm">🔄 Refresh</button>
      </div>

      {/* NOW SERVING */}
      {currentlyIn.length > 0 && (
        <div className="bg-gradient-to-r from-navy to-[#163354] rounded-2xl p-6 mb-5 text-center relative overflow-hidden">
          <div className="absolute inset-0 opacity-5" style={{backgroundImage:'radial-gradient(circle, rgba(20,184,204,1) 1px, transparent 1px)',backgroundSize:'24px 24px'}}/>
          <p className="text-white/50 text-xs font-bold tracking-widest uppercase mb-2">Now Serving</p>
          {currentlyIn.map(t => (
            <div key={t.id}>
              <div className="text-6xl font-black text-teal2 mb-2" style={{fontFamily:'Playfair Display,serif'}}>
                {String(t.token_number).padStart(2,'0')}
              </div>
              <p className="text-white font-bold text-lg">{t.patient_name}</p>
              <p className="text-white/50 text-sm">with {t.doctors?.name}</p>
            </div>
          ))}
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-5">
        {[{icon:'🔢',val:tokens.length,lbl:'Total Tokens'},{icon:'⏳',val:waitingCount,lbl:'Waiting'},{icon:'✅',val:doneCount,lbl:'Done'}].map(s=>(
          <div key={s.lbl} className="card text-center py-3">
            <div className="text-xl mb-1">{s.icon}</div>
            <div className="text-2xl font-bold text-navy" style={{fontFamily:'Playfair Display,serif'}}>{s.val}</div>
            <div className="text-xs text-gray-400 font-bold uppercase">{s.lbl}</div>
          </div>
        ))}
      </div>

      {/* Doctor queues side by side */}
      <div className="grid md:grid-cols-2 gap-5 mb-5">
        {doctors.map(doc => {
          const docTokens = tokens.filter(t => t.doctor_id === doc.id)
          const docWaiting = docTokens.filter(t => t.status === 'waiting')
          const docInRoom = docTokens.find(t => t.status === 'in-room')
          return (
            <div key={doc.id} className="card">
              <div className="flex justify-between items-center mb-3">
                <div>
                  <div className="font-bold text-navy text-sm">{doc.name}</div>
                  <div className={`text-xs font-bold mt-0.5 ${doc.status==='available'?'text-green-600':doc.status==='busy'?'text-yellow-600':'text-red-500'}`}>
                    {doc.status==='available'?'🟢':doc.status==='busy'?'🟡':'🔴'} {doc.status}
                  </div>
                </div>
                <div className="flex gap-2 items-center">
                  <span className="badge-gold text-xs">{docWaiting.length} waiting</span>
                  <button onClick={()=>callNext(doc.id)} className="btn-primary text-xs py-1.5 px-3">▶ Call Next</button>
                </div>
              </div>
              <div className="space-y-2 max-h-48 overflow-y-auto scrollbar-thin">
                {docTokens.length === 0 ? <p className="text-center text-gray-400 text-xs py-4">No tokens yet</p>
                : docTokens.map(t => (
                  <div key={t.id} className={`flex items-center gap-2 p-2 rounded-lg border text-xs ${statusCfg[t.status]?.cls || 'bg-gray-50 border-gray-100'}`}>
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center font-black flex-shrink-0 ${t.status==='in-room'?'bg-blue-500 text-white':t.status==='done'?'bg-green-500 text-white':t.status==='skipped'?'bg-red-400 text-white':'bg-yellow-400 text-white'}`}>
                      {String(t.token_number).padStart(2,'0')}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-navy truncate">{t.patient_name}</div>
                    </div>
                    <span className={statusCfg[t.status]?.badge||'badge-gray'}>{statusCfg[t.status]?.label}</span>
                    {t.status === 'waiting' && (
                      <button onClick={()=>updateToken(t.id,'skipped')} className="text-red-400 hover:text-red-600 font-bold">✕</button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>

      {/* Quick actions */}
      <div className="card">
        <h3 className="font-bold text-navy mb-3 text-sm">Quick Actions</h3>
        <div className="flex gap-2 flex-wrap">
          {doctors.map(doc => (
            <button key={doc.id} onClick={()=>callNext(doc.id)} className="btn-primary text-xs">▶ Call Next — {doc.name.split(' ')[1] || doc.name}</button>
          ))}
          <button onClick={()=>{tokens.filter(t=>t.status==='waiting').forEach(t=>updateToken(t.id,'done'))}} className="btn-outline text-xs">✓ Mark All Done</button>
        </div>
      </div>
    </div>
  )
}
