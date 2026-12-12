import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Frontend guard: no user in state means go to the login page
export default function ProtectedRoute({ children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return children;
}
