import { compact,useMedia } from "../layout/AppShell";
import { resolveMediaUrl } from "../api/client";
import { useStore } from "../context/StoreContext";

export default function Hero({ heroConfig = null, heroProduct = null }) {
  const { navigate } = useStore();

  const heroImage =
    resolveMediaUrl(heroConfig?.center_image || heroConfig?.image) ||
    resolveMediaUrl(heroProduct?.product_details?.main_image) ||
    "/images/hero/hero-family.webp";

  if (useMedia(compact)) return <section className="rail banners" aria-label="Gift inspiration">
    {[[heroImage,"Thoughtful gifts for every moment","Explore gifts","/collections"],
      ["/images/collections/gift-sets.webp","For the one who has everything","Ask AI Curator","/gift-finder"]].map(([src,title,label,path],i)=>
      <article key={path}>
        <img src={src} alt="" loading={i?"lazy":"eager"}/>
        <span>0{i+1} / 02</span><h1>{title}</h1>
        <button onClick={()=>navigate(path)}>{label} &rarr;</button>
      </article>)}
  </section>;

  return (
    <section className="hero">
      <div className="hero-bg">
        <img fetchPriority="high" src={heroImage} alt="Family enjoying gifts" />
        <div className="hero-scrim" />
      </div>

      <div className="container hero-center">
        <div className="hero-content">
          <span className="hero-label">PREMIUM GIFTING DESTINATION</span>

          <h1 className="hero-title">
            Thoughtful Gifts.
            <br />
            Extraordinary Moments.
          </h1>

          <p className="hero-description">
            Discover beautifully curated pieces and thoughtful surprises designed
            to make every moment unforgettable.
          </p>

          <div className="hero-buttons">
            <a
              href="/collections"
              className="btn-primary"
              onClick={(e) => {
                e.preventDefault();
                navigate("/collections");
              }}
            >
              Explore Collection
            </a>

            <a
              href="/gift-finder"
              className="btn-secondary hero-btn-outline"
              onClick={(e) => {
                e.preventDefault();
                navigate("/gift-finder");
              }}
            >
              Find Your Perfect Gift
            </a>
          </div>
        </div>
      </div>

      {heroProduct?.tagline && (
        <div className="hero-overlay-text">{heroProduct.tagline}</div>
      )}
    </section>
  );
}
