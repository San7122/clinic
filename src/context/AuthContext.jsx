import { createContext, useContext, useState } from 'react'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(
    JSON.parse(localStorage.getItem('clinicos_user') || 'null')
  )

  const login = (userData) => {
    setUser(userData)
    localStorage.setItem('clinicos_user', JSON.stringify(userData))
  }

  const logout = () => {
    setUser(null)
    localStorage.removeItem('clinicos_user')
  }

  // Check if trial has expired
  const isTrialExpired = () => {
    if (!user) return false
    if (user.role === 'superadmin') return false
    const clinic = user.clinic
    if (!clinic) return false
    if (clinic.subscription_status === 'active') return false
    if (clinic.subscription_status === 'expired') return true
    if (clinic.subscription_status === 'trial' && clinic.trial_ends_at) {
      return new Date(clinic.trial_ends_at) < new Date()
    }
    return false
  }

  return (
    <AuthContext.Provider value={{ user, login, logout, isTrialExpired }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
