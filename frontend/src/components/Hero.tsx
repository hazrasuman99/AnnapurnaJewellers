// src/components/Hero.tsx
import React from "react";

const Hero = () => {
  return (
    <section className="relative bg-cover bg-center h-[500px]" style={{ backgroundImage: `url('/banner.jpg')` }}>
      <div className="absolute inset-0 bg-black bg-opacity-50 flex flex-col items-center justify-center text-white text-center px-4">
        <h1 className="text-4xl md:text-5xl font-bold mb-4">Discover Divine Elegance</h1>
        <p className="text-lg mb-6 max-w-xl">Pure Gold & Silver Ornaments for Every Occasion</p>
        <button className="bg-yellow-400 hover:bg-yellow-300 text-black font-semibold px-6 py-2 rounded-xl shadow-xl transition">
          Shop Now
        </button>
      </div>
    </section>
  );
};

export default Hero;
