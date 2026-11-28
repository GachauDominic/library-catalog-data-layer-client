import { Navigate } from "react-router-dom";
import { getToken, getTokenRole } from "../auth";

export default function ProtectedRoute({ children, requiredRole }) {
  const token = getToken();
  if (!token) return <Navigate to="/login" replace />;
  if (requiredRole && getTokenRole(token) !== requiredRole) {
    return <Navigate to="/" replace />;
  }
  return children;
}
