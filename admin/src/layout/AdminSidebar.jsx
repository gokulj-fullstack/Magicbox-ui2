export const ADMIN_NAV_GROUPS = [
  {
    group: "Overview",
    items: [
      { key: "overview", label: "Dashboard", desc: "Revenue, orders & live stock alerts" }
    ]
  },
  {
    group: "Catalog & Stock",
    items: [
      { key: "products", label: "Products & Variants", desc: "Manage items, colors, stock & AI Magic Fill" },
      { key: "categories", label: "Categories", desc: "Organize collections & sub-categories" },
      { key: "bulk-import", label: "Bulk Import", desc: "Upload products from CSV or Excel" }
    ]
  },
  {
    group: "Orders & Customers",
    items: [
      { key: "orders", label: "Orders & Fulfillment", desc: "Update order status, tracking & WhatsApp" },
      { key: "returns", label: "Returns & Refunds", desc: "Review return requests & refund amounts" },
      { key: "customers", label: "Customers", desc: "View buyers, status & order history" },
      { key: "loyalty", label: "Loyalty Points", desc: "Check balances & adjust reward points" },
      { key: "reviews", label: "Customer Reviews", desc: "Approve or hide submitted reviews" },
      { key: "messages", label: "Contact Inbox", desc: "Read & reply to customer inquiries" },
      { key: "branches", label: "Store Locations", desc: "Manage physical stores & hours" }
    ]
  },
  {
    group: "Marketing & Website",
    items: [
      { key: "offers", label: "Offers & Promo Codes", desc: "Manage storefront deals and checkout coupon codes" },
      { key: "campaigns", label: "Hero & Campaign Banners", desc: "Manage landing page banners, hero spotlight & campaigns" },
      { key: "homepage", label: "Homepage Builder", desc: "Show/hide landing page sections & upload hero photos" }
    ]
  },
  {
    group: "System",
    items: [
      { key: "shop-settings", label: "Store Settings", desc: "Shipping fees, gift wrap & delivery days" },
      { key: "audit-logs", label: "Security & Audit Logs", desc: "Login history, admin logs & TOTP MFA" }
    ]
  }
];

export function findNavMeta(key) {
  for (const g of ADMIN_NAV_GROUPS) {
    const found = g.items.find((i) => i.key === key);
    if (found) return { ...found, group: g.group };
  }
  return { key: "overview", label: "Dashboard", desc: "", group: "Overview" };
}

export default function AdminSidebar({ activeKey, onSelect, isOpen, onClose }) {
  return (
    <>
      <div
        className={`admin-sidebar-backdrop${isOpen ? " open" : ""}`}
        onClick={onClose}
      />

      <aside className={`admin-sidebar${isOpen ? " open" : ""}`}>
        <div className="admin-brand">
          <div className="admin-brand-title">MAGIX BOX</div>
          <div className="admin-brand-sub">Admin Operations Studio</div>
        </div>

        <nav className="admin-nav-groups" aria-label="Admin sections">
          {ADMIN_NAV_GROUPS.map((grp) => (
            <div key={grp.group}>
              <div className="admin-nav-group-label">{grp.group}</div>
              <div className="admin-nav-list">
                {grp.items.map((item) => (
                  <button
                    type="button"
                    key={item.key}
                    className={`admin-nav-item${activeKey === item.key ? " active" : ""}`}
                    onClick={() => {
                      onSelect(item.key);
                      onClose();
                    }}
                  >
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}
