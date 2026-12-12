import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from './features/auth/context/AuthContext';
import { AuthProvider } from './features/auth/context/AuthProvider';
import { Login } from './features/auth/pages/Login/Login';
import { Landing } from './features/landing/pages/Landing/Landing';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { RoleRoute } from './components/RoleRoute';
import { Home } from './features/dashboard/pages/Home/Home';
import { PedidosList } from './features/pedidos/pages/PedidosList/PedidosList';
import { ZonasList } from './features/zonas/pages/ZonasList/ZonasList';
import { CentrosList } from './features/centros/pages/CentrosList/CentrosList';
import { MisEntregasPage } from './features/rutas/pages/MisEntregas/MisEntregasPage';
import { RutasList } from './features/rutas/pages/RutasList/RutasList';
import { ReprogramacionesPage } from './features/reprogramaciones/pages/ReprogramacionesPage/ReprogramacionesPage';
import { ReportesPage } from './features/reportes/pages/ReportesPage/ReportesPage';
import { ComparativaRutas } from './features/reportes/pages/ComparativaRutas';
import { FlotasList } from './features/flotas/pages/FlotasList/FlotasList';
import { VehiculosList } from './features/vehiculos/pages/VehiculosList/VehiculosList';
import { UsuariosList } from './features/usuarios/pages/UsuariosList/UsuariosList';

/**
 * Route wrapper that only allows access to authenticated users.
 */
function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) return <div>Cargando...</div>;
  if (!isAuthenticated) return <Navigate to="/login" replace />;

  return <>{children}</>;
}

/**
 * Route wrapper that only allows access to unauthenticated users.
 */
function PublicRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) return <div>Cargando...</div>;
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;

  return <>{children}</>;
}

/**
 * Application route definitions.
 */
function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <PublicRoute>
            <Landing />
          </PublicRoute>
        }
      />

      <Route
        path="/login"
        element={
          <PublicRoute>
            <Login />
          </PublicRoute>
        }
      />

      <Route
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<Home />} />

        <Route
          path="/dashboard/pedidos"
          element={
            <RoleRoute allowedRoles={['logistico', 'supervisor', 'admin']}>
              <PedidosList />
            </RoleRoute>
          }
        />
        <Route
          path="/dashboard/zonas"
          element={
            <RoleRoute allowedRoles={['admin', 'supervisor', 'logistico']}>
              <ZonasList />
            </RoleRoute>
          }
        />
        <Route
          path="/dashboard/rutas"
          element={
            <RoleRoute allowedRoles={['logistico', 'supervisor', 'repartidor', 'admin']}>
              <RutasList />
            </RoleRoute>
          }
        />
        <Route
          path="/dashboard/mis-entregas"
          element={
            <RoleRoute allowedRoles={['repartidor']}>
              <MisEntregasPage />
            </RoleRoute>
          }
        />
        <Route
          path="/dashboard/centros"
          element={
            <RoleRoute allowedRoles={['admin', 'supervisor', 'logistico', 'repartidor']}>
              <CentrosList />
            </RoleRoute>
          }
        />
        <Route
          path="/dashboard/reprogramaciones"
          element={
            <RoleRoute allowedRoles={['logistico', 'repartidor', 'admin']}>
              <ReprogramacionesPage />
            </RoleRoute>
          }
        />
        <Route
          path="/dashboard/reportes"
          element={
            <RoleRoute allowedRoles={['admin', 'supervisor']}>
              <ReportesPage />
            </RoleRoute>
          }
        />
        <Route
          path="/dashboard/reportes/comparativa"
          element={
            <RoleRoute allowedRoles={['admin', 'supervisor']}>
              <ComparativaRutas />
            </RoleRoute>
          }
        />
        <Route
          path="/dashboard/flotas"
          element={
            <RoleRoute allowedRoles={['admin']}>
              <FlotasList />
            </RoleRoute>
          }
        />
        <Route
          path="/dashboard/vehiculos"
          element={
            <RoleRoute allowedRoles={['admin']}>
              <VehiculosList />
            </RoleRoute>
          }
        />
        <Route
          path="/dashboard/usuarios"
          element={
            <RoleRoute allowedRoles={['admin']}>
              <UsuariosList />
            </RoleRoute>
          }
        />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

/**
 * Root component of the application.
 */
function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;