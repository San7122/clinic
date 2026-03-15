import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

const PURPOSES = ['General Checkup','Heart / BP','Kidney / Liver','Diabetes / Sugar','Pregnancy / LSCS','Normal Delivery','Thyroid','Ortho / Bones','Eyes','Skin','Dental','Mental Health','Other']
const TYPES = ['New Patient','Old Patient','Follow-up']
const SLOTS = ['09:00 AM','09:30 AM','10:00 AM','10:30 AM','11:00 AM','11:30 AM','12:00 PM','12:30 PM','02:00 PM','02:30 PM','03:00 PM','03:30 PM','04:00 PM','05:00 PM','05:30 PM','06:00 PM','06:30 PM','07:00 PM']

export default function Appointments() {
  const { user } = useAuth()
  const [appointments, setAppointments] = useState([])
  const [doctors, setDoctors] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [filterDate, setFilterDate] = useState(new Date().toISOString().slice(0,10))
  const [form, setForm] = useState({ patient_name:'', patient_phone:'', doctor_id:'', appointment_date: new Date().toISOString().slice(0,10), time_slot:'10:00 AM', purpose:'General Checkup', patient_type:'New Patient' })

  useEffect(() => { loadData() }, [filterDate])

  const loadData = async () => {
    setLoading(true)
    const [aRes, dRes] = await Promise.all([
      supabase.from('appointments').select('*, doctors(name)').eq('clinic_id', user.clinic_id).eq('appointment_date', filterDate).order('time_slot'),
      supabase.from('doctors').select('id,name').eq('clinic_id', user.clinic_id).eq('is_active', true)
    ])
    setAppointments(aRes.data || [])
    setDoctors(dRes.data || [])
    setLoading(false)
  }

  const book = async () => {
    if (!form.patient_name || !form.patient_phone || !form.doctor_id) { toast.error('Fill all required fields'); return }
    setSaving(true)
    const { error } = await supabase.from('appointments').insert({ ...form, clinic_id: user.clinic_id })
    if (error) { toast.error(error.message); } else { toast.success('Appointment booked! 📅'); setShowForm(false); loadData() }
    setSaving(false)
  }

  const updateStatus = async (id, status) => {
    await supabase.from('appointments').update({ status }).eq('id', id)
    setAppointments(prev => prev.map(a => a.id === id ? { ...a, status } : a))
    toast.success(`Status updated → ${status}`)
  }

  const deleteAppt = async (id) => {
    await supabase.from('appointments').delete().eq('id', id)
    setAppointments(prev => prev.filter(a => a.id !== id))
    toast.success('Appointment removed')
  }

  const statusConfig = {
    upcoming:  { cls:'badge-gray',   label:'Upcoming' },
    waiting:   { cls:'badge-gold',   label:'Waiting' },
    'in-room': { cls:'badge-blue',   label:'In Room' },
    done:      { cls:'badge-green',  label:'Done' },
    cancelled: { cls:'badge-red',    label:'Cancelled' },
  }
  const typeColor = { 'New Patient':'badge-teal', 'Old Patient':'badge-gray', 'Follow-up':'badge-purple' }

  const counts = { total: appointments.length, done: appointments.filter(a=>a.status==='done').length, waiting: appointments.filter(a=>a.status==='waiting'||a.status==='upcoming').length }

  return (
    <div>
      <div className="flex justify-between items-start mb-6 flex-wrap gap-3">
        <div>
          <p className="text-xs font-bold text-teal tracking-widest uppercase mb-1">Schedule</p>
          <h1 className="text-navy font-bold text-2xl">Appointments</h1>
        </div>
        <div className="flex gap-3 flex-wrap">
          <input type="date" value={filterDate} onChange={e=>setFilterDate(e.target.value)} className="form-input w-40 text-sm"/>
          <button onClick={()=>setShowForm(true)} className="btn-primary">+ Book Appointment</button>
        </div>
      </div>

      {/* Mini stats */}
      <div className="grid grid-cols-3 gap-4 mb-5">
        {[{icon:'📅',val:counts.total,lbl:'Total Today'},{icon:'⏳',val:counts.waiting,lbl:'Waiting'},{icon:'✅',val:counts.done,lbl:'Completed'}].map(s=>(
          <div key={s.lbl} className="card text-center py-4">
            <div className="text-2xl mb-1">{s.icon}</div>
            <div className="text-2xl font-bold text-navy" style={{fontFamily:'Playfair Display,serif'}}>{s.val}</div>
            <div className="text-xs text-gray-400 font-bold uppercase tracking-wide mt-1">{s.lbl}</div>
          </div>
        ))}
      </div>

      {/* List */}
      <div className="card">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-bold text-navy">
            {new Date(filterDate).toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long'})}
          </h3>
          <button onClick={loadData} className="text-xs text-teal font-bold hover:underline">🔄 Refresh</button>
        </div>

        {loading ? <div className="text-center py-10 text-gray-400">Loading...</div>
        : appointments.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <div className="text-4xl mb-3">📅</div>
            <p className="font-bold text-navy">No appointments for this date</p>
            <button onClick={()=>setShowForm(true)} className="btn-primary mt-4 text-xs">+ Book First Appointment</button>
          </div>
        ) : (
          <div className="space-y-3">
            {appointments.map((a,i) => (
              <motion.div key={a.id} initial={{opacity:0,x:-10}} animate={{opacity:1,x:0}} transition={{delay:i*0.05}}
                className="flex items-center gap-3 p-3 border border-gray-100 rounded-xl hover:border-teal2/30 transition-all flex-wrap">
                <div className="w-8 h-8 bg-gradient-to-br from-teal2 to-teal rounded-lg flex items-center justify-center text-white text-xs font-black flex-shrink-0">
                  {String(i+1).padStart(2,'0')}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-sm text-navy">{a.patient_name}</div>
                  <div className="text-xs text-gray-400">{a.patient_phone} · {a.time_slot} · {a.doctors?.name}</div>
                  <div className="text-xs text-gray-400">{a.purpose}</div>
                </div>
                <div className="flex gap-2 items-center flex-wrap">
                  <span className={typeColor[a.patient_type]||'badge-gray'}>{a.patient_type}</span>
                  <span className={statusConfig[a.status]?.cls||'badge-gray'}>{statusConfig[a.status]?.label||a.status}</span>
                </div>
                {/* Quick actions */}
                <div className="flex gap-1">
                  {a.status !== 'done' && a.status !== 'cancelled' && (
                    <>
                      <button onClick={()=>updateStatus(a.id,'waiting')} className="text-xs bg-yellow-50 text-yellow-600 px-2 py-1 rounded-lg font-bold hover:bg-yellow-100 transition-all">Waiting</button>
                      <button onClick={()=>updateStatus(a.id,'in-room')} className="text-xs bg-blue-50 text-blue-600 px-2 py-1 rounded-lg font-bold hover:bg-blue-100 transition-all">In Room</button>
                      <button onClick={()=>updateStatus(a.id,'done')} className="text-xs bg-green-50 text-green-600 px-2 py-1 rounded-lg font-bold hover:bg-green-100 transition-all">Done ✓</button>
                    </>
                  )}
                  <button onClick={()=>deleteAppt(a.id)} className="text-xs bg-red-50 text-red-500 px-2 py-1 rounded-lg font-bold hover:bg-red-100 transition-all">✕</button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Book Modal */}
      <AnimatePresence>
        {showForm && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <motion.div initial={{opacity:0,scale:0.9}} animate={{opacity:1,scale:1}} exit={{opacity:0,scale:0.9}}
              className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
              <div className="bg-gradient-to-r from-navy to-[#163354] p-5 rounded-t-2xl">
                <h2 className="text-white font-bold text-lg" style={{fontFamily:'Playfair Display,serif'}}>📅 Book Appointment</h2>
              </div>
              <div className="p-5 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2"><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Patient Name *</label><input className="form-input" placeholder="Full name" value={form.patient_name} onChange={e=>setForm(f=>({...f,patient_name:e.target.value}))}/></div>
                  <div><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Phone *</label><input className="form-input" placeholder="+91 XXXXX XXXXX" value={form.patient_phone} onChange={e=>setForm(f=>({...f,patient_phone:e.target.value}))}/></div>
                  <div><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Patient Type</label>
                    <select className="form-input" value={form.patient_type} onChange={e=>setForm(f=>({...f,patient_type:e.target.value}))}>
                      {TYPES.map(t=><option key={t}>{t}</option>)}
                    </select>
                  </div>
                  <div><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Doctor *</label>
                    <select className="form-input" value={form.doctor_id} onChange={e=>setForm(f=>({...f,doctor_id:e.target.value}))}>
                      <option value="">-- Select Doctor --</option>
                      {doctors.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}
                    </select>
                  </div>
                  <div><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Time Slot</label>
                    <select className="form-input" value={form.time_slot} onChange={e=>setForm(f=>({...f,time_slot:e.target.value}))}>
                      {SLOTS.map(s=><option key={s}>{s}</option>)}
                    </select>
                  </div>
                  <div><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Date</label><input type="date" className="form-input" value={form.appointment_date} onChange={e=>setForm(f=>({...f,appointment_date:e.target.value}))}/></div>
                  <div><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Purpose</label>
                    <select className="form-input" value={form.purpose} onChange={e=>setForm(f=>({...f,purpose:e.target.value}))}>
                      {PURPOSES.map(p=><option key={p}>{p}</option>)}
                    </select>
                  </div>
                </div>
              </div>
              <div className="p-5 border-t flex gap-3">
                <button onClick={book} disabled={saving} className="btn-primary flex-1 justify-center">{saving?'⏳ Saving...':'📅 Confirm Appointment'}</button>
                <button onClick={()=>setShowForm(false)} className="btn-outline">Cancel</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
