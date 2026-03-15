import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

export default function Payment() {
  const { user } = useAuth()
  const [doctors, setDoctors] = useState([])
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [payType, setPayType] = useState('Cash')
  const [saving, setSaving] = useState(false)
  const [receipt, setReceipt] = useState(null)
  const [form, setForm] = useState({ patient_name:'', patient_phone:'', doctor_id:'', amount:'', utr_number:'', visit_type:'New Patient' })
  const today = new Date().toISOString().slice(0,10)

  useEffect(() => { loadData() }, [])

  const loadData = async () => {
    const [pRes, dRes] = await Promise.all([
      supabase.from('payments').select('*, doctors(name)').eq('clinic_id', user.clinic_id).eq('payment_date', today).order('created_at', { ascending:false }),
      supabase.from('doctors').select('id,name,consultation_fee').eq('clinic_id', user.clinic_id).eq('is_active', true)
    ])
    setPayments(pRes.data || [])
    setDoctors(dRes.data || [])
    setLoading(false)
  }

  const selectDoctor = (id) => {
    const doc = doctors.find(d => d.id === id)
    setForm(f => ({ ...f, doctor_id: id, amount: doc?.consultation_fee?.toString() || '' }))
  }

  const collect = async () => {
    if (!form.patient_name || !form.patient_phone || !form.doctor_id || !form.amount) { toast.error('Fill all required fields'); return }
    if (payType === 'Online' && !form.utr_number) { toast.error('UTR / Transaction ID required for online payment'); return }
    setSaving(true)
    try {
      // Get next token number for today
      const { count } = await supabase.from('payments').select('*', { count:'exact' }).eq('clinic_id', user.clinic_id).eq('payment_date', today)
      const tokenNum = (count || 0) + 1

      const { data, error } = await supabase.from('payments').insert({
        clinic_id: user.clinic_id,
        patient_name: form.patient_name,
        patient_phone: form.patient_phone, // store in notes or add column
        doctor_id: form.doctor_id,
        doctor_name: doctors.find(d=>d.id===form.doctor_id)?.name || '',
        amount: parseInt(form.amount),
        payment_method: payType,
        utr_number: form.utr_number || null,
        token_number: tokenNum,
        visit_type: form.visit_type,
        collected_by: user.name,
      }).select().single()

      if (error) throw error

      // Issue token
      await supabase.from('tokens').insert({
        clinic_id: user.clinic_id,
        payment_id: data.id,
        patient_name: form.patient_name,
        doctor_id: form.doctor_id,
        doctor_name: doctors.find(d=>d.id===form.doctor_id)?.name || '',
        token_number: tokenNum,
        status: 'waiting',
      })

      setReceipt({ ...data, tokenNum })
      toast.success(`🎟️ Token ${String(tokenNum).padStart(2,'0')} issued!`)
      setForm({ patient_name:'', patient_phone:'', doctor_id:'', amount:'', utr_number:'', visit_type:'New Patient' })
      loadData()
    } catch(err) { toast.error(err.message) }
    finally { setSaving(false) }
  }

  const totalCash = payments.filter(p=>p.payment_method==='Cash').reduce((s,p)=>s+p.amount,0)
  const totalOnline = payments.filter(p=>p.payment_method==='Online').reduce((s,p)=>s+p.amount,0)

  return (
    <div>
      <div className="mb-6">
        <p className="text-xs font-bold text-teal tracking-widest uppercase mb-1">Collect & Issue</p>
        <h1 className="text-navy font-bold text-2xl">Payment + Token</h1>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        {/* Left: Form */}
        <div>
          <div className="card">
            <h3 className="font-bold text-navy mb-1">Collect Payment</h3>
            <p className="text-xs text-gray-400 mb-4">Token is issued ONLY after payment is recorded 🔒</p>

            {/* Payment type */}
            <div className="flex gap-3 mb-4">
              {['Cash','Online'].map(t => (
                <button key={t} onClick={()=>setPayType(t)}
                  className={`flex-1 py-2.5 rounded-xl text-sm font-bold border-2 transition-all ${payType===t ? 'bg-teal2 text-white border-teal2' : 'bg-white text-gray-400 border-gray-200 hover:border-teal2'}`}>
                  {t === 'Cash' ? '💵 Cash' : '📱 Online'}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2"><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Patient Name *</label><input className="form-input" placeholder="Name" value={form.patient_name} onChange={e=>setForm(f=>({...f,patient_name:e.target.value}))}/></div>
                <div className="col-span-2"><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Phone *</label><input className="form-input" placeholder="+91 XXXXX XXXXX" value={form.patient_phone} onChange={e=>setForm(f=>({...f,patient_phone:e.target.value}))}/></div>
                <div><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Doctor *</label>
                  <select className="form-input" value={form.doctor_id} onChange={e=>selectDoctor(e.target.value)}>
                    <option value="">-- Select --</option>
                    {doctors.map(d=><option key={d.id} value={d.id}>{d.name} — ₹{d.consultation_fee}</option>)}
                  </select>
                </div>
                <div><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Amount (₹) *</label><input className="form-input" type="number" placeholder="300" value={form.amount} onChange={e=>setForm(f=>({...f,amount:e.target.value}))}/></div>
                <div><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Visit Type</label>
                  <select className="form-input" value={form.visit_type} onChange={e=>setForm(f=>({...f,visit_type:e.target.value}))}>
                    <option>New Patient</option><option>Old Patient</option><option>Follow-up</option>
                  </select>
                </div>
                {payType === 'Online' && (
                  <div><label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">UTR / Txn ID *</label><input className="form-input" placeholder="Transaction reference" value={form.utr_number} onChange={e=>setForm(f=>({...f,utr_number:e.target.value}))}/></div>
                )}
              </div>
              <button onClick={collect} disabled={saving} className="btn-green w-full justify-center text-sm">
                {saving ? '⏳ Processing...' : '✓ Collect & Issue Token'}
              </button>
            </div>
          </div>

          {/* Today summary */}
          <div className="grid grid-cols-3 gap-3 mt-4">
            {[{icon:'💵',val:`₹${totalCash.toLocaleString('en-IN')}`,lbl:'Cash',cls:'text-green-600'},{icon:'📱',val:`₹${totalOnline.toLocaleString('en-IN')}`,lbl:'Online',cls:'text-blue-600'},{icon:'💰',val:`₹${(totalCash+totalOnline).toLocaleString('en-IN')}`,lbl:'Total',cls:'text-navy'}].map(s=>(
              <div key={s.lbl} className="card text-center py-3">
                <div className="text-xl mb-1">{s.icon}</div>
                <div className={`font-bold text-lg ${s.cls}`} style={{fontFamily:'Playfair Display,serif'}}>{s.val}</div>
                <div className="text-xs text-gray-400 font-bold">{s.lbl}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Receipt + Log */}
        <div>
          {/* Receipt */}
          <AnimatePresence>
            {receipt && (
              <motion.div initial={{opacity:0,scale:0.9}} animate={{opacity:1,scale:1}} exit={{opacity:0}}
                className="card bg-gradient-to-br from-green-50 to-emerald-50 border-green-200 mb-4 text-center">
                <div className="text-4xl mb-2">🎟️</div>
                <p className="text-xs font-bold text-green-600 tracking-widest uppercase mb-1">Token Issued</p>
                <div className="text-6xl font-black text-green-600 mb-2" style={{fontFamily:'Playfair Display,serif'}}>
                  {String(receipt.tokenNum).padStart(2,'0')}
                </div>
                <p className="font-bold text-navy">{receipt.patient_name}</p>
                <p className="text-sm text-gray-500">{receipt.doctor_name} · ₹{receipt.amount} · {receipt.payment_method}</p>
                <div className="flex gap-2 justify-center mt-3">
                  <button onClick={()=>window.print()} className="btn-green text-xs py-1.5 px-4">🖨️ Print</button>
                  <button onClick={()=>setReceipt(null)} className="btn-outline text-xs py-1.5 px-4">✕ Close</button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Payment log */}
          <div className="card">
            <h3 className="font-bold text-navy mb-1">Today's Collections</h3>
            <p className="text-xs text-gray-400 mb-4">{payments.length} transactions · {new Date().toLocaleDateString('en-IN')}</p>
            {loading ? <div className="text-center py-8 text-gray-400">Loading...</div>
            : payments.length === 0 ? <div className="text-center py-8 text-gray-400"><div className="text-3xl mb-2">💰</div><p className="text-sm">No collections yet today</p></div>
            : (
              <div className="space-y-2 max-h-80 overflow-y-auto scrollbar-thin">
                {payments.map(p => (
                  <div key={p.id} className="flex items-center gap-3 p-2.5 bg-gray-50 rounded-xl">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm flex-shrink-0 font-black ${p.payment_method==='Cash'?'bg-green-100 text-green-700':'bg-blue-100 text-blue-700'}`}>
                      {String(p.token_number).padStart(2,'0')}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-sm text-navy truncate">{p.patient_name}</div>
                      <div className="text-xs text-gray-400">{p.doctors?.name} · {p.visit_type}</div>
                    </div>
                    <div className="text-right">
                      <div className={`font-black text-sm ${p.payment_method==='Cash'?'text-green-600':'text-blue-600'}`}>₹{p.amount}</div>
                      <div className="text-xs text-gray-400">{p.payment_method}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
