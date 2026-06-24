import { useState, useEffect, useCallback } from 'react'
import { supabase } from './supabaseClient'
import './App.css'

const STATUSES = ['Outreach', 'In Conversation', 'Live']

const STATUS_STYLES = {
  Outreach: { bg: '#EFF6FF', color: '#1D4ED8', border: '#BFDBFE' },
  'In Conversation': { bg: '#FFF7ED', color: '#C2410C', border: '#FED7AA' },
  Live: { bg: '#F0FDF4', color: '#15803D', border: '#BBF7D0' },
}

const emptyForm = { name: '', company: '', notes: '', status: 'Outreach' }

export default function App() {
  const [partners, setPartners] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [filterStatus, setFilterStatus] = useState('All')
  const [showModal, setShowModal] = useState(false)
  const [editingPartner, setEditingPartner] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)

  const fetchPartners = useCallback(async () => {
    setLoading(true)
    setError(null)
    const { data, error } = await supabase
      .from('partners')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) setError(error.message)
    else setPartners(data)
    setLoading(false)
  }, [])

  useEffect(() => { fetchPartners() }, [fetchPartners])

  const openAdd = () => {
    setEditingPartner(null)
    setForm(emptyForm)
    setShowModal(true)
  }

  const openEdit = (partner) => {
    setEditingPartner(partner)
    setForm({ name: partner.name, company: partner.company, notes: partner.notes, status: partner.status })
    setShowModal(true)
  }

  const closeModal = () => {
    setShowModal(false)
    setEditingPartner(null)
    setForm(emptyForm)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) return
    setSaving(true)
    setError(null)

    if (editingPartner) {
      const { error } = await supabase
        .from('partners')
        .update({ name: form.name, company: form.company, notes: form.notes, status: form.status })
        .eq('id', editingPartner.id)
      if (error) setError(error.message)
      else {
        setPartners(prev => prev.map(p => p.id === editingPartner.id ? { ...p, ...form } : p))
        closeModal()
      }
    } else {
      const { data, error } = await supabase
        .from('partners')
        .insert([{ name: form.name, company: form.company, notes: form.notes, status: form.status }])
        .select()
      if (error) setError(error.message)
      else {
        setPartners(prev => [data[0], ...prev])
        closeModal()
      }
    }
    setSaving(false)
  }

  const handleDelete = async (id) => {
    setDeletingId(id)
    const { error } = await supabase.from('partners').delete().eq('id', id)
    if (error) setError(error.message)
    else setPartners(prev => prev.filter(p => p.id !== id))
    setDeletingId(null)
  }

  const filtered = filterStatus === 'All' ? partners : partners.filter(p => p.status === filterStatus)

  const counts = STATUSES.reduce((acc, s) => {
    acc[s] = partners.filter(p => p.status === s).length
    return acc
  }, {})

  return (
    <div className="app">
      <header className="header">
        <div className="header-inner">
          <div>
            <h1 className="logo">Partner Tracker</h1>
            <p className="subtitle">{partners.length} partner{partners.length !== 1 ? 's' : ''} total</p>
          </div>
          <button className="btn-primary" onClick={openAdd}>+ Add Partner</button>
        </div>
      </header>

      <main className="main">
        {/* Stats */}
        <div className="stats-row">
          {STATUSES.map(s => {
            const style = STATUS_STYLES[s]
            return (
              <div key={s} className="stat-card" style={{ borderColor: style.border }}>
                <span className="stat-label" style={{ color: style.color }}>{s}</span>
                <span className="stat-count" style={{ color: style.color }}>{counts[s]}</span>
              </div>
            )
          })}
        </div>

        {/* Filter */}
        <div className="filter-row">
          {['All', ...STATUSES].map(s => (
            <button
              key={s}
              className={`filter-btn${filterStatus === s ? ' active' : ''}`}
              onClick={() => setFilterStatus(s)}
            >
              {s}
            </button>
          ))}
        </div>

        {/* Error */}
        {error && <div className="error-banner">{error}</div>}

        {/* Table */}
        {loading ? (
          <div className="empty-state">Loading partners...</div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            {filterStatus === 'All' ? 'No partners yet. Add your first one!' : `No partners with status "${filterStatus}".`}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Company</th>
                  <th>Status</th>
                  <th>Notes</th>
                  <th>Added</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(partner => {
                  const style = STATUS_STYLES[partner.status]
                  return (
                    <tr key={partner.id}>
                      <td className="td-name">{partner.name}</td>
                      <td className="td-company">{partner.company || <span className="muted">—</span>}</td>
                      <td>
                        <span className="status-badge" style={{ background: style.bg, color: style.color, border: `1px solid ${style.border}` }}>
                          {partner.status}
                        </span>
                      </td>
                      <td className="td-notes">{partner.notes || <span className="muted">—</span>}</td>
                      <td className="td-date">{new Date(partner.created_at).toLocaleDateString()}</td>
                      <td className="td-actions">
                        <button className="btn-icon" title="Edit" onClick={() => openEdit(partner)}>✎</button>
                        <button
                          className="btn-icon btn-icon-danger"
                          title="Delete"
                          onClick={() => handleDelete(partner.id)}
                          disabled={deletingId === partner.id}
                        >
                          {deletingId === partner.id ? '…' : '✕'}
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {/* Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingPartner ? 'Edit Partner' : 'Add Partner'}</h2>
              <button className="modal-close" onClick={closeModal}>✕</button>
            </div>
            <form onSubmit={handleSubmit} className="modal-form">
              <label>
                Name <span className="required">*</span>
                <input
                  type="text"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="Jane Smith"
                  required
                  autoFocus
                />
              </label>
              <label>
                Company
                <input
                  type="text"
                  value={form.company}
                  onChange={e => setForm(f => ({ ...f, company: e.target.value }))}
                  placeholder="Acme Corp"
                />
              </label>
              <label>
                Status
                <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                  {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </label>
              <label>
                Notes
                <textarea
                  value={form.notes}
                  onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                  placeholder="Any relevant context..."
                  rows={3}
                />
              </label>
              {error && <div className="error-banner">{error}</div>}
              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={closeModal}>Cancel</button>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? 'Saving…' : editingPartner ? 'Save Changes' : 'Add Partner'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
