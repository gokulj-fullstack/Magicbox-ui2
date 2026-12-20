import { useStore } from "../context/StoreContext";
import "../styles/shopping.css";

export function StoreLink({ href, children, ...props }) {
  const { navigate } = useStore();
  return <a {...props} href={href} onClick={event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    navigate(href);
  }}>{children}</a>;
}

function EmptyCollection({ saved }) {
  return (
    <div className="empty-collection">
      <svg viewBox="0 0 200 150" aria-hidden="true" fill="none" strokeWidth="3" strokeLinejoin="round">
        <circle cx="100" cy="76" r="70" fill="#f5e8d7"/>
        <path stroke="#bc9659" strokeLinecap="round" d="M29 36v16m-8-8h16m133 40v22m-11-11h22M148 14v12m-6-6h12"/>
        <g stroke="currentColor">
          {saved ? <>
            <path fill="#fffaf4" d="M50 61a27 27 0 0 1 50-14 27 27 0 0 1 50 14c0 21-22 42-50 61-28-19-50-40-50-61Z"/>
            <path fill="#d8b679" d="M75 73h50v10H75zm4 10h42v21H79z"/>
            <path d="M100 104V73c-27 0-19-22-9-13l9 13 9-13c10-9 18 13-9 13"/>
          </> : <>
            <path fill="#fffcf7" d="M61 53h78l7 68H54z"/>
            <path strokeLinecap="round" d="M82 60V44a18 18 0 0 1 36 0v16"/>
            <path fill="#d8b679" d="M100 101 84 86a10 10 0 0 1 16-12 10 10 0 0 1 16 12Z"/>
          </>}
        </g>
      </svg>
      <h2>{saved ? "Your Wishlist is Empty" : "Your Cart is Waiting!"}</h2>
      <p>{saved ? "Save your favourite gifts and find them here whenever you need them." : "Looks like you haven't added anything yet."}</p>
      <StoreLink className="shop-primary" href="/collections">{saved ? "Discover Gifts" : "Explore Gifts"}</StoreLink>
    </div>
  );
}

export default function ShoppingPage({ saved = false, children }) {
  const { bagCount, wishlist } = useStore();
  const count = saved ? wishlist.length : bagCount;
  const label = saved ? "Wishlist" : "Shopping Cart";
  return (
    <div className="shopping-page">
      <div className="container">
        <nav aria-label="Breadcrumb" className="shopping-trail">
          <StoreLink href="/">Home</StoreLink><span aria-hidden="true">›</span>
          <span aria-current="page">{label}</span>
        </nav>
        <div className="shopping-title">
          <h1>Your {label}</h1>
          <span aria-live="polite">{count} {saved ? "saved product" : "item"}{count === 1 ? "" : "s"}</span>
        </div>
        {count ? children : <EmptyCollection saved={saved}/>}
      </div>
    </div>
  );
}
