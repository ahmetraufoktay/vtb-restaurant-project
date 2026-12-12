// ProtectedRoute.jsx

import { Navigate, Outlet } from "react-router";

function ProtectedRoute({ roles }) {
  const user = JSON.parse(localStorage.getItem("user"));

  // giriş yapılmamışsa veya rolü uygun değilse login'e gönder
  if (!user || !roles.includes(user.role)) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;
