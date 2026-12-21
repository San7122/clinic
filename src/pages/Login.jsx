import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { checkPassword } from '../lib/crypto'

// Demo accounts are opt-in via environment variables and disabled by default.
// Warning: VITE_ values are embedded in the browser bundle, so only ever
// configure throwaway demo accounts here, never real admin credentials.
const DEMO = [
  { role: 'Admin', email: import.meta.env.VITE_DEMO_ADMIN_EMAIL, pass: import.meta.env.VITE_DEMO_ADMIN_PASSWORD, color: 'bg-purple-50 border-purple-200 hover:border-purple-400', badge: 'bg-purple-100 text-purple-700' },
  { role: 'Receptionist', email: import.meta.env.VITE_DEMO_RECEPTIONIST_EMAIL, pass: import.meta.env.VITE_DEMO_RECEPTIONIST_PASSWORD, color: 'bg-teal-50 border-teal-200 hover:border-teal-400', badge: 'bg-cyan-100 text-cyan-700' },
  { role: 'Patient', email: import.meta.env.VITE_DEMO_PATIENT_EMAIL, pass: import.meta.env.VITE_DEMO_PATIENT_PASSWORD, color: 'bg-green-50 border-green-200 hover:border-green-400', badge: 'bg-green-100 text-green-700' },
  { role: 'Super Admin', email: import.meta.env.VITE_DEMO_SUPER_ADMIN_EMAIL, pass: import.meta.env.VITE_DEMO_SUPER_ADMIN_PASSWORD, color: 'bg-orange-50 border-orange-200 hover:border-orange-400', badge: 'bg-orange-100 text-orange-700' },
].filter((d) => d.email && d.pass)

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleLogin = async (e) => {
    e.preventDefault()
    if (!email || !password) { toast.error('Please fill all fields'); return }
    setLoading(true)
    try {
      // Optional demo super-admin, only when explicitly configured via env.
      const demoSuperEmail = import.meta.env.VITE_DEMO_SUPER_ADMIN_EMAIL
      const demoSuperPassword = import.meta.env.VITE_DEMO_SUPER_ADMIN_PASSWORD
      if (demoSuperEmail && demoSuperPassword && email.trim() === demoSuperEmail && password === demoSuperPassword) {
        login({ id: 'super', name: 'Super Admin', email, role: 'superadmin', clinic_id: null, clinic_name: 'ClinicOS Platform', clinic: null })
        toast.success('Welcome, Super Admin!')
        navigate('/superadmin')
        setLoading(false)
        return
      }
      const { data: users, error } = await supabase
        .from('users')
        .select('*, clinics(*)')
        .eq('email', email.trim().toLowerCase())
        .eq('is_active', true)
        .limit(1)
      if (error) throw error
      if (!users || users.length === 0) { toast.error('Email not found!'); setLoading(false); return }
      const u = users[0]
      const valid = await checkPassword(password, u.password_hash)
      if (!valid) { toast.error('Wrong password!'); setLoading(false); return }
      login({
        id: u.id, name: u.name, email: u.email,
        role: u.role, phone: u.phone || '',
        clinic_id: u.clinic_id,
        clinic_name: u.clinics?.name || 'Clinic',
        clinic: u.clinics,
      })
      toast.success(`Welcome, ${u.name}!`)
      navigate('/dashboard')
    } catch (err) {
      toast.error(err.message || 'Login failed')
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md bg-white rounded-2xl shadow p-8">
        <h1 className="text-2xl font-bold text-slate-800 mb-1">Clinic Login</h1>
        <p className="text-sm text-slate-500 mb-6">Sign in to continue</p>
        <form onSubmit={handleLogin} className="space-y-4">
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="w-full border rounded-lg px-4 py-3" />
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" className="w-full border rounded-lg px-4 py-3" />
          <button type="submit" disabled={loading} className="w-full bg-teal-600 text-white rounded-lg py-3 font-semibold disabled:opacity-60">
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
        {DEMO.length > 0 && (
          <div className="mt-8">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-3">Demo accounts</p>
            <div className="grid grid-cols-2 gap-3">
              {DEMO.map((d) => (
                <button key={d.role} type="button" onClick={() => { setEmail(d.email); setPassword(d.pass) }} className={`border rounded-xl p-3 text-left ${d.color}`}>
                  <span className={`text-xs font-semibold px-2 py-1 rounded-full ${d.badge}`}>{d.role}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </motion.div>
    </div>
  )
}
