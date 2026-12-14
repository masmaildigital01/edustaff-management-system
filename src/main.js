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
    ['home', 'Ringkasan'], ['people', 'Data staf'], ['calendar', 'Jadwal'],
    ['tasks', 'Tugas & penugasan'], ['attendance', 'Kehadiran'],
  ],
  supervisor: [
    ['home', 'Ringkasan'], ['people', 'Data staf'], ['calendar', 'Jadwal'],
    ['tasks', 'Tugas & penugasan'], ['attendance', 'Kehadiran'],
    ['settings', 'Pengawasan'],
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
      const panel = document.querySelector('.content-grid')
      panel.innerHTML = `<article class="panel module-placeholder"><p class="eyebrow">MODUL ${escapeHtml(page.toUpperCase())}</p><h2>${escapeHtml(page)}</h2><p>Halaman modul ini sedang disiapkan. Akses data akan diaktifkan setelah kontrak dan pengujian izin untuk modul ini dinyatakan aman.</p></article>`
    } else {
      loadApplication()
    }
  }))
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
        countRows(supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('account_status', 'active')),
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

async function start() {
  renderLogin()
  const { data: { session } } = await supabase.auth.getSession()
  if (session) await loadApplication()
}

start()
