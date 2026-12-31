import { createContext, useContext, useState } from 'react';
import {
  SAMPLE_ENQUIRIES,
  SAMPLE_RECENT_SEARCHES,
  SAMPLE_PRODUCTS,
  SAMPLE_ADMIN_SELLERS,
} from '../data/mockData';
import { loadSearchHistory, saveSearchHistory } from '../utils/offlineCache';

const LocalLensContext = createContext(null);

export function LocalLensProvider({ children }) {
  const [enquiries, setEnquiries] = useState(SAMPLE_ENQUIRIES);
  const [recentSearches, setRecentSearches] = useState(() =>
    loadSearchHistory(SAMPLE_RECENT_SEARCHES)
  );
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
    setRecentSearches((prev) => {
      const next = [entry, ...prev].slice(0, 15);
      saveSearchHistory(next);
      return next;
    });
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
