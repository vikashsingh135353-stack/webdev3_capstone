import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Empty, Loading } from './Shared.jsx';

/** Front-end guard for convenience only; the API enforces the real permissions. */
export default function RequireAuth({ roles, children }) {
  const { user, ready } = useAuth();
  const location = useLocation();
  if (!ready) return <Loading />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (roles && !roles.includes(user.role)) {
    return (
      <Empty title="This page is for moderators">
        <p>Your account does not have access to it.</p>
      </Empty>
    );
  }
  return children;
}
