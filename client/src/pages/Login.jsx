// Login.jsx

import "../styles/Login.css";
import { useNavigate } from "react-router";
import { useState } from "react";
import { login } from "../api/auth";
import forkSvg from "../assets/login/fork.svg";
import userSvg from "../assets/login/user.svg";

const DUTY_PAGE = {
  Manager: "/reports",
  Waiter: "/waiter",
  Cook: "/kitchen",
};

function Login() {
  const [username, setUsername] = useState("");
  const [pass, setPass] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  async function handleSubmit(e) {
      e.preventDefault();
      setError("");

      try {
          const data = await login(username, pass);
          localStorage.setItem("user", JSON.stringify(data.user));
          navigate(DUTY_PAGE[data.user.duty]);
      }
      catch (err) {
          setError(err.message);
      }
  }

  return (
    <main id="login">
      <h1>
        <img src={forkSvg} alt="restaurantLogo" />
        TableFlow
      </h1>
      <div id="loginFormContainer">
        <form id="loginForm" onSubmit={handleSubmit}>
          <h2>
            <img src={userSvg} alt="user" />
            Kullanıcı Girişi
          </h2>
          <label htmlFor="nameInput">
            Kullanıcı Adı
            <input
              type="text"
              id="nameInput"
              placeholder="Örn: waiter"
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
              placeholder="*****"
              value={pass}
              onChange={(e) => setPass(e.target.value)}
              required
            />
          </label>
          {error && <p className="error">{error}</p>}
          <button type="submit">Giriş Yap</button>
          <p className="demo-accounts">
            <strong>Test Hesapları (Kullanıcı Adı – Şifre)</strong>
            <br />
            Manager: admin – admin
            <br />
            Waiter: waiter – waiter
            <br />
            Chef: cook – cook
          </p>
        </form>
      </div>
    </main>
  );
}

export default Login;
