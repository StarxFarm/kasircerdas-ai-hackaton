import React, { useState } from "react";
import { apiPost } from "../api";

function Recommendations() {
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadRecommendations = async () => {
    setLoading(true);
    try {
      const data = await apiPost("/api/ai/recommend", {});
      setRecommendations(data.recommendations || []);
    } catch (err) {
      console.error(err);
      alert("Gagal memuat rekomendasi AI");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card">
      <h2>Rekomendasi AI untuk Produk</h2>
      <p>
        Fitur ini akan menganalisa produk berdasarkan data penjualan & stok, lalu
        memberikan rekomendasi: <b>keep</b>, <b>promote</b>, atau <b>pause</b>.
      </p>
      <button onClick={loadRecommendations} disabled={loading}>
        {loading ? "Menghitung..." : "Hitung Rekomendasi"}
      </button>

      <hr />

      {recommendations.length === 0 ? (
        <p>Belum ada rekomendasi. Klik tombol di atas untuk mulai.</p>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th>Produk</th>
              <th>Aksi</th>
              <th>Alasan</th>
            </tr>
          </thead>
          <tbody>
            {recommendations.map((r) => (
              <tr key={r.id}>
                <td>{r.name}</td>
                <td>
                  <span
                    style={{
                      fontWeight: "bold",
                      textTransform: "uppercase"
                    }}
                  >
                    {r.action}
                  </span>
                </td>
                <td>{r.reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default Recommendations;
