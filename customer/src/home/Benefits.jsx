import { useStore } from "../context/StoreContext";

export default function Benefits() {
  const { shopConfig } = useStore();
  const items = shopConfig.benefits;
  if (!Array.isArray(items) || !items.length) return null;

  return (
    <section className="benefits" id="benefits">
      <div className="container">
        <h2 className="section-title">Why Choose MAGIX BOX?</h2>

        <div className="benefit-grid">
          {items.map((benefit) => (
            <div key={benefit.title}>
              <h3>{benefit.title}</h3>
              <p>{benefit.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
