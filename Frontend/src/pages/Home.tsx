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
import FestiveHero from "../components/experience/FestiveHero";
import FestiveCards from "../components/experience/FestiveCards";
import { useExperience } from "../contexts/ExperienceContext";
import { getExperience } from "../experiences";

const Home = () => {
  // Festival theme live? Its own hero, greeting and picks replace the everyday hero.
  const { mode } = useExperience();
  const festival = getExperience(mode);

  return (
    <div className="animate-fadeIn">
      {festival ? <FestiveHero exp={festival} /> : <HeroSection />}
      <TrustStrip />
      {festival && <FestiveCards exp={festival} />}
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
