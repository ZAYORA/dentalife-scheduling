# Dentalife · Frontend penjadwalan klinik

Portal React/Vite untuk admin Front Office dan dokter. Perubahan versi ini mengikuti hasil mentoring 11 Desember 2026.

## Mulai dari mode demo

Gunakan Node.js 22 LTS. Buka folder `frontend/` di VS Code lalu jalankan perintah berikut.

```powershell
npm ci
npm run dev
```

Buka alamat Local dari Vite. Pilih **Pilih Akun Demo** untuk mencoba admin atau salah satu dari lima dokter. Mode ini memakai penyimpanan browser. Folder komponen khusus peran ada di `src/components/admin/` dan `src/components/doctor/`.

## Jalankan Firebase Emulator

Emulator memakai project lokal `demo-dentalife`. Pasang Java 21 dan jalankan tiga tahap berikut dari folder `frontend/`.

1. Buka terminal pertama dan mulai emulator:

   ```powershell
   npx firebase-tools@15.39.0 emulators:start --project demo-dentalife --only auth,firestore
   ```

2. Setelah muncul `All emulators ready`, buka terminal kedua dan buat akun uji:

   ```powershell
   node scripts/seed-emulators.mjs
   ```

3. Buat `.env.local` dengan isi di bawah ini dan jalankan kembali `npm run dev`. Gunakan terminal lain agar emulator tetap berjalan.

   ```dotenv
   VITE_FIREBASE_EMULATORS=true
   ```

Akun emulator admin adalah `admin@dentalife.test`. Akun dokter adalah `dokter1@dentalife.test` hingga `dokter5@dentalife.test`. Script seed menampilkan kata sandi akun demo. Data emulator dibuat ulang jika proses dimulai tanpa impor data.

## Gunakan Firebase Cloud untuk demo tim

1. Buat project Firebase, daftarkan aplikasi Web, aktifkan **Authentication → Email/Password**, dan buat Cloud Firestore.
2. Salin `.env.example` menjadi `.env.local`. Isi `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, dan `VITE_FIREBASE_APP_ID` dari konfigurasi Web. Biarkan `VITE_FIREBASE_EMULATORS` kosong. Mulai ulang Vite.
3. Salin dan publikasikan isi `firestore.rules` pada **Firestore Database → Rules** di project demo. Buat akun lewat **Authentication → Users**.
4. Di Firestore, buat dokumen `staff/{uid}` untuk setiap akun. Gunakan UID dari Firebase Auth sebagai ID dokumen. Untuk admin, isi `role: "admin"` serta `name`. Untuk dokter, isi `role: "doctor"` dan `doctorId` sesuai kode dokter demo `dok-1` sampai `dok-5`. Field `name` dokter bersifat opsional. Pengelola membuat profil lewat Firebase Console.

Firebase menyediakan login dan sinkronisasi jadwal. Dokter hanya menerima data dengan `doctorId` miliknya. Aplikasi memakai transaksi pada `bookedDays` untuk menangani dua penyimpanan yang berebut slot. Jalur ini dibuat untuk capstone dengan data dummy dan admin yang dipercaya. Operasional dengan data pasien sungguhan membutuhkan pemeriksaan keamanan dan validasi sisi server untuk mutasi jadwal.

## Integrasi tim DS dan AE

- **DS.** Dashboard admin membaca snapshot 920 baris final dari `data-science/dashboard/janji_bersih.csv` di commit tim `2f4249a`. Snapshot memakai ID dokter sintetis dari CSV dan hanya memuat tanggal, waktu mulai, status, dan ID dokter. Data analitik ini bisa diperbarui dari folder `frontend/` dengan `python scripts/build-analytics-snapshot.py`. Tampilan jadwal aplikasi adalah sumber analitik lain yang bisa dipilih admin.
- **AE.** Tombol **Isi dari Pesan WhatsApp** saat ini menjalankan aturan lokal. Konfirmasi WhatsApp memakai template dalam mode Firebase. Ketika artefak AE tersedia dan lolos uji di browser, hubungkan ke `parseWhatsAppMessage` di `src/services/scheduleService.js`. Pertahankan keluaran `{ok, intent, extracted, source}`, dengan `extracted` berisi `patientName`, `doctorId`, `date`, `startTime`, `endTime`, dan `purpose`. Isian yang belum diketahui dapat bernilai `null`. Hasil browser harus diperiksa terhadap hasil Python sebelum dipakai dalam demo.

## Verifikasi

```powershell
npm test
npm run build
```

Setelah emulator dan akun uji siap, jalankan `node tests/firebase.integration.mjs` untuk memeriksa hak akses dokter, penyimpanan bersamaan, revisi, persetujuan, perubahan jadwal, dan pembatalan.
