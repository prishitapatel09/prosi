import { Navigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { Spinner } from 'reactstrap';

export default function PrivateRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="text-center py-5">
        <Spinner color="primary" />
      </div>
    );
  }

  return user ? children : <Navigate to="/login" replace />;
}
