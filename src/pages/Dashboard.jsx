import { useAuth } from '../context/AuthContext'
import AdminDashboard from './AdminDashboard'
import ReceptionistDashboard from './ReceptionistDashboard'
import PatientPortal from './PatientPortal'

export default function Dashboard() {
  const { user } = useAuth()
  if (user?.role === 'admin')        return <AdminDashboard />
  if (user?.role === 'receptionist') return <ReceptionistDashboard />
  return <PatientPortal />
}
