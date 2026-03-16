import { useEffect, useState } from 'react'
import { billingApi, memberApi } from '../api'
import { Plus, CheckCircle, XCircle, Clock, Search, X } from 'lucide-react'
import styles from './Members.module.css'

const STATUS_LABELS = { PAID: 'Pago', PENDING: 'Pendente', OVERDUE: 'Atrasado', CANCELED: 'Cancelado' }
const STATUS_COLOR = { PAID: 'green', PENDING: 'yellow', OVERDUE: 'orange', CANCELED: 'gray' }

function InvoiceModal({ members, onClose, onSave }) {
  const [form, setForm] = useState({ member_id: '', amount: '', due_date: '', description: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await billingApi.post('/invoices', {
        member_id: Number(form.member_id),
        amount: Number(form.amount),
        due_date: form.due_date,
        description: form.description || null,
      })
      onSave()
    } catch (err) {
      setError(err.response?.data?.detail || 'Erro ao gerar cobrança')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <h2>Nova Cobrança</h2>
          <button className={styles.closeBtn} onClick={onClose}><X size={20} /></button>
        </div>
        {error && <div className={styles.errorBanner}>{error}</div>}
        <form onSubmit={handleSubmit} className={styles.modalForm}>
          <div className={styles.formGrid}>
            <div className={`${styles.field} ${styles.fullWidth}`}>
              <label>Sócio *</label>
              <select id="invoice-member" value={form.member_id} onChange={e => setForm({ ...form, member_id: e.target.value })} required>
                <option value="">Selecione o sócio</option>
                {members.map(m => <option key={m.id} value={m.id}>{m.name} — {m.cpf}</option>)}
              </select>
            </div>
            <div className={styles.field}>
              <label>Valor (R$) *</label>
              <input id="invoice-amount" type="number" step="0.01" min="0" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} required placeholder="100.00" />
            </div>
            <div className={styles.field}>
              <label>Vencimento *</label>
              <input id="invoice-due" type="date" value={form.due_date} onChange={e => setForm({ ...form, due_date: e.target.value })} required />
            </div>
            <div className={`${styles.field} ${styles.fullWidth}`}>
              <label>Descrição</label>
              <input id="invoice-desc" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Ex: Mensalidade Março/2025" />
            </div>
          </div>
          <div className={styles.modalFooter}>
            <button type="button" className={styles.cancelBtn} onClick={onClose}>Cancelar</button>
            <button id="save-invoice-btn" type="submit" className={styles.saveBtn} disabled={loading}>
              {loading ? 'Gerando...' : 'Gerar Cobrança'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function BillingPage() {
  const [invoices, setInvoices] = useState([])
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('')
  const [modal, setModal] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const params = statusFilter ? `?status=${statusFilter}` : ''
      const [iRes, mRes] = await Promise.all([
        billingApi.get(`/invoices${params}`),
        memberApi.get('/members'),
      ])
      setInvoices(iRes.data)
      setMembers(mRes.data)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [statusFilter]) // eslint-disable-line react-hooks/exhaustive-deps

  const handlePay = async (id) => {
    if (!confirm('Confirmar pagamento desta cobrança?')) return
    await billingApi.post(`/invoices/${id}/pay`)
    load()
  }

  const handleCancel = async (id) => {
    if (!confirm('Cancelar esta cobrança?')) return
    await billingApi.post(`/invoices/${id}/cancel`)
    load()
  }

  const memberName = (id) => members.find(m => m.id === id)?.name ?? `Sócio #${id}`

  const fmt = (v) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v)
  const fmtDate = (d) => new Date(d + 'T00:00:00').toLocaleDateString('pt-BR')

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1>Financeiro</h1>
          <p>{invoices.length} cobrança(s)</p>
        </div>
        <button id="new-invoice-btn" className={styles.primaryBtn} onClick={() => setModal(true)}>
          <Plus size={18} /> Nova Cobrança
        </button>
      </div>

      <div className={styles.toolbar}>
        <select
          id="billing-status-filter"
          className={styles.filterSelect}
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
        >
          <option value="">Todos os status</option>
          <option value="PENDING">Pendentes</option>
          <option value="PAID">Pagos</option>
          <option value="OVERDUE">Atrasados</option>
          <option value="CANCELED">Cancelados</option>
        </select>
      </div>

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>#</th>
              <th>Sócio</th>
              <th>Descrição</th>
              <th>Valor</th>
              <th>Vencimento</th>
              <th>Status</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} className={styles.centerCell}><div className={styles.spinner} /></td></tr>
            ) : invoices.length === 0 ? (
              <tr><td colSpan={7} className={styles.centerCell}>Nenhuma cobrança encontrada</td></tr>
            ) : invoices.map(inv => (
              <tr key={inv.id}>
                <td className={styles.name}>#{inv.id}</td>
                <td>{memberName(inv.member_id)}</td>
                <td>{inv.description ?? '—'}</td>
                <td><strong>{fmt(inv.amount)}</strong></td>
                <td>{fmtDate(inv.due_date)}</td>
                <td>
                  <span className={`${styles.badge} ${styles[STATUS_COLOR[inv.status]]}`}>
                    {STATUS_LABELS[inv.status] ?? inv.status}
                  </span>
                </td>
                <td className={styles.actions}>
                  {(inv.status === 'PENDING' || inv.status === 'OVERDUE') && (
                    <button
                      id={`pay-invoice-${inv.id}`}
                      className={styles.iconBtn}
                      title="Registrar pagamento"
                      onClick={() => handlePay(inv.id)}
                    >
                      <CheckCircle size={15} />
                    </button>
                  )}
                  {inv.status !== 'PAID' && inv.status !== 'CANCELED' && (
                    <button
                      id={`cancel-invoice-${inv.id}`}
                      className={`${styles.iconBtn} ${styles.danger}`}
                      title="Cancelar cobrança"
                      onClick={() => handleCancel(inv.id)}
                    >
                      <XCircle size={15} />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modal && (
        <InvoiceModal
          members={members}
          onClose={() => setModal(false)}
          onSave={() => { setModal(false); load() }}
        />
      )}
    </div>
  )
}
