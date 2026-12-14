import './styles/main.css'
import { getSupabaseClient } from './lib/supabase'

const app = document.querySelector('#app')
const supabase = getSupabaseClient()
const LOGIN_FUNCTION = 'username-login'

const icons = {
  home: '⌂', calendar: '▦', tasks: '✓', people: '♙',
  attendance: '◷', settings: '⚙', bell: '♧', logout: '↪',
}

function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char])
}

function showMessage(message, type = 'info') {
  const node = document.querySelector('#form-message')
  if (!node) return
  node.textContent = message
  node.dataset.type = type
  node.hidden = false
}

function renderLogin() {
  app.innerHTML = `
    <main class="login-layout">
      <section class="login-aside">
        <div class="brand-lockup"><span class="brand-mark">E</span><span>EduStaff</span></div>
        <div class="aside-copy">
          <p class="eyebrow">MANAJEMEN LEMBAGA</p>
          <h1>Kelola tim pendidikan dengan lebih terarah.</h1>
          <p>Satu ruang kerja untuk jadwal, tugas, kehadiran, dan koordinasi staf.</p>
        </div>
        <div class="aside-foot">EduStaff Management System <span>•</span> Mas Mail Digital</div>
      </section>
      <section class="login-panel">
        <div class="login-card">
          <div class="mobile-brand"><span class="brand-mark">E</span><strong>EduStaff</strong></div>
          <p class="eyebrow">SELAMAT DATANG KEMBALI</p>
          <h2>Masuk ke akun</h2>
          <p class="muted">Gunakan username dan kata sandi yang telah diberikan lembaga.</p>
          <form id="login-form">
            <label for="username">Username</label>
            <input id="username" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="Masukkan username" required minlength="3" maxlength="32">
            <div class="password-label"><label for="password">Kata sandi</label><button class="text-button" type="button" id="toggle-password">Tampilkan</button></div>
            <input id="password" name="password" type="password" autocomplete="current-password" placeholder="Masukkan kata sandi" required>
            <div id="form-message" class="form-message" role="alert" hidden></div>
            <button class="primary-button" id="login-submit" type="submit"><span>Masuk</span><span aria-hidden="true">→</span></button>
          </form>
          <p class="login-help">Butuh bantuan masuk? Hubungi administrator lembaga.</p>
          <p class="login-legal">Akses dilindungi sesuai peran dan kebijakan keamanan lembaga.</p>
        </div>
      </section>
    </main>`

  document.querySelector('#toggle-password').addEventListener('click', () => {
    const input = document.querySelector('#password')
    const visible = input.type === 'password'
    input.type = visible ? 'text' : 'password'
    document.querySelector('#toggle-password').textContent = visible ? 'Sembunyikan' : 'Tampilkan'
  })

  document.querySelector('#login-form').addEventListener('submit', async (event) => {
    event.preventDefault()
    const form = event.currentTarget
    const button = document.querySelector('#login-submit')
    const username = form.username.value.trim()
    const password = form.password.value
    button.disabled = true
    button.innerHTML = '<span>Memeriksa akun…</span><span>•••</span>'
    const { data, error } = await supabase.functions.invoke(LOGIN_FUNCTION, {
      body: { username, password },
    })
    if (error || !data?.access_token || !data?.refresh_token) {
      showMessage('Username atau kata sandi tidak sesuai, atau akun belum aktif.', 'error')
      button.disabled = false
      button.innerHTML = '<span>Masuk</span><span aria-hidden="true">→</span>'
      return
    }
    const { error: sessionError } = await supabase.auth.setSession({
      access_token: data.access_token,
      refresh_token: data.refresh_token,
    })
    if (sessionError) {
      showMessage('Sesi belum dapat dibuat. Silakan coba kembali.', 'error')
      button.disabled = false
      button.innerHTML = '<span>Masuk</span><span aria-hidden="true">→</span>'
      return
    }
    await loadApplication()
  })
}

const roleMenus = {
  admin: [
    ['home', 'Ringkasan'], ['people', 'Data staf'], ['settings', 'Unit & kelas'], ['calendar', 'Jadwal'],
    ['tasks', 'Tugas & penugasan'], ['attendance', 'Kehadiran'],
  ],
  supervisor: [
    ['home', 'Ringkasan'], ['people', 'Data staf'], ['settings', 'Unit & kelas'],
    ['calendar', 'Jadwal'], ['tasks', 'Tugas & penugasan'],
    ['attendance', 'Kehadiran'], ['settings', 'Pengawasan'],
  ],
  staff: [
    ['home', 'Beranda'], ['calendar', 'Jadwal saya'], ['tasks', 'Tugas saya'],
    ['attendance', 'Presensi saya'],
  ],
}

