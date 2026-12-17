import { useEffect, useState } from 'react'
import './App.css'

const API_BASE = import.meta.env.VITE_API_URL ?? ''
const COPYRIGHT_YEAR = new Date().getFullYear()

function currentMonth() {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

async function request(path, options = {}) {
  const token = sessionStorage.getItem('maintenance-token')
  const headers = { ...options.headers }

  if (token) headers.Authorization = `Bearer ${token}`
  if (options.body && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json'
  }

  const response = await fetch(`${API_BASE}/api${path}`, { ...options, headers })
  if (response.status === 401 && token) {
    window.dispatchEvent(new Event('maintenance-unauthorized'))
  }

  return response
}

async function readError(response, fallback) {
  const payload = await response.json().catch(() => ({}))
  return payload.error || fallback
}

function Icon({ name, size = 20 }) {
  const paths = {
    building: <><path d="M3 21h18" /><path d="M5 21V5l7-3 7 3v16" /><path d="M9 9h.01M15 9h.01M9 13h.01M15 13h.01M9 17h6" /></>,
    file: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6M8 13h8M8 17h8" /></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    minus: <path d="M5 12h14" />,
    logout: <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5M21 12H9" /></>,
    arrow: <><path d="M7 17 17 7M7 7h10v10" /></>,
    lock: <><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></>,
    check: <path d="m5 12 4 4L19 6" />,
  }

  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  )
}

function Brand({ compact = false }) {
  return (
    <div className={`brand${compact ? ' brand--compact' : ''}`}>
      <span className="brand__mark"><Icon name="building" size={21} /></span>
      <span className="brand__name">
        <strong>Maintenance</strong>
        <span>SLIP MAKER</span>
      </span>
    </div>
  )
}

