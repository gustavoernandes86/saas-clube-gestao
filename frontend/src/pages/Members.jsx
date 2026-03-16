import { useEffect, useState } from 'react'
import { memberApi } from '../api'
import { Plus, Search, Pencil, Trash2, UserCheck, UserX, AlertTriangle, X } from 'lucide-react'
import styles from './Members.module.css'

const STATUS_LABELS = { ACTIVE: 'Ativo', INACTIVE: 'Inativo', OVERDUE: 'Inadimplente' }
const STATUS_COLORS = { ACTIVE: 'green', INACTIVE: 'gray', OVERDUE: 'orange' }

function MemberModal({ member, plans, onClose, onSave }) {
  const initial = {
    name: '', cpf: '', email: '', phone: '', address: '', status: 'ACTIVE',
    ...member,
    birth_date: member?.birth_date ?? '',
    plan_id: member?.plan_id ?? '',
  }
  const [form, setForm] = useState(initial)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const payload = { ...form, plan_id: form.plan_id || null, birth_date: form.birth_date || null }
      if (member?.id) {
        await memberApi.put(`/members/${member.id}`, payload)
      } else {
        await memberApi.post('/members', payload)
      }
      onSave()
    } catch (err) {
      setError(err.response?.data?.detail || 'Erro ao salvar sócio')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <h2>{member?.id ? 'Editar Sócio' : 'Novo Sócio'}</h2>
          <button className={styles.closeBtn} onClick={onClose}><X size={20} /></button>
        </div>
        {error && <div className={styles.errorBanner}>{error}</div>}
        <form onSubmit={handleSubmit} className={styles.modalForm}>
          <div className={styles.formGrid}>
            <div className={styles.field}>
              <label>Nome *</label>
              <input id="member-name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required placeholder="Nome completo" />
            </div>
            <div className={styles.field}>
              <label>CPF *</label>
              <input id="member-cpf" value={form.cpf} onChange={e => setForm({ ...form, cpf: e.target.value })} required placeholder="000.000.000-00" />
            </div>
            <div className={styles.field}>
              <label>E-mail</label>
              <input id="member-email" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="email@exemplo.com" />
            </div>
            <div className={styles.field}>
              <label>Telefone</label>
              <input id="member-phone" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="(11) 99999-9999" />
            </div>
            <div className={styles.field}>
              <label>Data de Nascimento</label>
              <input id="member-birth" type="date" value={form.birth_date} onChange={e => setForm({ ...form, birth_date: e.target.value })} />
            </div>
            <div className={styles.field}>
              <label>Plano</label>
              <select id="member-plan" value={form.plan_id} onChange={e => setForm({ ...form, plan_id: e.target.value })}>
                <option value="">Sem plano</option>
                {plans.map(p => <option key={p.id} value={p.id}>{p.name} — R$ {p.price.toFixed(2)}</option>)}
              </select>
            </div>
            {member?.id && (
              <div className={styles.field}>
                <label>Status</label>
                <select id="member-status" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
                  <option value="ACTIVE">Ativo</option>
                  <option value="INACTIVE">Inativo</option>
                  <option value="OVERDUE">Inadimplente</option>
                </select>
              </div>
            )}
            <div className={`${styles.field} ${styles.fullWidth}`}>
              <label>Endereço</label>
              <input id="member-address" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} placeholder="Rua, número, cidade" />
            </div>
          </div>
          <div className={styles.modalFooter}>
            <button type="button" className={styles.cancelBtn} onClick={onClose}>Cancelar</button>
            <button id="save-member-btn" type="submit" className={styles.saveBtn} disabled={loading}>
              {loading ? 'Salvando...' : 'Salvar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function MembersPage() {
  const [members, setMembers] = useState([])
  const [plans, setPlans] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [modal, setModal] = useState(null) // null | 'new' | member object

  const load = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (search) params.append('search', search)
      if (statusFilter) params.append('status', statusFilter)
      const [mRes, pRes] = await Promise.all([
        memberApi.get(`/members?${params}`),
        memberApi.get('/plans'),
      ])
      setMembers(mRes.data)
      setPlans(pRes.data)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [search, statusFilter]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleDelete = async (id) => {
    if (!confirm('Deseja remover este sócio?')) return
    await memberApi.delete(`/members/${id}`)
    load()
  }

  const planName = (id) => plans.find(p => p.id === id)?.name ?? '—'

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1>Sócios</h1>
          <p>{members.length} sócio(s) encontrado(s)</p>
        </div>
        <button id="new-member-btn" className={styles.primaryBtn} onClick={() => setModal('new')}>
          <Plus size={18} /> Novo Sócio
        </button>
      </div>

      <div className={styles.toolbar}>
        <div className={styles.searchWrap}>
          <Search size={16} className={styles.searchIcon} />
          <input
            id="member-search"
            className={styles.searchInput}
            placeholder="Buscar por nome, CPF ou e-mail..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <select
          id="status-filter"
          className={styles.filterSelect}
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
        >
          <option value="">Todos os status</option>
          <option value="ACTIVE">Ativos</option>
          <option value="INACTIVE">Inativos</option>
          <option value="OVERDUE">Inadimplentes</option>
        </select>
      </div>

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Nome</th>
              <th>CPF</th>
              <th>E-mail</th>
              <th>Telefone</th>
              <th>Plano</th>
              <th>Status</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} className={styles.centerCell}><div className={styles.spinner} /></td></tr>
            ) : members.length === 0 ? (
              <tr><td colSpan={7} className={styles.centerCell}>Nenhum sócio encontrado</td></tr>
            ) : members.map(m => (
              <tr key={m.id}>
                <td className={styles.name}>{m.name}</td>
                <td>{m.cpf}</td>
                <td>{m.email ?? '—'}</td>
                <td>{m.phone ?? '—'}</td>
                <td>{planName(m.plan_id)}</td>
                <td>
                  <span className={`${styles.badge} ${styles[STATUS_COLORS[m.status]]}`}>
                    {STATUS_LABELS[m.status] ?? m.status}
                  </span>
                </td>
                <td className={styles.actions}>
                  <button id={`edit-member-${m.id}`} className={styles.iconBtn} onClick={() => setModal(m)} title="Editar">
                    <Pencil size={15} />
                  </button>
                  <button id={`delete-member-${m.id}`} className={`${styles.iconBtn} ${styles.danger}`} onClick={() => handleDelete(m.id)} title="Remover">
                    <Trash2 size={15} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modal && (
        <MemberModal
          member={modal === 'new' ? null : modal}
          plans={plans}
          onClose={() => setModal(null)}
          onSave={() => { setModal(null); load() }}
        />
      )}
    </div>
  )
}
