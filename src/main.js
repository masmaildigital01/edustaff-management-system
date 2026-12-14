import './styles/main.css'
import { getSupabaseClient } from './lib/supabase'

const app = document.querySelector('#app')

function setStatus(id, message, state = 'loading') {
  const element = document.querySelector(id)
  if (!element) return
  element.textContent = message
  element.dataset.state = state
}

function renderPage() {
  if (!app) return

  app.innerHTML = `
    <main class="app-shell">
      <p class="eyebrow">MAS MAIL DIGITAL</p>
      <h1>EduStaff Management System</h1>
      <p class="intro">Pemeriksaan konektivitas frontend dan keamanan akses awal Supabase.</p>

      <section class="connection-card" aria-labelledby="auth-title">
        <h2 id="auth-title">1. Supabase Auth</h2>
        <p id="auth-status" class="connection-status" data-state="loading" role="status" aria-live="polite">Sedang menghubungi layanan Auth…</p>
        <p class="connection-note">Memeriksa apakah layanan Auth dapat dijangkau. Tidak melakukan login.</p>
      </section>

      <section class="connection-card" aria-labelledby="data-title">
        <h2 id="data-title">2. Supabase Data API</h2>
        <p id="data-status" class="connection-status" data-state="loading" role="status" aria-live="polite">Sedang menguji Data API…</p>
        <p class="connection-note">Mengirim permintaan SELECT terbatas pada kolom ID tabel institutions. Hasil data tidak ditampilkan atau disimpan.</p>
      </section>

      <p class="connection-note">Pengujian menggunakan akses publik (anon, tanpa sesi login). Policy tabel institutions hanya mengizinkan pembacaan bagi pengguna terautentikasi. Tidak ada data yang ditulis, diubah, atau dihapus.</p>
      <p class="footer-note">EduStaff • Frontend Vite</p>
    </main>
  `
}

async function testAuth() {
  try {
    const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/auth/v1/settings`, {
      method: 'GET',
      headers: { apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY },
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    setStatus('#auth-status', 'Berhasil: Supabase Auth dapat dijangkau oleh browser.', 'success')
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Kesalahan tidak diketahui.'
    setStatus('#auth-status', `Gagal menghubungi Supabase Auth: ${message}`, 'error')
  }
}

async function testDataApi(client) {
  try {
    // Read only one non-sensitive identifier, discard the response, and expect
    // zero visible rows because institutions_read is for authenticated users.
    const { data, error } = await client
      .from('institutions')
      .select('id')
      .limit(1)

    if (error) throw error

    if (data.length > 0) {
      setStatus(
        '#data-status',
        'Peringatan: akses publik mengembalikan baris yang tidak diharapkan. Tidak ada isi data yang ditampilkan. Perlu audit RLS sebelum melanjutkan.',
        'error',
      )
      return
    }

    setStatus(
      '#data-status',
      'Data API merespons dan tidak mengembalikan baris untuk akses publik. Hasil ini sesuai dengan policy institutions yang membatasi pembacaan ke pengguna terautentikasi.',
      'success',
    )
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Kesalahan tidak diketahui.'
    setStatus('#data-status', `Data API belum dapat diverifikasi: ${message}`, 'error')
  }
}

async function runChecks() {
  renderPage()
  if (!app) return

  try {
    const client = getSupabaseClient()
    await Promise.all([testAuth(), testDataApi(client)])
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Konfigurasi tidak diketahui.'
    setStatus('#auth-status', `Konfigurasi Supabase belum siap: ${message}`, 'error')
    setStatus('#data-status', 'Pengujian dilewati karena konfigurasi Supabase belum siap.', 'error')
  }
}

runChecks()