function renderDashboard(profile, institution) {
  const role = profile.role
  const menu = roleMenus[role] || roleMenus.staff
  const roleLabel = ({ admin: 'Administrator', supervisor: 'Pengawas', staff: 'Staf' })[role] || 'Pengguna'
  app.innerHTML = `
    <div class="app-layout">
      <aside class="sidebar">
        <div class="brand-lockup"><span class="brand-mark">E</span><span>EduStaff</span></div>
        <div class="workspace-label">RUANG KERJA</div>
        <nav aria-label="Navigasi utama">${menu.map(([icon, label], i) => `
          <button class="nav-item ${i === 0 ? 'active' : ''}" data-page="${escapeHtml(label)}">
            <span class="nav-icon">${icons[icon]}</span><span>${escapeHtml(label)}</span>
          </button>`).join('')}</nav>
        <div class="sidebar-bottom"><div class="avatar">${escapeHtml(profile.full_name?.[0] || 'U').toUpperCase()}</div><div><strong>${escapeHtml(profile.full_name)}</strong><small>${roleLabel}</small></div><button id="logout" class="logout-button" aria-label="Keluar">${icons.logout}</button></div>
      </aside>
      <main class="dashboard-main">
        <header class="topbar"><div><span class="muted small">RUANG KERJA /</span> <strong>Ringkasan</strong></div><span class="institution-name">${escapeHtml(institution?.name || 'Lembaga')}</span></header>
        <section class="welcome"><div><p class="eyebrow">DASHBOARD ${roleLabel.toUpperCase()}</p><h1>Selamat datang, ${escapeHtml(profile.full_name?.split(' ')[0] || 'Pengguna')}.</h1><p class="muted">Berikut gambaran aktivitas lembaga hari ini.</p></div><div class="date-chip">${new Intl.DateTimeFormat('id-ID', { dateStyle: 'full', timeZone: 'Asia/Jakarta' }).format(new Date())}</div></section>
        <section class="stat-grid" aria-label="Ringkasan aktivitas">
          <article class="stat-card"><span class="stat-icon blue">♙</span><p id="stat-one-label">Staf aktif</p><strong id="stat-one-value">—</strong><small id="stat-one-note">Memuat data…</small></article>
          <article class="stat-card"><span class="stat-icon teal">▦</span><p id="stat-two-label">Jadwal hari ini</p><strong id="stat-two-value">—</strong><small id="stat-two-note">Memuat data…</small></article>
          <article class="stat-card"><span class="stat-icon amber">✓</span><p id="stat-three-label">Tugas berjalan</p><strong id="stat-three-value">—</strong><small id="stat-three-note">Memuat data…</small></article>
          <article class="stat-card"><span class="stat-icon violet">◷</span><p id="stat-four-label">Kehadiran hari ini</p><strong id="stat-four-value">—</strong><small id="stat-four-note">Memuat data…</small></article>
        </section>
        <section class="content-grid">
          <article class="panel"><div class="panel-heading"><div><p class="eyebrow">AKTIVITAS</p><h2>Aktivitas terbaru</h2></div><span class="subtle-tag">Live data</span></div><div class="empty-state"><span class="empty-symbol">⌁</span><strong>Belum ada aktivitas</strong><p>Aktivitas lembaga akan muncul di sini setelah data tersedia.</p></div></article>
          <article class="panel"><div class="panel-heading"><div><p class="eyebrow">AGENDA</p><h2>Agenda mendatang</h2></div></div><div class="empty-state compact"><span class="empty-symbol">▦</span><strong>Belum ada agenda</strong><p>Agenda terdekat akan ditampilkan di sini.</p></div></article>
        </section>
        <p class="dashboard-foot">EduStaff Management System <span>•</span> Zona waktu Asia/Jakarta</p>
      </main>
    </div>`
  loadDashboardStats(profile)
  document.querySelector('#logout').addEventListener('click', async () => {
    await supabase.auth.signOut()
    renderLogin()
  })
  document.querySelectorAll('.nav-item').forEach((button) => button.addEventListener('click', () => {
    document.querySelectorAll('.nav-item').forEach((item) => item.classList.remove('active'))
    button.classList.add('active')
    const page = button.dataset.page
    if (page !== 'Ringkasan' && page !== 'Beranda') {
      loadModule(profile, page)
    } else {
      renderDashboard(profile, institution)
    }
  }))
}

