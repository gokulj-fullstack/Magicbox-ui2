import { apiRequest } from "./client";

function qs(params = {}) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      sp.set(key, String(value));
    }
  });
  const str = sp.toString();
  return str ? `?${str}` : "";
}

export const api = {
  // Health & Config
  getHealth: () => apiRequest("/api/health/", { timeoutMs: 4000 }),
  getShopConfig: () => apiRequest("/api/shop-config/"),
  updateShopConfig: (body) =>
    apiRequest("/api/shop-config/", { method: "PATCH", body, role: "admin" }),

  // Auth
  login: (body) => apiRequest("/api/auth/login/", { method: "POST", body }),
  register: (body) => apiRequest("/api/auth/register/", { method: "POST", body }),
  verifyEmail: (body) => apiRequest("/api/auth/verify-email/", { method: "POST", body }),
  googleAuth: (credential) =>
    apiRequest("/api/auth/google/", { method: "POST", body: { credential } }),
  logout: (role) => apiRequest("/api/auth/logout/", { method: "POST", body: { role } }),
  forgotPassword: (email) =>
    apiRequest("/api/auth/forgot-password/", { method: "POST", body: { email } }),
  resetPassword: (body) =>
    apiRequest("/api/auth/reset-password/", { method: "POST", body }),
  mfaSetup: (role) =>
    apiRequest("/api/auth/mfa/setup/", { method: "POST", body: {}, role }),
  mfaVerify: (body) => apiRequest("/api/auth/mfa/verify/", { method: "POST", body }),
  mfaDisable: (body) => apiRequest("/api/auth/mfa/disable/", { method: "POST", body }),
  getAuditLogs: () => apiRequest("/api/admin/audit-logs/", { role: "admin" }),

  // Storefront CMS & Banners
  getHomepage: () => apiRequest("/api/homepage/"),
  getActiveBanners: () => apiRequest("/api/banners/active/"),
  getBanners: (params) => apiRequest(`/api/banners/${qs(params)}`),
  createBanner: (body, isFormData = false) =>
    apiRequest("/api/banners/", { method: "POST", body, role: "admin", isFormData }),
  updateBanner: (id, body, isFormData = false) =>
    apiRequest(`/api/banners/${id}/`, { method: "PATCH", body, role: "admin", isFormData }),
  deleteBanner: (id) =>
    apiRequest(`/api/banners/${id}/`, { method: "DELETE", role: "admin" }),
  getActiveHeroProducts: () => apiRequest("/api/hero-products/active/"),
  getHeroProducts: () => apiRequest("/api/hero-products/", { role: "admin" }),
  getAdminHomepage: () => apiRequest("/api/admin/homepage/", { role: "admin" }),
  saveHomepageDraft: (sections) =>
    apiRequest("/api/admin/homepage/draft/", {
      method: "PUT",
      body: { sections },
      role: "admin"
    }),
  publishHomepage: (body = {}) =>
    apiRequest("/api/admin/homepage/publish/", { method: "POST", body, role: "admin" }),
  restoreHomepage: () =>
    apiRequest("/api/admin/homepage/restore/", { method: "POST", body: {}, role: "admin" }),
  uploadHomepageImage: (formData) =>
    apiRequest("/api/admin/homepage/upload-image/", {
      method: "POST",
      body: formData,
      role: "admin",
      isFormData: true
    }),

  // Categories
  getCategories: (params) => apiRequest(`/api/categories/${qs(params)}`),
  getCategory: (slugOrId) => apiRequest(`/api/categories/${slugOrId}/`),
  createCategory: (body, isFormData = false) =>
    apiRequest("/api/categories/", { method: "POST", body, role: "admin", isFormData }),
  updateCategory: (id, body, isFormData = false) =>
    apiRequest(`/api/categories/${id}/`, {
      method: "PATCH",
      body,
      role: "admin",
      isFormData
    }),
  deleteCategory: (id) =>
    apiRequest(`/api/categories/${id}/`, { method: "DELETE", role: "admin" }),
  reorderCategories: (orders) =>
    apiRequest("/api/categories/reorder/", {
      method: "POST",
      body: { orders },
      role: "admin"
    }),

  // Products & Variants
  getProducts: (params) => apiRequest(`/api/products/${qs(params)}`),
  getProduct: (slugOrId) => apiRequest(`/api/products/${slugOrId}/`),
  createProduct: (body, isFormData = false) =>
    apiRequest("/api/products/", { method: "POST", body, role: "admin", isFormData }),
  updateProduct: (id, body, isFormData = false) =>
    apiRequest(`/api/products/${id}/`, {
      method: "PUT",
      body,
      role: "admin",
      isFormData
    }),
  deleteProduct: (id) =>
    apiRequest(`/api/products/${id}/`, { method: "DELETE", role: "admin" }),
  bulkProductAction: (body) =>
    apiRequest("/api/products/bulk/", { method: "POST", body, role: "admin" }),
  autocompleteProducts: (q) =>
    apiRequest(`/api/products/autocomplete/${qs({ q })}`),
  getTrendingProducts: (limit = 8) =>
    apiRequest(`/api/products/trending/${qs({ limit })}`),
  getRecommendedProducts: (params) =>
    apiRequest(`/api/products/recommendations/${qs(params)}`),
  compareProducts: (body) =>
    apiRequest("/api/products/compare/", { method: "POST", body }),
  uploadProductImage: (productId, formData) =>
    apiRequest(`/api/products/${productId}/images/`, {
      method: "POST",
      body: formData,
      role: "admin",
      isFormData: true
    }),
  deleteProductImage: (imageId) =>
    apiRequest(`/api/images/${imageId}/`, { method: "DELETE", role: "admin" }),
  createVariant: (productId, body) =>
    apiRequest(`/api/products/${productId}/variants/`, {
      method: "POST",
      body,
      role: "admin"
    }),
  updateVariant: (variantId, body) =>
    apiRequest(`/api/variants/${variantId}/`, { method: "PUT", body, role: "admin" }),
  deleteVariant: (variantId) =>
    apiRequest(`/api/variants/${variantId}/`, { method: "DELETE", role: "admin" }),
  uploadVariantImage: (variantId, formData) =>
    apiRequest(`/api/variants/${variantId}/images/`, {
      method: "POST",
      body: formData,
      role: "admin",
      isFormData: true
    }),
  deleteVariantImage: (imageId) =>
    apiRequest(`/api/variant-images/${imageId}/`, { method: "DELETE", role: "admin" }),

  // Reviews
  getProductReviews: (productId, params, asCustomer = false) =>
    apiRequest(`/api/products/${productId}/reviews/${qs(params)}`, {
      role: asCustomer ? "customer" : null
    }),
  createProductReview: (productId, body, isFormData = false) =>
    apiRequest(`/api/products/${productId}/reviews/`, {
      method: "POST",
      body,
      role: "customer",
      isFormData
    }),
  toggleReviewHelpful: (reviewId) =>
    apiRequest(`/api/reviews/${reviewId}/helpful/`, {
      method: "POST",
      body: {},
      role: "customer"
    }),
  getMyReviews: () => apiRequest("/api/my-reviews/", { role: "customer" }),
  updateReview: (reviewId, body) =>
    apiRequest(`/api/reviews/${reviewId}/`, { method: "PATCH", body, role: "customer" }),
  deleteReview: (reviewId) =>
    apiRequest(`/api/reviews/${reviewId}/`, { method: "DELETE", role: "customer" }),
  getAdminReviews: (params) =>
    apiRequest(`/api/admin/reviews/${qs(params)}`, { role: "admin" }),
  moderateReview: (reviewId, body) =>
    apiRequest(`/api/admin/reviews/${reviewId}/`, {
      method: "PATCH",
      body,
      role: "admin"
    }),
  deleteAdminReview: (reviewId) =>
    apiRequest(`/api/admin/reviews/${reviewId}/`, { method: "DELETE", role: "admin" }),

  // Cart, Pincode, Delivery, Orders & Returns
  calculateCart: (body, asCustomer = false) =>
    apiRequest("/api/cart/calculate/", {
      method: "POST",
      body,
      role: asCustomer ? "customer" : null
    }),
  validateCoupon: (body, asCustomer = false) =>
    apiRequest("/api/cart/validate-coupon/", {
      method: "POST",
      body,
      role: asCustomer ? "customer" : null
    }),
  checkPincode: (code, amount) =>
    apiRequest(`/api/pincode/check/${qs({ code, amount })}`),
  getDeliveryDates: () => apiRequest("/api/delivery/available-dates/"),
  getOrders: (params, role = "customer") =>
    apiRequest(`/api/orders/${qs(params)}`, { role }),
  createOrder: (body, role = null) =>
    apiRequest("/api/orders/", { method: "POST", body, role }),
  getOrderByNumber: (orderNumber, guestToken = null, role = null) =>
    apiRequest(`/api/orders/${encodeURIComponent(orderNumber)}/`, {
      role,
      headers: guestToken ? { "X-Guest-Order": guestToken } : {}
    }),
  updateOrder: (orderId, body) =>
    apiRequest(`/api/orders/${orderId}/`, { method: "PATCH", body, role: "admin" }),
  cancelOrder: (orderId, body, role = "customer") =>
    apiRequest(`/api/orders/${orderId}/cancel/`, { method: "POST", body, role }),
  resendOrderWhatsApp: (orderId) =>
    apiRequest(`/api/orders/${orderId}/resend-whatsapp/`, {
      method: "POST",
      body: {},
      role: "admin"
    }),
  getOrderReturns: (orderId) =>
    apiRequest(`/api/orders/${orderId}/returns/`, { role: "customer" }),
  createOrderReturn: (orderId, body) =>
    apiRequest(`/api/orders/${orderId}/returns/`, {
      method: "POST",
      body,
      role: "customer"
    }),
  getAdminReturns: (params) =>
    apiRequest(`/api/admin/returns/${qs(params)}`, { role: "admin" }),
  actionAdminReturn: (returnId, body) =>
    apiRequest(`/api/admin/returns/${returnId}/action/`, {
      method: "POST",
      body,
      role: "admin"
    }),

  // Customer Account (Addresses, Wishlist, Recently Viewed, Notifications, Loyalty)
  getAddresses: () => apiRequest("/api/customers/me/addresses/", { role: "customer" }),
  createAddress: (body) =>
    apiRequest("/api/customers/me/addresses/", {
      method: "POST",
      body,
      role: "customer"
    }),
  updateAddress: (id, body) =>
    apiRequest(`/api/customers/me/addresses/${id}/`, {
      method: "PATCH",
      body,
      role: "customer"
    }),
  deleteAddress: (id) =>
    apiRequest(`/api/customers/me/addresses/${id}/`, {
      method: "DELETE",
      role: "customer"
    }),
  setDefaultAddress: (id) =>
    apiRequest(`/api/customers/me/addresses/${id}/default/`, {
      method: "POST",
      body: {},
      role: "customer"
    }),
  getWishlist: () => apiRequest("/api/wishlist/", { role: "customer" }),
  toggleWishlistItem: (productId) =>
    apiRequest("/api/wishlist/", {
      method: "POST",
      body: { product_id: productId },
      role: "customer"
    }),
  removeWishlistItem: (productId) =>
    apiRequest(`/api/wishlist/${productId}/`, { method: "DELETE", role: "customer" }),
  getRecentlyViewed: () =>
    apiRequest("/api/customers/me/recently-viewed/", { role: "customer" }),
  recordRecentlyViewed: (body) =>
    apiRequest("/api/customers/me/recently-viewed/", {
      method: "POST",
      body,
      role: "customer"
    }),
  clearRecentlyViewed: () =>
    apiRequest("/api/customers/me/recently-viewed/", {
      method: "DELETE",
      role: "customer"
    }),
  getNotifications: (params) =>
    apiRequest(`/api/customers/me/notifications/${qs(params)}`, { role: "customer" }),
  getUnreadNotificationCount: () =>
    apiRequest("/api/customers/me/notifications/unread-count/", { role: "customer" }),
  markNotificationRead: (id) =>
    apiRequest(`/api/customers/me/notifications/${id}/read/`, {
      method: "POST",
      body: {},
      role: "customer"
    }),
  markAllNotificationsRead: () =>
    apiRequest("/api/customers/me/notifications/read-all/", {
      method: "POST",
      body: {},
      role: "customer"
    }),
  dismissNotification: (id) =>
    apiRequest(`/api/customers/me/notifications/${id}/`, {
      method: "DELETE",
      role: "customer"
    }),
  dismissAllNotifications: () =>
    apiRequest("/api/customers/me/notifications/", {
      method: "DELETE",
      role: "customer"
    }),
  getLoyaltyMe: () => apiRequest("/api/loyalty/me/", { role: "customer" }),

  // AI Curator & Search
  aiSearch: (body) => apiRequest("/api/ai/search/", { method: "POST", body }),
  createRecommendationSession: (body = {}, asCustomer = false, signal) =>
    apiRequest("/api/ai/recommendation-sessions/", {
      method: "POST",
      signal,
      body,
      role: asCustomer ? "customer" : null
    }),
  getRecommendationSession: (sessionId, guestToken = null, asCustomer = false) =>
    apiRequest(`/api/ai/recommendation-sessions/${sessionId}/`, {
      role: asCustomer ? "customer" : null,
      headers: !asCustomer && guestToken ? { "X-Recommendation-Guest": guestToken } : {}
    }),
  submitRecommendationTurn: (sessionId, body, guestToken = null, asCustomer = false, signal) =>
    apiRequest(`/api/ai/recommendation-sessions/${sessionId}/turns/`, {
      method: "POST",
      signal,
      body,
      role: asCustomer ? "customer" : null,
      headers: !asCustomer && guestToken ? { "X-Recommendation-Guest": guestToken } : {}
    }),
  getRecommendationFeedback: (sessionId, guestToken = null, asCustomer = false) =>
    apiRequest(`/api/ai/recommendation-sessions/${sessionId}/feedback/`, {
      role: asCustomer ? "customer" : null,
      headers: !asCustomer && guestToken ? { "X-Recommendation-Guest": guestToken } : {}
    }),
  submitRecommendationFeedback: (
    sessionId,
    body,
    guestToken = null,
    asCustomer = false
  ) =>
    apiRequest(`/api/ai/recommendation-sessions/${sessionId}/feedback/`, {
      method: "POST",
      body,
      role: asCustomer ? "customer" : null,
      headers: !asCustomer && guestToken ? { "X-Recommendation-Guest": guestToken } : {}
    }),
  getSavedRecommendations: (sessionId, guestToken = null, asCustomer = false) =>
    apiRequest(`/api/ai/recommendation-sessions/${sessionId}/saved/`, {
      role: asCustomer ? "customer" : null,
      headers: !asCustomer && guestToken ? { "X-Recommendation-Guest": guestToken } : {}
    }),
  clearSavedRecommendations: (sessionId, guestToken = null, asCustomer = false) =>
    apiRequest(`/api/ai/recommendation-sessions/${sessionId}/saved/`, {
      method: "DELETE",
      role: asCustomer ? "customer" : null,
      headers: !asCustomer && guestToken ? { "X-Recommendation-Guest": guestToken } : {}
    }),
  getRecommendationPreferences: (sessionId, guestToken = null, asCustomer = false) =>
    apiRequest(`/api/ai/recommendation-sessions/${sessionId}/preferences/`, {
      role: asCustomer ? "customer" : null,
      headers: !asCustomer && guestToken ? { "X-Recommendation-Guest": guestToken } : {}
    }),
  updateRecommendationPreferences: (
    sessionId,
    body,
    guestToken = null,
    asCustomer = false
  ) =>
    apiRequest(`/api/ai/recommendation-sessions/${sessionId}/preferences/`, {
      method: "PATCH",
      body,
      role: asCustomer ? "customer" : null,
      headers: !asCustomer && guestToken ? { "X-Recommendation-Guest": guestToken } : {}
    }),
  resetInferredPreferences: (sessionId, guestToken = null, asCustomer = false) =>
    apiRequest(`/api/ai/recommendation-sessions/${sessionId}/preferences/reset-inferred/`, {
      method: "POST",
      body: {},
      role: asCustomer ? "customer" : null,
      headers: !asCustomer && guestToken ? { "X-Recommendation-Guest": guestToken } : {}
    }),
  trackRecommendationEvent: (body, guestToken = null, asCustomer = false) =>
    apiRequest("/api/ai/recommendation-events/", {
      method: "POST",
      body,
      role: asCustomer ? "customer" : null,
      headers: !asCustomer && guestToken ? { "X-Recommendation-Guest": guestToken } : {}
    }),
  trackRecommendationEventsBatch: (events, guestToken = null, asCustomer = false) =>
    apiRequest("/api/ai/recommendation-events/batch/", {
      method: "POST",
      body: { events },
      role: asCustomer ? "customer" : null,
      headers: !asCustomer && guestToken ? { "X-Recommendation-Guest": guestToken } : {}
    }),

  // Marketing, Branches & Contact
  getOffers: (params) => apiRequest(`/api/offers/${qs(params)}`),
  createOffer: (body) =>
    apiRequest("/api/offers/", { method: "POST", body, role: "admin" }),
  updateOffer: (id, body) =>
    apiRequest(`/api/offers/${id}/`, { method: "PUT", body, role: "admin" }),
  deleteOffer: (id) =>
    apiRequest(`/api/offers/${id}/`, { method: "DELETE", role: "admin" }),
  getPromotions: (params) => apiRequest(`/api/promotions/${qs(params)}`),
  createPromotion: (body) =>
    apiRequest("/api/promotions/", { method: "POST", body, role: "admin" }),
  deletePromotion: (id) =>
    apiRequest(`/api/promotions/${id}/`, { method: "DELETE", role: "admin" }),
  getPromoCodes: () => apiRequest("/api/promo-codes/", { role: "admin" }),
  createPromoCode: (body) =>
    apiRequest("/api/promo-codes/", { method: "POST", body, role: "admin" }),
  deletePromoCode: (id) =>
    apiRequest(`/api/promo-codes/${id}/`, { method: "DELETE", role: "admin" }),
  getBranches: (params) => apiRequest(`/api/branches/${qs(params)}`),
  createBranch: (body) =>
    apiRequest("/api/branches/", { method: "POST", body, role: "admin" }),
  updateBranch: (id, body) =>
    apiRequest(`/api/branches/${id}/`, { method: "PATCH", body, role: "admin" }),
  deleteBranch: (id) =>
    apiRequest(`/api/branches/${id}/`, { method: "DELETE", role: "admin" }),
  submitContact: (body) => apiRequest("/api/contact/", { method: "POST", body }),
  getContactMessages: (params) =>
    apiRequest(`/api/contact/${qs(params)}`, { role: "admin" }),
  replyContactMessage: (id, body) =>
    apiRequest(`/api/contact/${id}/reply/`, { method: "POST", body, role: "admin" }),

  // Admin Operations, Analytics & AI Governance
  getDashboard: () => apiRequest("/api/dashboard/", { role: "admin" }),
  getCustomers: (params) =>
    apiRequest(`/api/customers/${qs(params)}`, { role: "admin" }),
  getCustomerDetail: (id) =>
    apiRequest(`/api/customers/${id}/`, { role: "admin" }),
  updateCustomer: (id, body) =>
    apiRequest(`/api/customers/${id}/`, { method: "PATCH", body, role: "admin" }),
  getAdminLoyaltyAccounts: (params) =>
    apiRequest(`/api/admin/loyalty/accounts/${qs(params)}`, { role: "admin" }),
  adjustLoyaltyPoints: (body) =>
    apiRequest("/api/admin/loyalty/adjust/", { method: "POST", body, role: "admin" }),
  getMarketingAnalytics: () =>
    apiRequest("/api/admin/marketing/analytics/", { role: "admin" }),
  getRecommendationAnalytics: (params) =>
    apiRequest(`/api/admin/recommendations/analytics/${qs(params)}`, { role: "admin" }),
  generateAiMetadata: (body) =>
    apiRequest("/api/ai/generate-metadata/", { method: "POST", body, role: "admin" }),
  getIngestionJobs: () => apiRequest("/api/ai/ingestion-jobs/", { role: "admin" }),
  enqueueIngestionJob: (body) =>
    apiRequest("/api/ai/ingestion-jobs/", { method: "POST", body, role: "admin" }),
  retryIngestionJob: (jobId) =>
    apiRequest(`/api/ai/ingestion-jobs/${jobId}/retry/`, {
      method: "POST",
      body: {},
      role: "admin"
    }),
  bulkImportProducts: (body, isFormData = false) =>
    apiRequest("/api/ai/imports/", { method: "POST", body, role: "admin", isFormData }),
  getProductAiProfile: (productId) =>
    apiRequest(`/api/ai/products/${productId}/profile/`, { role: "admin" }),
  updateProductAiProfile: (productId, body) =>
    apiRequest(`/api/ai/products/${productId}/profile/`, {
      method: "PUT",
      body,
      role: "admin"
    }),
  getMatchingRules: () => apiRequest("/api/ai/matching-rules/", { role: "admin" }),
  createMatchingRule: (body) =>
    apiRequest("/api/ai/matching-rules/", { method: "POST", body, role: "admin" }),
  getAiConfiguration: () => apiRequest("/api/ai/configuration/", { role: "admin" }),
  getAiUsage: (params) =>
    apiRequest(`/api/admin/ai/usage/${qs(params)}`, { role: "admin" }),
  getAiBudget: () => apiRequest("/api/admin/ai/budget/", { role: "admin" }),
  updateAiBudget: (body) =>
    apiRequest("/api/admin/ai/budget/", { method: "PATCH", body, role: "admin" }),
  getQuestionFlows: () =>
    apiRequest("/api/admin/question-flows/", { role: "admin" }),
  createQuestionFlow: (body) =>
    apiRequest("/api/admin/question-flows/", { method: "POST", body, role: "admin" }),
  actionQuestionFlow: (flowId, body) =>
    apiRequest(`/api/admin/question-flows/${flowId}/actions/`, {
      method: "POST",
      body,
      role: "admin"
    }),
  previewQuestionFlow: (flowId, body) =>
    apiRequest(`/api/admin/question-flows/${flowId}/preview/`, {
      method: "POST",
      body,
      role: "admin"
    })
};
