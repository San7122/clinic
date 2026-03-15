import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

const PURPOSES = ['General Checkup','Heart / BP','Kidney / Liver','Diabetes / Sugar','Pregnancy / LSCS','Normal Delivery','Thyroid','Ortho / Bones','Eyes','Skin','Dental','Other']
const SLOTS = ['09:00 AM','09:30 AM','10:00 AM','10:30 AM','11:00 AM','11:30 AM','12:00 PM','02:00 PM','02:30 PM','03:00 PM','04:00 PM','05:00 PM','06:00 PM','07:00 PM']

export default function PatientPortal() {
  const { user } = useAuth()
  const [doctors, setDoctors] = useState([])
  const [myTokens, setMyTokens] = useState([])
  const [myAppts, setMyAppts] = useState([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('home')
  const [showBook, setShowBook] = useState(false)
  const [selectedDoc, setSelectedDoc] = useState(null)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ appointment_date: new Date().toISOString().slice(0,10), time_slot:'10:00 AM', purpose:'General Checkup', patient_type:'New Patient' })
  const today = new Date().toISOString().slice(0,10)

  useEffect(() => { loadData(); const t = setInterval(loadData, 20000); return ()=>clearInterval(t) }, [])

  const loadData = async () => {
    const cid = user.clinic_id
    const [dRes, tkRes, aRes] = await Promise.all([
      supabase.from('doctors').select('*').eq('clinic_id', cid).eq('is_active', true),
      supabase.from('tokens').select('*').eq('clinic_id', cid).eq('token_date', today).neq('status','done').order('token_number'),
      supabase.from('appointments').select('*,doctors(name)').eq('clinic_id', cid).eq('patient_phone', user.phone||'').order('appointment_date',{ascending:false}).limit(5),
    ])
    setDoctors(dRes.data||[])
    setMyTokens(tkRes.data||[])
    setMyAppts(aRes.data||[])
    setLoading(false)
  }

  const bookAppointment = async () => {
    if (!selectedDoc) { toast.error('Please select a doctor'); return }
    setSaving(true)
    const { error } = await supabase.from('appointments').insert({
      clinic_id: user.clinic_id,
      patient_name: user.name,
      patient_phone: user.phone || '',
      doctor_id: selectedDoc.id,
      ...form,
      status: 'upcoming',
    })
    if (error) { toast.error(error.message) }
    else {
      toast.success('Appointment booked! ✅ You will get a WhatsApp confirmation.')
      setShowBook(false)
      setSelectedDoc(null)
      loadData()
    }
    setSaving(false)
  }

  const statusColor = { available:'bg-green-100 text-green-700 border-green-300', busy:'bg-yellow-100 text-yellow-700 border-yellow-300', off:'bg-red-100 text-red-600 border-red-200' }
  const currentlyServing = myTokens.find(t=>t.status==='in-room')
  const waitingAhead = currentlyServing ? myTokens.filter(t=>t.status==='waiting'&&t.token_number<(currentlyServing.token_number||999)).length : 0

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      {/* Welcome */}
      <div className="bg-gradient-to-r from-navy to-[#163354] rounded-2xl p-5 text-white text-center">
        <div className="w-14 h-14 bg-gradient-to-br from-teal2 to-teal rounded-full flex items-center justify-center text-2xl mx-auto mb-3 border-2 border-white/20">🧑‍⚕️</div>
        <h1 className="font-bold text-xl" style={{fontFamily:'Playfair Display,serif'}}>Welcome, {user?.name}! 🙏</h1>
        <p className="text-white/50 text-xs mt-1">RNT Memorial Clinic · Patient Portal</p>
        <p className="text-white/30 text-xs mt-0.5">{new Date().toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long'})}</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 bg-white rounded-xl p-1 border">
        {[{key:'home',icon:'🏠',label:'Home'},{key:'doctors',icon:'👨‍⚕️',label:'Doctors'},{key:'queue',icon:'🔢',label:'Queue'},{key:'appointments',icon:'📅',label:'My Bookings'}].map(t=>(
          <button key={t.key} onClick={()=>setTab(t.key)}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-all ${tab===t.key?'bg-navy text-white':'text-gray-400 hover:text-navy'}`}>
            <span>{t.icon}</span><span className="hidden sm:block">{t.label}</span>
          </button>
        ))}
      </div>

      {/* HOME TAB */}
      {tab==='home' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <button onClick={()=>setTab('doctors')} className="card border-2 border-teal/20 hover:border-teal2 transition-all text-center py-5 hover:-translate-y-1">
              <div className="text-3xl mb-2">📅</div>
              <div className="font-bold text-navy text-sm">Book Appointment</div>
              <div className="text-xs text-gray-400 mt-1">Choose doctor & time</div>
            </button>
            <button onClick={()=>setTab('queue')} className="card border-2 border-teal/20 hover:border-teal2 transition-all text-center py-5 hover:-translate-y-1">
              <div className="text-3xl mb-2">🔢</div>
              <div className="font-bold text-navy text-sm">Check Queue</div>
              <div className="text-xs text-gray-400 mt-1">See waiting list</div>
            </button>
          </div>

          {/* Current token highlight */}
          {currentlyServing && (
            <div className="bg-gradient-to-r from-blue-50 to-blue-100 border-2 border-blue-300 rounded-2xl p-4 text-center">
              <p className="text-xs font-bold text-blue-500 uppercase tracking-wider mb-1">Now Serving</p>
              <div className="text-4xl font-black text-blue-600" style={{fontFamily:'Playfair Display,serif'}}>{String(currentlyServing.token_number).padStart(2,'0')}</div>
              <p className="text-sm font-bold text-blue-700 mt-1">{currentlyServing.patient_name}</p>
              <p className="text-xs text-blue-400">{waitingAhead} patients ahead in queue</p>
            </div>
          )}

          {/* Clinic info */}
          <div className="card">
            <h3 className="font-bold text-navy mb-3">Clinic Information</h3>
            <div className="space-y-2 text-sm">
              {[{icon:'🕐',lbl:'Morning',val:'9:00 AM – 1:00 PM'},{icon:'🌆',lbl:'Evening',val:'5:00 PM – 8:00 PM'},{icon:'📅',lbl:'Days',val:'Monday – Saturday'},{icon:'📞',lbl:'Phone',val:'+91 98765 43210'},{icon:'📍',lbl:'Location',val:'Jaipur, Rajasthan'}].map(i=>(
                <div key={i.lbl} className="flex gap-3 items-center py-1.5 border-b border-gray-50 last:border-0">
                  <span className="text-base w-6 text-center">{i.icon}</span>
                  <span className="text-gray-400 text-xs font-bold w-16">{i.lbl}</span>
                  <span className="text-navy text-xs font-semibold">{i.val}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* DOCTORS TAB */}
      {tab==='doctors' && (
        <div className="space-y-3">
          <p className="text-xs text-gray-400 font-bold">Select a doctor to book appointment</p>
          {loading ? <p className="text-center text-gray-400 py-8">Loading...</p>
          : doctors.map(doc=>(
            <motion.div key={doc.id} initial={{opacity:0,y:10}} animate={{opacity:1,y:0}}
              className={`card border-2 transition-all cursor-pointer hover:-translate-y-0.5 ${selectedDoc?.id===doc.id?'border-teal2 bg-teal2/5':'border-gray-100 hover:border-teal2/40'}`}
              onClick={()=>{setSelectedDoc(doc);setShowBook(true)}}>
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 bg-gradient-to-br from-navy to-teal rounded-full flex items-center justify-center text-2xl flex-shrink-0">👨‍⚕️</div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-navy" style={{fontFamily:'Playfair Display,serif'}}>{doc.name}</h3>
                  <p className="text-xs text-teal font-bold mt-0.5">{doc.qualification}</p>
                  <p className="text-xs text-gray-500">{doc.speciality}</p>
                  <div className="flex gap-2 mt-2 flex-wrap">
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${statusColor[doc.status]||'bg-gray-100 text-gray-600'}`}>
                      {doc.status==='available'?'🟢 Available Now':doc.status==='busy'?'🟡 In Consultation':'🔴 Not Available'}
                    </span>
                    <span className="text-xs bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full font-bold">₹{doc.consultation_fee}</span>
                  </div>
                </div>
                {doc.status==='available' && (
                  <div className="flex-shrink-0">
                    <div className="bg-teal2 text-white text-xs font-bold px-3 py-1.5 rounded-xl">Book →</div>
                  </div>
                )}
              </div>
              {doc.status==='busy' && doc.evening_start && (
                <p className="text-xs text-yellow-600 mt-2 bg-yellow-50 px-3 py-1.5 rounded-lg">⏰ Next available: {doc.evening_start}</p>
              )}
            </motion.div>
          ))}
        </div>
      )}

      {/* QUEUE TAB */}
      {tab==='queue' && (
        <div className="space-y-3">
          {currentlyServing && (
            <div className="bg-gradient-to-r from-navy to-[#163354] rounded-2xl p-5 text-center">
              <p className="text-white/50 text-xs uppercase tracking-wider mb-1">Now Serving</p>
              <div className="text-5xl font-black text-teal2" style={{fontFamily:'Playfair Display,serif'}}>{String(currentlyServing.token_number).padStart(2,'0')}</div>
              <p className="text-white font-bold mt-1">{currentlyServing.patient_name}</p>
            </div>
          )}
          <div className="card">
            <h3 className="font-bold text-navy mb-3">Waiting List</h3>
            {loading ? <p className="text-center text-gray-400 py-4">Loading...</p>
            : myTokens.length===0 ? <p className="text-center text-gray-400 py-6 text-sm">No patients in queue right now</p>
            : <div className="space-y-2">
                {myTokens.map((t,i)=>(
                  <div key={t.id} className={`flex items-center gap-3 p-3 rounded-xl ${t.status==='in-room'?'bg-blue-50 border-2 border-blue-300':'bg-gray-50 border border-gray-100'}`}>
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-black text-sm flex-shrink-0 ${t.status==='in-room'?'bg-blue-500 text-white':'bg-gray-200 text-gray-600'}`}>{String(t.token_number).padStart(2,'0')}</div>
                    <div className="flex-1">
                      <div className="font-bold text-sm text-navy">{t.patient_name}</div>
                      <div className="text-xs text-gray-400">{t.doctor_name}</div>
                    </div>
                    <span className={`text-xs font-bold ${t.status==='in-room'?'text-blue-600':'text-yellow-600'}`}>{t.status==='in-room'?'In Room ✓':'Waiting'}</span>
                  </div>
                ))}
              </div>
            }
          </div>
        </div>
      )}

      {/* MY BOOKINGS TAB */}
      {tab==='appointments' && (
        <div className="space-y-3">
          <button onClick={()=>{setTab('doctors')}} className="btn-primary w-full justify-center text-sm">+ Book New Appointment</button>
          <div className="card">
            <h3 className="font-bold text-navy mb-3">My Appointments</h3>
            {myAppts.length===0 ? <p className="text-center text-gray-400 py-6 text-sm">No appointments yet</p>
            : myAppts.map(a=>(
              <div key={a.id} className="flex gap-3 p-3 border-b border-gray-50 last:border-0">
                <div className="text-2xl">📅</div>
                <div>
                  <div className="font-bold text-sm text-navy">{a.doctors?.name}</div>
                  <div className="text-xs text-gray-400">{a.appointment_date} · {a.time_slot}</div>
                  <div className="text-xs text-gray-400">{a.purpose}</div>
                  <span className={`text-xs font-bold mt-1 inline-block ${a.status==='done'?'text-green-600':a.status==='upcoming'?'text-blue-600':'text-yellow-600'}`}>{a.status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Book Modal */}
      <AnimatePresence>
        {showBook && selectedDoc && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
            <motion.div initial={{opacity:0,y:50}} animate={{opacity:1,y:0}} exit={{opacity:0,y:50}}
              className="bg-white rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
              <div className="bg-gradient-to-r from-navy to-[#163354] p-5 rounded-t-2xl flex items-center gap-3">
                <div className="w-12 h-12 bg-gradient-to-br from-teal2 to-teal rounded-full flex items-center justify-center text-xl">👨‍⚕️</div>
                <div>
                  <h2 className="text-white font-bold" style={{fontFamily:'Playfair Display,serif'}}>{selectedDoc.name}</h2>
                  <p className="text-white/50 text-xs">{selectedDoc.speciality} · ₹{selectedDoc.consultation_fee}</p>
                </div>
              </div>
              <div className="p-5 space-y-3">
                <div><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Date</label><input type="date" className="form-input" value={form.appointment_date} min={today} onChange={e=>setForm(f=>({...f,appointment_date:e.target.value}))}/></div>
                <div><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Time Slot</label>
                  <select className="form-input" value={form.time_slot} onChange={e=>setForm(f=>({...f,time_slot:e.target.value}))}>
                    {SLOTS.map(s=><option key={s}>{s}</option>)}
                  </select>
                </div>
                <div><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Purpose</label>
                  <select className="form-input" value={form.purpose} onChange={e=>setForm(f=>({...f,purpose:e.target.value}))}>
                    {PURPOSES.map(p=><option key={p}>{p}</option>)}
                  </select>
                </div>
                <div><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Visit Type</label>
                  <select className="form-input" value={form.patient_type} onChange={e=>setForm(f=>({...f,patient_type:e.target.value}))}>
                    <option>New Patient</option><option>Old Patient</option><option>Follow-up</option>
                  </select>
                </div>
                <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-3 text-xs text-yellow-700">
                  💡 Please arrive 10 minutes early. Bring previous reports if any.
                </div>
              </div>
              <div className="p-5 border-t flex gap-3">
                <button onClick={bookAppointment} disabled={saving} className="btn-primary flex-1 justify-center">{saving?'⏳ Booking...':'✅ Confirm Booking'}</button>
                <button onClick={()=>{setShowBook(false);setSelectedDoc(null)}} className="btn-outline">Cancel</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
