import { useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';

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

import AdminDashboard from '../pages/admin/AdminDashboard';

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
        {/* Public Website */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/shop/:shopId" element={<SellerProfilePage />} />

        {/* Dedicated Dark/Violet Mobile App Entry (PWA start_url) */}
        <Route path="/app" element={<AppEntryPage />} />

        {/* Customer (requires profiles.role === 'customer') */}
        <Route
          path="/customer/dashboard"
          element={
            <ProtectedRoute allowedRoles={['customer']}>
              <CustomerDashboard />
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
            <ProtectedRoute allowedRoles={['seller']}>
              <SellerDashboard />
            </ProtectedRoute>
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
              <ProfilePage />
            </ProtectedRoute>
          }
        />

        {/* Fallback */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  );
}
