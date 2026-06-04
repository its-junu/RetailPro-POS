/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { ThemeProvider } from './hooks/useTheme';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import POS from './pages/POS';
import Inventory from './pages/Inventory';
import Employees from './pages/Employees';
import Ledger from './pages/Ledger';
import Notes from './pages/Notes';
import Layout from './components/Layout';

function ProtectedRoute({ children, module }: { children: React.ReactNode, module?: string }) {
  const { user, token, loading } = useAuth();

  if (loading) return <div className="h-screen w-full flex items-center justify-center font-mono">LOADING...</div>;
  if (!token) return <Navigate to="/login" replace />;
  if (module && user && !user.moduleAccess.includes(module)) return <Navigate to="/" replace />;

  return <>{children}</>;
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={
            <ProtectedRoute>
              <Layout><Dashboard /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/pos" element={
            <ProtectedRoute module="pos">
              <Layout><POS /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/inventory" element={
            <ProtectedRoute module="inventory">
              <Layout><Inventory /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/employees" element={
            <ProtectedRoute module="employees">
              <Layout><Employees /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/ledger" element={
            <ProtectedRoute module="ledger">
              <Layout><Ledger /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/notes" element={
            <ProtectedRoute module="notes">
              <Layout><Notes /></Layout>
            </ProtectedRoute>
          } />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
      </AuthProvider>
    </ThemeProvider>
  );
}

