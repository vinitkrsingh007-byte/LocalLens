import { useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';

import ProtectedRoute from '../components/ProtectedRoute';

import LandingPage from '../pages/public/LandingPage';
import LoginPage from '../pages/public/LoginPage';
import SignupPage from '../pages/public/SignupPage';
import NotFoundPage from '../pages/public/NotFoundPage';
import AppEntryPage from '../pages/public/AppEntryPage';

import CustomerDashboard from '../pages/customer/CustomerDashboard';
import ProductScanPage from '../pages/customer/ProductScanPage';
import NearbyResultsPage from '../pages/customer/NearbyResultsPage';
import ProfilePage from '../pages/customer/ProfilePage';

import SellerDashboard from '../pages/seller/SellerDashboard';
import SellerEnquiriesPage from '../pages/seller/SellerEnquiriesPage';
import SellerCatalogPage from '../pages/seller/SellerCatalogPage';
import SellerProfilePage from '../pages/public/SellerProfilePage';

import AppSignupPage from '../pages/app/AppSignupPage';
import AppShopDetailPage from '../pages/app/AppShopDetailPage';
import AppProfilePage from '../pages/app/AppProfilePage';
import AppHomePage from '../pages/app/AppHomePage';
import AppCategoriesPage from '../pages/app/AppCategoriesPage';
import AppEnquiriesPage from '../pages/app/AppEnquiriesPage';

import AdminDashboard from '../pages/admin/AdminDashboard';

// Installed app: website pages are never shown; they redirect to app screens.
const IS_NATIVE = import.meta.env.MODE === 'app';

function AppLogin() {
  const { state } = useLocation();
  return <Navigate to="/app" state={state} replace />;
}

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [pathname, hash]);
  return null;
}

export default function AppRoutes() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        {/* Public Website (or pure dark App equivalents inside `build:app`) */}
        <Route path="/" element={IS_NATIVE ? <Navigate to="/app" replace /> : <LandingPage />} />
        <Route path="/login" element={IS_NATIVE ? <AppLogin /> : <LoginPage />} />
        <Route path="/signup" element={IS_NATIVE ? <AppSignupPage /> : <SignupPage />} />
        <Route path="/shop/:shopId" element={IS_NATIVE ? <AppShopDetailPage /> : <SellerProfilePage />} />

        {/* Dedicated Dark/Violet Mobile App Entry (PWA start_url) */}
        <Route path="/app" element={<AppEntryPage />} />

        {/* Customer (requires profiles.role === 'customer') */}
        <Route
          path="/customer/dashboard"
          element={
            IS_NATIVE ? (
              <Navigate to="/customer/home" replace />
            ) : (
              <ProtectedRoute allowedRoles={['customer']}>
                <CustomerDashboard />
              </ProtectedRoute>
            )
          }
        />
        <Route
          path="/customer/home"
          element={
            <ProtectedRoute allowedRoles={['customer']}>
              <AppHomePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/customer/categories"
          element={
            <ProtectedRoute allowedRoles={['customer']}>
              <AppCategoriesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/customer/enquiries"
          element={
            <ProtectedRoute allowedRoles={['customer']}>
              <AppEnquiriesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/customer/scan"
          element={
            <ProtectedRoute allowedRoles={['customer']}>
              <ProductScanPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/customer/results"
          element={
            <ProtectedRoute allowedRoles={['customer']}>
              <NearbyResultsPage />
            </ProtectedRoute>
          }
        />

        {/* Seller (requires profiles.role === 'seller') */}
        <Route
          path="/seller/dashboard"
          element={
            IS_NATIVE ? (
              <Navigate to="/seller/enquiries" replace />
            ) : (
              <ProtectedRoute allowedRoles={['seller']}>
                <SellerDashboard />
              </ProtectedRoute>
            )
          }
        />
        <Route
          path="/seller/enquiries"
          element={
            <ProtectedRoute allowedRoles={['seller']}>
              <SellerEnquiriesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/seller/catalog"
          element={
            <ProtectedRoute allowedRoles={['seller']}>
              <SellerCatalogPage />
            </ProtectedRoute>
          }
        />

        {/* Admin (requires profiles.role === 'admin') */}
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

        {/* Shared App Profile (any signed-in role) */}
        <Route
          path="/profile"
          element={
            <ProtectedRoute allowedRoles={['customer', 'seller', 'admin']}>
              {IS_NATIVE ? <AppProfilePage /> : <ProfilePage />}
            </ProtectedRoute>
          }
        />

        {/* Fallback */}
        <Route path="*" element={IS_NATIVE ? <Navigate to="/app" replace /> : <NotFoundPage />} />
      </Routes>
    </>
  );
}
