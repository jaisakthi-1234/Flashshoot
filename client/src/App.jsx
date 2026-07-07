import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { CustomThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';

// Layouts
import PublicLayout from './layouts/PublicLayout';
import AdminLayout from './layouts/AdminLayout';

// Public Pages
import Home from './pages/Home';
import Login from './pages/Login';
import EventGallery from './pages/EventGallery';
import NotFound from './pages/404';

// Admin Pages
import Dashboard from './pages/admin/Dashboard';
import EventsManager from './pages/admin/EventsManager';
import UploadStudio from './pages/admin/UploadStudio';

import { CircularProgress, Box } from '@mui/material';

// Protected Route Guard
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', bgcolor: 'background.default' }}>
        <CircularProgress size={40} />
      </Box>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

// Route wrapper that injects layout
const LayoutRoute = ({ layout: Layout, component: Component, isProtected = false }) => {
  const Page = (
    <Layout>
      <Component />
    </Layout>
  );

  return isProtected ? <ProtectedRoute>{Page}</ProtectedRoute> : Page;
};

function App() {
  return (
    <CustomThemeProvider>
      <AuthProvider>
        <Router>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LayoutRoute layout={PublicLayout} component={Home} />} />
            <Route path="/login" element={<LayoutRoute layout={PublicLayout} component={Login} />} />
            <Route path="/event/:slug" element={<LayoutRoute layout={PublicLayout} component={EventGallery} />} />

            {/* Protected Admin Routes */}
            <Route path="/admin/dashboard" element={<LayoutRoute layout={AdminLayout} component={Dashboard} isProtected />} />
            <Route path="/admin/events" element={<LayoutRoute layout={AdminLayout} component={EventsManager} isProtected />} />
            <Route path="/admin/upload" element={<LayoutRoute layout={AdminLayout} component={UploadStudio} isProtected />} />

            {/* Fallback 404 Route */}
            <Route path="/404" element={<LayoutRoute layout={PublicLayout} component={NotFound} />} />
            <Route path="*" element={<Navigate to="/404" replace />} />
          </Routes>
        </Router>
      </AuthProvider>
    </CustomThemeProvider>
  );
}

export default App;
