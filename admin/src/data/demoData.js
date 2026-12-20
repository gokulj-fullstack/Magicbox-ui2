export const DEMO_DASHBOARD = {
  total_revenue: 148950,
  today_revenue: 12450,
  total_orders: 64,
  orders_today: 5,
  pending_orders: 7,
  total_customers: 42,
  total_products: 18,
  total_categories: 8,
  total_offers: 3,
  unread_messages: 2,
  low_stock_products: 2,
  out_of_stock_products: 1,
  monthly_revenue: [
    { month: "Jul", revenue: 18200, orders: 8 },
    { month: "Aug", revenue: 22400, orders: 10 },
    { month: "Sep", revenue: 26800, orders: 11 },
    { month: "Oct", revenue: 29500, orders: 13 },
    { month: "Nov", revenue: 24100, orders: 10 },
    { month: "Dec", revenue: 27950, orders: 12 }
  ],
  status_breakdown: [
    { order_status: "Pending", count: 7 },
    { order_status: "Confirmed", count: 11 },
    { order_status: "Shipped", count: 9 },
    { order_status: "Delivered", count: 37 }
  ],
  low_stock_list: [
    { id: 3, name: "Luxury Gift Hamper", available_stock: 4, stock_status: "Low Stock" }
  ],
  out_of_stock_list: [
    { id: 5, name: "Creative Kids Gift Set", available_stock: 0, stock_status: "Out of Stock" }
  ],
  top_selling_products: [
    { id: 1, name: "Smartwatch For Her", sold_count: 28, price: 2499 },
    { id: 2, name: "Elegant Necklace", sold_count: 21, price: 1799 },
    { id: 4, name: "Premium Wallet", sold_count: 19, price: 1499 }
  ],
  recent_orders: [
    { id: 101, order_number: "MB-20261215-000101", order_status: "Pending", payment_status: "Pending", total_amount: "2499.00" },
    { id: 100, order_number: "MB-20261215-000100", order_status: "Confirmed", payment_status: "Paid", total_amount: "4798.00" }
  ]
};

export const DEMO_CATEGORIES = [
  { id: 1, name: "The Art of Gifting", slug: "art-of-gifting", product_count: 4, children: [] },
  { id: 2, name: "Personalised Treasures", slug: "personalized", product_count: 3, children: [] },
  { id: 3, name: "Home & Living", slug: "home-living", product_count: 5, children: [] },
  { id: 4, name: "Lifestyle & Accessories", slug: "lifestyle", product_count: 6, children: [] }
];

export const DEMO_PRODUCTS = [
  { id: 1, name: "Smartwatch For Her", category: 4, category_name: "Lifestyle & Accessories", price: 2499, discount_price: 2199, available_stock: 18, stock_status: "In Stock", is_active: true, is_featured: true, occasion: "Birthday", tags: "fitness, watch, gift" },
  { id: 2, name: "Elegant Necklace", category: 2, category_name: "Personalised Treasures", price: 1799, discount_price: null, available_stock: 24, stock_status: "In Stock", is_active: true, is_featured: true, occasion: "Anniversary", tags: "jewellery, gold" },
  { id: 3, name: "Luxury Gift Hamper", category: 1, category_name: "The Art of Gifting", price: 2999, discount_price: 2599, available_stock: 4, stock_status: "Low Stock", is_active: true, is_featured: true, occasion: "Birthday", tags: "hamper, candle" },
  { id: 4, name: "Premium Wallet", category: 4, category_name: "Lifestyle & Accessories", price: 1499, discount_price: null, available_stock: 30, stock_status: "In Stock", is_active: true, is_featured: false, occasion: "Father's Day", tags: "leather, wallet" }
];

export const DEMO_ORDERS = [
  { id: 101, order_number: "MB-20261215-000101", order_status: "Pending", payment_status: "Pending", payment_method: "COD", total_amount: "2499.00", tracking_id: "", whatsapp_status: "Sent" },
  { id: 100, order_number: "MB-20261215-000100", order_status: "Delivered", payment_status: "Paid", payment_method: "COD", total_amount: "4798.00", tracking_id: "BLUEDART-9821", whatsapp_status: "Sent" }
];

export const DEMO_RETURNS = [
  { id: 1, order_number: "MB-20261215-000100", status: "requested", refund_amount: "1799.00", refund_status: "awaiting_receipt", reason: "Size/finish exchange requested" }
];

export const DEMO_CUSTOMERS = [
  { id: 1, name: "Emma R", email: "emma@example.com", total_orders: 3, total_spending: "7297.00", is_active: true },
  { id: 2, name: "Sophia M", email: "sophia@example.com", total_orders: 2, total_spending: "4498.00", is_active: true }
];

export const DEMO_LOYALTY = [
  { id: 1, customer: "Emma R (#1)", balance: 420, lifetime_earned: 620, lifetime_redeemed: 200 },
  { id: 2, customer: "Sophia M (#2)", balance: 190, lifetime_earned: 190, lifetime_redeemed: 0 }
];

