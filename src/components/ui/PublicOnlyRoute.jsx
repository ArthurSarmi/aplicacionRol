import { Navigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function PublicOnlyRoute({ children }) {
  const { user, cargando } = useAuth();

  if (cargando) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-bg text-ink">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
        <p className="text-sm text-ink-muted">Cargando Rollemaster...</p>
      </div>
    );
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}
