import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '../context/AuthContext'
import PatientChatbot from './PatientChatbot'

const NAV = {
  admin: [
    { to:'/dashboard',     icon:'📊', label:'Dashboard'       },
    { to:'/doctors',       icon:'🩺', label:'Manage Doctors'  },
    { to:'/records',       icon:'📋', label:'Patient Records' },
    { to:'/appointments',  icon:'📅', label:'Appointments'    },
    { to:'/availability',  icon:'🟢', label:'Doctor Status'   },
    { to:'/payment',       icon:'💰', label:'Payment + Token' },
    { to:'/queue',         icon:'🔢', label:'Queue'           },
    { to:'/reminders',     icon:'💬', label:'WhatsApp'        },
    { to:'/report',        icon:'📈', label:'Money Report'    },
  ],
  receptionist: [
    { to:'/dashboard',     icon:'📊', label:'Dashboard'       },
    { to:'/appointments',  icon:'📅', label:'Appointments'    },
    { to:'/payment',       icon:'💰', label:'Payment + Token' },
    { to:'/queue',         icon:'🔢', label:'Queue'           },
    { to:'/records',       icon:'📋', label:'Patient Records' },
    { to:'/availability',  icon:'🟢', label:'Doctor Status'   },
    { to:'/reminders',     icon:'💬', label:'WhatsApp'        },
  ],
  superadmin: [
    { to:'/superadmin', icon:'🏥', label:'All Clinics'   },
    { to:'/dashboard',  icon:'📊', label:'Dashboard'    },
  ],
  patient: [
    { to:'/dashboard', icon:'🏠', label:'Home'         },
  ],
}

const ROLE_COLORS = {
  admin:        { badge:'bg-purple-900/50 text-purple-300 border border-purple-700', icon:'👑' },
  receptionist: { badge:'bg-teal-900/50 text-teal-300 border border-teal-700',       icon:'👩‍💼' },
  patient:      { badge:'bg-green-900/50 text-green-300 border border-green-700',    icon:'🧑‍⚕️' },
  superadmin:   { badge:'bg-orange-900/50 text-orange-300 border border-orange-700', icon:'🔑' },
}

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [sideOpen, setSideOpen] = useState(false)

  const handleLogout = () => { logout(); navigate('/login') }
  const items = NAV[user?.role] || NAV.patient
  const rc = ROLE_COLORS[user?.role] || ROLE_COLORS.patient
  const isPatient = user?.role === 'patient'

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Sidebar — hidden for patients on mobile, always hidden for patient role */}
      {!isPatient && (
        <aside className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-navy flex flex-col transform transition-transform duration-300 ${sideOpen?'translate-x-0':'-translate-x-full lg:translate-x-0'}`}>
          {/* Logo */}
          <div className="p-5 border-b border-white/10">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-gradient-to-br from-teal2 to-teal rounded-full flex items-center justify-center text-white font-black text-sm shadow-lg">✚</div>
              <div>
                <div className="text-white font-bold text-sm" style={{fontFamily:'Playfair Display,serif'}}>ClinicOS</div>
                <div className="text-white/40 text-xs truncate max-w-[140px]">{user?.clinic_name}</div>
              </div>
            </div>
          </div>

          {/* Nav */}
          <nav className="flex-1 p-3 overflow-y-auto space-y-0.5">
            {items.map(item => (
              <NavLink key={item.to} to={item.to} onClick={()=>setSideOpen(false)}
                className={({isActive})=>`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${isActive?'bg-teal2/20 text-teal2 border border-teal2/20':'text-white/60 hover:bg-white/5 hover:text-white'}`}>
                <span className="text-base">{item.icon}</span>
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>

          {/* User */}
          <div className="p-4 border-t border-white/10">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-8 h-8 bg-gradient-to-br from-teal2 to-teal rounded-full flex items-center justify-center text-sm">{rc.icon}</div>
              <div className="flex-1 min-w-0">
                <div className="text-white text-xs font-bold truncate">{user?.name}</div>
                <span className={`text-xs px-2 py-0.5 rounded-full ${rc.badge}`}>{user?.role}</span>
              </div>
            </div>
            <button onClick={handleLogout} className="w-full text-center text-white/40 hover:text-white text-xs py-1.5 rounded-lg hover:bg-white/5 transition-all">← Logout</button>
          </div>
        </aside>
      )}

      {sideOpen && !isPatient && <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={()=>setSideOpen(false)}/>}

      {/* Main */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Topbar */}
        <header className="bg-white border-b border-gray-100 px-4 h-14 flex items-center justify-between flex-shrink-0 shadow-sm">
          <div className="flex items-center gap-3">
            {!isPatient && (
              <button className="lg:hidden p-2 rounded-lg hover:bg-gray-100" onClick={()=>setSideOpen(true)}>
                <div className="w-5 h-0.5 bg-gray-600 mb-1"></div>
                <div className="w-5 h-0.5 bg-gray-600 mb-1"></div>
                <div className="w-5 h-0.5 bg-gray-600"></div>
              </button>
            )}
            {isPatient && (
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 bg-gradient-to-br from-teal2 to-teal rounded-full flex items-center justify-center text-white font-black text-xs">✚</div>
                <span className="font-bold text-navy text-sm" style={{fontFamily:'Playfair Display,serif'}}>RNT Memorial Clinic</span>
              </div>
            )}
            {!isPatient && <span className="hidden lg:block text-sm font-semibold text-gray-400">{new Date().toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long'})}</span>}
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-gray-400 font-bold hidden sm:block">{new Date().toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit',hour12:true})}</span>
            <span className={`text-xs px-2.5 py-1 rounded-full font-bold ${rc.badge}`}>{rc.icon} {user?.role}</span>
            {isPatient && <button onClick={handleLogout} className="text-xs text-gray-400 hover:text-red-500 font-bold transition-all">← Logout</button>}
          </div>
        </header>

        {/* Content */}
        <main className={`flex-1 overflow-y-auto ${isPatient?'bg-gray-50':'p-4 lg:p-6'}`}>
          <div className={isPatient?'p-4 max-w-2xl mx-auto':''}>
            <AnimatePresence mode="wait">
              <motion.div key={location.pathname} initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} exit={{opacity:0}} transition={{duration:0.2}}>
                <Outlet />
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
        {isPatient && <PatientChatbot />}
      </div>
    </div>
  )
}
