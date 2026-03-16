/* eslint-disable react-refresh/only-export-components */

import { createContext, useContext, useState, useMemo } from 'react'
import { authApi } from '../api'

const AuthContext = createContext(null)

const decodeToken = (t) => {
  if (!t) return null;
  try {
    const payload = JSON.parse(atob(t.split('.')[1]));
    return {
      userId: payload.user_id,
      tenantId: payload.tenant_id,
      isAdmin: payload.is_admin
    };
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('token'))


  const login = async (email, password) => {
    const form = new URLSearchParams()
    form.append('username', email)
    form.append('password', password)
    const { data } = await authApi.post('/login', form, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    })
    localStorage.setItem('token', data.access_token)
    setToken(data.access_token)
    return data
  }

  const register = async (clubName, adminEmail, adminPassword) => {
    const { data } = await authApi.post('/register_club', {
      club_name: clubName,
      admin_email: adminEmail,
      admin_password: adminPassword,
    })
    return data
  }

  const logout = () => {
    localStorage.removeItem('token')
    setToken(null)
  }

  const user = useMemo(() => decodeToken(token), [token])

  return (
    <AuthContext.Provider value={{ token, user, login, register, logout, isAuthenticated: !!token }}>
      {children}
    </AuthContext.Provider>
  )
}

function useAuth() {
  return useContext(AuthContext)
}

export { useAuth }
