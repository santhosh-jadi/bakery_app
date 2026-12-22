import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';
import { Spinner } from '../components/common/UI.jsx';

export default function ProtectedRoute({ roles, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <Spinner label="Checking your session..." />;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  if (roles && !roles.includes(user.role)) {
    const fallback =
      user.role === 'owner'
        ? '/owner'
        : user.role === 'admin'
          ? '/admin'
          : user.role === 'delivery'
            ? '/delivery'
            : '/';
    return <Navigate to={fallback} replace />;
  }
  return children;
}
