// Login.jsx

import "../styles/Login.css";
import { useNavigate } from "react-router";
import { useState } from "react";

const ROLE_PAGE = { admin: "/reports", waiter: "/tables", cook: "/kitchen" };

function Login() {
  const [username, setUsername] = useState("");
  const [pass, setPass] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const res = await fetch("/api/login", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({username, pass})
    });

    const data = await res.json();
    if (!res.ok) return setError(data.error);

    localStorage.setItem("user", JSON.stringify(data.user));
    navigate(ROLE_PAGE[data.user.role]);
  }

  return (
    <main id="login">
      <h1>Restoran Uygulamasına Hoş Geldiniz</h1>
      <div>
        <form id="loginForm" onSubmit={handleSubmit}>
          <h2>Giriş Yap</h2>
          <label htmlFor="nameInput">
            Kullanıcı Adı
            <input
              type="text"
              id="nameInput"
              placeholder="Örn: rauf"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </label>
          <label htmlFor="passInput">
            Şifre
            <input
              type="password"
              id="passInput"
              placeholder="*********"
              value={pass}
              onChange={(e) => setPass(e.target.value)}
              required
            />
          </label>
          {error && <p className="error">{error}</p>}
          <button type="submit">Giriş Yap</button>
        </form>
      </div>
    </main>
  );
}

export default Login;
