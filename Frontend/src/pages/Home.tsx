import HeroSection from "../components/HeroSection";
import TrustStrip from "../components/TrustStrip";
import FeaturedCollections from "../components/FeaturedCollections";
import PopularProducts from "../components/PopularProducts";
import OurStory from "../components/OurStory";
import WhyChooseUs from "../components/WhyChooseUs";
import BrandMoment from "../components/BrandMoment";
import Testimonials from "../components/Testimonials";
import JewelleryEducation from "../components/JewelleryEducation";
import VisitStore from "../components/VisitStore";
import OccasionCollections from "../components/OccasionCollections";
import SupportSection from "../components/SupportSection";
import BrandPromise from "../components/BrandPromise";
import Footer from "../components/Footer";

const Home = () => {
  return (
    <div className="animate-fadeIn">
      <HeroSection />
      <TrustStrip />
      <FeaturedCollections />
      <PopularProducts />
      <OurStory />
      <WhyChooseUs />
      <BrandMoment />
      <Testimonials />
      <JewelleryEducation />
      <VisitStore />
      <OccasionCollections />
      <SupportSection />
      {/* <BrandPromise /> */}
      <Footer />
    </div>
  );
};

export default Home;

// // Replace the above code only of needed
// import React from "react";
// import Hero from "../components/HeroSection";
// import ProductGrid from "../components/ProductGrid";

// const Home = () => {
//   return (
//     <div>
//       <Hero />
//       <ProductGrid />
//     </div>
//   );
// };

// export default Home;