export const DEMO_REVIEWS = [
  { id: 1, headline: "Beautiful packaging", rating: 5, moderation_status: "pending", comment: "Arrived gift-ready with a gorgeous ribbon." },
  { id: 2, headline: "Loved the necklace", rating: 5, moderation_status: "approved", comment: "Perfect anniversary gift with fast COD delivery." }
];

export const DEMO_BRANCHES = [
  { id: 1, name: "MAGIX BOX Chennai Flagship", address: "14 Khader Nawaz Khan Rd", city: "Chennai", state: "Tamil Nadu", pincode: "600006", phone: "+91 44 2833 4400", business_hours: "10:00 AM - 9:00 PM" }
];

export const DEMO_MESSAGES = [
  { id: 1, name: "James W", email: "james@example.com", subject: "Corporate Hampers", message: "Looking for 25 festive gift hampers for our team.", status: "unread", email_status: "PENDING" }
];

export const DEMO_MARKETING_ANALYTICS = {
  active_offers: 2,
  active_promo_codes: 2,
  total_redemptions: 19,
  total_discount_value: 8450
};

export const DEMO_OFFERS = [
  { id: 1, title: "Festive 15% Off Hampers", offer_type: "percentage", discount_percentage: 15, code: "", is_active: true },
  { id: 2, title: "Flat ₹300 Off Orders ₹2,500+", offer_type: "flat", discount_amount: 300, code: "GIFT300", is_active: true }
];

export const DEMO_PROMO_CODES = [
  { id: 1, code: "MAGIC15", discount_type: "percentage", discount_value: 15, min_cart_value: 999, current_usage_count: 14, is_active: true },
  { id: 2, code: "WELCOME200", discount_type: "flat", discount_value: 200, min_cart_value: 1499, current_usage_count: 5, is_active: true }
];

export const DEMO_PROMOTIONS = [
  { id: 1, name: "Winter Gifting Edit", description: "Curated seasonal hampers and jewellery highlights.", is_active: true }
];

export const DEMO_BANNERS = [
  { id: 1, title: "Curated Holiday Hampers", subtitle: "Complimentary satin ribbon wrapping on every box.", is_active: true }
];

export const DEMO_HOMEPAGE = {
  published_at: "2026-12-14T10:00:00Z",
  can_restore: true,
  draft_sections: [
    { id: "hero", type: "hero", title: "Hero Showcase", is_visible: true },
    { id: "collections", type: "collections", title: "Collections Grid", is_visible: true },
    { id: "products", type: "featured_products", title: "Featured Products", is_visible: true },
    { id: "occasions", type: "occasions", title: "Shop by Occasion", is_visible: true },
    { id: "promo", type: "promo_banner", title: "Promo Banner", is_visible: true },
    { id: "curator", type: "gift_curator", title: "AI Gift Curator", is_visible: true },
    { id: "benefits", type: "benefits", title: "Why Choose MAGIX BOX", is_visible: true },
    { id: "testimonials", type: "testimonials", title: "Customer Stories", is_visible: true },
    { id: "newsletter", type: "newsletter", title: "Newsletter", is_visible: true }
  ]
};

export const DEMO_JOBS = [
  { id: 12, job_type: "reindex", status: "completed", processed: 18, total: 18, failed: 0 }
];

export const DEMO_RULES = [
  { id: 1, name: "Boost Luxury Hampers for Anniversary", enabled: true, config: { requires: { occasion: "Anniversary" }, boost: 0.25 } }
];

export const DEMO_FLOWS = [
  { id: 1, key: "gift-default", name: "Default Gift Finder Flow", shopping_intent: "gift", version: 2, revision: 3, status: "published", is_active: true, nodes: [{ key: "recipient" }, { key: "occasion" }, { key: "budget" }, { key: "interest" }] }
];

export const DEMO_REC_ANALYTICS = {
  summary: { impressions: 1240, clicks: 318, add_to_cart: 94, attributed_revenue: 68400 }
};

export const DEMO_AI_USAGE = {
  summary: { monthly_cost: 142.5, daily_cost: 12.4 }
};

export const DEMO_AI_BUDGET = {
  monthly_budget: 2000,
  daily_budget: 250,
  bulk_indexing_budget: 500,
  hard_limit_enabled: true
};

export const DEMO_AUDIT_LOGS = [
  { id: 1, created_at: "2026-12-15 11:10", event_type: "LOGIN_SUCCESS", user_email: "admin@magicbox.com", status_result: "SUCCESS", action_details: "Admin session started" }
];

export const DEMO_SHOP_CONFIG = {
  gift_wrapping_enabled: true,
  gift_wrapping_price: 99,
  greeting_card_enabled: true,
  greeting_card_price: 49,
  greeting_card_max_chars: 250,
  scheduled_delivery_enabled: true,
  min_delivery_days: 1,
  max_delivery_days: 14,
  standard_shipping_fee: 99,
  free_shipping_threshold: 999,
  loyalty_enabled: true
};
