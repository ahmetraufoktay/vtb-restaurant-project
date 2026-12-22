// table.jsx
// Sadece görüntü: tıklamayı üst bileşene bildirir.

/* eslint-disable react/prop-types */
import usersSVG from "../../assets/restaurant/users.svg";
import "./Table.css";

export default function Table({ tableNo, capacity, occupied, onClick }) {
  const no = Number(tableNo); // sunucudan metin gelir ("2")
  const columnIndex = ((no - 1) % 5) + 1; // GRID yerleşimi
  const rowIndex = Math.floor((no - 1) / 5) + 1;

  return (
    <button
      type="button"
      style={{ "--col": columnIndex, "--row": rowIndex }}
      className={`table${occupied ? " occupied" : ""}`}
      onClick={onClick}
      aria-label={`Masa ${tableNo}, ${capacity} kişilik, ${occupied ? "dolu" : "boş"}`}
    >
      <h3 className="table-id">{`Masa ${tableNo}`}</h3>
      <div className="capacityDiv">
        <img src={usersSVG} alt="" />
        <h4 className="capacity">{capacity}</h4>
      </div>
    </button>
  );
}
