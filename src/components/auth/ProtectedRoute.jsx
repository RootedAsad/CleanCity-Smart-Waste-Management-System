import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
export default function ProtectedRoute({ allowedRoles = [] }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p>Verifying your session...</p>
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  const role = user.role === 'collection_staff' ? 'staff' : user.role;
  if (allowedRoles.length > 0 && !allowedRoles.includes(role)) {
    const roleHome = {
      citizen: '/citizen',
      admin: '/admin',
      staff: '/staff',
    };
    return <Navigate to={roleHome[role] || '/login'} replace />;
  }
  return <Outlet />;
}
