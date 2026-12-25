import { useNavigate } from "react-router";
import WaiterLayout from "../components/WaiterLayout";
import userSVG from "../assets/restaurant/user.svg";
import { logout as logoutRequest } from "../api/auth";

function WaiterDash() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user")) ?? {};
  const fname = user.fname ?? "Misafir";
  const lname = user.lname ?? "Misafir";

  async function logout() {
      try {
          await logoutRequest();

          localStorage.removeItem("user");
          navigate("/login", { replace: true });

      } catch (err) {
          console.error("Logout failed:", err);
      }
  }

  return (
    <WaiterLayout
      headerAction={
        <button
          type="button"
          className="waiter-logout"
          onClick={logout}
          title="Çıkış yap"
          aria-label={`${fname}, çıkış yap`}
        >
          <img src={userSVG} alt="" />
          <span>{fname} {lname}</span>
          <span className="waiter-logout-hint">Çıkış</span>
        </button>
      }
    >
      <section className="waiter-entry" aria-labelledby="waiter-title">
        <p className="eyebrow">GARSON İŞLEMLERİ</p>
        <h1 id="waiter-title">Hoş geldiniz</h1>
        <p className="waiter-entry-description">
          Devam etmek için yapmak istediğiniz işlemi seçin.
        </p>
        <button
          className="primary-button waiter-entry-button"
          type="button"
          onClick={() => navigate("/waiter/reservation")}
        >
          Rezervasyonlara Git
          <span aria-hidden="true">→</span>
        </button>
        <button
          className="primary-button waiter-entry-button"
          type="button"
          onClick={() => navigate("/waiter/restaurant")}
        >
          Restorana Git
          <span aria-hidden="true">→</span>
        </button>
      </section>
    </WaiterLayout>
  );
}

export default WaiterDash;
