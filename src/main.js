import './styles/main.css'
import { getSupabaseClient } from './lib/supabase'

const app = document.querySelector('#app')

function renderConnectionStatus(message, state = 'loading') {
  if (!app) return

  app.innerHTML = `
    <main class="app-shell">
      <p class="eyebrow">MAS MAIL DIGITAL</p>
      <h1>EduStaff Management System</h1>
      <p class="intro">Pemeriksaan awal koneksi layanan Supabase.</p>
      <section class="connection-card" aria-labelledby="connection-title">
        <h2 id="connection-title">Status koneksi Supabase</h2>
        <p class="connection-status" data-state="${state}" role="status" aria-live="polite">${message}</p>
        <p class="connection-note">Pemeriksaan ini menghubungi layanan Auth Supabase tanpa login, membaca tabel, atau mengubah data.</p>
      </section>
      <p class="footer-note">EduStaff • Frontend Vite</p>
    </main>
  `
}

async function testSupabaseConnection() {
  renderConnectionStatus('Sedang menghubungi layanan Supabase…')

  try {
    // Creating the client validates that both public configuration values exist.
    getSupabaseClient()

    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
    const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
    const response = await fetch(`${supabaseUrl}/auth/v1/settings`, {
      method: 'GET',
      headers: { apikey: publishableKey },
    })

    if (!response.ok) {
      throw new Error(`Layanan Auth merespons dengan HTTP ${response.status}.`)
    }

    renderConnectionStatus(
      'Berhasil terhubung. Layanan Supabase Auth memberikan respons.',
      'success',
    )
  } catch (error) {
    const safeMessage =
      error instanceof Error
        ? error.message
        : 'Terjadi kesalahan yang tidak diketahui.'

    renderConnectionStatus(
      `Koneksi belum berhasil. ${safeMessage}`,
      'error',
    )
  }
}

if (app) {
  testSupabaseConnection()
}
