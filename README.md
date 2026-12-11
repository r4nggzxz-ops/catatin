# Catatin

Aplikasi web pencatat dan perangkum rapat online dengan backend Node.js (tanpa dependensi eksternal) dan database SQLite lokal (`data/catatin.db`).

## Menjalankan Aplikasi

Pastikan Node.js versi 22 atau lebih baru sudah terpasang, lalu jalankan:

```bash
npm start
```

Buka di browser:
- Halaman depan: `http://localhost:4173/`
- Ruang kerja aplikasi: `http://localhost:4173/app.html`

## Fitur Keamanan Akun

- Kata sandi di-hash dengan `scrypt` + salt acak 16-byte dan diverifikasi dengan `timingSafeEqual`.
- Sesi cookie `HttpOnly` + `SameSite=Lax` berlaku 30 hari, dengan rate limiting percobaan login dan fitur ubah kata sandi yang otomatis mengeluarkan sesi lain.

## Mengaktifkan Bot Zoom & Google Meet Sungguhan (Recall.ai)

Secara bawaan, menu **Bot Zoom & Meet** berjalan dalam mode simulasi webhook lokal agar seluruh alur dapat diuji tanpa API key. Untuk mengirim bot sungguhan masuk ke ruang rapat Zoom, Google Meet, atau Microsoft Teams:

1. Salin `.env.example` menjadi `.env`.
2. Daftar di [Recall.ai](https://www.recall.ai), ambil API key Anda, lalu isi di `.env`:
   - `RECALL_API_KEY=...`
   - `RECALL_REGION=us-west-2` (sesuaikan dengan region akun Recall.ai Anda)
   - `RECALL_WEBHOOK_SECRET=kata-rahasia-webhook-anda`
3. Arahkan webhook Recall.ai ke server publik Anda (atau tunnel seperti `cloudflared` / `ngrok`):
   - URL: `https://<domain-anda>/api/webhooks/recall?token=<RECALL_WEBHOOK_SECRET>`
4. Mulai ulang server dengan `npm start`.

## Mengaktifkan Ringkasan AI Gemini (Opsional)

Isi `GEMINI_API_KEY` di `.env` lalu mulai ulang server dengan `npm start`. Jika kosong, Catatin tetap berjalan menggunakan ekstraktor ringkasan lokal.
