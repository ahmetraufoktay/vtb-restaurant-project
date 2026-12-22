// restaurant.jsx

import "../styles/Restaurant.css";
import restaurantIcon from "../../public/restaurant.svg";
import userSVG from "../assets/restaurant/user.svg";

import Table from "../components/Restaurant/Table";
import TableOrdersModal from "../components/Restaurant/TableOrdersModal";

import { getTables, getTableOrders, clearTable } from "../api/tables";
import { getItems } from "../api/items";
import {
  createOrder,
  updateOrderItem,
  removeOrderItem,
  cancelOrder,
} from "../api/orders";

import { useEffect, useState } from "react";
import { useNavigate } from "react-router";

export default function Restaurant({ myRestaurant }) {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user")) ?? {};
  const [tables, setTables] = useState([]);
  const [items, setItems] = useState([]);
  const [orders, setOrders] = useState([]);
  const [selectedTableNo, setSelectedTableNo] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getTables()
      .then(setTables)
      .catch((err) => setError(err.message));
    getItems()
      .then(setItems)
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    if (selectedTableNo === null) return;
    let stale = false;
    getTableOrders(selectedTableNo)
      .then((data) => !stale && setOrders(data))
      .catch((err) => !stale && setError(err.message));
    return () => {
      stale = true;
    };
  }, [selectedTableNo]);

  async function refresh() {
    const [newTables, newItems, newOrders] = await Promise.all([
      getTables(),
      getItems(),
      selectedTableNo === null ? [] : getTableOrders(selectedTableNo),
    ]);
    setTables(newTables);
    setItems(newItems);
    setOrders(newOrders);
  }

  async function act(apiCall) {
    try {
      await apiCall();
      await refresh();
      setError("");
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    }
  }

  function logout() {
    localStorage.removeItem("user");
    navigate("/login", { replace: true });
  }

  function handleTableClick(table) {
    setError("");
    setOrders([]);
    setSelectedTableNo(table.table_no);
  }

  function closeModal() {
    setSelectedTableNo(null);
    setError("");
  }

  const selectedTable = tables.find((t) => t.table_no === selectedTableNo);

  return (
    <div className="restaurantPage">
      <nav className="restaurantNav">
        <div className="resApp">
          <img className="navIcon" src={restaurantIcon} alt="Restaurant Icon" />
          <h1>TableFlow</h1>
        </div>
        <h1 className="restaurantName">{myRestaurant.name}</h1>
        <button
          type="button"
          className="userDetails"
          onClick={logout}
          title="Çıkış yap"
          aria-label={`${user.fname ?? "Misafir"}, çıkış yap`}
        >
          <img className="navIcon" src={userSVG} alt="" />
          <h2>{user.fname ?? "Misafir"}</h2>
          <span className="logoutHint">Çıkış</span>
        </button>
      </nav>
      <main className="restaurantMain">
        {error && !selectedTable && (
          <p className="restaurantError" role="alert">
            {error}
          </p>
        )}
        <article className="restaurantFloor">
          <section className="restaurantTables">
            {tables.map((table) => (
              <Table
                key={table.table_no}
                tableNo={table.table_no}
                capacity={table.capacity}
                occupied={table.table_status === "Occupied"}
                onClick={() => handleTableClick(table)}
              />
            ))}
          </section>
        </article>
      </main>

      {selectedTable && (
        <TableOrdersModal
          table={selectedTable}
          orders={orders}
          items={items}
          error={error}
          onClose={closeModal}
          onCreateOrder={(lines) =>
            act(() =>
              createOrder({
                tableNo: selectedTableNo,
                waiterId: user.id,
                lines,
              })
            )
          }
          onUpdateItem={(orderId, itemId, amount) =>
            act(() => updateOrderItem(orderId, itemId, amount))
          }
          onRemoveItem={(orderId, itemId) =>
            act(() => removeOrderItem(orderId, itemId))
          }
          onCancelOrder={(orderId) => act(() => cancelOrder(orderId))}
          onClearTable={async () =>
            (await act(() => clearTable(selectedTableNo))) && closeModal()
          }
        />
      )}
    </div>
  );
}
