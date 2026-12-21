import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

const KB = [
  { match:['timing','time','open','close','hours','kab','baje','schedule','samay','when'],
    reply:`🕐 *Clinic Timings:*\n\n🌅 Morning: 9:00 AM – 1:00 PM\n🌆 Evening: 5:00 PM – 8:00 PM\n\n📅 Monday to Saturday\n🔴 Sunday: Closed\n\n📞 Emergency: ${import.meta.env.VITE_CLINIC_CONTACT || 'the clinic reception'}` },

  { match:['doctor','dr','amit','swati','physician','specialist','kaun','available','consult','which'],
    reply:`👨‍⚕️ *Dr. Amit Kumar*\nMD Medicine · MBBS (VIMS)\nSpeciality: Heart, BP, Kidney, Liver, Diabetes, Thyroid\nFee: ₹300\n\n👩‍⚕️ *Dr. Swati*\nMD/MS Gynecologist · MBBS (VIMS)\nSpeciality: Pregnancy, LSCS, Normal Delivery\nFee: ₹400\n\n🗓️ Both available Mon–Sat` },

  { match:['fee','fees','charge','cost','kitna','paisa','rupee','consultation','pay','price'],
    reply:`💰 *Consultation Fees:*\n\n👨‍⚕️ Dr. Amit Kumar — ₹300\n👩‍⚕️ Dr. Swati — ₹400\n\n✅ Cash & UPI accepted\n✅ GPay / PhonePe / Paytm\n\n💊 Medicine charges extra` },

  { match:['book','appointment','appoint','slot','visit','aana','milna','schedule'],
    reply:`📅 *Book Appointment:*\n\n1️⃣ Tap "Doctors" tab above\n2️⃣ Choose your doctor\n3️⃣ Pick date & time slot\n4️⃣ Confirm booking ✅\n\nYou'll get WhatsApp confirmation!\n\n📞 Or call: ${import.meta.env.VITE_CLINIC_CONTACT || 'the clinic reception'}` },

  { match:['token','queue','waiting','number','turn','serial','kab','wait'],
    reply:`🔢 *Token System:*\n\nAfter paying at counter → you get a token number\n\n📺 Live queue shows:\n• Who is with doctor now\n• Your position in line\n\nCheck "Queue" tab to see live status!\n\nSit comfortably — we'll call your number 😊` },

  { match:['pregnancy','delivery','lscs','gynec','obgyn','pregnant','garbh','normal delivery'],
    reply:`👩‍⚕️ *Pregnancy & Gynecology — Dr. Swati:*\n\n✅ Pregnancy checkups\n✅ Normal delivery\n✅ LSCS (C-section)\n✅ Gynecology issues\n✅ Antenatal care\n\nFee: ₹400\n📞 ${import.meta.env.VITE_CLINIC_CONTACT || 'the clinic reception'}` },

  { match:['diabetes','sugar','bp','blood pressure','thyroid','heart','kidney','liver','chest'],
    reply:`🩺 *General Medicine — Dr. Amit Kumar:*\n\n✅ High/Low Blood Pressure\n✅ Diabetes / Sugar\n✅ Thyroid disorders\n✅ Heart problems\n✅ Kidney & Liver diseases\n✅ Chest & breathing issues\n\nFee: ₹300 · Mon–Sat` },

  { match:['report','test','lab','blood','x-ray','urine','pathology','sample'],
    reply:`🧪 *Tests & Reports:*\n\nDoctor will refer you for:\n✅ Blood tests\n✅ Urine analysis\n✅ X-Ray & ECG\n✅ Sugar / HbA1c\n✅ Thyroid profile\n\nBring previous reports on your visit 📋` },

  { match:['address','location','kahan','where','reach','map','direction','gps'],
    reply:`📍 *Clinic Location:*\n\nRNT Memorial Clinic\nJaipur, Rajasthan\n\n📞 Call for directions:\n${import.meta.env.VITE_CLINIC_CONTACT || 'the clinic reception'}\n\n🕐 Mon–Sat · 9AM–8PM\n(Lunch break 1–5 PM)` },

  { match:['online','upi','gpay','phonepe','paytm','card','payment','digital'],
    reply:`💳 *Payment Options:*\n\n✅ Cash\n✅ UPI (GPay, PhonePe, Paytm)\n✅ QR Code at counter\n\nOnline payment → token issued automatically ⚡\nNo need to wait at counter!` },

  { match:['followup','follow up','follow-up','revisit','dobara','again','phir'],
    reply:`🔁 *Follow-up Visit:*\n\nTell receptionist you're a follow-up patient\n\n✅ Your records load instantly\n✅ Doctor sees last visit & medicines\n✅ Follow-up fee may be lower\n\n📅 Book in advance to avoid waiting!` },

  { match:['medicine','tablet','capsule','dawa','dawai','prescription'],
    reply:`💊 *Medicine & Prescription:*\n\nAfter consultation:\n✅ Doctor writes prescription\n✅ You get WhatsApp reminder for medicines\n✅ Records saved digitally\n\nFor refill: Call ${import.meta.env.VITE_CLINIC_CONTACT || 'the clinic reception'}\nOr book follow-up appointment` },

  { match:['emergency','urgent','serious','help','abhi','jaldi','immediately'],
    reply:`🚨 *Emergency Help:*\n\nCall immediately:\n📞 *${import.meta.env.VITE_CLINIC_CONTACT || 'the clinic reception'}*\n\nFor life-threatening emergency:\n🏥 Go to nearest hospital emergency\n\nFor same-day appointment:\nCall us and we'll fit you in ASAP 🙏` },

  { match:['cancel','reschedule','change','appointment cancel'],
    reply:`❌ *Cancel / Reschedule:*\n\nTo cancel or reschedule:\n📞 Call: ${import.meta.env.VITE_CLINIC_CONTACT || 'the clinic reception'}\n💬 WhatsApp: ${import.meta.env.VITE_CLINIC_CONTACT || 'the clinic reception'}\n\nPlease inform at least 2 hours before your appointment time 🙏` },

  { match:['hello','hi','hey','namaste','namaskar','hii','good morning','good evening','helo'],
    reply:`Namaste! 🙏 Welcome to *RNT Memorial Clinic*!\n\nI'm your AI health assistant. I can help with:\n\n📅 Appointment booking\n🕐 Clinic timings\n👨‍⚕️ Doctor information\n💰 Consultation fees\n🔢 Queue status\n\nKya help kar sakta hoon? 😊` },

  { match:['thank','thanks','shukriya','dhanyawad','bye','goodbye','ok','theek'],
    reply:`आपका बहुत धन्यवाद! 🙏\n\n*RNT Memorial Clinic* is always here for you.\n\n📞 ${import.meta.env.VITE_CLINIC_CONTACT || 'the clinic reception'}\n🕐 Mon–Sat · 9AM – 8PM\n\n*आपका स्वास्थ्य हमारी प्रतिबद्धता* ✚\n\nStay healthy! 😊` },
]

