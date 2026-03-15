import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

const DAYS = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun']
const SPECIALITIES = [
  'General Medicine','Internal Medicine','Cardiology (Heart)','Neurology (Brain & Nerves)',
  'Orthopedics (Bones & Joints)','Gynecology & Obstetrics','Pediatrics (Children)',
  'Dermatology (Skin)','Ophthalmology (Eyes)','ENT (Ear, Nose, Throat)',
  'Dentistry','Psychiatry (Mental Health)','Oncology (Cancer)',
  'Endocrinology (Diabetes & Thyroid)','Nephrology (Kidney)','Gastroenterology (Stomach & Liver)',
  'Pulmonology (Lungs & Chest)','Urology','Rheumatology','General Surgery','Other',
]
const empty = { name:'', qualification:'', speciality:'', reg_number:'', consultation_fee:300, morning_start:'09:00', morning_end:'13:00', evening_start:'17:00', evening_end:'20:00', available_days:['Mon','Tue','Wed','Thu','Fri','Sat'], status:'available' }

export default function ManageDoctors() {
  const { user } = useAuth()
  const [doctors, setDoctors] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(empty)
  const [saving, setSaving] = useState(false)

  useEffect(() => { loadDoctors() }, [])

  const loadDoctors = async () => {
    const { data } = await supabase.from('doctors').select('*').eq('clinic_id', user.clinic_id).order('created_at')
    setDoctors(data || [])
    setLoading(false)
  }

  const openAdd = () => { setForm(empty); setEditing(null); setShowForm(true) }
  const openEdit = (doc) => { setForm({...doc}); setEditing(doc.id); setShowForm(true) }

  const toggleDay = (day) => {
    setForm(f => ({
      ...f,
      available_days: f.available_days.includes(day)
        ? f.available_days.filter(d => d !== day)
        : [...f.available_days, day]
    }))
  }

  const handleSave = async () => {
    if (!form.name || !form.speciality) { toast.error('Name & speciality required'); return }
    setSaving(true)
    try {
      if (editing) {
        const { error } = await supabase.from('doctors').update({
          name: form.name, qualification: form.qualification,
          speciality: form.speciality, reg_number: form.reg_number,
          consultation_fee: parseInt(form.consultation_fee),
          available_days: form.available_days, status: form.status,
          morning_start: form.morning_start, morning_end: form.morning_end,
          evening_start: form.evening_start, evening_end: form.evening_end,
        }).eq('id', editing)
        if (error) throw error
        toast.success('Doctor updated! ✅')
      } else {
        const { error } = await supabase.from('doctors').insert({
          ...form,
          clinic_id: user.clinic_id,
          consultation_fee: parseInt(form.consultation_fee),
        })
        if (error) throw error
        toast.success('Doctor added! 🎉')
      }
      setShowForm(false)
      loadDoctors()
    } catch (err) {
      toast.error('Something went wrong')
      console.error(err)
    } finally {
      setSaving(false)
    }
  }

  const toggleActive = async (doc) => {
    await supabase.from('doctors').update({ is_active: !doc.is_active }).eq('id', doc.id)
    toast.success(doc.is_active ? 'Doctor deactivated' : 'Doctor activated')
    loadDoctors()
  }

  const updateStatus = async (id, status) => {
    await supabase.from('doctors').update({ status }).eq('id', id)
    loadDoctors()
  }

  const statusColor = { available:'badge-green', busy:'badge-gold', off:'badge-red' }

  return (
    <div>
      <div className="flex justify-between items-start mb-6 flex-wrap gap-3">
        <div>
          <p className="text-xs font-bold text-teal tracking-widest uppercase mb-1">Admin Panel</p>
          <h1 className="text-navy font-bold text-2xl">Manage Doctors</h1>
        </div>
        <button onClick={openAdd} className="btn-primary flex items-center gap-2">
          + Add New Doctor
        </button>
      </div>

      {/* Doctor Cards */}
      {loading ? (
        <div className="text-center py-12 text-gray-400">Loading doctors...</div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {doctors.map(doc => (
            <motion.div key={doc.id} layout className={`card border-t-4 ${doc.is_active ? 'border-teal2' : 'border-gray-200 opacity-60'}`}>
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 bg-gradient-to-br from-navy to-teal rounded-full flex items-center justify-center text-2xl flex-shrink-0">👨‍⚕️</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-bold text-navy text-lg" style={{fontFamily:'Playfair Display,serif'}}>{doc.name}</h3>
                    <span className={statusColor[doc.status] || 'badge-gray'}>{doc.status}</span>
                    {!doc.is_active && <span className="badge-red">Inactive</span>}
                  </div>
                  <p className="text-teal text-xs font-bold mt-0.5">{doc.qualification}</p>
                  <p className="text-gray-500 text-xs mt-1">{doc.speciality}</p>
                  <div className="flex gap-3 mt-2 text-xs text-gray-400 flex-wrap">
                    <span>💰 ₹{doc.consultation_fee}</span>
                    {doc.reg_number && <span>📋 Reg: {doc.reg_number}</span>}
                  </div>
                  <div className="flex gap-1 mt-2 flex-wrap">
                    {(doc.available_days || []).map(d => (
                      <span key={d} className="text-xs bg-teal/10 text-teal px-2 py-0.5 rounded-full font-semibold">{d}</span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Status toggle */}
              <div className="mt-4 flex gap-2 flex-wrap">
                {['available','busy','off'].map(s => (
                  <button
                    key={s}
                    onClick={() => updateStatus(doc.id, s)}
                    className={`text-xs px-3 py-1.5 rounded-lg font-bold transition-all border-2 ${doc.status === s ? 'bg-teal2 text-white border-teal2' : 'bg-white text-gray-400 border-gray-200 hover:border-teal2'}`}
                  >
                    {s === 'available' ? '🟢' : s === 'busy' ? '🟡' : '🔴'} {s}
                  </button>
                ))}
              </div>

              {/* Actions */}
              <div className="mt-3 flex gap-2 pt-3 border-t border-gray-100">
                <button onClick={() => openEdit(doc)} className="btn-outline text-xs py-1.5 px-3 flex-1">✏️ Edit</button>
                <button onClick={() => toggleActive(doc)} className={`text-xs py-1.5 px-3 rounded-lg font-bold transition-all flex-1 ${doc.is_active ? 'bg-red-50 text-red-500 hover:bg-red-100' : 'bg-green-50 text-green-600 hover:bg-green-100'}`}>
                  {doc.is_active ? '⛔ Deactivate' : '✅ Activate'}
                </button>
              </div>
            </motion.div>
          ))}

          {/* Empty add card */}
          <motion.button
            onClick={openAdd}
            className="card border-dashed border-2 border-gray-200 flex flex-col items-center justify-center gap-3 py-10 hover:border-teal2 hover:bg-teal2/5 transition-all cursor-pointer"
            whileHover={{ scale:1.01 }}
          >
            <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center text-2xl">➕</div>
            <div className="text-center">
              <div className="font-bold text-gray-400">Add New Doctor</div>
              <div className="text-xs text-gray-300 mt-1">Click to add another doctor</div>
            </div>
          </motion.button>
        </div>
      )}

      {/* Add / Edit Form Modal */}
      <AnimatePresence>
        {showForm && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity:0, scale:0.9 }}
              animate={{ opacity:1, scale:1 }}
              exit={{ opacity:0, scale:0.9 }}
              className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
            >
              <div className="bg-gradient-to-r from-navy to-[#163354] p-5 rounded-t-2xl">
                <h2 className="text-white font-bold text-lg" style={{fontFamily:'Playfair Display,serif'}}>
                  {editing ? '✏️ Edit Doctor' : '➕ Add New Doctor'}
                </h2>
                <p className="text-white/50 text-xs mt-1">Fill all details and save</p>
              </div>

              <div className="p-5 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2">
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Doctor Name *</label>
                    <input className="form-input" placeholder="Dr. Full Name" value={form.name} onChange={e => setForm(f => ({...f, name:e.target.value}))} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Qualification</label>
                    <input className="form-input" placeholder="MBBS, MD..." value={form.qualification} onChange={e => setForm(f => ({...f, qualification:e.target.value}))} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Reg Number</label>
                    <input className="form-input" placeholder="12345" value={form.reg_number} onChange={e => setForm(f => ({...f, reg_number:e.target.value}))} />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Speciality *</label>
                    <select className="form-input" value={form.speciality} onChange={e => setForm(f => ({...f, speciality:e.target.value}))}>
                      <option value="">-- Select Speciality --</option>
                      {SPECIALITIES.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Consultation Fee (₹)</label>
                    <input className="form-input" type="number" placeholder="300" value={form.consultation_fee} onChange={e => setForm(f => ({...f, consultation_fee:e.target.value}))} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Status</label>
                    <select className="form-input" value={form.status} onChange={e => setForm(f => ({...f, status:e.target.value}))}>
                      <option value="available">🟢 Available</option>
                      <option value="busy">🟡 Busy</option>
                      <option value="off">🔴 Off Today</option>
                    </select>
                  </div>
                </div>

                {/* Timings */}
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Clinic Timings</label>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <p className="text-xs text-gray-400 mb-1">🌅 Morning Start</p>
                      <input type="time" className="form-input" value={form.morning_start} onChange={e => setForm(f => ({...f, morning_start:e.target.value}))} />
                    </div>
                    <div>
                      <p className="text-xs text-gray-400 mb-1">🌅 Morning End</p>
                      <input type="time" className="form-input" value={form.morning_end} onChange={e => setForm(f => ({...f, morning_end:e.target.value}))} />
                    </div>
                    <div>
                      <p className="text-xs text-gray-400 mb-1">🌆 Evening Start</p>
                      <input type="time" className="form-input" value={form.evening_start} onChange={e => setForm(f => ({...f, evening_start:e.target.value}))} />
                    </div>
                    <div>
                      <p className="text-xs text-gray-400 mb-1">🌆 Evening End</p>
                      <input type="time" className="form-input" value={form.evening_end} onChange={e => setForm(f => ({...f, evening_end:e.target.value}))} />
                    </div>
                  </div>
                </div>

                {/* Available days */}
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Available Days</label>
                  <div className="flex gap-2 flex-wrap">
                    {DAYS.map(d => (
                      <button
                        key={d} type="button"
                        onClick={() => toggleDay(d)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border-2 ${form.available_days?.includes(d) ? 'bg-teal2 text-white border-teal2' : 'bg-white text-gray-400 border-gray-200 hover:border-teal2'}`}
                      >{d}</button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-5 border-t border-gray-100 flex gap-3">
                <button onClick={handleSave} disabled={saving} className="btn-primary flex-1 justify-center">
                  {saving ? '⏳ Saving...' : editing ? '✅ Update Doctor' : '✅ Add Doctor'}
                </button>
                <button onClick={() => setShowForm(false)} className="btn-outline">Cancel</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
