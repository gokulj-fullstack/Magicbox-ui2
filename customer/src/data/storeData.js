export const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Shop", href: "/collections" },
  { label: "Offers", href: "/offers" },
  { label: "Contact", href: "/contact" }
];

export const FOOTER_LINKS = [
  { label: "Shop", href: "/collections" },
  { label: "Gift Finder", href: "/gift-finder" },
  { label: "Compare", href: "/compare" },
  { label: "Offers", href: "/offers" },
  { label: "Contact", href: "/contact" }
];

// Matches the shop-config payload so the source can change independently of the UI.
const homeContent = {
  occasions: [
    "Birthday", "Anniversary", "Wedding", "Valentine's Day", "Christmas",
    "Mother's Day", "Father's Day", "Baby Shower", "Housewarming", "Thank You",
    "Just Because"
  ],
  benefits: [
    { title: "Thoughtfully Curated", description: "Handpicked gift selections." },
    { title: "Beautiful Discoveries", description: "Unique products worth sharing." },
    { title: "Effortless Shopping", description: "Simple premium experience." },
    { title: "Seamless Experience", description: "Anywhere anytime gifting." }
  ]
};

export function getShopSettings(settings = {}) {
  return { ...SHOP_CONFIG_FALLBACK, ...settings, ...homeContent };
}

export const SHOP_CONFIG_FALLBACK = {
  gift_wrapping_enabled: true,
  gift_wrapping_price: 99,
  greeting_card_enabled: true,
  greeting_card_price: 49,
  greeting_card_max_chars: 250,
  scheduled_delivery_enabled: true,
  min_delivery_days: 1,
  max_delivery_days: 14,
  daily_delivery_capacity: 50,
  standard_shipping_fee: 99,
  free_shipping_threshold: 999,
  loyalty_enabled: true,
  points_per_currency: 0.1,
  redemption_conversion_rate: 1,
  min_redemption_points: 50,
  max_redemption_percent_per_order: 25
};

export const CATEGORIES_FALLBACK = [
  {
    id: 1,
    name: "The Art of Gifting",
    slug: "art-of-gifting",
    image: "/images/collections/art-of-gifting.webp",
    children: []
  },
  {
    id: 2,
    name: "Personalised Treasures",
    slug: "personalized",
    image: "/images/collections/personalized.webp",
    children: []
  },
  {
    id: 3,
    name: "Home & Living",
    slug: "home-living",
    image: "/images/collections/home-living.webp",
    children: []
  },
  {
    id: 4,
    name: "Lifestyle & Accessories",
    slug: "lifestyle",
    image: "/images/collections/lifestyle.webp",
    children: []
  },
  {
    id: 5,
    name: "Plush & Soft Toys",
    slug: "plush",
    image: "/images/collections/plush.webp",
    children: []
  },
  {
    id: 6,
    name: "Curated Gift Sets",
    slug: "gift-sets",
    image: "/images/collections/gift-sets.webp",
    children: []
  },
  {
    id: 7,
    name: "Everyday Essentials",
    slug: "essentials",
    image: "/images/collections/essentials.webp",
    children: []
  },
  {
    id: 8,
    name: "Special Finds",
    slug: "special-finds",
    image: "/images/collections/special-finds.webp",
    children: []
  }
];

const imagesBySlug = new Map(CATEGORIES_FALLBACK.map(({ slug, image }) => [slug, image]));

// The live catalogue uses a different slug for Plush & Soft Toys.
imagesBySlug.set("soft-toys", imagesBySlug.get("plush"));

export function collectionImage(category) {
  const image = typeof category.image === "string" ? category.image.trim() : "";
  return image || imagesBySlug.get(category.slug) || "/images/collection-default.svg";
}
