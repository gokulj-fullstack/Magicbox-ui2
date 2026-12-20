import { useStore } from "../context/StoreContext";

export default function Occasions() {
  const { shopConfig, navigate } = useStore();
  const items = shopConfig.occasions;
  if (!Array.isArray(items) || !items.length) return null;

  return (
    <section className="occasions" id="occasions">
      <div className="container">
        <h2 className="section-title">
          Every Moment Deserves
          <br />
          A Little Magic
        </h2>

        <div className="occasion-grid">
          {items.map((occasion) => (
            <div
              key={occasion}
              onClick={() => navigate("/gift-finder")}
            >
              {occasion}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
