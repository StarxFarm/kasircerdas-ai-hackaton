# KasirCerdas AI

Stack:
- Frontend: React.js
- Backend API: Node.js (Express) + MySQL + JWT Auth
- AI Service: Python (FastAPI + scikit-learn)

## Struktur Folder

- `backend/` — API utama (auth, produk, penjualan, analytics, konek AI)
- `ai-backend/` — service AI untuk rekomendasi produk (ML RandomForest)
- `frontend/` — aplikasi web React (Dashboard, Produk, Penjualan, Rekomendasi AI, Login)

---

## 1. Setup Database MySQL

Buat database:

```sql
CREATE DATABASE kasircerdas CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

(`nama DB` bisa diganti, tapi jangan lupa sesuaikan di `.env` backend.)

---

## 2. Setup Backend (Node.js + MySQL + Auth)

```bash
cd backend
cp .env.example .env
# edit .env sesuai konfigurasi MySQL kamu
npm install
npm run dev
```

Backend jalan di `http://localhost:4000`.

Endpoint utama:
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/products`, `POST /api/products`, `PUT /api/products/:id`, `PATCH /api/products/:id/status`
- `GET /api/sales`, `POST /api/sales`
- `GET /api/analytics/summary`
- `POST /api/ai/recommend` (ini akan memanggil service AI Python)

---

## 3. Setup AI Backend (Python + FastAPI + scikit-learn)

```bash
cd ai-backend
pip install -r requirements.txt
uvicorn ai_app:app --reload --port 8000
```

Service AI jalan di `http://localhost:8000`.

Endpoint:
- `POST /recommend-products`

Input:
- daftar produk dengan field:
  - `id`, `name`, `total_sold`, `last_sold_at`, `stock`, `margin`, `status`

Output:
- `recommendations`: list berisi:
  - `id`, `name`, `action` (`keep` / `promote` / `pause`), `reason`

---

## 4. Setup Frontend (React)

```bash
cd frontend
npm install
npm start
```

Frontend jalan di `http://localhost:3000`.

Fitur:
- Login / Register (owner / cashier)
- Dashboard (ringkasan produk, jumlah transaksi, estimasi omzet, produk terlaris)
- Manajemen Produk (tambah, edit, pause/activate)
- Pencatatan Penjualan
- Rekomendasi AI (keep / promote / pause + alasan)

---

## 5. Alur Jalannya

1. Jalankan AI service:
   - `uvicorn ai_app:app --reload --port 8000` di folder `ai-backend`.
2. Jalankan backend Node:
   - `npm run dev` di folder `backend`.
3. Jalankan frontend React:
   - `npm start` di folder `frontend`.
4. Buka `http://localhost:3000`:
   - Register akun pemilik/kasir.
   - Login.
   - Tambah produk, catat penjualan.
   - Buka tab **Rekomendasi AI** untuk lihat saran `keep / promote / pause` per produk.

Selamat ngoding dan semoga bermanfaat untuk UMKM 🚀
