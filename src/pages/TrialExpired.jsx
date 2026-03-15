import { motion } from 'framer-motion'
import { useAuth } from '../context/AuthContext'

export default function TrialExpired() {
  const { user, logout } = useAuth()

  const waMsg = encodeURIComponent(
    `🏥 *ClinicOS — Subscription*\n\nHello! I want to continue using ClinicOS for *${user?.clinic_name}*.\n\nPlease activate my subscription.\n\nClinic: ${user?.clinic_name}\nEmail: ${user?.email}`
  )

  return (
    <div className="min-h-screen bg-gradient-to-br from-navy via-[#163354] to-[#1a4a6b] flex items-center justify-center p-4">
      <div className="fixed inset-0 opacity-5" style={{backgroundImage:'linear-gradient(rgba(20,184,204,1) 1px,transparent 1px),linear-gradient(90deg,rgba(20,184,204,1) 1px,transparent 1px)',backgroundSize:'50px 50px'}}/>

      <motion.div initial={{opacity:0,y:30}} animate={{opacity:1,y:0}} className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden relative">
        {/* Top */}
        <div className="bg-gradient-to-r from-navy to-[#163354] p-8 text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-teal2 to-teal rounded-full flex items-center justify-center text-2xl mx-auto mb-3">✚</div>
          <h1 className="text-white font-bold text-xl" style={{fontFamily:'Playfair Display,serif'}}>ClinicOS</h1>
          <p className="text-white/40 text-xs tracking-widest uppercase mt-1">Smart Clinic System</p>
        </div>

        <div className="p-7 text-center">
          {/* Expired badge */}
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center text-3xl mx-auto mb-4">⏰</div>
          <h2 className="font-bold text-navy text-2xl mb-2" style={{fontFamily:'Playfair Display,serif'}}>Free Trial Ended</h2>
          <p className="text-gray-400 text-sm mb-6 leading-relaxed">
            Your 30-day free trial for <strong className="text-navy">{user?.clinic_name}</strong> has ended.<br/>
            Continue using ClinicOS for just <strong className="text-green-600">₹2,000/month</strong>
          </p>

          {/* Value reminder */}
          <div className="bg-gray-50 rounded-2xl p-4 mb-6 text-left space-y-2">
            <p className="text-xs font-black text-gray-400 uppercase tracking-wider mb-3">What you get for ₹2,000/month</p>
            {[
              '✅ Unlimited patients & appointments',
              '✅ Payment + Token system',
              '✅ Live queue management',
              '✅ Patient records & history',
              '✅ WhatsApp reminders',
              '✅ Money reports & CSV export',
              '✅ AI chatbot for patients',
              '✅ Add unlimited doctors',
            ].map(f => <div key={f} className="text-xs text-gray-600 font-semibold">{f}</div>)}
            <div className="pt-2 border-t border-gray-200 mt-2">
              <div className="text-xs text-gray-400">= <strong className="text-navy">₹67/day</strong> — less than cost of 1 patient visit!</div>
            </div>
          </div>

          {/* CTA buttons */}
          <a
            href={`https://wa.me/919876543210?text=${waMsg}`}
            target="_blank"
            rel="noopener noreferrer"
            className="block w-full bg-gradient-to-r from-green-500 to-green-600 text-white font-bold py-3.5 rounded-xl text-sm mb-3 hover:-translate-y-0.5 transition-all shadow-lg hover:shadow-green-200"
          >
            💬 Pay via WhatsApp — ₹2,000/month
          </a>

          <a
            href="upi://pay?pa=varaai@upi&pn=ClinicOS&am=2000&cu=INR&tn=ClinicOS Subscription"
            className="block w-full bg-gradient-to-r from-teal2 to-teal text-white font-bold py-3.5 rounded-xl text-sm mb-4 hover:-translate-y-0.5 transition-all"
          >
            📱 Pay via UPI — ₹2,000
          </a>

          <p className="text-xs text-gray-400 mb-4">
            After payment, send screenshot on WhatsApp — access restored within 1 hour! 🙏
          </p>

          <button onClick={logout} className="text-xs text-gray-400 hover:text-gray-600 underline">
            ← Logout
          </button>
        </div>
      </motion.div>
    </div>
  )
}
