import { apiRequest } from "./client";

function qs(params = {}) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") {
      sp.set(k, String(v));
    }
  });
  const str = sp.toString();
  return str ? `?${str}` : "";
}

export const adminApi = {
  // Health & Auth
  getHealth: () => apiRequest("/api/health/", { auth: false, timeoutMs: 4000 }),
  login: (body) => apiRequest("/api/auth/login/", { method: "POST", body, auth: false }),
  logout: () =>
    apiRequest("/api/auth/logout/", { method: "POST", body: { role: "admin" }, auth: false }),
  forgotPassword: (email) =>
    apiRequest("/api/auth/forgot-password/", { method: "POST", body: { email }, auth: false }),
  resetPassword: (body) =>
    apiRequest("/api/auth/reset-password/", { method: "POST", body, auth: false }),
  mfaSetup: () => apiRequest("/api/auth/mfa/setup/", { method: "POST", body: {} }),
  mfaVerify: (body) =>
    apiRequest("/api/auth/mfa/verify/", { method: "POST", body, auth: false }),
  mfaDisable: (body) =>
    apiRequest("/api/auth/mfa/disable/", { method: "POST", body, auth: false }),
  getAuditLogs: () => apiRequest("/api/admin/audit-logs/"),

  // Dashboard & Settings
  getDashboard: () => apiRequest("/api/dashboard/"),
  getShopConfig: () => apiRequest("/api/shop-config/"),
  updateShopConfig: (body) =>
    apiRequest("/api/shop-config/", { method: "PATCH", body }),

  // Categories
  getCategories: (params = { all: "true", tree: "true" }) =>
    apiRequest(`/api/categories/${qs(params)}`),
  createCategory: (body, isFormData = false) =>
    apiRequest("/api/categories/", { method: "POST", body, isFormData }),
  updateCategory: (id, body, isFormData = false) =>
    apiRequest(`/api/categories/${id}/`, { method: "PATCH", body, isFormData }),
  deleteCategory: (id) =>
    apiRequest(`/api/categories/${id}/`, { method: "DELETE" }),
  reorderCategories: (orders) =>
    apiRequest("/api/categories/reorder/", { method: "POST", body: { orders } }),

  // Products, Gallery & Variants
  getProducts: (params = {}) =>
    apiRequest(`/api/products/${qs({ all: "true", detail: "true", stats: "true", ...params })}`),
  getProduct: (id) => apiRequest(`/api/products/${id}/`),
  createProduct: (body, isFormData = false) =>
    apiRequest("/api/products/", { method: "POST", body, isFormData }),
  updateProduct: (id, body, isFormData = false) =>
    apiRequest(`/api/products/${id}/`, { method: "PUT", body, isFormData }),
  deleteProduct: (id) =>
    apiRequest(`/api/products/${id}/`, { method: "DELETE" }),
  bulkProductAction: (body) =>
    apiRequest("/api/products/bulk/", { method: "POST", body }),
  generateAiMetadata: (body) =>
    apiRequest("/api/ai/generate-metadata/", { method: "POST", body }),

  getProductImages: (productId) =>
    apiRequest(`/api/products/${productId}/images/`),
  uploadProductImage: (productId, formData) =>
    apiRequest(`/api/products/${productId}/images/`, {
      method: "POST",
      body: formData,
      isFormData: true
    }),
  deleteProductImage: (imageId) =>
    apiRequest(`/api/images/${imageId}/`, { method: "DELETE" }),

  getProductVariants: (productId) =>
    apiRequest(`/api/products/${productId}/variants/?all=true`),
  createVariant: (productId, body) =>
    apiRequest(`/api/products/${productId}/variants/`, { method: "POST", body }),
  updateVariant: (variantId, body) =>
    apiRequest(`/api/variants/${variantId}/`, { method: "PUT", body }),
  deleteVariant: (variantId) =>
    apiRequest(`/api/variants/${variantId}/`, { method: "DELETE" }),
  uploadVariantImage: (variantId, formData) =>
    apiRequest(`/api/variants/${variantId}/images/`, {
      method: "POST",
      body: formData,
      isFormData: true
    }),
  deleteVariantImage: (imageId) =>
    apiRequest(`/api/variant-images/${imageId}/`, { method: "DELETE" }),

  // Orders & Returns
  getOrders: (params = {}) => apiRequest(`/api/orders/${qs(params)}`),
  createOrder: (body) => apiRequest("/api/orders/", { method: "POST", body }),
  updateOrder: (orderId, body) =>
    apiRequest(`/api/orders/${orderId}/`, { method: "PATCH", body }),
  cancelOrder: (orderId, body) =>
    apiRequest(`/api/orders/${orderId}/cancel/`, { method: "POST", body }),
  resendOrderWhatsApp: (orderId) =>
    apiRequest(`/api/orders/${orderId}/resend-whatsapp/`, { method: "POST", body: {} }),
  getReturns: (params = {}) => apiRequest(`/api/admin/returns/${qs(params)}`),
  actionReturn: (returnId, body) =>
    apiRequest(`/api/admin/returns/${returnId}/action/`, { method: "POST", body }),

  // Customers, Loyalty & Reviews
  getCustomers: (params = {}) => apiRequest(`/api/customers/${qs(params)}`),
  createCustomer: (body) => apiRequest("/api/customers/", { method: "POST", body }),
  getCustomer: (id) => apiRequest(`/api/customers/${id}/`),
  updateCustomer: (id, body) =>
    apiRequest(`/api/customers/${id}/`, { method: "PATCH", body }),
  deleteCustomer: (id) =>
    apiRequest(`/api/customers/${id}/`, { method: "DELETE" }),
  getLoyaltyAccounts: (params = {}) =>
    apiRequest(`/api/admin/loyalty/accounts/${qs(params)}`),
  adjustLoyaltyPoints: (body) =>
    apiRequest("/api/admin/loyalty/adjust/", { method: "POST", body }),
  getReviews: (params = {}) => apiRequest(`/api/admin/reviews/${qs(params)}`),
  moderateReview: (reviewId, body) =>
    apiRequest(`/api/admin/reviews/${reviewId}/`, { method: "PATCH", body }),
  deleteReview: (reviewId) =>
    apiRequest(`/api/admin/reviews/${reviewId}/`, { method: "DELETE" }),

  // Marketing & CMS
  getOffers: () => apiRequest("/api/offers/?all=true"),
  createOffer: (body, isFormData = false) =>
    apiRequest("/api/offers/", { method: "POST", body, isFormData }),
  updateOffer: (id, body, isFormData = false) =>
    apiRequest(`/api/offers/${id}/`, { method: "PUT", body, isFormData }),
  deleteOffer: (id) => apiRequest(`/api/offers/${id}/`, { method: "DELETE" }),

  getPromotions: () => apiRequest("/api/promotions/"),
  createPromotion: (body) => apiRequest("/api/promotions/", { method: "POST", body }),
  updatePromotion: (id, body) =>
    apiRequest(`/api/promotions/${id}/`, { method: "PUT", body }),
  deletePromotion: (id) =>
    apiRequest(`/api/promotions/${id}/`, { method: "DELETE" }),

  getPromoCodes: () => apiRequest("/api/promo-codes/"),
  createPromoCode: (body) => apiRequest("/api/promo-codes/", { method: "POST", body }),
  updatePromoCode: (id, body) =>
    apiRequest(`/api/promo-codes/${id}/`, { method: "PATCH", body }),
  deletePromoCode: (id) =>
    apiRequest(`/api/promo-codes/${id}/`, { method: "DELETE" }),
  getMarketingAnalytics: () => apiRequest("/api/admin/marketing/analytics/"),

  getBanners: () => apiRequest("/api/banners/?all=true"),
  createBanner: (body, isFormData = false) =>
    apiRequest("/api/banners/", { method: "POST", body, isFormData }),
  updateBanner: (id, body, isFormData = false) =>
    apiRequest(`/api/banners/${id}/`, { method: "PATCH", body, isFormData }),
  deleteBanner: (id) => apiRequest(`/api/banners/${id}/`, { method: "DELETE" }),
  reorderBanners: (orders) =>
    apiRequest("/api/banners/reorder/", { method: "POST", body: orders }),

  getHeroProducts: () => apiRequest("/api/hero-products/"),
  bulkSaveHeroProducts: (items) =>
    apiRequest("/api/hero-products/bulk/", { method: "PUT", body: { items } }),
  deleteHeroProduct: (id) =>
    apiRequest(`/api/hero-products/${id}/`, { method: "DELETE" }),

  getHomepage: () => apiRequest("/api/admin/homepage/"),
  saveHomepageDraft: (sections) =>
    apiRequest("/api/admin/homepage/draft/", { method: "PUT", body: { sections } }),
  publishHomepage: (body = {}) =>
    apiRequest("/api/admin/homepage/publish/", { method: "POST", body }),
  restoreHomepage: () =>
    apiRequest("/api/admin/homepage/restore/", { method: "POST", body: {} }),
  uploadHomepageImage: (formData) =>
    apiRequest("/api/admin/homepage/upload-image/", {
      method: "POST",
      body: formData,
      isFormData: true
    }),

  // Branches & Contact Messages
  getBranches: () => apiRequest("/api/branches/?all=true"),
  createBranch: (body, isFormData = false) =>
    apiRequest("/api/branches/", { method: "POST", body, isFormData }),
  updateBranch: (id, body, isFormData = false) =>
    apiRequest(`/api/branches/${id}/`, { method: "PATCH", body, isFormData }),
  deleteBranch: (id) => apiRequest(`/api/branches/${id}/`, { method: "DELETE" }),

  getContactMessages: (params = {}) => apiRequest(`/api/contact/${qs(params)}`),
  updateContactMessage: (id, body) =>
    apiRequest(`/api/contact/${id}/`, { method: "PATCH", body }),
  deleteContactMessage: (id) =>
    apiRequest(`/api/contact/${id}/`, { method: "DELETE" }),
  replyContactMessage: (id, body) =>
    apiRequest(`/api/contact/${id}/reply/`, { method: "POST", body }),

  // AI Catalogue, Question Flows, Analytics & Governance
  bulkImportProducts: (body, isFormData = false) =>
    apiRequest("/api/ai/imports/", { method: "POST", body, isFormData }),
  getIngestionJobs: () => apiRequest("/api/ai/ingestion-jobs/"),
  enqueueIngestionJob: (body) =>
    apiRequest("/api/ai/ingestion-jobs/", { method: "POST", body }),
  retryIngestionJob: (jobId) =>
    apiRequest(`/api/ai/ingestion-jobs/${jobId}/retry/`, { method: "POST", body: {} }),
  getProductAiProfile: (productId) =>
    apiRequest(`/api/ai/products/${productId}/profile/`),
  updateProductAiProfile: (productId, body) =>
    apiRequest(`/api/ai/products/${productId}/profile/`, { method: "PUT", body }),
  getMatchingRules: () => apiRequest("/api/ai/matching-rules/"),
  createMatchingRule: (body) =>
    apiRequest("/api/ai/matching-rules/", { method: "POST", body }),
  getAiConfiguration: () => apiRequest("/api/ai/configuration/"),

  getQuestionFlows: () => apiRequest("/api/admin/question-flows/"),
  createQuestionFlow: (body) =>
    apiRequest("/api/admin/question-flows/", { method: "POST", body }),
  getQuestionFlow: (flowId) => apiRequest(`/api/admin/question-flows/${flowId}/`),
  updateQuestionFlow: (flowId, body) =>
    apiRequest(`/api/admin/question-flows/${flowId}/`, { method: "PATCH", body }),
  createQuestionNode: (flowId, body) =>
    apiRequest(`/api/admin/question-flows/${flowId}/nodes/`, { method: "POST", body }),
  updateQuestionNode: (flowId, nodeKey, body) =>
    apiRequest(`/api/admin/question-flows/${flowId}/nodes/${nodeKey}/`, {
      method: "PUT",
      body
    }),
  deleteQuestionNode: (flowId, nodeKey, revision) =>
    apiRequest(`/api/admin/question-flows/${flowId}/nodes/${nodeKey}/?revision=${revision}`, {
      method: "DELETE"
    }),
  actionQuestionFlow: (flowId, body) =>
    apiRequest(`/api/admin/question-flows/${flowId}/actions/`, { method: "POST", body }),
  previewQuestionFlow: (flowId, body) =>
    apiRequest(`/api/admin/question-flows/${flowId}/preview/`, { method: "POST", body }),

  getRecommendationAnalytics: (params = {}) =>
    apiRequest(`/api/admin/recommendations/analytics/${qs(params)}`),
  getAiUsage: (params = {}) => apiRequest(`/api/admin/ai/usage/${qs(params)}`),
  getAiBudget: () => apiRequest("/api/admin/ai/budget/"),
  updateAiBudget: (body) =>
    apiRequest("/api/admin/ai/budget/", { method: "PATCH", body })
};
