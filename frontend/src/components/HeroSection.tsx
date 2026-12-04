import { Link } from "react-router-dom";
import { imageDepth, buttonGlow } from "../styles/motion";

const HeroSection = () => {
  return (
    <section className="relative min-h-[90vh] overflow-hidden">
      {/* Background Image */}
      <div
        className={`absolute inset-0 bg-cover bg-center ${imageDepth}`}
        style={{
          backgroundImage: "url('/banner.jpg')",
        }}
      />

      {/* Gradient Overlay */}
      <div className="hero-overlay absolute inset-0 bg-gradient-to-b from-black/60 via-black/40 to-black/70" />

      {/* Content */}
      <div className="relative z-10 flex flex-col items-center justify-center text-center text-white px-6 min-h-[90vh]">
        {/* Small Tagline */}
        <p
          className="
            hero-tagline
            uppercase tracking-widest text-sm mb-4
            text-[color:var(--accent)]
          "
        >
          Since Tradition Meets Trust
        </p>

        {/* Main Heading */}
        <h1 className="hero-heading text-4xl md:text-6xl font-bold leading-tight max-w-4xl mb-6">
          <span className="hero-line">Jewellery That Becomes</span>
          <br />
          <span className="hero-line">Part of Your Story</span>
        </h1>

        {/* Sub Heading */}
        <p className="hero-subtitle text-lg md:text-xl max-w-2xl mb-10 text-gray-200">
          Discover handcrafted gold, silver & diamond ornaments designed to
          celebrate life’s most meaningful moments.
        </p>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row gap-4">
          <Link
            to="/products"
            className={`
              hero-cta
              relative overflow-hidden
              bg-[color:var(--accent)] text-white
              px-8 py-3 rounded-full
              transition-all duration-300
              text-center
              ${buttonGlow}
            `}
          >
            Explore Collection
          </Link>

          <Link
            to="/contact"
            className={`
              hero-cta
              relative overflow-hidden
              bg-[color:var(--accent)] text-white
              px-8 py-3 rounded-full
              transition-all duration-300
              text-center
              ${buttonGlow}
            `}
          >
            Visit Our Store
          </Link>
        </div>
      </div>

      {/* Scroll Indicator */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-white/70 text-sm">
        ↓ Scroll to explore
      </div>
    </section>
  );
};

export default HeroSection;

// Replace the above code only of needed
// src/components/Hero.tsx
// import React from "react";

// const Hero = () => {
//   return (
//     <section
//       className="relative bg-cover bg-center h-[500px]"
//       style={{ backgroundImage: `url('/banner.jpg')` }}
//     >
//       <div className="absolute inset-0 bg-black bg-opacity-50 flex flex-col items-center justify-center text-white text-center px-4">
//         <h1 className="text-4xl md:text-5xl font-bold mb-4">
//           Discover Divine Elegance
//         </h1>
//         <p className="text-lg mb-6 max-w-xl">
//           Pure Gold & Silver Ornaments for Every Occasion
//         </p>
//         <button className="bg-yellow-400 hover:bg-yellow-300 text-black font-semibold px-6 py-2 rounded-xl shadow-xl transition">
//           Shop Now
//         </button>
//       </div>
//     </section>
//   );
// };

// export default Hero;
