import { useEffect, useState } from 'react'
import { memberApi, billingApi } from '../api'
import { Users, CreditCard, AlertTriangle, TrendingUp, ArrowUpRight, ArrowDownRight } from 'lucide-react'
import styles from './Dashboard.module.css'

function StatCard({ icon, label, value, sub, color, trend }) {
  const Icon = icon
  return (
    <div className={`${styles.statCard} ${styles[color]}`}>
      <div className={styles.statTop}>
        <div className={styles.statIcon}>
          <Icon size={22} />
        </div>
        {trend !== undefined && (
          <span className={`${styles.trend} ${trend >= 0 ? styles.up : styles.down}`}>
            {trend >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
            {Math.abs(trend)}%
          </span>
        )}
      </div>
      <div className={styles.statValue}>{value}</div>
      <div className={styles.statLabel}>{label}</div>
      {sub && <div className={styles.statSub}>{sub}</div>}
    </div>
  )
}

export default function DashboardPage() {
  const [memberSummary, setMemberSummary] = useState(null)
  const [billingSummary, setBillingSummary] = useState(null)
  const [recentInvoices, setRecentInvoices] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      try {
        const [ms, bs, inv] = await Promise.all([
          memberApi.get('/members/summary'),
          billingApi.get('/invoices/summary'),
          billingApi.get('/invoices?limit=6'),
        ])
        setMemberSummary(ms.data)
        setBillingSummary(bs.data)
        setRecentInvoices(inv.data)
      } catch (e) {
        console.error(e)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const fmt = (v) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v)

  const fmtDate = (d) =>
    new Date(d + 'T00:00:00').toLocaleDateString('pt-BR')

  if (loading) {
    return (
      <div className={styles.loading}>
        <div className={styles.spinner} />
      </div>
    )
  }

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <h1>Dashboard</h1>
        <p>Visão geral do clube</p>
      </div>

      <div className={styles.statsGrid}>
        <StatCard
          icon={Users}
          label="Total de Sócios"
          value={memberSummary?.total ?? '—'}
          sub={`${memberSummary?.active ?? 0} ativos`}
          color="blue"
        />
        <StatCard
          icon={AlertTriangle}
          label="Inadimplentes"
          value={memberSummary?.overdue ?? '—'}
          sub="sócios em atraso"
          color="orange"
        />
        <StatCard
          icon={TrendingUp}
          label="Receita Recebida"
          value={billingSummary ? fmt(billingSummary.total_received) : '—'}
          sub="total pago"
          color="green"
        />
        <StatCard
          icon={CreditCard}
          label="A Receber"
          value={billingSummary ? fmt(billingSummary.total_pending_amount) : '—'}
          sub={`${billingSummary?.pending_count ?? 0} cobranças pendentes`}
          color="purple"
        />
      </div>

      <div className={styles.bottom}>
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <h2>Status dos Sócios</h2>
          </div>
          {memberSummary && (
            <div className={styles.statusBars}>
              {[
                { label: 'Ativos', value: memberSummary.active, total: memberSummary.total, color: '#22c55e' },
                { label: 'Inativos', value: memberSummary.inactive, total: memberSummary.total, color: '#94a3b8' },
                { label: 'Inadimplentes', value: memberSummary.overdue, total: memberSummary.total, color: '#f59e0b' },
              ].map(({ label, value, total, color }) => (
                <div key={label} className={styles.barRow}>
                  <div className={styles.barLabel}>
                    <span>{label}</span>
                    <span className={styles.barCount}>{value}</span>
                  </div>
                  <div className={styles.barTrack}>
                    <div
                      className={styles.barFill}
                      style={{
                        width: total > 0 ? `${(value / total) * 100}%` : '0%',
                        background: color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <h2>Cobranças Recentes</h2>
          </div>
          <div className={styles.invoiceList}>
            {recentInvoices.length === 0 && (
              <p className={styles.empty}>Nenhuma cobrança encontrada</p>
            )}
            {recentInvoices.map((inv) => (
              <div key={inv.id} className={styles.invoiceRow}>
                <div>
                  <div className={styles.invoiceId}>Cobrança #{inv.id}</div>
                  <div className={styles.invoiceDate}>Vence: {fmtDate(inv.due_date)}</div>
                </div>
                <div className={styles.invoiceRight}>
                  <span className={styles.invoiceAmount}>{fmt(inv.amount)}</span>
                  <span className={`${styles.badge} ${styles[`badge_${inv.status.toLowerCase()}`]}`}>
                    {inv.status === 'PAID' ? 'Pago' : inv.status === 'PENDING' ? 'Pendente' : inv.status === 'OVERDUE' ? 'Atrasado' : 'Cancelado'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
