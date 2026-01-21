import React, { useState } from "react";
import { BrowserRouter as Router } from "react-router-dom";
import Navbar from "./components/Navbar";
import LoginModal from "./components/LoginModal";
import SignUpModal from "./components/SignUpModal";
import ForgotPasswordModal from "./components/ForgotPasswordModal";
import AppRoutes from "./routes";
import { AuthProvider } from "./contexts/AuthContext";

// import { GoogleOAuthProvider } from "@react-oauth/google";

function App() {
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showSignUpModal, setShowSignUpModal] = useState(false);
  const [showForgotPasswordModal, setShowForgotPasswordModal] = useState(false);

  return (
    // <GoogleOAuthProvider clientId="your-client-id-here">
    <AuthProvider>
      <Router>
        <Navbar
          onLoginClick={() => setShowLoginModal(true)}
          onSignUpClick={() => setShowSignUpModal(true)}
        />

        {/* 🔑 Centralized routing (Admin/User handled inside AppRoutes) */}
        <AppRoutes />

        {/* 🔐 Auth Modals */}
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
    </AuthProvider>
    // </GoogleOAuthProvider>
  );
}

export default App;
