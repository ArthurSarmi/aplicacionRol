import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { CampaignProvider } from './context/CampaignContext';
import { ManualsProvider } from './context/ManualsContext';
import ProtectedRoute from './components/ui/ProtectedRoute';
import PublicOnlyRoute from './components/ui/PublicOnlyRoute';
import CommandPalette from './components/manuals/CommandPalette';
import RuleDetailModal from './components/manuals/RuleDetailModal';
import PdfViewerModal from './components/manuals/PdfViewerModal';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import UpdatePasswordPage from './pages/UpdatePasswordPage';
import DashboardPage from './pages/DashboardPage';
import ProfilePage from './pages/ProfilePage';
import CampaignPage from './pages/CampaignPage';
import CharacterSheetPage from './pages/CharacterSheetPage';
import ManualsPage from './pages/ManualsPage';
import FavoritesPage from './pages/FavoritesPage';

export default function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <CampaignProvider>
          <ManualsProvider>
            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />

              <Route
                path="/login"
                element={
                  <PublicOnlyRoute>
                    <LoginPage />
                  </PublicOnlyRoute>
                }
              />
              <Route
                path="/registro"
                element={
                  <PublicOnlyRoute>
                    <RegisterPage />
                  </PublicOnlyRoute>
                }
              />
              <Route
                path="/recuperar-password"
                element={
                  <PublicOnlyRoute>
                    <ForgotPasswordPage />
                  </PublicOnlyRoute>
                }
              />
              <Route path="/actualizar-password" element={<UpdatePasswordPage />} />

              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <DashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/campana/:id"
                element={
                  <ProtectedRoute>
                    <CampaignPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/personaje/:id"
                element={
                  <ProtectedRoute>
                    <CharacterSheetPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/manuales"
                element={
                  <ProtectedRoute>
                    <ManualsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/favoritos"
                element={
                  <ProtectedRoute>
                    <FavoritesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/perfil"
                element={
                  <ProtectedRoute>
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>

            {/* Overlays globales accesibles desde cualquier ruta */}
            <CommandPalette />
            <RuleDetailModal />
            <PdfViewerModal />
          </ManualsProvider>
        </CampaignProvider>
      </ThemeProvider>
    </AuthProvider>
  );
}
