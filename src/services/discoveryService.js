/**
 * Product vision & seller discovery service contract — Phase 2 integration target.
 * Gemini / vision API and geospatial seller matching will replace these stubs.
 */
import { createNotConnectedError } from './apiConfig';

export const productService = {
  async identifyProductFromImage(/* file */) {
    throw createNotConnectedError('Gemini Product Vision API');
  },
  async searchNearbySellers(/* { query, lat, lng, sellerType } */) {
    throw createNotConnectedError('Nearby Sellers Query API');
  },
};

export const enquiryService = {
  async createEnquiry(/* payload */) {
    throw createNotConnectedError('Enquiry Creation API');
  },
  async respondToEnquiry(/* { enquiryId, status, note } */) {
    throw createNotConnectedError('Seller Enquiry Response API');
  },
  async listSellerEnquiries(/* sellerId */) {
    throw createNotConnectedError('Seller Enquiries Query API');
  },
};
