import React, { useState } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import LoginModal from "./components/LoginModal";
import SignUpModal from "./components/SignUpModal";
import ForgotPasswordModal from "./components/ForgotPasswordModal";
import AppRoutes from "./routes";

// import { GoogleOAuthProvider } from "@react-oauth/google";

function App() {
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showSignUpModal, setShowSignUpModal] = useState(false);
  const [showForgotPasswordModal, setShowForgotPasswordModal] = useState(false);

  return (
    // <GoogleOAuthProvider clientId="your-client-id-here">
    <Router>
      <Navbar
        onLoginClick={() => setShowLoginModal(true)}
        onSignUpClick={() => setShowSignUpModal(true)}
      />

      {/* Centralized routing */}
      <AppRoutes />

      {/* Modals */}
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
    </Router>
    // </GoogleOAuthProvider>
  );
}

export default App;
