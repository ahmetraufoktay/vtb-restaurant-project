import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route, Navigate } from "react-router";
import "./index.css";
import ProtectedRoute from "./components/ProtectedRoute";
import Login from "./pages/Login";
import Reports from "./pages/Reports";
import WaiterDash from "./pages/WaiterDash";
import Reserv from "./pages/Reserv";
import Restaurant from "./pages/Restaurant";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<ProtectedRoute duties={["Manager"]} />}>
          <Route path="/reports" element={<Reports />} />
        </Route>
        <Route element={<ProtectedRoute duties={["Waiter"]} />}>
          <Route path="/waiter" element={<WaiterDash />} />
          <Route path="/waiter/reservation" element={<Reserv />} />
          <Route path="/waiter/restaurant" element={<Restaurant />} />
        </Route>
        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>
);
