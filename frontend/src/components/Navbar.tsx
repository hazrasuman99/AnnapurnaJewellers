import { Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';

type Props = {
  onLoginClick: () => void;
  onSignUpClick: () => void;
};

export default function Navbar({ onLoginClick, onSignUpClick }: Props) {
  const { isAuthenticated, logout } = useAuth();

  useEffect(() => {
    return () => document.body.classList.remove('overflow-hidden');
  }, []);

  return (
    <>
      <nav className="bg-white shadow p-4 sticky top-0 z-50">
        <div className="container mx-auto flex justify-between items-center">
          <Link to="/" className="text-xl font-bold text-yellow-700">
            Annapurna Jewellers
          </Link>

          <div className="space-x-6 text-sm">
            <Link to="/products" className="hover:text-yellow-600">Products</Link>
            <Link to="/about" className="hover:text-yellow-600">About</Link>
            <Link to="/contact" className="hover:text-yellow-600">Contact</Link>

            {!isAuthenticated ? (
              <>
                <button className="hover:text-yellow-600" onClick={onLoginClick}>Login</button>
                <button className="hover:text-yellow-600" onClick={onSignUpClick}>Sign Up</button>
              </>
            ) : (
              <>
                <span className="text-green-700 font-semibold">Welcome, User</span>
                <button className="hover:text-red-600" onClick={logout}>Logout</button>
              </>
            )}
          </div>
        </div>
      </nav>
    </>
  );
}
