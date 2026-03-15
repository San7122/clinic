import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

const emptyP = { name:'', phone:'', age:'', gender:'Male', blood_group:'B+', address:'', allergy:'None', patient_type:'New Patient' }
const emptyV = { diagnosis:'', symptoms:'', medicines:'', fees:'', payment_method:'Cash', next_visit_date:'', notes:'' }

export default function PatientRecords() {
  const { user } = useAuth()
  const [search, setSearch] = useState('')
  const [patients, setPatients] = useState([])
  const [selected, setSelected] = useState(null)
  const [visits, setVisits] = useState([])
  const [doctors, setDoctors] = useState([])
  const [showNewP, setShowNewP] = useState(false)
  const [showNewV, setShowNewV] = useState(false)
  const [formP, setFormP] = useState(emptyP)
  const [formV, setFormV] = useState({...emptyV, doctor_id:''})
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => { loadDoctors() }, [])

  const loadDoctors = async () => {
    const { data } = await supabase.from('doctors').select('id,name').eq('clinic_id', user.clinic_id).eq('is_active', true)
    setDoctors(data || [])
  }

  const searchPatients = async () => {
    if (!search.trim()) return
    setLoading(true)
    const { data } = await supabase.from('patients')
      .select('*')
      .eq('clinic_id', user.clinic_id)
      .or(`name.ilike.%${search}%,phone.ilike.%${search}%,patient_code.ilike.%${search}%`)
      .order('created_at', { ascending:false })
    setPatients(data || [])
    setSelected(null)
    setLoading(false)
  }

  const selectPatient = async (p) => {
    setSelected(p)
    setPatients([])
    setSearch(p.name)
    const { data } = await supabase.from('visits')
      .select('*, doctors(name)')
      .eq('patient_id', p.id)
      .order('created_at', { ascending:false })
    setVisits(data || [])
  }

  const registerPatient = async () => {
    if (!formP.name || !formP.phone) { toast.error('Name & phone required'); return }
    setSaving(true)
    try {
      const count = (await supabase.from('patients').select('id', { count:'exact' }).eq('clinic_id', user.clinic_id)).count || 0
      const code = `${user.clinic?.name?.substring(0,3).toUpperCase() || 'CLN'}-${String(count+1).padStart(3,'0')}`
      const { data, error } = await supabase.from('patients').insert({ ...formP, clinic_id: user.clinic_id, patient_code: code, age: parseInt(formP.age) || null }).select().single()
      if (error) throw error
      toast.success(`Patient registered! ID: ${code} 🎉`)
      setShowNewP(false)
      setFormP(emptyP)
      selectPatient(data)
    } catch (err) { toast.error('Failed to register'); console.error(err) }
    finally { setSaving(false) }
  }

  const addVisit = async () => {
    if (!formV.diagnosis || !formV.fees) { toast.error('Diagnosis & fees required'); return }
    setSaving(true)
    try {
      const meds = formV.medicines.split(',').map(m => m.trim()).filter(Boolean)
      const { error } = await supabase.from('visits').insert({
        clinic_id: user.clinic_id, patient_id: selected.id,
        doctor_id: formV.doctor_id || null,
        diagnosis: formV.diagnosis, symptoms: formV.symptoms,
        medicines: meds, fees: parseInt(formV.fees),
        payment_method: formV.payment_method,
        next_visit_date: formV.next_visit_date || null,
        notes: formV.notes,
      })
      if (error) throw error
      // Update patient type to old patient
      await supabase.from('patients').update({ patient_type: 'Old Patient' }).eq('id', selected.id)
      toast.success('Visit added successfully! ✅')
      setShowNewV(false)
      setFormV({...emptyV, doctor_id:''})
      selectPatient(selected)
    } catch (err) { toast.error('Failed to add visit'); console.error(err) }
    finally { setSaving(false) }
  }

  const typeColor = { 'New Patient':'badge-teal', 'Old Patient':'badge-gray', 'Follow-up':'badge-purple' }

  return (
    <div>
      <div className="flex justify-between items-start mb-6 flex-wrap gap-3">
        <div>
          <p className="text-xs font-bold text-teal tracking-widest uppercase mb-1">Complete History</p>
          <h1 className="text-navy font-bold text-2xl">Patient Records</h1>
        </div>
        <button onClick={() => setShowNewP(true)} className="btn-primary">+ New Patient</button>
      </div>

      {/* Search */}
      <div className="flex gap-3 mb-5">
        <input
          className="form-input flex-1"
          placeholder="Search by name, phone, or patient ID..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && searchPatients()}
        />
        <button onClick={searchPatients} className="btn-primary px-6">Search</button>
      </div>

      {/* Search results */}
      {patients.length > 0 && (
        <div className="card mb-4">
          <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Search Results ({patients.length})</p>
          <div className="space-y-2">
            {patients.map(p => (
              <div key={p.id} onClick={() => selectPatient(p)} className="flex items-center gap-3 p-3 border border-gray-100 rounded-xl hover:border-teal2 hover:bg-teal2/5 cursor-pointer transition-all">
                <div className="text-2xl">{p.gender === 'Female' ? '👩' : '👨'}</div>
                <div className="flex-1">
                  <div className="font-bold text-sm text-navy">{p.name}</div>
                  <div className="text-xs text-gray-400">{p.patient_code} · {p.phone} · {p.age} yrs</div>
                </div>
                <span className={typeColor[p.patient_type] || 'badge-gray'}>{p.patient_type}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Patient Profile */}
      {selected && (
        <motion.div initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} className="card overflow-hidden">
          {/* Profile header */}
          <div className="bg-gradient-to-r from-navy to-[#163354] p-5 -m-5 mb-5 flex items-center gap-4 flex-wrap">
            <div className="w-14 h-14 bg-gradient-to-br from-teal2 to-yellow-400 rounded-full flex items-center justify-center text-2xl border-3 border-white/20">
              {selected.gender === 'Female' ? '👩' : '👨'}
            </div>
            <div className="flex-1">
              <h2 className="text-white font-bold text-xl" style={{fontFamily:'Playfair Display,serif'}}>{selected.name}</h2>
              <p className="text-white/40 text-xs mt-0.5 font-bold tracking-wider">{selected.patient_code} · {selected.phone}</p>
              <div className="flex gap-2 mt-2 flex-wrap">
                <span className={typeColor[selected.patient_type] || 'badge-gray'}>{selected.patient_type}</span>
                <span className="badge-gray">{selected.age} yrs · {selected.gender}</span>
                <span className="badge-red">Blood: {selected.blood_group}</span>
                {selected.allergy !== 'None' && <span className="bg-orange-100 text-orange-800 text-xs font-bold px-2.5 py-0.5 rounded-full">⚠️ {selected.allergy}</span>}
              </div>
            </div>
            <button onClick={() => setShowNewV(true)} className="bg-white/10 hover:bg-white/20 text-white text-xs font-bold px-4 py-2 rounded-xl border border-white/20 transition-all">
              + Add Visit
            </button>
          </div>

          {/* Info grid */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-5">
            {[
              ['Age', selected.age + ' years'],
              ['Blood Group', selected.blood_group],
              ['Phone', selected.phone],
              ['Address', selected.address || '—'],
              ['Allergy', selected.allergy],
              ['Total Visits', visits.length],
            ].map(([l, v]) => (
              <div key={l} className="bg-gray-50 rounded-xl p-3">
                <div className="text-xs font-bold text-gray-400 uppercase tracking-wide">{l}</div>
                <div className="font-bold text-sm text-navy mt-1">{v}</div>
              </div>
            ))}
          </div>

          {/* Visit History */}
          <div>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Visit History & Medicines</p>
            {visits.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                <div className="text-3xl mb-2">📋</div>
                <p className="text-sm">No visits recorded yet</p>
                <button onClick={() => setShowNewV(true)} className="btn-primary mt-3 text-xs">+ Add First Visit</button>
              </div>
            ) : (
              <div className="space-y-3">
                {visits.map((v, i) => (
                  <div key={v.id} className="border border-gray-100 rounded-xl p-4">
                    <div className="flex justify-between items-start mb-3 flex-wrap gap-2">
                      <div>
                        <div className="font-bold text-sm text-navy">📅 {new Date(v.visit_date).toLocaleDateString('en-IN', { day:'numeric', month:'long', year:'numeric' })}</div>
                        <div className="text-xs text-teal font-semibold mt-0.5">{v.doctors?.name || 'Doctor'}</div>
                      </div>
                      <div className="flex gap-2 items-center">
                        <span className={v.payment_method === 'Cash' ? 'badge-green' : 'badge-blue'}>
                          {v.payment_method === 'Cash' ? '💵' : '📱'} ₹{v.fees}
                        </span>
                        {i === 0 && <span className="badge-purple">Latest</span>}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3 mb-3">
                      <div className="bg-gray-50 rounded-lg p-2.5">
                        <div className="text-xs text-gray-400 font-bold uppercase mb-1">Diagnosis</div>
                        <div className="text-sm font-semibold text-navy">{v.diagnosis}</div>
                      </div>
                      <div className="bg-gray-50 rounded-lg p-2.5">
                        <div className="text-xs text-gray-400 font-bold uppercase mb-1">Symptoms</div>
                        <div className="text-sm font-semibold text-navy">{v.symptoms || '—'}</div>
                      </div>
                    </div>
                    {v.medicines?.length > 0 && (
                      <div>
                        <div className="text-xs text-gray-400 font-bold uppercase mb-2">Prescribed Medicines</div>
                        <div className="flex flex-wrap gap-2">
                          {v.medicines.map(m => (
                            <span key={m} className="bg-blue-50 text-blue-700 text-xs font-bold px-3 py-1 rounded-full">💊 {m}</span>
                          ))}
                        </div>
                      </div>
                    )}
                    {v.next_visit_date && (
                      <div className="mt-2 text-xs text-gray-400">Next visit: <b className="text-navy">{new Date(v.next_visit_date).toLocaleDateString('en-IN')}</b></div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      )}

      {/* New Patient Modal */}
      <AnimatePresence>
        {showNewP && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity:0, scale:0.9 }} animate={{ opacity:1, scale:1 }} exit={{ opacity:0, scale:0.9 }} className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
              <div className="bg-gradient-to-r from-navy to-[#163354] p-5 rounded-t-2xl">
                <h2 className="text-white font-bold text-lg" style={{fontFamily:'Playfair Display,serif'}}>Register New Patient</h2>
              </div>
              <div className="p-5 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2"><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Full Name *</label><input className="form-input" placeholder="Patient name" value={formP.name} onChange={e => setFormP(f => ({...f, name:e.target.value}))} /></div>
                  <div><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Phone *</label><input className="form-input" placeholder="+91 XXXXX XXXXX" value={formP.phone} onChange={e => setFormP(f => ({...f, phone:e.target.value}))} /></div>
                  <div><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Age</label><input className="form-input" type="number" placeholder="35" value={formP.age} onChange={e => setFormP(f => ({...f, age:e.target.value}))} /></div>
                  <div><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Gender</label><select className="form-input" value={formP.gender} onChange={e => setFormP(f => ({...f, gender:e.target.value}))}><option>Male</option><option>Female</option><option>Other</option></select></div>
                  <div><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Blood Group</label><select className="form-input" value={formP.blood_group} onChange={e => setFormP(f => ({...f, blood_group:e.target.value}))}>{['A+','A-','B+','B-','O+','O-','AB+','AB-'].map(b => <option key={b}>{b}</option>)}</select></div>
                  <div className="col-span-2"><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Address</label><input className="form-input" placeholder="City / Area" value={formP.address} onChange={e => setFormP(f => ({...f, address:e.target.value}))} /></div>
                  <div className="col-span-2"><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Known Allergies</label><input className="form-input" placeholder="e.g. Penicillin allergy, or None" value={formP.allergy} onChange={e => setFormP(f => ({...f, allergy:e.target.value}))} /></div>
                </div>
              </div>
              <div className="p-5 border-t flex gap-3"><button onClick={registerPatient} disabled={saving} className="btn-primary flex-1 justify-center">{saving ? '⏳ Saving...' : '✅ Register Patient'}</button><button onClick={() => setShowNewP(false)} className="btn-outline">Cancel</button></div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Visit Modal */}
      <AnimatePresence>
        {showNewV && selected && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity:0, scale:0.9 }} animate={{ opacity:1, scale:1 }} exit={{ opacity:0, scale:0.9 }} className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
              <div className="bg-gradient-to-r from-navy to-[#163354] p-5 rounded-t-2xl">
                <h2 className="text-white font-bold text-lg" style={{fontFamily:'Playfair Display,serif'}}>Add Today's Visit</h2>
                <p className="text-white/50 text-xs mt-1">For: {selected.name}</p>
              </div>
              <div className="p-5 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2"><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Doctor *</label><select className="form-input" value={formV.doctor_id} onChange={e => setFormV(f => ({...f, doctor_id:e.target.value}))}><option value="">-- Select Doctor --</option>{doctors.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></div>
                  <div className="col-span-2"><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Diagnosis *</label><input className="form-input" placeholder="e.g. Hypertension Stage 1" value={formV.diagnosis} onChange={e => setFormV(f => ({...f, diagnosis:e.target.value}))} /></div>
                  <div className="col-span-2"><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Symptoms</label><input className="form-input" placeholder="e.g. Headache, dizziness" value={formV.symptoms} onChange={e => setFormV(f => ({...f, symptoms:e.target.value}))} /></div>
                  <div className="col-span-2"><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Medicines (comma separated)</label><textarea className="form-input" rows={2} placeholder="e.g. Amlodipine 5mg, Metformin 500mg" value={formV.medicines} onChange={e => setFormV(f => ({...f, medicines:e.target.value}))} /></div>
                  <div><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Fees (₹) *</label><input className="form-input" type="number" placeholder="300" value={formV.fees} onChange={e => setFormV(f => ({...f, fees:e.target.value}))} /></div>
                  <div><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Payment</label><select className="form-input" value={formV.payment_method} onChange={e => setFormV(f => ({...f, payment_method:e.target.value}))}><option>Cash</option><option>Online</option></select></div>
                  <div className="col-span-2"><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Next Visit Date</label><input className="form-input" type="date" value={formV.next_visit_date} onChange={e => setFormV(f => ({...f, next_visit_date:e.target.value}))} /></div>
                </div>
              </div>
              <div className="p-5 border-t flex gap-3"><button onClick={addVisit} disabled={saving} className="btn-primary flex-1 justify-center">{saving ? '⏳ Saving...' : '✅ Save Visit'}</button><button onClick={() => setShowNewV(false)} className="btn-outline">Cancel</button></div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
