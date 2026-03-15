import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

const TEMPLATES = {
  appointment: (name, doctor, time) =>
`🏥 *RNT Memorial Clinic*
आपका स्वास्थ्य हमारी प्रतिबद्धता

Namaste ${name}! 🙏

Your appointment is confirmed with *${doctor}* at *${time}*.

📍 RNT Memorial Clinic, Jaipur
📞 +91 98765 43210

Please arrive 10 mins early with previous reports.`,

  medicine: (name, medicines) =>
`💊 *Medicine Reminder — RNT Memorial Clinic*

Namaste ${name}! 🙏

Your daily medicine reminder:
${medicines.split(',').map(m=>`✅ ${m.trim()}`).join('\n')}

⚠️ Do not skip doses.
Questions? Call: 📞 +91 98765 43210`,

  followup: (name, date) =>
`🔁 *Follow-up Reminder — RNT Memorial Clinic*

Namaste ${name}! 🙏

Your follow-up visit is pending${date?` on *${date}*`:''}.

Please book your appointment soon for best health outcomes.

📅 Call: +91 98765 43210
_आपका स्वास्थ्य हमारी प्रतिबद्धता_ 🏥`,

  report: (name) =>
`🧪 *Test Report Ready — RNT Memorial Clinic*

Namaste ${name}! 🙏

Your medical test report is ready for collection.

📍 Visit: RNT Memorial Clinic, Jaipur
🕐 Timing: 9 AM – 8 PM (Mon–Sat)
📞 +91 98765 43210`,
}

