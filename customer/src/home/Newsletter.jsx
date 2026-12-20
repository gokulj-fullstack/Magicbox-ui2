import { useStore } from "../context/StoreContext";

export default function Newsletter() {
  const { navigate } = useStore();
  return (
    <section className="newsletter" id="newsletter">
      <div className="container">
        <h2 className="section-title">A Little Magic for Less</h2>
        <button type="button" className="btn-primary" onClick={() => navigate("/offers")}>
          View current offers
        </button>
      </div>
    </section>
  );
}
