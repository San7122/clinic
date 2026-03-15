import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { checkPassword, hashPassword } from '../lib/crypto'

const DEMO = [
  { role:'👑 Admin',        email:'admin@rntclinic.in',     pass:'admin123',     color:'bg-purple-50 border-purple-200 hover:border-purple-400', badge:'bg-purple-100 text-purple-700' },
  { role:'👩‍💼 Receptionist', email:'reception@rntclinic.in', pass:'reception123', color:'bg-teal-50 border-teal-200 hover:border-teal-400',     badge:'bg-cyan-100 text-cyan-700' },
  { role:'🧑‍⚕️ Patient',      email:'patient@rntclinic.in',   pass:'patient123',   color:'bg-green-50 border-green-200 hover:border-green-400',   badge:'bg-green-100 text-green-700' },
  { role:'🔑 Super Admin',  email:'superadmin@clinicos.in', pass:'clinicos2024', color:'bg-orange-50 border-orange-200 hover:border-orange-400', badge:'bg-orange-100 text-orange-700' },
]

export default function Login() {
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading]   = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleLogin = async (e) => {
    e.preventDefault()
    if (!email || !password) { toast.error('Please fill all fields'); return }
    setLoading(true)

    try {
      // Super admin check
      if (email.trim() === 'superadmin@clinicos.in' && password === 'clinicos2024') {
        login({ id:'super', name:'Super Admin', email, role:'superadmin', clinic_id:null, clinic_name:'ClinicOS Platform', clinic:null })
        toast.success('Welcome, Super Admin! 🔑')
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

      // Check password (supports both plain text legacy & hashed)
      const valid = await checkPassword(password, u.password_hash)
      if (!valid) { toast.error('Wrong password!'); setLoading(false); return }

      login({
        id: u.id, name: u.name, email: u.email,
        role: u.role, phone: u.phone || '',
        clinic_id: u.clinic_id,
        clinic_name: u.clinics?.name || 'Clinic',
        clinic: u.clinics,
      })
      toast.success(`Welcome, ${u.name}! 🙏`)
      navigate('/dashboard')
    } catch(err) { toast.error('Login failed. Try again.'); console.error(err) }
    finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-navy via-[#163354] to-[#1a4a6b] flex items-center justify-center p-4">
      <div className="fixed inset-0 opacity-5" style={{backgroundImage:'linear-gradient(rgba(20,184,204,1) 1px,transparent 1px),linear-gradient(90deg,rgba(20,184,204,1) 1px,transparent 1px)',backgroundSize:'50px 50px'}}/>

      <motion.div initial={{opacity:0,y:30}} animate={{opacity:1,y:0}} transition={{duration:0.5}} className="w-full max-w-md relative">
        <div className="bg-white rounded-3xl shadow-2xl overflow-hidden">
          <div className="bg-gradient-to-r from-navy to-[#163354] p-8 text-center">
            <div className="w-16 h-16 bg-gradient-to-br from-teal2 to-teal rounded-full flex items-center justify-center text-2xl font-black text-white mx-auto mb-3 shadow-lg">✚</div>
            <h1 className="text-white text-2xl font-bold" style={{fontFamily:'Playfair Display,serif'}}>ClinicOS</h1>
            <p className="text-white/40 text-xs mt-1 tracking-widest uppercase">Smart Clinic Management</p>
          </div>
          <div className="p-6">
            <h2 className="text-navy font-bold text-lg mb-1" style={{fontFamily:'Playfair Display,serif'}}>Welcome Back 🙏</h2>
            <p className="text-gray-400 text-xs mb-5">Login to your dashboard</p>
            <form onSubmit={handleLogin} className="space-y-3 mb-5">
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Email</label>
                <input type="email" className="form-input" placeholder="Enter your email" value={email} onChange={e=>setEmail(e.target.value)}/>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Password</label>
                <input type="password" className="form-input" placeholder="••••••••" value={password} onChange={e=>setPassword(e.target.value)}/>
              </div>
              <button type="submit" disabled={loading} className="w-full bg-gradient-to-r from-teal2 to-teal text-white font-bold py-3 rounded-xl text-sm tracking-wide transition-all hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-60 disabled:cursor-not-allowed">
                {loading ? '⏳ Logging in...' : '→ Login'}
              </button>
            </form>
            <div className="border-t border-gray-100 pt-4">
              <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3 text-center">Demo Logins</p>
              <div className="space-y-2">
                {DEMO.map(c=>(
                  <button key={c.role} onClick={()=>{setEmail(c.email);setPassword(c.pass)}}
                    className={`w-full text-left px-3 py-2.5 rounded-xl border-2 transition-all ${c.color}`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-black px-2 py-0.5 rounded-full ${c.badge}`}>{c.role}</span>
                        <span className="text-xs text-gray-500 hidden sm:block">{c.email}</span>
                      </div>
                      <span className="text-xs text-gray-400 font-bold">{c.pass}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
        <p className="text-center text-white/30 text-xs mt-4">ClinicOS · Powered by VaraAI 🪷</p>
      </motion.div>
    </div>
  )
}
