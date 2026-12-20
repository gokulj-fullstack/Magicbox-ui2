import { resolveMediaUrl } from "../api/client";
import { useStore } from "../context/StoreContext";

export default function PromoBanner({ banner = null }) {
  const { navigate } = useStore();

  const title = banner?.title || "Make Someone's Day\nExtraordinary.";
  const subtitle =
    banner?.subtitle ||
    "Thoughtful details. Beautiful discoveries. Gifts that create lasting memories.";
  const buttonText = banner?.button_text || "Explore Collection";
  const buttonLink = banner?.button_link || "/collections";
  const bgImage = resolveMediaUrl(banner?.image || banner?.image_url);

  return (
    <section
      className="promo-banner"
      style={
        bgImage
          ? {
              backgroundImage: `linear-gradient(rgba(101, 30, 50, 0.72), rgba(101, 30, 50, 0.72)), url("${bgImage}")`,
              backgroundSize: "cover",
              backgroundPosition: "center"
            }
          : undefined
      }
    >
      <div className="container">
        <div className="promo-content">
          <h2 style={{ whiteSpace: "pre-line" }}>{title}</h2>

          <p>{subtitle}</p>

          <a
            href={buttonLink}
            className="btn-primary"
            onClick={(e) => {
              if (buttonLink.startsWith("/")) {
                e.preventDefault();
                navigate(buttonLink);
              }
            }}
          >
            {buttonText}
          </a>
        </div>
      </div>
    </section>
  );
}
