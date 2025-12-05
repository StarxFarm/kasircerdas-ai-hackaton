import React, { useState } from "react";
import { apiPost } from "../api";

function LoginPage({ onLogin }) {
  const [mode, setMode] = useState("login"); // "login" | "register"
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "owner"
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "register") {
        const { user, token } = await apiPost("/api/auth/register", {
          name: form.name,
          email: form.email,
          password: form.password,
          role: form.role
        });
        onLogin(token, user);
      } else {
        const { user, token } = await apiPost("/api/auth/login", {
          email: form.email,
          password: form.password
        });
        onLogin(token, user);
      }
    } catch (err) {
      alert(err.message || "Gagal autentikasi");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app">
      <div className="card" style={{ maxWidth: 420, margin: "3rem auto" }}>
        <h2 style={{ textAlign: "center" }}>
          {mode === "login" ? "Login KasirCerdas AI" : "Daftar Akun UMKM"}
        </h2>

        <div
          style={{
            display: "flex",
            justifyContent: "center",
            gap: "0.5rem",
            marginBottom: "1rem"
          }}
        >
          <button
            type="button"
            className={mode === "login" ? "active" : ""}
            onClick={() => setMode("login")}
          >
            Login
          </button>
          <button
            type="button"
            className={mode === "register" ? "active" : ""}
            onClick={() => setMode("register")}
          >
            Register
          </button>
        </div>

        <form className="form" onSubmit={handleSubmit}>
          {mode === "register" && (
            <>
              <div className="form-row">
                <label>Nama Toko / Pemilik</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                  required={mode === "register"}
                />
              </div>
              <div className="form-row">
                <label>Peran</label>
                <select
                  value={form.role}
                  onChange={(e) =>
                    setForm({ ...form, role: e.target.value })
                  }
                >
                  <option value="owner">Pemilik</option>
                  <option value="cashier">Kasir</option>
                </select>
              </div>
            </>
          )}
          <div className="form-row">
            <label>Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) =>
                setForm({ ...form, email: e.target.value })
              }
              required
            />
          </div>
          <div className="form-row">
            <label>Password</label>
            <input
              type="password"
              value={form.password}
              onChange={(e) =>
                setForm({ ...form, password: e.target.value })
              }
              required
            />
          </div>
          <button type="submit" disabled={loading}>
            {loading
              ? "Memproses..."
              : mode === "login"
              ? "Login"
              : "Register & Login"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default LoginPage;
