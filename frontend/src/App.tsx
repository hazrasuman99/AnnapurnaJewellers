import { BrowserRouter as Router } from "react-router-dom";
import Navbar from "./components/Navbar";
import LoginModal from "./components/LoginModal";
import SignUpModal from "./components/SignUpModal";
import ForgotPasswordModal from "./components/ForgotPasswordModal";
import AppRoutes from "./routes";
import { useState } from "react";
import { CartProvider } from "./cart/contexts/CartContext";

function App() {
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showSignUpModal, setShowSignUpModal] = useState(false);
  const [showForgotPasswordModal, setShowForgotPasswordModal] = useState(false);

  return (
    <Router>
      <CartProvider>
        <Navbar
          onLoginClick={() => setShowLoginModal(true)}
          onSignUpClick={() => setShowSignUpModal(true)}
        />

        <AppRoutes />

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
