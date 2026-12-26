import { createContext, useContext, useState } from 'react';
import {
  SAMPLE_ENQUIRIES,
  SAMPLE_RECENT_SEARCHES,
  SAMPLE_PRODUCTS,
  SAMPLE_ADMIN_SELLERS,
} from '../data/mockData';

/**
 * UI-only preview state shared across pages during Phase 1.
 * No backend persistence or fake API calls — resets on full reload.
 * Phase 2 will replace these state updates with Supabase queries/mutations.
 */
const LocalLensContext = createContext(null);

export function LocalLensProvider({ children }) {
  const [enquiries, setEnquiries] = useState(SAMPLE_ENQUIRIES);
  const [recentSearches, setRecentSearches] = useState(SAMPLE_RECENT_SEARCHES);
  const [selectedProduct, setSelectedProduct] = useState(SAMPLE_PRODUCTS[0]);
  const [sentEnquirySellerIds, setSentEnquirySellerIds] = useState([]);
  const [adminSellers, setAdminSellers] = useState(SAMPLE_ADMIN_SELLERS);

  const respondToEnquiry = (enquiryId, status, sellerNote = '') => {
    setEnquiries((prev) =>
      prev.map((item) =>
        item.id === enquiryId
          ? { ...item, status, sellerNote: sellerNote || item.sellerNote }
          : item
      )
    );
  };

  const addRecentSearch = (entry) => {
    setRecentSearches((prev) => [entry, ...prev].slice(0, 6));
  };

  const markEnquirySent = (sellerId) => {
    setSentEnquirySellerIds((prev) => (prev.includes(sellerId) ? prev : [...prev, sellerId]));
  };

  const updateAdminSellerStatus = (sellerId, status) => {
    setAdminSellers((prev) =>
      prev.map((seller) => (seller.id === sellerId ? { ...seller, status } : seller))
    );
  };

  return (
    <LocalLensContext.Provider
      value={{
        enquiries,
        respondToEnquiry,
        recentSearches,
        addRecentSearch,
        selectedProduct,
        setSelectedProduct,
        sentEnquirySellerIds,
        markEnquirySent,
        adminSellers,
        updateAdminSellerStatus,
      }}
    >
      {children}
    </LocalLensContext.Provider>
  );
}

export function useLocalLens() {
  const ctx = useContext(LocalLensContext);
  if (!ctx) {
    throw new Error('useLocalLens must be used inside LocalLensProvider');
  }
  return ctx;
}
