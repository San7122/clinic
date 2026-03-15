import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

export default function MoneyReport() {
  const { user } = useAuth()
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [dateFrom, setDateFrom] = useState(new Date().toISOString().slice(0,10))
  const [dateTo, setDateTo] = useState(new Date().toISOString().slice(0,10))

  useEffect(() => { loadReport() }, [dateFrom, dateTo])

  const loadReport = async () => {
    setLoading(true)
    const { data } = await supabase.from('payments')
      .select('*, doctors(name)')
      .eq('clinic_id', user.clinic_id)
      .gte('payment_date', dateFrom)
      .lte('payment_date', dateTo)
      .order('created_at', { ascending:false })
    setPayments(data || [])
    setLoading(false)
  }

  const totalCash   = payments.filter(p=>p.payment_method==='Cash').reduce((s,p)=>s+p.amount,0)
  const totalOnline = payments.filter(p=>p.payment_method==='Online').reduce((s,p)=>s+p.amount,0)
  const total       = totalCash + totalOnline

  const downloadCSV = () => {
    const headers = ['Token','Patient','Doctor','Visit Type','Amount','Method','UTR','Collected By','Date','Time']
    const rows = payments.map(p => [
      p.token_number, p.patient_name, p.doctors?.name||'', p.visit_type,
      p.amount, p.payment_method, p.utr_number||'', p.collected_by||'',
      p.payment_date, new Date(p.created_at).toLocaleTimeString('en-IN')
    ])
    const csv = [headers, ...rows].map(r => r.map(c=>`"${c}"`).join(',')).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv],{type:'text/csv'}))
    a.download = `RNT_Payments_${dateFrom}_to_${dateTo}.csv`
    a.click()
  }

  return (
    <div>
      <div className="flex justify-between items-start mb-6 flex-wrap gap-3">
        <div>
          <p className="text-xs font-bold text-teal tracking-widest uppercase mb-1">Admin Only 🔒</p>
          <h1 className="text-navy font-bold text-2xl">Money Report</h1>
        </div>
        <div className="flex gap-2 flex-wrap">
          <input type="date" value={dateFrom} onChange={e=>setDateFrom(e.target.value)} className="form-input w-36 text-sm"/>
          <span className="self-center text-gray-400 text-sm">to</span>
          <input type="date" value={dateTo} onChange={e=>setDateTo(e.target.value)} className="form-input w-36 text-sm"/>
          <button onClick={downloadCSV} className="btn-primary text-sm">📥 Download CSV</button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-5">
        {[
          {icon:'💵',val:`₹${totalCash.toLocaleString('en-IN')}`,lbl:'Cash Collected',cls:'text-green-600',bg:'bg-green-50 border-green-200'},
          {icon:'📱',val:`₹${totalOnline.toLocaleString('en-IN')}`,lbl:'Online Received',cls:'text-blue-600',bg:'bg-blue-50 border-blue-200'},
          {icon:'💰',val:`₹${total.toLocaleString('en-IN')}`,lbl:'Total Revenue',cls:'text-navy',bg:'bg-yellow-50 border-yellow-200'},
          {icon:'🎟️',val:payments.length,lbl:'Tokens Issued',cls:'text-purple-600',bg:'bg-purple-50 border-purple-200'},
        ].map(s => (
          <motion.div key={s.lbl} initial={{opacity:0,y:20}} animate={{opacity:1,y:0}} className={`card border text-center py-4 ${s.bg}`}>
            <div className="text-2xl mb-1">{s.icon}</div>
            <div className={`font-bold text-xl ${s.cls}`} style={{fontFamily:'Playfair Display,serif'}}>{s.val}</div>
            <div className="text-xs text-gray-500 font-bold mt-1">{s.lbl}</div>
          </motion.div>
        ))}
      </div>

      {/* Audit note */}
      <div className="bg-navy/5 border border-navy/10 rounded-xl p-4 mb-5 flex gap-3 items-start">
        <span className="text-xl flex-shrink-0">🔒</span>
        <div className="text-xs text-navy/70 leading-relaxed">
          <b>Audit Trail Active:</b> Every token is linked to a payment entry. Receptionist cannot delete or modify payment records. If cash collected doesn't match this report, contact admin immediately.
        </div>
      </div>

      {/* Full table */}
      <div className="card overflow-hidden">
        <h3 className="font-bold text-navy mb-4">Complete Transaction Log</h3>
        {loading ? <div className="text-center py-10 text-gray-400">Loading...</div>
        : payments.length === 0 ? (
          <div className="text-center py-10 text-gray-400">
            <div className="text-3xl mb-2">📊</div>
            <p className="text-sm">No transactions in selected date range</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-navy text-white">
                <tr>
                  {['Token','Patient','Doctor','Type','Amount','Method','Collected By','Time'].map(h=>(
                    <th key={h} className="px-3 py-2.5 text-left text-xs font-bold uppercase tracking-wider whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {payments.map((p,i) => (
                  <tr key={p.id} className={`border-b border-gray-100 hover:bg-gray-50 ${i%2===0?'bg-white':'bg-gray-50/50'}`}>
                    <td className="px-3 py-2.5 font-black text-navy">{String(p.token_number||'—').padStart(2,'0')}</td>
                    <td className="px-3 py-2.5 font-semibold">{p.patient_name}</td>
                    <td className="px-3 py-2.5 text-gray-600">{p.doctors?.name||'—'}</td>
                    <td className="px-3 py-2.5"><span className={p.visit_type==='New Patient'?'badge-teal':p.visit_type==='Follow-up'?'badge-purple':'badge-gray'}>{p.visit_type}</span></td>
                    <td className="px-3 py-2.5 font-black" style={{color:p.payment_method==='Cash'?'#16a34a':'#2563eb'}}>₹{p.amount}</td>
                    <td className="px-3 py-2.5"><span className={p.payment_method==='Cash'?'badge-green':'badge-blue'}>{p.payment_method==='Cash'?'💵':'📱'} {p.payment_method}</span></td>
                    <td className="px-3 py-2.5 text-gray-500 text-xs">{p.collected_by||'—'}</td>
                    <td className="px-3 py-2.5 text-gray-400 text-xs whitespace-nowrap">{new Date(p.created_at).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit',hour12:true})}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-navy/5">
                <tr>
                  <td colSpan={4} className="px-3 py-2.5 font-black text-sm text-navy">TOTAL</td>
                  <td className="px-3 py-2.5 font-black text-sm text-navy">₹{total.toLocaleString('en-IN')}</td>
                  <td colSpan={3} className="px-3 py-2.5 text-xs text-gray-500">Cash: ₹{totalCash.toLocaleString('en-IN')} + Online: ₹{totalOnline.toLocaleString('en-IN')}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
