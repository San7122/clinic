import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import { supabase } from '../lib/supabase'
import { hashPassword } from '../lib/crypto'

export default function SuperAdmin() {
  const [clinics, setClinics]   = useState([])
  const [loading, setLoading]   = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving]     = useState(false)
  const [form, setForm]         = useState({
    clinic_name: '', phone: '', address: '', city: '',
    admin_name: '', admin_email: '', admin_password: '',
    plan: 'basic', trial_days: 30,
    doc1_name: '', doc1_spec: '', doc1_fee: '300',
    doc2_name: '', doc2_spec: '', doc2_fee: '400',
  })

  useEffect(() => { loadClinics() }, [])

  const loadClinics = async () => {
    const { data } = await supabase.from('clinics')
      .select('*, users(count), patients(count), doctors(count)')
      .order('created_at', { ascending: false })
    setClinics(data || [])
    setLoading(false)
  }

  const addClinic = async () => {
    if (!form.clinic_name || !form.admin_email || !form.admin_password || !form.admin_name) {
      toast.error('Fill clinic name, admin name, email & password'); return
    }
    setSaving(true)
    try {
      // 1. Create clinic
      const trialEnd = new Date()
      trialEnd.setDate(trialEnd.getDate() + parseInt(form.trial_days))

      const { data: clinic, error: cErr } = await supabase.from('clinics').insert({
        name: form.clinic_name,
        phone: form.phone,
        address: form.address,
        city: form.city,
        plan: form.plan,
        subscription_status: 'trial',
        trial_ends_at: trialEnd.toISOString(),
      }).select().single()
      if (cErr) throw cErr

      // 2. Hash password & create admin user
      const hashed = await hashPassword(form.admin_password)
      const { error: uErr } = await supabase.from('users').insert({
        clinic_id: clinic.id,
        name: form.admin_name,
        email: form.admin_email.toLowerCase().trim(),
        password_hash: hashed,
        role: 'admin',
        is_active: true,
      })
      if (uErr) throw uErr

      // 3. Create receptionist
      const recHash = await hashPassword('reception123')
      await supabase.from('users').insert({
        clinic_id: clinic.id,
        name: 'Receptionist',
        email: `reception@${form.clinic_name.toLowerCase().replace(/\s+/g,'')}.in`,
        password_hash: recHash,
        role: 'receptionist',
        is_active: true,
      })

      // 4. Add doctors if provided
      if (form.doc1_name) {
        await supabase.from('doctors').insert({
          clinic_id: clinic.id, name: form.doc1_name,
          speciality: form.doc1_spec, consultation_fee: parseInt(form.doc1_fee)||300,
          status: 'available', is_active: true,
          available_days: ['Mon','Tue','Wed','Thu','Fri','Sat'],
        })
      }
      if (form.doc2_name) {
        await supabase.from('doctors').insert({
          clinic_id: clinic.id, name: form.doc2_name,
          speciality: form.doc2_spec, consultation_fee: parseInt(form.doc2_fee)||300,
          status: 'available', is_active: true,
          available_days: ['Mon','Tue','Wed','Thu','Fri','Sat'],
        })
      }

      toast.success(`✅ ${form.clinic_name} onboarded! Trial: ${form.trial_days} days`)
      setShowForm(false)
      setForm({ clinic_name:'', phone:'', address:'', city:'', admin_name:'', admin_email:'', admin_password:'', plan:'basic', trial_days:30, doc1_name:'', doc1_spec:'', doc1_fee:'300', doc2_name:'', doc2_spec:'', doc2_fee:'400' })
      loadClinics()
    } catch(err) {
      toast.error(err.message || 'Something went wrong')
      console.error(err)
    } finally { setSaving(false) }
  }

  const toggleStatus = async (id, current) => {
    const status = current === 'active' ? 'expired' : 'active'
    await supabase.from('clinics').update({ subscription_status: status }).eq('id', id)
    toast.success(`Clinic ${status === 'active' ? 'activated ✅' : 'suspended ⛔'}`)
    loadClinics()
  }

  const extendTrial = async (id) => {
    const newEnd = new Date(); newEnd.setDate(newEnd.getDate() + 30)
    await supabase.from('clinics').update({ trial_ends_at: newEnd.toISOString(), subscription_status:'trial' }).eq('id', id)
    toast.success('Trial extended by 30 days! 🎉')
    loadClinics()
  }

  const daysLeft = (trialEnd) => {
    if (!trialEnd) return null
    const diff = Math.ceil((new Date(trialEnd) - new Date()) / (1000*60*60*24))
    return diff
  }

  const statusConfig = {
    trial:   { cls:'badge-gold',  label:'Trial' },
    active:  { cls:'badge-green', label:'Active' },
    expired: { cls:'badge-red',   label:'Expired' },
  }

  return (
    <div>
      {/* Header */}
      <div className="flex justify-between items-start mb-6 flex-wrap gap-3">
        <div>
          <p className="text-xs font-bold text-teal tracking-widest uppercase mb-1">Super Admin</p>
          <h1 className="text-navy font-bold text-2xl">Clinic Management</h1>
          <p className="text-gray-400 text-sm mt-1">Add & manage all clinics on ClinicOS</p>
        </div>
        <button onClick={()=>setShowForm(true)} className="btn-primary">+ Onboard New Clinic</button>
      </div>

      {/* Platform stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          {icon:'🏥', val:clinics.length,                                           lbl:'Total Clinics',    cls:'text-teal'},
          {icon:'✅', val:clinics.filter(c=>c.subscription_status==='active').length, lbl:'Active',          cls:'text-green-600'},
          {icon:'🕐', val:clinics.filter(c=>c.subscription_status==='trial').length,  lbl:'On Trial',       cls:'text-yellow-500'},
          {icon:'💰', val:`₹${(clinics.filter(c=>c.subscription_status==='active').length * 2000).toLocaleString('en-IN')}`, lbl:'Monthly Revenue', cls:'text-purple-600'},
        ].map((s,i)=>(
          <motion.div key={s.lbl} initial={{opacity:0,y:20}} animate={{opacity:1,y:0}} transition={{delay:i*0.1}} className="card text-center py-4">
            <div className="text-2xl mb-1">{s.icon}</div>
            <div className={`text-xl font-black ${s.cls}`} style={{fontFamily:'Playfair Display,serif'}}>{s.val}</div>
            <div className="text-xs text-gray-400 font-bold mt-1">{s.lbl}</div>
          </motion.div>
        ))}
      </div>

      {/* Clinics list */}
      <div className="card overflow-hidden">
        <h3 className="font-bold text-navy mb-4">All Clinics</h3>
        {loading ? <div className="text-center py-8 text-gray-400">Loading...</div>
        : clinics.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <div className="text-4xl mb-3">🏥</div>
            <p className="font-bold text-navy">No clinics yet</p>
            <button onClick={()=>setShowForm(true)} className="btn-primary mt-4 text-sm">+ Add First Clinic</button>
          </div>
        ) : (
          <div className="space-y-3">
            {clinics.map(c => {
              const days = daysLeft(c.trial_ends_at)
              const sc = statusConfig[c.subscription_status] || statusConfig.trial
              return (
                <motion.div key={c.id} layout className="border border-gray-100 rounded-xl p-4 hover:border-teal2/30 transition-all">
                  <div className="flex items-start gap-4 flex-wrap">
                    <div className="w-10 h-10 bg-gradient-to-br from-navy to-teal rounded-xl flex items-center justify-center text-white font-black text-sm flex-shrink-0">✚</div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-bold text-navy">{c.name}</h3>
                        <span className={sc.cls}>{sc.label}</span>
                        <span className="badge-gray">{c.plan}</span>
                      </div>
                      <div className="text-xs text-gray-400 mt-1">{c.city} · {c.phone}</div>
                      {c.subscription_status === 'trial' && days !== null && (
                        <div className={`text-xs font-bold mt-1 ${days <= 5 ? 'text-red-500' : days <= 10 ? 'text-yellow-500' : 'text-green-600'}`}>
                          {days > 0 ? `⏳ ${days} days left in trial` : '🔴 Trial expired!'}
                        </div>
                      )}
                    </div>
                    <div className="flex gap-2 flex-wrap">
                      <button onClick={()=>extendTrial(c.id)} className="btn-outline text-xs py-1 px-3">+30 days</button>
                      <button
                        onClick={()=>toggleStatus(c.id, c.subscription_status)}
                        className={`text-xs py-1 px-3 rounded-lg font-bold transition-all ${c.subscription_status==='active'?'bg-red-50 text-red-500 hover:bg-red-100':'bg-green-50 text-green-600 hover:bg-green-100'}`}
                      >
                        {c.subscription_status==='active'?'⛔ Suspend':'✅ Activate'}
                      </button>
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </div>
        )}
      </div>

      {/* Onboarding Modal */}
      <AnimatePresence>
        {showForm && (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 overflow-y-auto">
            <motion.div initial={{opacity:0,scale:0.9}} animate={{opacity:1,scale:1}} exit={{opacity:0,scale:0.9}}
              className="bg-white rounded-2xl w-full max-w-lg my-4">
              <div className="bg-gradient-to-r from-navy to-[#163354] p-5 rounded-t-2xl">
                <h2 className="text-white font-bold text-lg" style={{fontFamily:'Playfair Display,serif'}}>🏥 Onboard New Clinic</h2>
                <p className="text-white/50 text-xs mt-1">Sets up clinic + admin + receptionist automatically</p>
              </div>
              <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">

                {/* Clinic Info */}
                <div>
                  <p className="text-xs font-black text-gray-400 uppercase tracking-wider mb-3">Clinic Details</p>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="col-span-2"><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Clinic Name *</label><input className="form-input" placeholder="e.g. Sharma Multispeciality Clinic" value={form.clinic_name} onChange={e=>setForm(f=>({...f,clinic_name:e.target.value}))}/></div>
                    <div><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Phone</label><input className="form-input" placeholder="+91 XXXXX XXXXX" value={form.phone} onChange={e=>setForm(f=>({...f,phone:e.target.value}))}/></div>
                    <div><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">City</label><input className="form-input" placeholder="Jaipur" value={form.city} onChange={e=>setForm(f=>({...f,city:e.target.value}))}/></div>
                    <div><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Plan</label>
                      <select className="form-input" value={form.plan} onChange={e=>setForm(f=>({...f,plan:e.target.value}))}>
                        <option value="basic">Basic — ₹1,999/mo</option>
                        <option value="pro">Pro — ₹2,999/mo</option>
                        <option value="enterprise">Enterprise — ₹4,999/mo</option>
                      </select>
                    </div>
                    <div><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Trial Days</label>
                      <select className="form-input" value={form.trial_days} onChange={e=>setForm(f=>({...f,trial_days:e.target.value}))}>
                        <option value="7">7 days</option>
                        <option value="14">14 days</option>
                        <option value="30">30 days (recommended)</option>
                        <option value="60">60 days</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Admin Login */}
                <div>
                  <p className="text-xs font-black text-gray-400 uppercase tracking-wider mb-3">Admin (Doctor) Login</p>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="col-span-2"><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Doctor/Admin Name *</label><input className="form-input" placeholder="Dr. Rajesh Sharma" value={form.admin_name} onChange={e=>setForm(f=>({...f,admin_name:e.target.value}))}/></div>
                    <div><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Email *</label><input className="form-input" type="email" placeholder="admin@clinic.in" value={form.admin_email} onChange={e=>setForm(f=>({...f,admin_email:e.target.value}))}/></div>
                    <div><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Password *</label><input className="form-input" placeholder="Set password" value={form.admin_password} onChange={e=>setForm(f=>({...f,admin_password:e.target.value}))}/></div>
                  </div>
                </div>

                {/* Doctors */}
                <div>
                  <p className="text-xs font-black text-gray-400 uppercase tracking-wider mb-3">Add Doctors (Optional)</p>
                  <div className="grid grid-cols-3 gap-3 mb-3">
                    <div><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Doctor 1 Name</label><input className="form-input" placeholder="Dr. Name" value={form.doc1_name} onChange={e=>setForm(f=>({...f,doc1_name:e.target.value}))}/></div>
                    <div><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Speciality</label><input className="form-input" placeholder="Speciality" value={form.doc1_spec} onChange={e=>setForm(f=>({...f,doc1_spec:e.target.value}))}/></div>
                    <div><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Fee (₹)</label><input className="form-input" placeholder="300" value={form.doc1_fee} onChange={e=>setForm(f=>({...f,doc1_fee:e.target.value}))}/></div>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Doctor 2 Name</label><input className="form-input" placeholder="Dr. Name" value={form.doc2_name} onChange={e=>setForm(f=>({...f,doc2_name:e.target.value}))}/></div>
                    <div><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Speciality</label><input className="form-input" placeholder="Speciality" value={form.doc2_spec} onChange={e=>setForm(f=>({...f,doc2_spec:e.target.value}))}/></div>
                    <div><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Fee (₹)</label><input className="form-input" placeholder="400" value={form.doc2_fee} onChange={e=>setForm(f=>({...f,doc2_fee:e.target.value}))}/></div>
                  </div>
                </div>

                <div className="bg-teal/5 border border-teal/20 rounded-xl p-3 text-xs text-teal">
                  ✅ System will auto-create: Admin login, Receptionist login (reception@clinic.in / reception123), and add doctors
                </div>
              </div>
              <div className="p-5 border-t flex gap-3">
                <button onClick={addClinic} disabled={saving} className="btn-primary flex-1 justify-center">
                  {saving ? '⏳ Setting up...' : '🏥 Onboard Clinic'}
                </button>
                <button onClick={()=>setShowForm(false)} className="btn-outline">Cancel</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
