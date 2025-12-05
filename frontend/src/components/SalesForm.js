import React, { useEffect, useState } from "react";
import { apiGet, apiPost } from "../api";

function SalesForm() {
  const [products, setProducts] = useState([]);
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [sales, setSales] = useState([]);

  const loadProducts = async () => {
    try {
      const data = await apiGet("/api/products");
      setProducts(data.filter((p) => p.status === "active"));
    } catch (err) {
      console.error(err);
      alert("Gagal memuat produk");
    }
  };

  const loadSales = async () => {
    try {
      const data = await apiGet("/api/sales");
      setSales(data);
    } catch (err) {
      console.error(err);
      alert("Gagal memuat penjualan");
    }
  };

  useEffect(() => {
    loadProducts();
    loadSales();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!productId) {
      return alert("Pilih produk dulu");
    }
    if (!quantity || quantity <= 0) {
      return alert("Quantity harus lebih dari 0");
    }

    try {
      await apiPost("/api/sales", {
        productId,
        quantity: Number(quantity)
      });
      setQuantity("");
      loadProducts();
      loadSales();
    } catch (err) {
      console.error(err);
      alert("Gagal mencatat penjualan");
    }
  };

  return (
    <div className="card">
      <h2>Pencatatan Penjualan</h2>

      <form onSubmit={handleSubmit} className="form">
        <div className="form-row">
          <label>Produk</label>
          <select
            value={productId}
            onChange={(e) => setProductId(e.target.value)}
          >
            <option value="">-- Pilih produk --</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} (stok: {p.stock})
              </option>
            ))}
          </select>
        </div>
        <div className="form-row">
          <label>Quantity</label>
          <input
            type="number"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
          />
        </div>
        <button type="submit">Simpan Penjualan</button>
      </form>

      <hr />

      <h3>Riwayat Penjualan</h3>
      <table className="table">
        <thead>
          <tr>
            <th>Produk</th>
            <th>Quantity</th>
            <th>Tanggal</th>
          </tr>
        </thead>
        <tbody>
          {sales.map((s) => (
            <tr key={s.id}>
              <td>{s.productName}</td>
              <td>{s.quantity}</td>
              <td>{new Date(s.date).toLocaleString()}</td>
            </tr>
          ))}
          {sales.length === 0 && (
            <tr>
              <td colSpan="3">Belum ada penjualan</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export default SalesForm;
