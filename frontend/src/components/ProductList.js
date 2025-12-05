import React, { useEffect, useState } from "react";
import { apiGet, apiPost, apiPut, apiPatch } from "../api";

function ProductList() {
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState({
    id: null,
    name: "",
    price: "",
    margin: "",
    stock: ""
  });
  const [loading, setLoading] = useState(false);

  const loadProducts = async () => {
    setLoading(true);
    try {
      const data = await apiGet("/api/products");
      setProducts(data);
    } catch (err) {
      console.error(err);
      alert("Gagal memuat produk");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        name: form.name,
        price: Number(form.price),
        margin: Number(form.margin),
        stock: Number(form.stock)
      };

      if (form.id) {
        await apiPut(`/api/products/${form.id}`, payload);
      } else {
        await apiPost("/api/products", payload);
      }

      setForm({ id: null, name: "", price: "", margin: "", stock: "" });
      loadProducts();
    } catch (err) {
      console.error(err);
      alert("Gagal menyimpan produk");
    }
  };

  const handleEdit = (p) => {
    setForm({
      id: p.id,
      name: p.name,
      price: p.price,
      margin: p.margin,
      stock: p.stock
    });
  };

  const toggleStatus = async (p) => {
    const newStatus = p.status === "active" ? "paused" : "active";
    try {
      await apiPatch(`/api/products/${p.id}/status`, { status: newStatus });
      loadProducts();
    } catch (err) {
      console.error(err);
      alert("Gagal mengubah status produk");
    }
  };

  return (
    <div className="card">
      <h2>Manajemen Produk</h2>

      <form onSubmit={handleSubmit} className="form">
        <div className="form-row">
          <label>Nama Produk</label>
          <input
            type="text"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
        </div>
        <div className="form-row">
          <label>Harga</label>
          <input
            type="number"
            value={form.price}
            onChange={(e) => setForm({ ...form, price: e.target.value })}
          />
        </div>
        <div className="form-row">
          <label>Margin per Unit</label>
          <input
            type="number"
            value={form.margin}
            onChange={(e) => setForm({ ...form, margin: e.target.value })}
          />
        </div>
        <div className="form-row">
          <label>Stok</label>
          <input
            type="number"
            value={form.stock}
            onChange={(e) => setForm({ ...form, stock: e.target.value })}
          />
        </div>
        <button type="submit">
          {form.id ? "Update Produk" : "Tambah Produk"}
        </button>
      </form>

      <hr />

      <h3>Daftar Produk</h3>
      {loading ? (
        <p>Memuat...</p>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th>Nama</th>
              <th>Harga</th>
              <th>Margin</th>
              <th>Stok</th>
              <th>Terjual</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id}>
                <td>{p.name}</td>
                <td>{p.price}</td>
                <td>{p.margin}</td>
                <td>{p.stock}</td>
                <td>{p.totalSold || 0}</td>
                <td>{p.status}</td>
                <td>
                  <button onClick={() => handleEdit(p)}>Edit</button>
                  <button onClick={() => toggleStatus(p)}>
                    {p.status === "active" ? "Pause" : "Activate"}
                  </button>
                </td>
              </tr>
            ))}
            {products.length === 0 && (
              <tr>
                <td colSpan="7">Belum ada produk</td>
              </tr>
            )}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default ProductList;