function formatDate(value) {
  if (!value) return '—'
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta',
  }).format(new Date(value))
}

function statusLabel(value) {
  const labels = {
    active: 'Aktif', invited: 'Diundang', suspended: 'Ditangguhkan', disabled: 'Dinonaktifkan',
    assigned: 'Ditugaskan', accepted: 'Diterima', completed: 'Selesai', cancelled: 'Dibatalkan',
    present: 'Hadir', late: 'Terlambat', excused: 'Izin', rejected: 'Ditolak',
  }
  return labels[value] || value || '—'
}

function renderModuleShell(page, description, contentHtml) {
  const target = document.querySelector('.content-grid')
  if (!target) return
  target.innerHTML = `
    <article class="panel module-placeholder">
      <div class="panel-heading"><div><p class="eyebrow">MODUL EDUSTAFF</p><h2>${escapeHtml(page)}</h2></div></div>
      <p class="muted">${escapeHtml(description)}</p>
      <div class="module-data">${contentHtml}</div>
    </article>`
}

function renderRows(rows, columns) {
  if (!rows.length) return '<div class="empty-state"><strong>Belum ada data</strong><p>Data akan muncul setelah tersedia di lembaga.</p></div>'
  return `<div class="table-wrap"><table class="data-table"><thead><tr>${columns.map((col) => `<th>${escapeHtml(col.label)}</th>`).join('')}</tr></thead><tbody>${rows.map((row) => `<tr>${columns.map((col) => `<td>${escapeHtml(col.render ? col.render(row) : row[col.key] ?? '—')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
}

async function loadModule(profile, page) {
  renderModuleShell(page, 'Memuat data sesuai hak akses akun…', '<div class="empty-state"><strong>Memuat data…</strong></div>')
  let result
  let columns
  let description
  if (page === 'Data staf') {
    if (profile.role === 'staff') return renderModuleShell(page, 'Halaman ini tidak tersedia untuk peran Staf.', '<p>Akses tidak diizinkan.</p>')
    result = await supabase.from('profiles')
      .select('full_name, role, account_status, phone')
      .eq('role', 'staff')
      .order('full_name', { ascending: true })
    columns = [
      { key: 'full_name', label: 'Nama staf' },
      { key: 'role', label: 'Peran', render: (row) => ({ admin: 'Admin', supervisor: 'Supervisor', staff: 'Staf' })[row.role] || row.role },
      { key: 'account_status', label: 'Status', render: (row) => statusLabel(row.account_status) },
      { key: 'phone', label: 'Telepon' },
    ]
    description = 'Daftar staf pada lembaga ini. Baris data dibatasi oleh kebijakan akses Supabase.'
  } else if (page === 'Unit & kelas') {
    if (profile.role === 'staff') return renderModuleShell(page, 'Akses tidak diizinkan.', '<p>Modul ini khusus Admin dan Supervisor.</p>')
    const [units, classes] = await Promise.all([
      supabase.from('units').select('id, name, description, status').order('name').limit(100),
      supabase.from('classes').select('id, name, unit_id, status, units(name)').order('name').limit(100),
    ])
    if (units.error || classes.error) {
      return renderModuleShell(page, 'Data unit dan kelas belum dapat dimuat.', '<div class="form-message" data-type="error">Periksa izin akses atau koneksi database.</div>')
    }
    const unitOptions = (units.data || []).map((unit) => `<option value="${escapeHtml(unit.id)}">${escapeHtml(unit.name)}</option>`).join('')
    const unitRows = renderRows(units.data || [], [
      { key: 'name', label: 'Nama unit' },
      { key: 'description', label: 'Keterangan' },
      { key: 'status', label: 'Status', render: (row) => statusLabel(row.status) },
    ])
    const classRows = renderRows(classes.data || [], [
      { key: 'name', label: 'Nama kelas' },
      { key: 'unit', label: 'Unit', render: (row) => row.units?.name || '—' },
      { key: 'status', label: 'Status', render: (row) => statusLabel(row.status) },
    ])
    renderModuleShell(page, 'Kelola unit dan kelas pada lembaga ini. Perubahan akan diperiksa kembali oleh kebijakan RLS Supabase.', `
      <div class="management-grid">
        <form id="unit-create-form" class="module-form">
          <h3>Tambah unit</h3>
          <label for="unit-name">Nama unit</label><input id="unit-name" name="name" maxlength="100" required placeholder="Contoh: Madrasah Diniyah">
          <label for="unit-description">Keterangan</label><input id="unit-description" name="description" maxlength="250" placeholder="Keterangan singkat (opsional)">
          <button class="primary-button" type="submit">Simpan unit</button>
        </form>
        <form id="class-create-form" class="module-form">
          <h3>Tambah kelas</h3>
          <label for="class-name">Nama kelas</label><input id="class-name" name="name" maxlength="100" required placeholder="Contoh: Kelas 1A">
          <label for="class-unit">Unit (opsional)</label><select id="class-unit" name="unit_id"><option value="">Tanpa unit</option>${unitOptions}</select>
          <button class="primary-button" type="submit">Simpan kelas</button>
        </form>
      </div>
      <h3>Daftar unit</h3>${unitRows}
      <h3>Daftar kelas</h3>${classRows}
      <div id="module-message" class="form-message" role="status" hidden></div>
    `)
    const bindCreate = (formId, table, makePayload) => {
      document.querySelector(formId)?.addEventListener('submit', async (event) => {
        event.preventDefault()
        const form = event.currentTarget
        const button = form.querySelector('button[type="submit"]')
        button.disabled = true
        const payload = makePayload(form)
        const { error } = await supabase.from(table).insert(payload)
        const message = document.querySelector('#module-message')
        if (message) {
          message.hidden = false
          message.dataset.type = error ? 'error' : 'success'
          message.textContent = error ? 'Data belum tersimpan. Periksa isian dan hak akses.' : 'Data berhasil disimpan.'
        }
        if (!error) loadModule(profile, page)
        else button.disabled = false
      })
    }
    bindCreate('#unit-create-form', 'units', (form) => ({
      institution_id: profile.institution_id,
      name: form.elements.namedItem('name').value.trim(),
      description: form.elements.namedItem('description').value.trim() || null,
    }))
    bindCreate('#class-create-form', 'classes', (form) => ({
      institution_id: profile.institution_id,
      name: form.elements.namedItem('name').value.trim(),
      unit_id: form.elements.namedItem('unit_id').value || null,
    }))
    return
  } else if (page === 'Jadwal' || page === 'Jadwal saya') {
    result = await supabase.from('schedule_occurrences')
      .select('title, starts_at, ends_at, status')
      .order('starts_at', { ascending: false }).limit(50)
    columns = [
      { key: 'title', label: 'Kegiatan' },
      { key: 'starts_at', label: 'Mulai', render: (row) => formatDate(row.starts_at) },
      { key: 'ends_at', label: 'Selesai', render: (row) => formatDate(row.ends_at) },
      { key: 'status', label: 'Status', render: (row) => statusLabel(row.status) },
    ]
    description = 'Daftar jadwal yang dapat dibaca akun ini. Maksimal 50 jadwal terbaru.'
  } else if (page === 'Tugas & penugasan' || page === 'Tugas saya') {
    if (profile.role === 'staff') {
      result = await supabase.from('assignments')
        .select('id, status, assigned_at, completed_at, tasks(title, due_at)')
        .order('assigned_at', { ascending: false }).limit(50)
      columns = [
        { key: 'task', label: 'Tugas', render: (row) => row.tasks?.title || 'Tugas' },
        { key: 'assigned_at', label: 'Ditugaskan', render: (row) => formatDate(row.assigned_at) },
        { key: 'due_at', label: 'Tenggat', render: (row) => formatDate(row.tasks?.due_at) },
        { key: 'status', label: 'Status', render: (row) => statusLabel(row.status) },
      ]
    } else {
      result = await supabase.from('tasks')
        .select('title, due_at, status, created_at')
        .order('created_at', { ascending: false }).limit(50)
      columns = [
        { key: 'title', label: 'Nama tugas' },
        { key: 'due_at', label: 'Tenggat', render: (row) => formatDate(row.due_at) },
        { key: 'status', label: 'Status', render: (row) => statusLabel(row.status) },
      ]
    }
    description = 'Daftar tugas dan penugasan sesuai cakupan akses akun ini.'
  } else if (page === 'Kehadiran' || page === 'Presensi saya') {
    result = await supabase.from('attendance_records')
      .select('checked_at, status')
      .order('checked_at', { ascending: false }).limit(50)
    columns = [
      { key: 'checked_at', label: 'Waktu presensi', render: (row) => formatDate(row.checked_at) },
      { key: 'status', label: 'Status', render: (row) => statusLabel(row.status) },
    ]
    description = 'Riwayat presensi sesuai kebijakan akses akun ini. Maksimal 50 catatan terbaru.'
  } else if (page === 'Pengawasan') {
    return renderModuleShell(page, 'Ruang pengawasan Supervisor. Modul persetujuan dan audit akan diaktifkan setelah alur dan hak aksesnya selesai diuji.', '<p>Belum ada data untuk ditampilkan.</p>')
  } else {
    return renderModuleShell(page, 'Modul ini belum tersedia.', '<p>Silakan kembali ke Ringkasan.</p>')
  }

  if (result.error) {
    renderModuleShell(page, 'Data tidak dapat dimuat.', `<div class="form-message" data-type="error">${escapeHtml(result.error.message || 'Terjadi kesalahan saat mengambil data.')}</div>`)
    return
  }
  renderModuleShell(page, description, renderRows(result.data || [], columns))
}

function setStat(index, label, value, note) {
  const labelNode = document.querySelector(`#stat-${index}-label`)
  const valueNode = document.querySelector(`#stat-${index}-value`)
  const noteNode = document.querySelector(`#stat-${index}-note`)
  if (!labelNode || !valueNode || !noteNode) return
  labelNode.textContent = label
  valueNode.textContent = value
  noteNode.textContent = note
}

function jakartaDayRange() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date())
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]))
  const start = new Date(`${values.year}-${values.month}-${values.day}T00:00:00+07:00`)
  return { start: start.toISOString(), end: new Date(start.getTime() + 86400000).toISOString() }
}

