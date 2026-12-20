import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { api } from "../api/endpoints";
import { useStore } from "../context/StoreContext";
import { ArrowLeftIcon, ArrowRightIcon, StarIcon } from "../components/Icons";

export default function Testimonials() {
  const { products } = useStore();
  const [reviews, setReviews] = useState([]);
  const ids = products.filter((p) => p.review_count > 0).slice(0, 4).map((p) => p.id).join(",");
  useEffect(() => {
    let active = true;
    setReviews([]);
    if (!ids) return;
    Promise.allSettled(ids.split(",").map((id) => api.getProductReviews(id, { page_size: 3 })))
      .then((responses) => {
        if (!active) return;
        setReviews(responses.flatMap(({ value }) => value?.results || [])
          .filter((review) => review.comment?.trim() && review.rating >= 1 && review.rating <= 5));
      });
    return () => { active = false; };
  }, [ids]);

  return reviews.length ? <ReviewCarousel reviews={reviews} /> : null;
}

function ReviewCarousel({ reviews }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const slideRef = useRef(null);
  const touchStartX = useRef(0);

  const nextTestimonial = useCallback(() => {
    setIndex((prev) => (prev + 1 >= reviews.length ? 0 : prev + 1));
  }, [reviews]);

  const prevTestimonial = useCallback(() => {
    setIndex((prev) => (prev - 1 < 0 ? reviews.length - 1 : prev - 1));
  }, [reviews]);

  useEffect(() => {
    if (paused || reviews.length < 2) return undefined;
    const timer = setInterval(nextTestimonial, 6000);
    return () => clearInterval(timer);
  }, [paused, nextTestimonial, reviews.length]);

  useEffect(() => {
    if (slideRef.current) {
      gsap.fromTo(
        slideRef.current,
        { opacity: 0, y: 40 },
        { opacity: 1, y: 0, duration: 0.65, clearProps: "opacity,transform" }
      );
    }
  }, [index]);

  const item = reviews[index];

  return (
    <section className="testimonials">
      <div className="container">
        <h2 className="section-title">
          Kind Words,
          <br />
          Beautiful Moments.
        </h2>

        <div className="testimonial-slider">
          <div
            className="testimonial-stage"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onTouchStart={(e) => {
              touchStartX.current = e.touches[0].clientX;
            }}
            onTouchEnd={(e) => {
              const diff = touchStartX.current - e.changedTouches[0].clientX;
              if (diff > 50) nextTestimonial();
              if (diff < -50) prevTestimonial();
            }}
          >
            <button
              type="button"
              className="testimonial-prev"
              style={{ display: "inline-flex", alignItems: "center", justifyContent: "center" }}
              aria-label="Previous testimonial"
              onClick={prevTestimonial}
            >
              <ArrowLeftIcon size={18} />
            </button>

            <div className="testimonial-content">
              <div className="testimonial-slide" ref={slideRef}>
                <div className="testimonial-stars" style={{ display: "flex", justifyContent: "center", gap: "4px" }}>
                  {Array.from({ length: item.rating }, (_, n) => (
                    <StarIcon key={n} filled size={18} />
                  ))}
                </div>
                <p className="testimonial-text">&quot;{item.comment}&quot;</p>
                <h4>{item.customer_name || "Customer"}</h4>
                {item.is_verified_purchase && <small>Verified purchase</small>}
              </div>
            </div>

            <button
              type="button"
              className="testimonial-next"
              style={{ display: "inline-flex", alignItems: "center", justifyContent: "center" }}
              aria-label="Next testimonial"
              onClick={nextTestimonial}
            >
              <ArrowRightIcon size={18} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