export default function Reminders() {
  const { user } = useAuth()
  const [patients, setPatients] = useState([])
  const [reminders, setReminders] = useState([])
  const [loading, setLoading] = useState(true)
  const [tplType, setTplType] = useState('appointment')
  const [form, setForm] = useState({ patient_name:'', patient_phone:'', doctor:'', time:'10:00 AM', medicines:'', followup_date:'' })
  const [preview, setPreview] = useState('')
  const [showPreview, setShowPreview] = useState(false)

  useEffect(() => { loadData() }, [])
  useEffect(() => { buildPreview() }, [tplType, form])

  const loadData = async () => {
    const [rRes, pRes] = await Promise.all([
      supabase.from('reminders').select('*').eq('clinic_id', user.clinic_id).order('sent_at', { ascending:false }).limit(20),
      supabase.from('patients').select('name,phone').eq('clinic_id', user.clinic_id).limit(50)
    ])
    setReminders(rRes.data || [])
    setPatients(pRes.data || [])
    setLoading(false)
  }

  const buildPreview = () => {
    const { patient_name, doctor, time, medicines, followup_date } = form
    const name = patient_name || 'Patient'
    let msg = ''
    if (tplType === 'appointment') msg = TEMPLATES.appointment(name, doctor||'Dr. Amit Kumar', time||'10:00 AM')
    else if (tplType === 'medicine') msg = TEMPLATES.medicine(name, medicines||'Medicine 1, Medicine 2')
    else if (tplType === 'followup') msg = TEMPLATES.followup(name, followup_date)
    else msg = TEMPLATES.report(name)
    setPreview(msg)
  }

  const sendWhatsApp = () => {
    if (!form.patient_phone) { toast.error('Enter phone number'); return }
    const encoded = encodeURIComponent(preview)
    window.open(`https://wa.me/${form.patient_phone.replace(/\D/g,'')}?text=${encoded}`, '_blank')
    // Log it
    supabase.from('reminders').insert({
      clinic_id: user.clinic_id,
      patient_name: form.patient_name,
      patient_phone: form.patient_phone,
      reminder_type: tplType,
      message: preview,
    }).then(() => { toast.success(`💬 WhatsApp opened for ${form.patient_name}`); loadData() })
  }

  const sendBulk = async () => {
    toast.success('📢 Bulk reminder feature — coming in next update!')
  }

  const tplConfig = [
    { key:'appointment', icon:'📅', label:'Appointment', desc:'Remind about upcoming visit' },
    { key:'medicine',    icon:'💊', label:'Medicine',    desc:'Daily medicine timing' },
    { key:'followup',    icon:'🔁', label:'Follow-up',   desc:'Pending follow-up alert' },
    { key:'report',      icon:'🧪', label:'Report Ready',desc:'Test report collection' },
  ]

  return (
    <div>
      <div className="flex justify-between items-start mb-6 flex-wrap gap-3">
        <div>
          <p className="text-xs font-bold text-teal tracking-widest uppercase mb-1">Auto Messaging</p>
          <h1 className="text-navy font-bold text-2xl">WhatsApp Reminders</h1>
        </div>
        <button onClick={sendBulk} className="btn-primary text-sm">📢 Bulk Send</button>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        {/* Left: Compose */}
        <div>
          {/* Template select */}
          <div className="grid grid-cols-2 gap-3 mb-5">
            {tplConfig.map(t => (
              <button key={t.key} onClick={()=>setTplType(t.key)}
                className={`p-3 rounded-xl border-2 text-left transition-all ${tplType===t.key?'border-teal2 bg-teal2/5':'border-gray-200 bg-white hover:border-teal2/50'}`}>
                <div className="text-xl mb-1">{t.icon}</div>
                <div className="font-bold text-sm text-navy">{t.label}</div>
                <div className="text-xs text-gray-400">{t.desc}</div>
              </button>
            ))}
          </div>

          {/* Form */}
          <div className="card space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Patient Name</label>
                <input list="patient-list" className="form-input" placeholder="Type name..." value={form.patient_name} onChange={e=>{
                  setForm(f=>({...f,patient_name:e.target.value}))
                  const p = patients.find(x=>x.name===e.target.value)
                  if (p) setForm(f=>({...f,patient_name:p.name,patient_phone:p.phone}))
                }}/>
                <datalist id="patient-list">{patients.map(p=><option key={p.phone} value={p.name}/>)}</datalist>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Phone *</label>
                <input className="form-input" placeholder="+91 XXXXX XXXXX" value={form.patient_phone} onChange={e=>setForm(f=>({...f,patient_phone:e.target.value}))}/>
              </div>
              {tplType === 'appointment' && <>
                <div><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Doctor</label><input className="form-input" placeholder="Dr. Amit Kumar" value={form.doctor} onChange={e=>setForm(f=>({...f,doctor:e.target.value}))}/></div>
                <div><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Time</label><input className="form-input" placeholder="10:00 AM" value={form.time} onChange={e=>setForm(f=>({...f,time:e.target.value}))}/></div>
              </>}
              {tplType === 'medicine' && (
                <div className="col-span-2"><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Medicines (comma separated)</label><input className="form-input" placeholder="Amlodipine 5mg, Metformin 500mg" value={form.medicines} onChange={e=>setForm(f=>({...f,medicines:e.target.value}))}/></div>
              )}
              {tplType === 'followup' && (
                <div><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Follow-up Date</label><input type="date" className="form-input" value={form.followup_date} onChange={e=>setForm(f=>({...f,followup_date:e.target.value}))}/></div>
              )}
            </div>
            <div className="flex gap-2">
              <button onClick={sendWhatsApp} className="btn-green flex-1 justify-center text-sm">💬 Send on WhatsApp</button>
              <button onClick={()=>setShowPreview(!showPreview)} className="btn-outline text-sm">👁️ Preview</button>
            </div>
          </div>

          {/* WhatsApp preview */}
          {showPreview && (
            <motion.div initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} className="mt-3 bg-[#ECE5DD] rounded-2xl p-4">
              <div className="flex items-center gap-3 mb-3 pb-3 border-b border-black/10">
                <div className="w-9 h-9 bg-gradient-to-br from-teal2 to-teal rounded-full flex items-center justify-center text-white font-black text-sm">✚</div>
                <div><div className="font-bold text-sm text-gray-900">RNT Memorial Clinic</div><div className="text-xs text-gray-500">Online</div></div>
              </div>
              <div className="bg-white rounded-tr-xl rounded-b-xl p-3 text-xs text-gray-800 leading-relaxed whitespace-pre-line shadow-sm max-w-xs">
                {preview}
                <div className="text-right text-gray-400 text-xs mt-1">Just now ✓✓</div>
              </div>
            </motion.div>
          )}
        </div>

        {/* Right: Log */}
        <div className="card">
          <h3 className="font-bold text-navy mb-1">Sent Reminders</h3>
          <p className="text-xs text-gray-400 mb-4">Recent messages sent to patients</p>
          {loading ? <div className="text-center py-8 text-gray-400">Loading...</div>
          : reminders.length === 0 ? <div className="text-center py-10 text-gray-400"><div className="text-3xl mb-2">💬</div><p className="text-sm">No reminders sent yet</p></div>
          : (
            <div className="space-y-2 max-h-96 overflow-y-auto scrollbar-thin">
              {reminders.map(r => (
                <div key={r.id} className="flex items-center gap-3 p-2.5 bg-gray-50 rounded-xl">
                  <div className="text-lg flex-shrink-0">{tplConfig.find(t=>t.key===r.reminder_type)?.icon || '💬'}</div>
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-sm text-navy truncate">{r.patient_name}</div>
                    <div className="text-xs text-gray-400 truncate">{r.patient_phone} · {r.reminder_type}</div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <div className="text-green-600 font-bold text-xs">✓✓ Sent</div>
                    <div className="text-xs text-gray-400">{new Date(r.sent_at).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit',hour12:true})}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
