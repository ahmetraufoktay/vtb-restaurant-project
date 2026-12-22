import forkSvg from "../assets/login/fork.svg";
import "../styles/Waiter.css";

function WaiterLayout({ children, headerAction }) {
  return (
    <div className="waiter-app">
      <header className="waiter-header">
        <div className="waiter-brand">
          <img src={forkSvg} alt="" />
          <div>
            <span className="waiter-brand-name">TableFlow</span>
            <span className="waiter-brand-caption">
              RESTORAN YÖNETİM SİSTEMİ
            </span>
          </div>
        </div>
        {headerAction}
      </header>
      <main className="waiter-main">{children}</main>
    </div>
  );
}

export default WaiterLayout;
