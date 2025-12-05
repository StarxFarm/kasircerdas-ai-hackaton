import React, { useEffect, useState } from "react";
import { apiGet } from "../api";

function Dashboard() {
  const [summary, setSummary] = useState(null);

  const loadSummary = async () => {
    try {
      const data = await apiGet("/api/analytics/summary");
      setSummary(data);
    } catch (err) {
      console.error(err);
      alert("Gagal memuat ringkasan");
    }
  };

  useEffect(() => {
    loadSummary();
  }, []);

  if (!summary) {
    return (
      <div className="card">
        <h2>Dashboard</h2>
        <p>Memuat ringkasan...</p>
      </div>
    );
  }

  return (
    <div className="card">
      <h2>Dashboard UMKM</h2>
      <div className="summary-cards">
        <div className="summary-card">
          <h3>Total Produk</h3>
          <p>{summary.totalProducts}</p>
        </div>
        <div className="summary-card">
          <h3>Jumlah Transaksi</h3>
          <p>{summary.totalSalesCount}</p>
        </div>
        <div className="summary-card">
          <h3>Estimasi Omzet</h3>
          <p>Rp {summary.totalRevenue}</p>
        </div>
      </div>

      <h3>Produk Terlaris</h3>
      <ul>
        {summary.topProducts.map((p) => (
          <li key={p.id}>
            {p.name} – Terjual {p.totalSold || 0}x
          </li>
        ))}
        {summary.topProducts.length === 0 && (
          <li>Belum ada data penjualan</li>
        )}
      </ul>
    </div>
  );
}

export default Dashboard;
