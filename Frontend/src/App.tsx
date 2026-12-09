import { BrowserRouter as Router } from "react-router-dom";
import Navbar from "./components/Navbar";
import LoginModal from "./components/LoginModal";
import SignUpModal from "./components/SignUpModal";
import ForgotPasswordModal from "./components/ForgotPasswordModal";
import AppRoutes from "./routes";
import { useEffect, useState } from "react";
import { CartProvider } from "./cart/contexts/CartContext";
import MobileShell from "./layouts/mobile/MobileShell";
import InstallPrompt from "./pwa/InstallPrompt";
import SessionWatcher from "./auth/SessionWatcher";

function App() {
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showSignUpModal, setShowSignUpModal] = useState(false);
  const [showForgotPasswordModal, setShowForgotPasswordModal] = useState(false);

  // Any page can ask for the sign-in sheet (e.g. a guest tapping "Add to Wishlist")
  useEffect(() => {
    const open = () => setShowLoginModal(true);
    window.addEventListener("aj:login-required", open);
    return () => window.removeEventListener("aj:login-required", open);
  }, []);

  return (
    <Router>
      <CartProvider>
        <SessionWatcher />
        <Navbar
          onLoginClick={() => setShowLoginModal(true)}
          onSignUpClick={() => setShowSignUpModal(true)}
        />

        <MobileShell onLoginRequired={() => setShowLoginModal(true)}>
          <AppRoutes />
        </MobileShell>
        <InstallPrompt />

        <LoginModal
          show={showLoginModal}
          onClose={() => setShowLoginModal(false)}
          onForgotPasswordClick={() => {
            setShowLoginModal(false);
            setTimeout(() => setShowForgotPasswordModal(true), 300);
          }}
        />

        <SignUpModal
          show={showSignUpModal}
          onClose={() => setShowSignUpModal(false)}
        />

        <ForgotPasswordModal
          show={showForgotPasswordModal}
          onClose={() => setShowForgotPasswordModal(false)}
        />
      </CartProvider>
    </Router>
  );
}

export default App;
