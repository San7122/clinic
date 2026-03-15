import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

const STATUS_CONFIG = {
  available: { label: 'Available',    color: 'bg-green-100 text-green-800',  dot: 'bg-green-500',  border: 'border-green-400', msg: 'Accepting patients now' },
  busy:      { label: 'In Consultation', color: 'bg-yellow-100 text-yellow-800', dot: 'bg-yellow-500', border: 'border-yellow-400', msg: 'Currently with a patient' },
  off:       { label: 'Off Today',    color: 'bg-red-100 text-red-800',    dot: 'bg-red-500',   border: 'border-red-400',   msg: 'Not available today' },
}

export default function Availability() {
  const { user } = useAuth()
  const [doctors, setDoctors] = useState([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(null)
  const [nextSlots, setNextSlots] = useState({})

  useEffect(() => { loadDoctors() }, [])

  const loadDoctors = async () => {
    const { data } = await supabase
      .from('doctors')
      .select('*')
      .eq('clinic_id', user.clinic_id)
      .eq('is_active', true)
      .order('created_at')
    setDoctors(data || [])
    // Init next slots
    const slots = {}
    ;(data || []).forEach(d => { slots[d.id] = d.evening_start || '17:00' })
    setNextSlots(slots)
    setLoading(false)
  }

  const updateStatus = async (doctorId, status) => {
    setUpdating(doctorId)
    const { error } = await supabase
      .from('doctors')
      .update({ status })
      .eq('id', doctorId)

    if (error) {
      toast.error('Failed to update status')
    } else {
      setDoctors(prev => prev.map(d => d.id === doctorId ? { ...d, status } : d))
      const doc = doctors.find(d => d.id === doctorId)
      const cfg = STATUS_CONFIG[status]
      toast.success(`${doc?.name} → ${cfg.label}`)
    }
    setUpdating(null)
  }

  const fmtTime = (t) => {
    if (!t) return ''
    const [h, m] = t.split(':')
    const hr = parseInt(h)
    return `${hr > 12 ? hr - 12 : hr}:${m} ${hr >= 12 ? 'PM' : 'AM'}`
  }

  // What patient sees
  const patientView = (doc) => {
    const s = STATUS_CONFIG[doc.status]
    const slot = nextSlots[doc.id]
    if (doc.status === 'available') return { text: '🟢 Available — Book Appointment Now', cls: 'bg-green-50 text-green-700 border border-green-200' }
    if (doc.status === 'busy') return { text: `🟡 In Consultation — Next slot: ${fmtTime(slot)}`, cls: 'bg-yellow-50 text-yellow-700 border border-yellow-200' }
    return { text: '🔴 Not Available Today', cls: 'bg-red-50 text-red-700 border border-red-200' }
  }

  return (
    <div>
      {/* Header */}
      <div className="flex justify-between items-start mb-6 flex-wrap gap-3">
        <div>
          <p className="text-xs font-bold text-teal tracking-widest uppercase mb-1">Live Control</p>
          <h1 className="text-navy font-bold text-2xl">Doctor Availability</h1>
          <p className="text-gray-400 text-sm mt-1">Changes are instant — patients see this in real time</p>
        </div>
        <button onClick={loadDoctors} className="btn-outline text-sm flex items-center gap-2">
          🔄 Refresh
        </button>
      </div>

      {loading ? (
        <div className="text-center py-20 text-gray-400">
          <div className="text-4xl mb-3">⏳</div>
          <p>Loading doctors...</p>
        </div>
      ) : doctors.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          <div className="text-4xl mb-3">🩺</div>
          <p className="font-bold text-navy">No doctors added yet</p>
          <p className="text-sm mt-1">Go to Manage Doctors to add doctors first</p>
        </div>
      ) : (
        <div className="space-y-5">
          {doctors.map((doc, i) => {
            const cfg = STATUS_CONFIG[doc.status] || STATUS_CONFIG.available
            const pv = patientView(doc)
            const isUpdating = updating === doc.id

            return (
              <motion.div
                key={doc.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className={`card border-l-4 ${cfg.border} overflow-hidden`}
              >
                <div className="flex flex-wrap gap-4 items-start">
                  {/* Doctor Info */}
                  <div className="flex items-center gap-4 flex-1 min-w-0">
                    <div className="relative flex-shrink-0">
                      <div className="w-16 h-16 bg-gradient-to-br from-navy to-teal rounded-full flex items-center justify-center text-2xl">
                        {doc.gender === 'Female' ? '👩‍⚕️' : '👨‍⚕️'}
                      </div>
                      <span className={`absolute bottom-0 right-0 w-4 h-4 rounded-full border-2 border-white ${cfg.dot}`}></span>
                    </div>
                    <div>
                      <h2 className="font-bold text-navy text-lg" style={{fontFamily:'Playfair Display,serif'}}>{doc.name}</h2>
                      <p className="text-teal text-xs font-bold">{doc.qualification}</p>
                      <p className="text-gray-500 text-xs mt-0.5">{doc.speciality}</p>
                      <div className="flex gap-3 mt-1 text-xs text-gray-400">
                        <span>💰 ₹{doc.consultation_fee}</span>
                        <span>🕐 {fmtTime(doc.morning_start)} – {fmtTime(doc.morning_end)}</span>
                        <span>🌆 {fmtTime(doc.evening_start)} – {fmtTime(doc.evening_end)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Status Badge */}
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold ${cfg.color}`}>
                      <span className={`w-2 h-2 rounded-full ${cfg.dot} animate-pulse`}></span>
                      {cfg.label}
                    </span>
                  </div>
                </div>

                {/* Status Controls */}
                <div className="mt-4 pt-4 border-t border-gray-100">
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Change Status</p>
                  <div className="flex gap-2 flex-wrap">
                    {Object.entries(STATUS_CONFIG).map(([key, val]) => (
                      <button
                        key={key}
                        onClick={() => updateStatus(doc.id, key)}
                        disabled={isUpdating || doc.status === key}
                        className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all border-2 disabled:cursor-not-allowed ${
                          doc.status === key
                            ? `${val.color} border-current opacity-100`
                            : 'bg-white text-gray-400 border-gray-200 hover:border-gray-400'
                        }`}
                      >
                        <span className={`w-2.5 h-2.5 rounded-full ${val.dot}`}></span>
                        {isUpdating && doc.status !== key ? '⏳' : val.label}
                      </button>
                    ))}
                  </div>

                  {/* Next slot input when busy */}
                  {doc.status === 'busy' && (
                    <div className="mt-3 flex items-center gap-3">
                      <label className="text-xs font-bold text-gray-400 uppercase tracking-wider whitespace-nowrap">Next Available Slot:</label>
                      <input
                        type="time"
                        value={nextSlots[doc.id] || '17:00'}
                        onChange={e => setNextSlots(prev => ({ ...prev, [doc.id]: e.target.value }))}
                        className="form-input w-36 text-sm py-1.5"
                      />
                      <span className="text-xs text-gray-400">shown to patients booking online</span>
                    </div>
                  )}
                </div>

                {/* Patient Preview */}
                <div className="mt-3 pt-3 border-t border-gray-100">
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">What patients see when booking:</p>
                  <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold ${pv.cls}`}>
                    {pv.text}
                  </div>
                </div>

                {/* Available days */}
                <div className="mt-3 flex gap-1.5 flex-wrap">
                  {['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(day => (
                    <span key={day} className={`text-xs px-2.5 py-1 rounded-full font-bold ${
                      doc.available_days?.includes(day)
                        ? 'bg-teal/10 text-teal'
                        : 'bg-gray-100 text-gray-300'
                    }`}>{day}</span>
                  ))}
                </div>
              </motion.div>
            )
          })}
        </div>
      )}

      {/* Info card */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
        className="mt-6 bg-blue-50 border border-blue-200 rounded-2xl p-4"
      >
        <h3 className="font-bold text-blue-800 text-sm mb-2">💡 How this works</h3>
        <div className="grid md:grid-cols-3 gap-3 text-xs text-blue-700">
          <div className="flex gap-2"><span>🟢</span><span><b>Available</b> — Patients can book immediately. Walk-ins accepted.</span></div>
          <div className="flex gap-2"><span>🟡</span><span><b>Busy</b> — Doctor is with patient. Shows next available time to patients.</span></div>
          <div className="flex gap-2"><span>🔴</span><span><b>Off Today</b> — Doctor not in clinic. Patients redirected to other doctors.</span></div>
        </div>
      </motion.div>
    </div>
  )
}
