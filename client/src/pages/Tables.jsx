import { useNavigate } from "react-router";
import WaiterLayout from "../components/WaiterLayout";

function Tables() {
  const navigate = useNavigate();

  return (
    <WaiterLayout>
      <section className="tables-entry" aria-labelledby="tables-title">
        <p className="eyebrow">GARSON İŞLEMLERİ</p>
        <h1 id="tables-title">Hoş geldiniz</h1>
        <p className="tables-entry-description">
          Rezervasyon işlemlerine devam etmek için aşağıdaki butonu kullanın.
        </p>
        <button
          className="primary-button tables-entry-button"
          type="button"
          onClick={() => navigate("/reservations")}
        >
          Rezervasyonlara Git
          <span aria-hidden="true">→</span>
        </button>
      </section>
    </WaiterLayout>
  );
}

export default Tables;
