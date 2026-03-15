import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider, useAuth } from './context/AuthContext'
import Layout from './components/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Availability from './pages/Availability'
import PatientRecords from './pages/PatientRecords'
import Appointments from './pages/Appointments'
import Payment from './pages/Payment'
import Queue from './pages/Queue'
import Reminders from './pages/Reminders'
import ManageDoctors from './pages/ManageDoctors'
import MoneyReport from './pages/MoneyReport'
import SuperAdmin from './pages/SuperAdmin'
import TrialExpired from './pages/TrialExpired'

function ProtectedRoute({ children }) {
  const { user, isTrialExpired } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (isTrialExpired()) return <TrialExpired />
  return children
}

function AdminRoute({ children }) {
  const { user, isTrialExpired } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (isTrialExpired()) return <TrialExpired />
  if (user.role !== 'admin') return <Navigate to="/dashboard" replace />
  return children
}

function SuperAdminRoute({ children }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (user.role !== 'superadmin') return <Navigate to="/dashboard" replace />
  return children
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster position="top-right" toastOptions={{ style:{fontFamily:'Nunito,sans-serif',fontWeight:700,fontSize:'13px'}, success:{iconTheme:{primary:'#14B8CC',secondary:'#fff'}} }}/>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard"    element={<Dashboard />} />
            <Route path="availability" element={<Availability />} />
            <Route path="records"      element={<PatientRecords />} />
            <Route path="appointments" element={<Appointments />} />
            <Route path="payment"      element={<Payment />} />
            <Route path="queue"        element={<Queue />} />
            <Route path="reminders"    element={<Reminders />} />
            <Route path="doctors"      element={<AdminRoute><ManageDoctors /></AdminRoute>} />
            <Route path="report"       element={<AdminRoute><MoneyReport /></AdminRoute>} />
            <Route path="superadmin"   element={<SuperAdminRoute><SuperAdmin /></SuperAdminRoute>} />
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