function LoginPage({ onLogin }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      const response = await request('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      })
      if (!response.ok) throw new Error(await readError(response, 'Could not sign in.'))
      const data = await response.json()
      sessionStorage.setItem('maintenance-token', data.token)
      onLogin(data.user)
    } catch (loginError) {
      setError(loginError.message || 'Could not sign in. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="login-page">
      <section className="login-visual">
        <div className="visual-orbit visual-orbit--one" />
        <div className="visual-orbit visual-orbit--two" />
        <Brand />
        <div className="visual-copy">
          <span className="eyebrow eyebrow--light">RESIDENT SERVICES</span>
          <h1>Good work deserves a proper record.</h1>
          <p>Create clear, professional maintenance receipts for every home and every repair.</p>
        </div>
        <div className="receipt-preview" aria-hidden="true">
          <div className="preview-top">
            <span className="preview-icon"><Icon name="building" size={17} /></span>
            <span>FALAK ARCADE<br /><small>RESIDENT ASSOCIATION</small></span>
            <span className="preview-number">S—024</span>
          </div>
          <div className="preview-rule" />
          <div className="preview-line"><span>RECEIVED FROM</span><strong>Resident name</strong></div>
          <div className="preview-line"><span>FLAT NUMBER</span><strong>Flat 5A</strong></div>
          <div className="preview-line"><span>MAINTENANCE</span><strong>Air conditioning repair</strong></div>
          <div className="preview-line"><span>MONTH</span><strong>December 2026</strong></div>
          <div className="preview-bottom"><span>Prepared with care</span><span className="preview-stamp"><Icon name="check" size={15} /> RECORDED</span></div>
        </div>
        <span className="visual-footer">A simpler way to keep things in order.</span>
      </section>

      <section className="login-panel">
        <div className="login-panel__top"><Brand compact /><span className="secure-label"><Icon name="lock" size={14} /> SECURE SIGN IN</span></div>
        <div className="login-form-wrap">
          <span className="eyebrow">WELCOME BACK</span>
          <h2>Sign in to your account</h2>
          <p className="form-intro">Enter your account details to continue.</p>
          <form className="form-stack" onSubmit={submit}>
            <label className="field">
              <span>Email address</span>
              <input autoComplete="username" type="email" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required />
            </label>
            <label className="field">
              <span>Password</span>
              <input autoComplete="current-password" type="password" placeholder="Enter your password" value={password} onChange={(event) => setPassword(event.target.value)} required />
            </label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="button button--primary button--wide" disabled={busy} type="submit">
              {busy ? 'Signing in…' : 'Sign in'} {!busy && <span aria-hidden="true">→</span>}
            </button>
          </form>
          <div className="login-note"><span className="login-note__icon"><Icon name="lock" size={15} /></span><span>Your account is managed by your association administrator.</span></div>
        </div>
        <p className="copyright">© {COPYRIGHT_YEAR} Maintenance Slip Maker</p>
      </section>
    </main>
  )
}

function SlipForm() {
  const [name, setName] = useState('')
  const [flatNumber, setFlatNumber] = useState('')
  const [month, setMonth] = useState(currentMonth)
  const [amount, setAmount] = useState('')
  const [items, setItems] = useState([''])
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  function updateItem(index, value) {
    setItems((current) => current.map((item, itemIndex) => itemIndex === index ? value : item))
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    setNotice('')
    setBusy(true)
    try {
      const response = await request('/slips', {
        method: 'POST',
        body: JSON.stringify({ name, flatNumber, month, amount: amount || null, items: items.map((item) => item.trim()).filter(Boolean) }),
      })
      if (!response.ok) throw new Error(await readError(response, 'The slip could not be created.'))
      const file = await response.blob()
      const contentDisposition = response.headers.get('Content-Disposition') || ''
      const fileName = contentDisposition.match(/filename="?([^";]+)"?/i)?.[1] || 'maintenance-slip.docx'
      const downloadUrl = URL.createObjectURL(file)
      const link = document.createElement('a')
      link.href = downloadUrl
      link.download = fileName
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000)
      setNotice(`${fileName} is ready and has been downloaded.`)
      setName('')
      setFlatNumber('')
      setAmount('')
      setItems([''])
    } catch (submitError) {
      setError(submitError.message || 'The slip could not be created. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="workspace">
      <div className="page-heading">
        <div>
          <span className="eyebrow">MAINTENANCE RECORDS</span>
          <h1>Create a new slip</h1>
          <p>Fill in the details below. Your formatted Word receipt will download when it’s ready.</p>
        </div>
        <span className="heading-tag"><span className="status-dot" /> NEW RECEIPT</span>
      </div>

      <form className="slip-layout" onSubmit={submit}>
        <div className="slip-card">
          <div className="card-heading">
            <span className="card-icon"><Icon name="file" /></span>
            <div><h2>Resident details</h2><p>Who is this maintenance slip for?</p></div>
            <span className="step-count">01</span>
          </div>
          <div className="field-grid">
            <label className="field field--full">
              <span>Resident’s name <i>*</i></span>
              <input autoComplete="name" placeholder="e.g. Samira Khan" value={name} onChange={(event) => setName(event.target.value)} required />
            </label>
            <label className="field">
              <span>Flat number <i>*</i></span>
              <input placeholder="e.g. 5A" value={flatNumber} onChange={(event) => setFlatNumber(event.target.value)} required />
            </label>
            <label className="field">
              <span>Maintenance month <i>*</i></span>
              <input type="month" value={month} onChange={(event) => setMonth(event.target.value)} required />
            </label>
            <label className="field field--full">
              <span>Amount received <small>Optional</small></span>
              <div className="input-prefix"><span>Rs.</span><input type="number" min="0" step="0.01" placeholder="0.00" value={amount} onChange={(event) => setAmount(event.target.value)} /></div>
            </label>
          </div>

          <div className="section-divider" />
          <div className="card-heading card-heading--items">
            <span className="card-icon card-icon--green"><Icon name="check" /></span>
            <div><h2>Maintenance completed</h2><p>Add each repair or service covered.</p></div>
            <span className="step-count">02</span>
          </div>
          <div className="items-list">
            {items.map((item, index) => (
              <div className="item-row" key={`maintenance-${index}`}>
                <span className="item-index">{String(index + 1).padStart(2, '0')}</span>
                <input aria-label={`Maintenance item ${index + 1}`} placeholder={index === 0 ? 'e.g. Air conditioning service' : 'Add a repair or service'} value={item} onChange={(event) => updateItem(index, event.target.value)} />
                {items.length > 1 && <button className="icon-button icon-button--remove" type="button" aria-label={`Remove maintenance item ${index + 1}`} onClick={() => setItems((current) => current.filter((_, itemIndex) => itemIndex !== index))}><Icon name="minus" size={17} /></button>}
              </div>
            ))}
          </div>
          <button className="add-item" type="button" onClick={() => setItems((current) => [...current, ''])}><Icon name="plus" size={17} /> Add another item</button>
          <div className="form-actions">
            <span className="required-note"><i>*</i> Required fields</span>
            <button className="button button--primary" disabled={busy} type="submit"><Icon name="file" size={17} /> {busy ? 'Creating slip…' : 'Create & download slip'} {!busy && <span aria-hidden="true">→</span>}</button>
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
          {notice && <p className="form-success" role="status"><Icon name="check" size={16} /> {notice}</p>}
        </div>

        <aside className="slip-aside">
          <div className="aside-preview">
            <span className="aside-eyebrow">YOUR RECEIPT</span>
            <div className="receipt-mini">
              <div className="mini-brand"><span className="mini-brand__icon"><Icon name="building" size={17} /></span><span><strong>Falak Arcade</strong><small>Resident Association</small></span></div>
              <span className="mini-rule" />
              <div className="mini-placeholder"><span>RECEIVED FROM</span><b>{name || 'Resident name'}</b></div>
              <div className="mini-placeholder"><span>FLAT NUMBER</span><b>{flatNumber || '—'}</b></div>
              <div className="mini-placeholder"><span>MAINTENANCE FOR</span><b>{month ? new Date(`${month}-15T12:00:00`).toLocaleDateString('en', { month: 'long', year: 'numeric' }) : '—'}</b></div>
              <div className="mini-services"><span>COMPLETED</span>{items.filter(Boolean).length ? items.filter(Boolean).map((item, index) => <b key={`${item}-${index}`}>{item}</b>) : <i>Your items appear here</i>}</div>
              <div className="mini-total"><span>AMOUNT RECEIVED</span><b>{amount ? `Rs. ${Number(amount).toLocaleString('en-PK', { minimumFractionDigits: 2 })}` : '—'}</b></div>
              <span className="mini-signature">Administrator</span>
            </div>
            <p className="aside-caption"><Icon name="file" size={15} /> Formatted Word document <span>.DOCX</span></p>
          </div>
          <div className="tip-card"><span className="tip-icon"><Icon name="check" size={17} /></span><p><strong>One click, ready to share</strong>Your slip is numbered automatically and downloads as a Word document.</p></div>
        </aside>
      </form>
    </div>
  )
}

function AdminPage() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [creating, setCreating] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [resetId, setResetId] = useState(null)
  const [resetPassword, setResetPassword] = useState('')

  async function loadUsers() {
    try {
      const response = await request('/admin/users')
      if (!response.ok) throw new Error(await readError(response, 'Could not load accounts.'))
      setUsers(await response.json())
    } catch (loadError) {
      setError(loadError.message || 'Could not load accounts.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false
    request('/admin/users')
      .then(async (response) => {
        if (!response.ok) throw new Error(await readError(response, 'Could not load accounts.'))
        return response.json()
      })
      .then((data) => { if (!cancelled) setUsers(data) })
      .catch((loadError) => { if (!cancelled) setError(loadError.message || 'Could not load accounts.') })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [])

  async function createUser(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const response = await request('/admin/users', { method: 'POST', body: JSON.stringify({ email, password }) })
      if (!response.ok) throw new Error(await readError(response, 'Could not create the account.'))
      setEmail('')
      setPassword('')
      setCreating(false)
      setNotice('Account created successfully.')
      await loadUsers()
    } catch (createError) {
      setError(createError.message || 'Could not create the account.')
    } finally {
      setBusy(false)
    }
  }

  async function updateUser(user, updates, successMessage) {
    setError('')
    setNotice('')
    try {
      const response = await request(`/admin/users/${user.id}`, { method: 'PATCH', body: JSON.stringify(updates) })
      if (!response.ok) throw new Error(await readError(response, 'Could not update the account.'))
      setResetId(null)
      setResetPassword('')
      setNotice(successMessage)
      await loadUsers()
    } catch (updateError) {
      setError(updateError.message || 'Could not update the account.')
    }
  }

  return (
    <div className="workspace">
      <div className="page-heading">
        <div><span className="eyebrow">ADMINISTRATION</span><h1>Manage accounts</h1><p>Create staff logins and manage access to maintenance records.</p></div>
        <button className="button button--primary" onClick={() => { setCreating((current) => !current); setError(''); setNotice('') }} type="button"><Icon name={creating ? 'minus' : 'plus'} size={17} /> {creating ? 'Close form' : 'Add account'}</button>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      {notice && <p className="form-success" role="status"><Icon name="check" size={16} /> {notice}</p>}
      {creating && (
        <form className="create-user-card" onSubmit={createUser}>
          <div><span className="eyebrow">NEW STAFF ACCOUNT</span><h2>Set up a login</h2></div>
          <label className="field"><span>Email address <i>*</i></span><input type="email" autoComplete="off" placeholder="staff@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
          <label className="field"><span>Temporary password <i>*</i></span><input type="password" autoComplete="new-password" minLength="8" placeholder="At least 8 characters" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
          <button className="button button--primary" disabled={busy} type="submit">{busy ? 'Creating…' : 'Create account'} <span aria-hidden="true">→</span></button>
        </form>
      )}
      <section className="accounts-card">
        <div className="accounts-heading"><div><span className="card-icon"><Icon name="users" /></span><div><h2>Team accounts</h2><p>{users.length} account{users.length === 1 ? '' : 's'} in your workspace</p></div></div><span className="account-count">{users.length} TOTAL</span></div>
        {loading ? <div className="empty-state">Loading accounts…</div> : users.length === 0 ? <div className="empty-state">No accounts to show yet.</div> : (
          <div className="table-scroll"><table className="accounts-table"><thead><tr><th>ACCOUNT</th><th>ROLE</th><th>STATUS</th><th>CREATED</th><th className="actions-heading">ACTIONS</th></tr></thead><tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <td><div className="account-person"><span className="avatar">{user.email.slice(0, 1).toUpperCase()}</span><div><strong>{user.email}</strong><small>{user.role === 'admin' ? 'Administrator' : 'Staff member'}</small></div></div></td>
                <td><span className={`role-pill${user.role === 'admin' ? ' role-pill--admin' : ''}`}>{user.role === 'admin' ? 'Admin' : 'Staff'}</span></td>
                <td><span className={`account-status${user.active ? '' : ' account-status--inactive'}`}><span />{user.active ? 'Active' : 'Inactive'}</span></td>
                <td className="date-cell">{user.created_label}</td>
                <td className="actions-cell">
                  {user.role !== 'admin' && <button className="text-button" type="button" onClick={() => updateUser(user, { active: !user.active }, `Account ${user.active ? 'deactivated' : 'activated'}.`)}>{user.active ? 'Deactivate' : 'Activate'}</button>}
                  {user.role !== 'admin' && <button className="text-button" type="button" onClick={() => { setResetId(resetId === user.id ? null : user.id); setResetPassword('') }}>{resetId === user.id ? 'Cancel' : 'Reset password'}</button>}
                  {resetId === user.id && <form className="reset-form" onSubmit={(event) => { event.preventDefault(); updateUser(user, { password: resetPassword }, 'Password updated.') }}><input aria-label="New password" type="password" minLength="8" autoComplete="new-password" placeholder="New password" value={resetPassword} onChange={(event) => setResetPassword(event.target.value)} required /><button className="button button--small button--primary" type="submit">Save</button></form>}
                  {user.role === 'admin' && <span className="protected-label"><Icon name="lock" size={13} /> Protected</span>}
                </td>
              </tr>
            ))}
          </tbody></table></div>
        )}
      </section>
      <div className="admin-note"><span className="tip-icon"><Icon name="lock" size={16} /></span><p><strong>Administrator accounts are protected.</strong> Admin access is created from the backend terminal. Staff accounts can be activated, deactivated, and have their passwords reset here.</p></div>
    </div>
  )
}