const FALLBACK = `Hmm, I'm not sure about that! 🤔\n\nI can help with:\n📅 Appointments & booking\n🕐 Clinic timings\n👨‍⚕️ Doctor details\n💰 Fees\n🔢 Queue status\n\nOr call us directly:\n📞 *${import.meta.env.VITE_CLINIC_CONTACT || 'the clinic reception'}* 🙏`

const QUICK = ['🕐 Clinic timings?','💰 Consultation fees?','📅 How to book?','👨‍⚕️ Which doctors?']

function getReply(input) {
  const lower = input.toLowerCase()
  for (const item of KB) {
    if (item.match.some(k => lower.includes(k))) return item.reply
  }
  return FALLBACK
}

function renderText(text) {
  return text.split(/(\*[^*]+\*)/).map((part, i) => {
    if (part.startsWith('*') && part.endsWith('*')) return <strong key={i}>{part.slice(1,-1)}</strong>
    return part.split('\n').map((line, j, arr) => (
      <span key={`${i}-${j}`}>{line}{j < arr.length-1 && <br/>}</span>
    ))
  })
}

export default function PatientChatbot() {
  const [open, setOpen]         = useState(false)
  const [messages, setMessages] = useState([{ role:'bot', text:'Namaste! 🙏 I\'m your health assistant for *RNT Memorial Clinic*.\n\nAsk me anything about doctors, timings, fees, or appointments!' }])
  const [input, setInput]       = useState('')
  const [typing, setTyping]     = useState(false)
  const [hasNew, setHasNew]     = useState(true)
  const bottomRef               = useRef(null)
  const inputRef                = useRef(null)

  useEffect(() => {
    if (open) {
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior:'smooth' }), 100)
      setTimeout(() => inputRef.current?.focus(), 300)
      setHasNew(false)
    }
  }, [open, messages])

  const send = (text) => {
    const msg = (text || input).trim()
    if (!msg || typing) return
    setInput('')
    setMessages(prev => [...prev, { role:'user', text:msg }])
    setTyping(true)
    document.querySelectorAll('.cq-quick').forEach(el => el.remove())
    setTimeout(() => {
      setMessages(prev => [...prev, { role:'bot', text:getReply(msg) }])
      setTyping(false)
    }, 600 + Math.random() * 500)
  }

  return (
    <div style={{position:'fixed', bottom:'20px', right:'20px', zIndex:9999, display:'flex', flexDirection:'column', alignItems:'flex-end', gap:'10px'}}>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{opacity:0, scale:0.85, y:20}}
            animate={{opacity:1, scale:1, y:0}}
            exit={{opacity:0, scale:0.85, y:20}}
            transition={{duration:0.25}}
            style={{width:'300px', background:'#fff', borderRadius:'16px', overflow:'hidden', boxShadow:'0 12px 40px rgba(0,0,0,.15)', display:'flex', flexDirection:'column', maxHeight:'460px', border:'1px solid #e2e8f0'}}
          >
            {/* Header */}
            <div style={{background:'linear-gradient(135deg,#0B2C4A,#163354)', padding:'14px 16px', display:'flex', alignItems:'center', gap:'10px', flexShrink:0}}>
              <div style={{width:'36px', height:'36px', background:'linear-gradient(135deg,#14B8CC,#0E7C8B)', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'1rem', position:'relative', flexShrink:0}}>
                ✚
                <span style={{position:'absolute', bottom:'0', right:'0', width:'9px', height:'9px', background:'#4ade80', border:'2px solid #0B2C4A', borderRadius:'50%'}}></span>
              </div>
              <div style={{flex:1}}>
                <div style={{fontFamily:'Playfair Display,serif', fontSize:'.85rem', fontWeight:700, color:'#fff'}}>ClinicBot</div>
                <div style={{fontSize:'.62rem', color:'rgba(255,255,255,.5)'}}>RNT Memorial Clinic · Online</div>
              </div>
              <button onClick={()=>setOpen(false)} style={{background:'none', border:'none', color:'rgba(255,255,255,.5)', cursor:'pointer', fontSize:'.85rem'}}>✕</button>
            </div>

            {/* Messages */}
            <div style={{flex:1, overflowY:'auto', padding:'14px', display:'flex', flexDirection:'column', gap:'10px'}}>
              {messages.map((msg, i) => (
                <motion.div key={i} initial={{opacity:0, y:8}} animate={{opacity:1, y:0}}
                  style={{display:'flex', gap:'8px', alignItems:'flex-end', flexDirection: msg.role==='user'?'row-reverse':'row'}}>
                  {msg.role==='bot' && (
                    <div style={{width:'26px', height:'26px', borderRadius:'50%', background:'linear-gradient(135deg,#14B8CC,#0E7C8B)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'.7rem', color:'#fff', flexShrink:0}}>✚</div>
                  )}
                  <div style={{
                    padding:'9px 12px', borderRadius:'12px', fontSize:'.78rem', lineHeight:1.65, maxWidth:'210px',
                    ...(msg.role==='bot'
                      ? {background:'#f8fafc', border:'1px solid #e2e8f0', color:'#1a2e3d', borderBottomLeftRadius:'3px'}
                      : {background:'linear-gradient(135deg,#14B8CC,#0E7C8B)', color:'#fff', borderBottomRightRadius:'3px'})
                  }}>
                    {renderText(msg.text)}
                  </div>
                </motion.div>
              ))}

              {typing && (
                <motion.div initial={{opacity:0}} animate={{opacity:1}} style={{display:'flex', gap:'8px', alignItems:'flex-end'}}>
                  <div style={{width:'26px', height:'26px', borderRadius:'50%', background:'linear-gradient(135deg,#14B8CC,#0E7C8B)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'.7rem', color:'#fff', flexShrink:0}}>✚</div>
                  <div style={{padding:'12px 14px', background:'#f8fafc', border:'1px solid #e2e8f0', borderRadius:'12px', borderBottomLeftRadius:'3px', display:'flex', gap:'5px', alignItems:'center'}}>
                    {[0,1,2].map(i => (
                      <div key={i} style={{width:'7px', height:'7px', borderRadius:'50%', background:'#14B8CC', animation:`bounce 1.2s ease-in-out ${i*0.2}s infinite`}}/>
                    ))}
                  </div>
                </motion.div>
              )}

              {messages.length === 1 && !typing && (
                <div style={{display:'flex', flexDirection:'column', gap:'6px', marginTop:'4px'}}>
                  <div style={{fontSize:'.6rem', fontWeight:900, letterSpacing:'1.5px', textTransform:'uppercase', color:'#64869A'}}>Quick Questions</div>
                  {QUICK.map(q => (
                    <button key={q} onClick={()=>send(q)} style={{background:'rgba(14,124,139,.06)', border:'1px solid #e2e8f0', color:'#0E7C8B', fontFamily:'Nunito,sans-serif', fontSize:'.75rem', fontWeight:700, padding:'7px 11px', textAlign:'left', cursor:'pointer', borderRadius:'8px', transition:'all .2s'}}>
                      {q}
                    </button>
                  ))}
                </div>
              )}

              <div ref={bottomRef}/>
            </div>

            {/* Input */}
            <div style={{display:'flex', gap:'8px', padding:'10px 12px', borderTop:'1px solid #e2e8f0', background:'#fff', flexShrink:0}}>
              <input
                ref={inputRef}
                value={input}
                onChange={e=>setInput(e.target.value)}
                onKeyDown={e=>e.key==='Enter'&&send()}
                disabled={typing}
                placeholder="Ask anything..."
                style={{flex:1, background:'#f8fafc', border:'1.5px solid #e2e8f0', borderRadius:'9px', padding:'8px 11px', fontSize:'.78rem', fontFamily:'Nunito,sans-serif', outline:'none'}}
              />
              <button onClick={()=>send()} disabled={typing||!input.trim()}
                style={{width:'36px', height:'36px', background:'linear-gradient(135deg,#14B8CC,#0E7C8B)', border:'none', borderRadius:'9px', color:'#fff', cursor:'pointer', fontSize:'.9rem', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, opacity:(!input.trim()||typing)?0.4:1}}>
                ▶
              </button>
            </div>
            <div style={{textAlign:'center', fontSize:'.6rem', color:'rgba(100,134,154,.4)', padding:'5px 0 7px', background:'#fff', flexShrink:0}}>RNT Memorial Clinic · Free AI Assistant</div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* FAB */}
      <motion.button
        whileHover={{scale:1.06}}
        whileTap={{scale:0.93}}
        onClick={()=>setOpen(!open)}
        style={{display:'flex', alignItems:'center', gap:'8px', background:'linear-gradient(135deg,#0B2C4A,#163354)', border:'1px solid rgba(20,184,204,.35)', borderRadius:'30px', padding:'10px 18px 10px 14px', color:'#14B8CC', cursor:'pointer', boxShadow:'0 4px 20px rgba(11,44,74,.3)', position:'relative', fontFamily:'Nunito,sans-serif'}}
      >
        <AnimatePresence mode="wait">
          {open
            ? <motion.span key="x" initial={{rotate:-90,opacity:0}} animate={{rotate:0,opacity:1}} exit={{rotate:90,opacity:0}} transition={{duration:0.18}} style={{fontSize:'1.1rem'}}>✕</motion.span>
            : <motion.span key="c" initial={{rotate:90,opacity:0}} animate={{rotate:0,opacity:1}} exit={{rotate:-90,opacity:0}} transition={{duration:0.18}} style={{fontSize:'1.1rem'}}>💬</motion.span>
          }
        </AnimatePresence>
        {!open && <span style={{fontSize:'.78rem', fontWeight:800, letterSpacing:'.5px', color:'#14B8CC'}}>Ask ClinicBot</span>}
        {!open && hasNew && <span style={{position:'absolute', top:'-3px', right:'-3px', width:'12px', height:'12px', borderRadius:'50%', background:'#D97706', border:'2px solid #f8fafc', animation:'pulse 2s infinite'}}/>}
      </motion.button>

      <style>{`
        @keyframes bounce { 0%,100%{transform:translateY(0);opacity:.4} 50%{transform:translateY(-5px);opacity:1} }
        @keyframes pulse { 0%,100%{box-shadow:0 0 0 0 rgba(217,119,6,.4)} 50%{box-shadow:0 0 0 6px rgba(217,119,6,0)} }
      `}</style>
    </div>
  )
}
