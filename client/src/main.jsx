import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route, Navigate } from "react-router";
import "./index.css";
import ProtectedRoute from "./components/ProtectedRoute";
import Login from "./pages/Login";
import Reports from "./pages/Reports";
import Tables from "./pages/Tables";
import Reserv from "./pages/Reserv";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<ProtectedRoute duties={["Manager"]} />}>
          <Route path="/reports" element={<Reports />} />
        </Route>
        <Route element={<ProtectedRoute duties={["Waiter"]} />}>
          <Route path="/tables" element={<Tables />} />
        </Route>
        <Route element={<ProtectedRoute duties={["Waiter"]} />}>
          <Route path="/reservations" element={<Reserv />} />
        </Route>
        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>
);