function AppShell({ user, onLogout }) {
  const [page, setPage] = useState('slips')

  return (
    <div className="app-shell">
      <header className="topbar">
        <Brand compact />
        <div className="topbar__right">
          {user.role === 'admin' && <nav className="top-nav" aria-label="Main navigation">
            <button className={page === 'slips' ? 'nav-item nav-item--active' : 'nav-item'} onClick={() => setPage('slips')} type="button"><Icon name="file" size={17} /> Slips</button>
            <button className={page === 'admin' ? 'nav-item nav-item--active' : 'nav-item'} onClick={() => setPage('admin')} type="button"><Icon name="users" size={17} /> Accounts</button>
          </nav>}
          <span className="topbar-divider" />
          <div className="signed-in"><span className="signed-in__avatar">{user.email.slice(0, 1).toUpperCase()}</span><span><strong>{user.email.split('@')[0]}</strong><small>{user.role === 'admin' ? 'Administrator' : 'Staff account'}</small></span></div>
          <button className="logout-button" onClick={onLogout} type="button"><Icon name="logout" size={17} /><span>Sign out</span></button>
        </div>
      </header>
      <main className="app-main">
        {page === 'admin' && user.role === 'admin' ? <AdminPage /> : <SlipForm />}
      </main>
      <footer className="app-footer"><span>© {COPYRIGHT_YEAR} Maintenance Slip Maker</span><span>Made for simpler resident services <span className="footer-spark">✳</span></span></footer>
    </div>
  )
}

function App() {
  const [user, setUser] = useState(null)
  const [checking, setChecking] = useState(() => Boolean(sessionStorage.getItem('maintenance-token')))

  useEffect(() => {
    let active = true
    async function restoreSession() {
      const token = sessionStorage.getItem('maintenance-token')
      if (!token) return
      try {
        const response = await request('/auth/me')
        if (!response.ok) throw new Error(await readError(response, 'Session expired.'))
        const data = await response.json()
        if (active) setUser(data.user)
      } catch {
        sessionStorage.removeItem('maintenance-token')
      } finally {
        if (active) setChecking(false)
      }
    }
    restoreSession()
    return () => { active = false }
  }, [])

  useEffect(() => {
    function expireSession() {
      sessionStorage.removeItem('maintenance-token')
      setUser(null)
    }
    window.addEventListener('maintenance-unauthorized', expireSession)
    return () => window.removeEventListener('maintenance-unauthorized', expireSession)
  }, [])

  function logout() {
    sessionStorage.removeItem('maintenance-token')
    setUser(null)
  }

  if (checking) return <main className="loading-screen"><Brand /><span>Checking your account…</span></main>
  if (!user) return <LoginPage onLogin={setUser} />
  return <AppShell user={user} onLogout={logout} />
}

export default App
