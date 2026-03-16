import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  LayoutDashboard, Users, CreditCard, Tag, LogOut, Menu, X, Shield
} from 'lucide-react'
import { useState } from 'react'
import styles from './Sidebar.module.css'

const nav = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/members', icon: Users, label: 'Sócios' },
  { to: '/billing', icon: CreditCard, label: 'Financeiro', adminOnly: true },
  { to: '/plans', icon: Tag, label: 'Planos', adminOnly: true },
  { to: '/users', icon: Shield, label: 'Equipe', adminOnly: true },
]

export default function Sidebar() {
  const { logout, user } = useAuth()
  const navigate = useNavigate()
  const [collapsed, setCollapsed] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const filteredNav = nav.filter(item => !item.adminOnly || (user && user.isAdmin))

  return (
    <aside className={`${styles.sidebar} ${collapsed ? styles.collapsed : ''}`}>
      <div className={styles.header}>
        <div className={styles.brand}>
          <Shield size={22} className={styles.brandIcon} />
          {!collapsed && <span className={styles.brandName}>ClubeGestão</span>}
        </div>
        <button className={styles.toggle} onClick={() => setCollapsed(!collapsed)}>
          {collapsed ? <Menu size={18} /> : <X size={18} />}
        </button>
      </div>

      <nav className={styles.nav}>
        {filteredNav.map((item) => {
          const Icon = item.icon
          return (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `${styles.navItem} ${isActive ? styles.active : ''}`
            }
          >
            <Icon size={20} />
            {!collapsed && <span>{item.label}</span>}
          </NavLink>
        )})}
      </nav>

      <button className={styles.logout} onClick={handleLogout}>
        <LogOut size={20} />
        {!collapsed && <span>Sair</span>}
      </button>
    </aside>
  )
}
