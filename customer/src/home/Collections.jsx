import { resolveMediaUrl } from "../api/client";
import { useStore } from "../context/StoreContext";
import { collectionImage } from "../data/storeData";

export default function Collections() {
  const { categories, navigate } = useStore();

  const items = categories.slice(0, 8).map((category) => ({
    id: category.id || category.slug,
    slug: category.slug,
    title: category.name || category.title,
    image: resolveMediaUrl(collectionImage(category)) || collectionImage({ slug: category.slug })
  }));

  if (!items.length) return null;
  return (
    <section className="collections" id="collections">
      <div className="container">
        <h2 className="section-title">Discover Your Kind of Magic.</h2>

        <div className="collection-grid rail">
          {items.map((collection) => (
            <button
              className="collection-card"
              key={collection.id}
              onClick={() =>
                navigate(`/collections?category=${encodeURIComponent(collection.slug)}`)
              }
            >
              <img loading="lazy" decoding="async" src={collection.image} alt={collection.title}
                onError={({ currentTarget }) => {
                  const fallback = collectionImage({ slug: collection.slug });
                  const placeholder = collectionImage({});
                  const failed = currentTarget.getAttribute("src");
                  if (failed !== placeholder) {
                    currentTarget.src = failed === fallback ? placeholder : fallback;
                  }
                }}
              />
              <div className="overlay">{collection.title}</div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