async function countRows(query) {
  const { count, error } = await query
  if (error) throw error
  return count ?? 0
}

async function loadDashboardStats(profile) {
  const range = jakartaDayRange()
  const adminOrSupervisor = profile.role === 'admin' || profile.role === 'supervisor'
  const jobs = adminOrSupervisor
    ? [
        countRows(supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'staff').eq('account_status', 'active')),
        countRows(supabase.from('schedule_occurrences').select('id', { count: 'exact', head: true }).eq('status', 'active').gte('starts_at', range.start).lt('starts_at', range.end)),
        countRows(supabase.from('tasks').select('id', { count: 'exact', head: true }).eq('status', 'active')),
        countRows(supabase.from('attendance_records').select('id', { count: 'exact', head: true }).gte('checked_at', range.start).lt('checked_at', range.end)),
      ]
    : [
        countRows(supabase.from('assignments').select('id', { count: 'exact', head: true }).in('status', ['assigned', 'accepted'])),
        countRows(supabase.from('attendance_records').select('id', { count: 'exact', head: true }).gte('checked_at', range.start).lt('checked_at', range.end)),
        countRows(supabase.from('notifications').select('id', { count: 'exact', head: true }).is('read_at', null)),
        Promise.resolve(null),
      ]
  const results = await Promise.allSettled(jobs)
  const labels = adminOrSupervisor
    ? [
        ['Staf aktif', 'Dalam lembaga'],
        ['Jadwal hari ini', 'Mulai hari ini'],
        ['Tugas aktif', 'Di seluruh lembaga'],
        ['Kehadiran hari ini', 'Catatan presensi'],
      ]
    : [
        ['Tugas saya', 'Penugasan aktif'],
        ['Presensi hari ini', 'Catatan presensi saya'],
        ['Notifikasi baru', 'Belum dibaca'],
        ['Status akun', 'Akun Anda aktif'],
      ]
  results.forEach((result, index) => {
    const label = labels[index][0]
    const note = labels[index][1]
    if (result.status === 'fulfilled' && result.value !== null) {
      setStat(index + 1, label, result.value.toLocaleString('id-ID'), note)
    } else if (result.status === 'fulfilled') {
      setStat(index + 1, label, 'Aktif', note)
    } else {
      setStat(index + 1, label, '—', 'Data belum dapat dimuat')
    }
  })
}

