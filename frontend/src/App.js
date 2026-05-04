import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';

// Pages
import LoginPage       from './pages/LoginPage';
import RegisterPage    from './pages/RegisterPage';
import StudentDashboard from './pages/StudentDashboard';
import ManagerDashboard from './pages/ManagerDashboard';
import AdminDashboard   from './pages/AdminDashboard';
import BookingPage      from './pages/BookingPage';
import MyQRPage         from './pages/MyQRPage';
import WalletPage       from './pages/WalletPage';
import ScannerPage      from './pages/ScannerPage';

const PrivateRoute = ({ children, roles }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="loader">Loading…</div>;
  if (!user)   return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
};

const HomeRedirect = () => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'admin')   return <Navigate to="/admin"   replace />;
  if (user.role === 'manager') return <Navigate to="/manager" replace />;
  return <Navigate to="/student" replace />;
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster position="top-right" />
        <Routes>
          {/* Public */}
          <Route path="/login"    element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/"         element={<HomeRedirect />} />

          {/* Student */}
          <Route path="/student" element={<PrivateRoute roles={['student']}><StudentDashboard /></PrivateRoute>} />
          <Route path="/book"    element={<PrivateRoute roles={['student']}><BookingPage /></PrivateRoute>} />
          <Route path="/my-qr"   element={<PrivateRoute roles={['student']}><MyQRPage /></PrivateRoute>} />
          <Route path="/wallet"  element={<PrivateRoute roles={['student','manager','admin']}><WalletPage /></PrivateRoute>} />

          {/* Manager */}
          <Route path="/manager" element={<PrivateRoute roles={['manager','admin']}><ManagerDashboard /></PrivateRoute>} />
          <Route path="/scanner" element={<PrivateRoute roles={['manager','admin']}><ScannerPage /></PrivateRoute>} />

          {/* Admin */}
          <Route path="/admin"   element={<PrivateRoute roles={['admin']}><AdminDashboard /></PrivateRoute>} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;