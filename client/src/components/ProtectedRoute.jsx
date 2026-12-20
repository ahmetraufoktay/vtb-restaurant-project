// ProtectedRoute.jsx

import { Navigate, Outlet } from "react-router";

function ProtectedRoute({ duties }) {
  const user = JSON.parse(localStorage.getItem("user"));

  // giriş yapılmamışsa veya görevi uygun değilse login'e gönder
  if (!user || !duties.includes(user.duty)) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;