async function loadApplication() {
  const { data: { user }, error: userError } = await supabase.auth.getUser()
  if (userError || !user) return renderLogin()
  const { data: profile, error } = await supabase
    .from('profiles')
    .select('id, institution_id, role, account_status, full_name')
    .eq('auth_user_id', user.id)
    .maybeSingle()
  if (error || !profile || profile.account_status !== 'active') {
    await supabase.auth.signOut()
    renderLogin()
    showMessage('Akun belum aktif atau akses belum tersedia. Hubungi administrator lembaga.', 'error')
    return
  }
  const { data: institution } = await supabase
    .from('institutions')
    .select('name')
    .eq('id', profile.institution_id)
    .maybeSingle()
  renderDashboard(profile, institution)
}

function renderInvitePassword() {
  app.innerHTML = `
    <main class="login-layout">
      <section class="login-aside">
        <div class="brand-lockup"><span class="brand-mark">E</span><span>EduStaff</span></div>
        <div class="aside-copy">
          <p class="eyebrow">AKTIVASI AKUN</p>
          <h1>Selamat bergabung di EduStaff.</h1>
          <p>Buat kata sandi untuk menyelesaikan aktivasi akun administrator lembaga.</p>
        </div>
        <div class="aside-foot">EduStaff Management System <span>•</span> Mas Mail Digital</div>
      </section>
      <section class="login-panel">
        <div class="login-card">
          <div class="mobile-brand"><span class="brand-mark">E</span><strong>EduStaff</strong></div>
          <p class="eyebrow">LANGKAH TERAKHIR</p>
          <h2>Buat kata sandi</h2>
          <p class="muted">Gunakan kata sandi yang kuat dan jangan membagikannya kepada siapa pun.</p>
          <form id="invite-password-form">
            <label for="new-password">Kata sandi baru</label>
            <input id="new-password" name="password" type="password" autocomplete="new-password" minlength="12" required placeholder="Minimal 12 karakter">
            <label for="confirm-password">Ulangi kata sandi</label>
            <input id="confirm-password" name="confirm_password" type="password" autocomplete="new-password" minlength="12" required placeholder="Ulangi kata sandi">
            <div id="form-message" class="form-message" role="alert" hidden></div>
            <button class="primary-button" id="invite-submit" type="submit"><span>Simpan kata sandi</span><span aria-hidden="true">→</span></button>
          </form>
          <p class="login-help">Jika tautan undangan kedaluwarsa, hubungi administrator lembaga.</p>
        </div>
      </section>
    </main>`

  document.querySelector('#invite-password-form').addEventListener('submit', async (event) => {
    event.preventDefault()
    const form = event.currentTarget
    const password = form.elements.namedItem('password').value
    const confirmation = form.elements.namedItem('confirm_password').value
    const button = document.querySelector('#invite-submit')
    if (password.length < 12) return showMessage('Kata sandi minimal 12 karakter.', 'error')
    if (password !== confirmation) return showMessage('Konfirmasi kata sandi belum cocok.', 'error')

    button.disabled = true
    button.innerHTML = '<span>Menyimpan dan mengaktifkan…</span><span>•••</span>'
    const { error: passwordError } = await supabase.auth.updateUser({ password })
    if (passwordError) {
      showMessage('Kata sandi belum dapat disimpan. Pastikan tautan undangan masih berlaku.', 'error')
      button.disabled = false
      button.innerHTML = '<span>Simpan kata sandi</span><span aria-hidden="true">→</span>'
      return
    }

    const { error: activationError } = await supabase.functions.invoke('activate-bootstrap-admin', { body: {} })
    if (activationError) {
      showMessage('Kata sandi tersimpan, tetapi aktivasi belum selesai. Silakan hubungi administrator lembaga.', 'error')
      button.disabled = false
      button.innerHTML = '<span>Coba aktivasi lagi</span><span aria-hidden="true">→</span>'
      return
    }

    const url = new URL(window.location.href)
    url.searchParams.delete('flow')
    window.history.replaceState({}, '', url.pathname + url.search)
    await loadApplication()
  })
}

async function start() {
  renderLogin()
  const url = new URL(window.location.href)
  const inviteFlow = url.searchParams.get('flow') === 'invite'
  const authError = url.searchParams.get('error_description') || url.searchParams.get('error')
  const { data: { session }, error: sessionError } = await supabase.auth.getSession()

  if (authError || sessionError) {
    renderLogin()
    showMessage('Tautan autentikasi tidak valid atau sudah kedaluwarsa. Minta undangan baru kepada administrator.', 'error')
    return
  }
  if (inviteFlow) {
    if (!session) {
      showMessage('Sesi undangan tidak ditemukan. Buka tautan dari email undangan pada perangkat dan browser yang sama.', 'error')
      return
    }
    renderInvitePassword()
    return
  }
  if (session) await loadApplication()
}

start()
