import { useEffect, useState } from 'react'
import { authApi } from '../api'
import { Plus, User, Shield, ShieldOff, Trash2, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import styles from './Users.module.css'

function UserModal({ onClose, onSave }) {
  const [form, setForm] = useState({ email: '', password: '', is_admin: false })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await authApi.post('/users', form)
      onSave()
    } catch (err) {
      setError(err.response?.data?.detail || 'Erro ao criar usuário')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <h2>Novo Usuário (Staff)</h2>
          <button className={styles.closeBtn} onClick={onClose}><X size={20} /></button>
        </div>
        {error && <div className={styles.errorBanner}>{error}</div>}
        <form onSubmit={handleSubmit} className={styles.modalForm}>
          <div className={styles.formGrid}>
            <div className={styles.field}>
              <label>E-mail *</label>
              <input
                type="email"
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
                required
                placeholder="colaborador@clube.com"
              />
            </div>
            <div className={styles.field}>
              <label>Senha *</label>
              <input
                type="password"
                value={form.password}
                onChange={e => setForm({ ...form, password: e.target.value })}
                required
                minLength={6}
                placeholder="******"
              />
            </div>
            <div className={styles.checkboxField}>
              <input
                type="checkbox"
                id="is_admin_check"
                checked={form.is_admin}
                onChange={e => setForm({ ...form, is_admin: e.target.checked })}
              />
              <label htmlFor="is_admin_check">Este usuário é Administrador</label>
            </div>
          </div>
          <div className={styles.modalFooter}>
            <button type="button" className={styles.cancelBtn} onClick={onClose}>Cancelar</button>
            <button type="submit" className={styles.saveBtn} disabled={loading}>
              {loading ? 'Salvando...' : 'Salvar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function UsersPage() {
  const { user } = useAuth()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const { data } = await authApi.get('/users')
      setUsers(data)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const handleDelete = async (id) => {
    if (!confirm('Deseja remover o acesso deste funcionário?')) return
    try {
      await authApi.delete(`/users/${id}`)
      load()
    } catch (e) {
      alert(e.response?.data?.detail || 'Erro ao remover usuário')
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1>Equipe (Staff)</h1>
          <p>Gerencie o acesso de administradores e funcionários</p>
        </div>
        <button className={styles.primaryBtn} onClick={() => setModal(true)}>
          <Plus size={18} /> Novo Acesso
        </button>
      </div>

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>ID</th>
              <th>E-mail</th>
              <th>Permissões</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={4} className={styles.centerCell}>Carregando...</td></tr>
            ) : users.length === 0 ? (
              <tr><td colSpan={4} className={styles.centerCell}>Nenhum usuário encontrado</td></tr>
            ) : users.map(u => (
              <tr key={u.id}>
                <td>#{u.id}</td>
                <td style={{ fontWeight: 500 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <User size={16} />
                    {u.email}
                  </div>
                </td>
                <td>
                  {u.is_admin ? (
                    <span className={`${styles.badge} ${styles.blue}`}>
                      <Shield size={12} style={{ marginRight: 4, display: 'inline' }} /> Admin
                    </span>
                  ) : (
                    <span className={`${styles.badge} ${styles.gray}`}>
                      <ShieldOff size={12} style={{ marginRight: 4, display: 'inline' }} /> Comum
                    </span>
                  )}
                </td>
                <td className={styles.actions}>
                  {u.id !== user?.userId && (
                    <button
                      className={`${styles.iconBtn} ${styles.danger}`}
                      onClick={() => handleDelete(u.id)}
                      title="Remover Acesso"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modal && (
        <UserModal
          onClose={() => setModal(false)}
          onSave={() => { setModal(false); load() }}
        />
      )}
    </div>
  )
}
