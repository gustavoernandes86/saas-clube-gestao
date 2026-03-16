import { useEffect, useState } from 'react'
import { memberApi } from '../api'
import { Plus, Pencil, Trash2, X } from 'lucide-react'
import styles from './Members.module.css'

function PlanModal({ plan, onClose, onSave }) {
  const [form, setForm] = useState({
    name: plan?.name ?? '',
    description: plan?.description ?? '',
    price: plan?.price ?? '',
    is_active: plan?.is_active ?? true,
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      if (plan?.id) {
        await memberApi.put(`/plans/${plan.id}`, { ...form, price: Number(form.price) })
      } else {
        await memberApi.post('/plans', { ...form, price: Number(form.price) })
      }
      onSave()
    } catch (err) {
      setError(err.response?.data?.detail || 'Erro ao salvar plano')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modal} style={{ maxWidth: 480 }} onClick={e => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <h2>{plan?.id ? 'Editar Plano' : 'Novo Plano'}</h2>
          <button className={styles.closeBtn} onClick={onClose}><X size={20} /></button>
        </div>
        {error && <div className={styles.errorBanner}>{error}</div>}
        <form onSubmit={handleSubmit} className={styles.modalForm}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className={styles.field}>
              <label>Nome do Plano *</label>
              <input id="plan-name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required placeholder="Ex: Sócio Torcedor" />
            </div>
            <div className={styles.field}>
              <label>Descrição</label>
              <input id="plan-desc" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Benefícios incluídos..." />
            </div>
            <div className={styles.field}>
              <label>Valor Mensal (R$) *</label>
              <input id="plan-price" type="number" step="0.01" min="0" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} required placeholder="50.00" />
            </div>
            {plan?.id && (
              <div className={styles.field}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                  <input type="checkbox" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} />
                  Plano ativo
                </label>
              </div>
            )}
          </div>
          <div className={styles.modalFooter}>
            <button type="button" className={styles.cancelBtn} onClick={onClose}>Cancelar</button>
            <button id="save-plan-btn" type="submit" className={styles.saveBtn} disabled={loading}>
              {loading ? 'Salvando...' : 'Salvar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function PlansPage() {
  const [plans, setPlans] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(null)

  const load = async () => {
    setLoading(true)
    try {
      const res = await memberApi.get('/plans')
      setPlans(res.data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const handleDelete = async (id) => {
    if (!confirm('Remover este plano?')) return
    await memberApi.delete(`/plans/${id}`)
    load()
  }

  const fmt = (v) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v)

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1>Planos de Sócio</h1>
          <p>Categorias e mensalidades dos sócios</p>
        </div>
        <button id="new-plan-btn" className={styles.primaryBtn} onClick={() => setModal('new')}>
          <Plus size={18} /> Novo Plano
        </button>
      </div>

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>#</th>
              <th>Nome</th>
              <th>Descrição</th>
              <th>Valor Mensal</th>
              <th>Status</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className={styles.centerCell}><div className={styles.spinner} /></td></tr>
            ) : plans.length === 0 ? (
              <tr><td colSpan={6} className={styles.centerCell}>Nenhum plano cadastrado</td></tr>
            ) : plans.map(p => (
              <tr key={p.id}>
                <td>#{p.id}</td>
                <td className={styles.name}>{p.name}</td>
                <td>{p.description ?? '—'}</td>
                <td><strong>{fmt(p.price)}</strong></td>
                <td>
                  <span className={`${styles.badge} ${p.is_active ? styles.green : styles.gray}`}>
                    {p.is_active ? 'Ativo' : 'Inativo'}
                  </span>
                </td>
                <td className={styles.actions}>
                  <button id={`edit-plan-${p.id}`} className={styles.iconBtn} onClick={() => setModal(p)}><Pencil size={15} /></button>
                  <button id={`delete-plan-${p.id}`} className={`${styles.iconBtn} ${styles.danger}`} onClick={() => handleDelete(p.id)}><Trash2 size={15} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modal && (
        <PlanModal
          plan={modal === 'new' ? null : modal}
          onClose={() => setModal(null)}
          onSave={() => { setModal(null); load() }}
        />
      )}
    </div>
  )
}
