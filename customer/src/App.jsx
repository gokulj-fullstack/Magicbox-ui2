import { Suspense, lazy } from "react";
import { motion } from "framer-motion";
import AppShell, {compact,reduced,useMedia} from "./layout/AppShell";
import { useEffect, useState } from "react";
import { api } from "./api/endpoints";
import { AuthProvider } from "./context/AuthContext";
import { RealtimeProvider, useRealtime } from "./context/RealtimeContext";
import { StoreProvider, useStore } from "./context/StoreContext";
import Header from "./layout/Header";
import GiftAssistant from "./components/GiftAssistant";
import Hero from "./home/Hero";
import Collections from "./home/Collections";
import Products from "./components/Products";
import Occasions from "./home/Occasions";
import PromoBanner from "./home/PromoBanner";

import Benefits from "./home/Benefits";
import Testimonials from "./home/Testimonials";
import Newsletter from "./home/Newsletter";
import Footer from "./layout/Footer";
import SearchOverlay from "./overlays/SearchOverlay";
import MobileMenu from "./layout/MobileMenu";
import QuickViewModal from "./overlays/QuickViewModal";
import CheckoutModal from "./overlays/CheckoutModal";
import CountryToast from "./overlays/CountryToast";
const CartPage = lazy(() => import("./pages/CartPage"));
const WishlistPage = lazy(() => import("./pages/WishlistPage"));
const PageEffects = lazy(()=>import("./components/PageEffects"));

const CatalogPage = lazy(() => import("./pages/CatalogPage").then(m => ({default:m.default})));
const ProductDetailPage = lazy(() => import("./pages/ProductDetailPage").then(m => ({default:m.default})));
const ComparePage = lazy(() => import("./pages/ComparePage").then(m => ({default:m.default})));
const ContactPage = lazy(() => import("./pages/PublicPages").then(m => ({default:m.ContactPage})));
const OffersPage = lazy(() => import("./pages/PublicPages").then(m => ({default:m.OffersPage})));
const AuthPage = lazy(() => import("./pages/AuthPages").then(m => ({default:m.AuthPage})));
const PasswordResetPage = lazy(() => import("./pages/AuthPages").then(m => ({default:m.PasswordResetPage})));
const CustomerAccountPage = lazy(() => import("./pages/CustomerAccountPage").then(m => ({default:m.default})));
const OrderReceiptPage = lazy(() => import("./pages/CustomerAccountPage").then(m => ({default:m.OrderReceiptPage})));
function Offer({banner}) {
  const {navigate} = useStore();
  return <button className="offer" onClick={()=>navigate("/offers")}>{banner?.title || "Gifting offers"} &rarr;</button>;
}

function HomePage({ finderRef }) {
  const phone = useMedia(compact);
  const { isOnline } = useRealtime();
  const [heroConfig, setHeroConfig] = useState(null);
  const [activeBanner, setActiveBanner] = useState(null);
  const [heroProduct, setHeroProduct] = useState(null);
  const [hiddenSections, setHiddenSections] = useState({});

  useEffect(() => {
    if (!isOnline) return;
    Promise.allSettled([
      api.getHomepage(),
      api.getActiveBanners(),
      api.getActiveHeroProducts()
    ]).then(([hpRes, bRes, heroProdRes]) => {
      if (hpRes.status === "fulfilled" && hpRes.value) {
        const secs = hpRes.value.sections || [];
        const hiddenMap = {};
        secs.forEach((s) => {
          if (s.is_visible === false) {
            if (s.id) hiddenMap[s.id] = true;
            if (s.type) hiddenMap[s.type] = true;
          }
        });
        setHiddenSections(hiddenMap);
        const heroSection = secs.find((s) => s.id === "hero" || s.type === "hero");
        if (heroSection) setHeroConfig(heroSection);
      }
      if (bRes.status === "fulfilled" && Array.isArray(bRes.value) && bRes.value.length > 0) {
        setActiveBanner(bRes.value[0]);
      }
      if (
        heroProdRes.status === "fulfilled" &&
        Array.isArray(heroProdRes.value) &&
        heroProdRes.value.length > 0
      ) {
        setHeroProduct(heroProdRes.value[0]);
      }
    });
  }, [isOnline]);

  return (
    <>
      {!hiddenSections.hero && <Hero heroConfig={heroConfig} heroProduct={heroProduct} />}
      {!hiddenSections.collections && <Collections />}
      {!hiddenSections.products && !hiddenSections.featured_products && <Products />}
      {!hiddenSections.occasions && <Occasions />}
      {!hiddenSections.promo && !hiddenSections.promo_banner && (phone ? <Offer banner={activeBanner}/> : <PromoBanner banner={activeBanner} />)}
      {!phone && !hiddenSections.curator && !hiddenSections.gift_curator && <div ref={finderRef} />}
      {!hiddenSections.benefits && !hiddenSections.store_benefits && <Benefits />}
      {!phone && !hiddenSections.testimonials && <Testimonials />}
      {!hiddenSections.newsletter && <Newsletter />}
    </>
  );
}

function AppContent() {
  const { route } = useStore();
  const phone = useMedia(compact);
  const calm = useMedia(reduced);
  const pathname = route.split("?")[0];
  const [finderSlot, setFinderSlot] = useState(null);
  const finderPage = pathname === "/gift-finder" || pathname === "/ai-concierge";

  const renderPage = () => {
    if (pathname === "/cart") return <CartPage />;
    if (pathname === "/wishlist") return <WishlistPage />;
    if (pathname === "/collections") return <CatalogPage />;
    if (pathname.startsWith("/products/")) {
      return <ProductDetailPage slugOrId={decodeURIComponent(pathname.replace("/products/", ""))} />;
    }
    if (pathname === "/compare") return <ComparePage />;
    if (finderPage) {
      return <div ref={setFinderSlot} />;
    }
    if (pathname === "/offers") return <OffersPage />;
    if (pathname === "/stores" || pathname === "/contact") return <ContactPage />;
    if (pathname === "/login") return <AuthPage initialMode="login" />;
    if (pathname === "/register") return <AuthPage initialMode="register" />;
    if (pathname === "/forgot-password") return <PasswordResetPage mode="forgot" />;
    if (pathname === "/reset-password") return <PasswordResetPage mode="reset" />;
    if (pathname === "/account") return <CustomerAccountPage />;
    if (pathname.startsWith("/orders/")) {
      return <OrderReceiptPage orderNumber={decodeURIComponent(pathname.replace("/orders/", ""))} />;
    }
    return <HomePage finderRef={setFinderSlot} />;
  };

  return (
    <>
      {!phone && !calm && <Suspense fallback={null}><PageEffects route={route} /></Suspense>}
      <AppShell />
      <Header />
      <motion.main key={route} initial={{opacity:calm?1:0.7}} animate={{opacity:1}} transition={{duration:0.14}}><Suspense fallback={<p role="status">Loading…</p>}>{renderPage()}</Suspense></motion.main>
      <Footer />

      <SearchOverlay />
      <MobileMenu />
      <QuickViewModal />
      <CheckoutModal />
      <CountryToast />
      <GiftAssistant slot={finderSlot} fullPage={finderPage} />
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <RealtimeProvider>
        <StoreProvider>
          <AppContent />
        </StoreProvider>
      </RealtimeProvider>
    </AuthProvider>
  );
}
