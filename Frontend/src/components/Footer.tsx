import { Link } from "react-router-dom";

const Footer = () => {
  const year = new Date().getFullYear();

  return (
    // Always dark, whatever the theme (the theme has no footer colour, which left the white headings invisible)
    <footer className="bg-[#1c1917] text-gray-300">
      <div className="max-w-7xl mx-auto px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          {/* Brand */}
          <div>
            <h3 className="text-xl font-semibold text-white mb-4">
              Annapurna Jewellers
            </h3>
            <p className="text-sm text-gray-400 leading-relaxed">
              Trusted jewellery crafted with purity, honesty, and care.
              Celebrating relationships and moments that last a lifetime.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-white font-medium mb-4">Explore</h4>
            <ul className="space-y-2 text-sm">
              {[
                { label: "Products", href: "/products" },
                { label: "About Us", href: "/about" },
                { label: "Contact", href: "/contact" },
              ].map((link) => (
                <li key={link.href}>
                  <Link
                    to={link.href}
                    className="
                      relative inline-block
                      text-gray-400
                      after:absolute after:left-0 after:-bottom-1
                      after:h-[1px] after:w-0
                      after:bg-[color:var(--accent)]
                      after:transition-all after:duration-300
                      hover:text-white
                      hover:after:w-full
                    "
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Trust & Policies */}
          <div>
            <h4 className="text-white font-medium mb-4">Trust & Policies</h4>
            <ul className="space-y-2 text-sm">
              <li>
                <span className="text-gray-400">✔ HUID certified Gold</span>
              </li>
              {[
                { label: "Privacy Policy", href: "/privacy" },
                { label: "Terms & Conditions", href: "/terms" },
                { label: "Return & Exchange", href: "/refund" },
              ].map((link) => (
                <li key={link.href}>
                  <Link
                    to={link.href}
                    className="
                      relative inline-block
                      text-gray-400
                      after:absolute after:left-0 after:-bottom-1
                      after:h-[1px] after:w-0
                      after:bg-[color:var(--accent)]
                      after:transition-all after:duration-300
                      hover:text-white
                      hover:after:w-full
                    "
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-white font-medium mb-4">Visit Us</h4>
            <p className="text-sm text-gray-400 mb-2">
              Annapurna Jewellers
              <br />
              Howrah, West Bengal
            </p>
            <p className="text-sm text-gray-400">
              🕒 Mon – Sat: 10:00 AM – 7:00 PM
            </p>
            <p className="text-sm text-gray-400 mt-2">📞 +91 99999 99999</p>
          </div>
        </div>

        {/* Divider */}
        <div className="border-t border-gray-800 mt-12 pt-6 text-center text-sm text-gray-500">
          © {year} Annapurna Jewellers. All rights reserved.
        </div>
      </div>
    </footer>
  );
};

export default Footer;
