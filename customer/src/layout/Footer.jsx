import { FOOTER_LINKS } from "../data/storeData";
import { useStore } from "../context/StoreContext";

export default function Footer() {
  const { country, navigate } = useStore();

  return (
    <footer className="footer" id="footer">
      <div className="container">
        <div className="footer-logo">MAGIX BOX</div>

        <p>Make Every Moment Magical.</p>

        <div className="footer-links">
          {FOOTER_LINKS.map((link) => (
            <a
              key={link.label}
              href={link.href}
              onClick={(e) => {
                e.preventDefault();
                navigate(link.href);
              }}
            >
              {link.label}
            </a>
          ))}
        </div>

        <div className="footer-country">{country}</div>
      </div>
    </footer>
  );
}
