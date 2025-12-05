import React, { useEffect, useState } from "react";
import Dashboard from "./components/Dashboard";
import ProductList from "./components/ProductList";
import SalesForm from "./components/SalesForm";
import Recommendations from "./components/Recommendations";
import LoginPage from "./components/LoginPage";
import "./App.css";

function App() {
  const [auth, setAuth] = useState({ token: null, user: null });
  const [tab, setTab] = useState("dashboard");

  useEffect(() => {
    const token = localStorage.getItem("token");
    const userJson = localStorage.getItem("user");
    if (token && userJson) {
      try {
        const user = JSON.parse(userJson);
        setAuth({ token, user });
      } catch {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
      }
    }
  }, []);

  const handleLogin = (token, user) => {
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(user));
    setAuth({ token, user });
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setAuth({ token: null, user: null });
  };

  const renderTab = () => {
    switch (tab) {
      case "dashboard":
        return <Dashboard />;
      case "products":
        return <ProductList />;
      case "sales":
        return <SalesForm />;
      case "ai":
        return <Recommendations />;
      default:
        return <Dashboard />;
    }
  };

  if (!auth.token) {
    return <LoginPage onLogin={handleLogin} />;
  }

  return (
    <div className="app">
      <header
        className="app-header"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center"
        }}
      >
        <div>
          <h1>KasirCerdas AI</h1>
          <p>Kasir pintar & rekomendasi produk untuk UMKM</p>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: "0.9rem" }}>
            Login sebagai <strong>{auth.user?.name}</strong> ({auth.user?.role})
          </div>
          <button onClick={handleLogout} style={{ marginTop: "0.25rem" }}>
            Logout
          </button>
        </div>
      </header>

      <nav className="app-nav">
        <button
          className={tab === "dashboard" ? "active" : ""}
          onClick={() => setTab("dashboard")}
        >
          Dashboard
        </button>
        <button
          className={tab === "products" ? "active" : ""}
          onClick={() => setTab("products")}
        >
          Produk
        </button>
        <button
          className={tab === "sales" ? "active" : ""}
          onClick={() => setTab("sales")}
        >
          Penjualan
        </button>
        <button
          className={tab === "ai" ? "active" : ""}
          onClick={() => setTab("ai")}
        >
          Rekomendasi AI
        </button>
      </nav>

      <main className="app-main">{renderTab()}</main>
    </div>
  );
}

export default App;
