# FRONTEND DESIGN TOKENS — EduStaff

> Status: DRAFT. Token awal untuk prototipe visual. Nilai berikut bukan identitas branding pelanggan; semua branding lembaga harus dapat diubah melalui konfigurasi. Belum ada CSS produksi yang dibuat.

## Prinsip visual
- Bersih, profesional, tenang, tidak berlebihan.
- Mobile-first dengan hierarki informasi jelas.
- Kontras memadai, fokus keyboard terlihat, semantic HTML.
- Status tidak dibedakan melalui warna saja; sertakan label/ikon.
- Hindari branding Mas Mail Digital yang dominan pada UI pelanggan.

## Token awal (usulan)

| Token | Nilai awal | Penggunaan |
|---|---|---|
| `--color-brand` | `#2563EB` | Aksi primer; dapat diganti dari branding lembaga |
| `--color-brand-strong` | `#1D4ED8` | Hover/pressed |
| `--color-accent` | `#0F766E` | Aksen sekunder |
| `--color-bg` | `#F8FAFC` | Latar aplikasi |
| `--color-surface` | `#FFFFFF` | Kartu/panel |
| `--color-text` | `#0F172A` | Teks utama |
| `--color-muted` | `#64748B` | Teks sekunder |
| `--color-border` | `#E2E8F0` | Garis/border |
| `--color-success` | `#15803D` | Status berhasil |
| `--color-warning` | `#B45309` | Status perlu perhatian |
| `--color-danger` | `#B91C1C` | Error/tindakan berbahaya |
| `--radius-sm` | `8px` | Kontrol kecil |
| `--radius-md` | `12px` | Input/kartu |
| `--radius-lg` | `18px` | Panel utama |
| `--space-1` | `4px` | Spasi rapat |
| `--space-2` | `8px` | Spasi kecil |
| `--space-3` | `12px` | Spasi standar |
| `--space-4` | `16px` | Padding umum |
| `--space-6` | `24px` | Jarak section |
| `--space-8` | `32px` | Jarak besar |
| `--font-sans` | `Inter, system-ui, sans-serif` | Tipografi UI |
| `--shadow-card` | `0 1px 3px rgb(15 23 42 / 8%)` | Elevasi ringan |

## Breakpoint awal
- Mobile: sampai 639px.
- Tablet: 640–1023px.
- Desktop: mulai 1024px.
- Wide: mulai 1280px.

## Komponen dasar
- Button: primary, secondary, ghost, danger; ukuran minimum nyaman disentuh.
- Input/select/textarea: label selalu terlihat, helper/error text terhubung.
- Card: judul, konten, opsional aksi.
- Badge status: selalu memuat teks status.
- Table/list: pagination dan empty/loading/error state.
- Dialog: fokus terjaga, Escape untuk tutup jika aman, konfirmasi aksi destruktif.
- Toast: pesan ringkas; error sensitif tidak memuat token/PII.

## Aksesibilitas
- Target sentuh ideal minimal 44×44 CSS px.
- Focus-visible jelas.
- Semua input punya label.
- Kontras teks dan kontrol diperiksa saat implementasi.
- Jangan mengandalkan warna saja untuk status.
- Hormati prefers-reduced-motion.

## Catatan
Token warna brand adalah placeholder desain, bukan branding final. Sebelum implementasi visual final, minta/ambil konfigurasi logo dan warna lembaga dari sumber yang disepakati. Jangan hard-code nama lembaga, project ref, email, radius geofence, atau secret.
