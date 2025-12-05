import React, { useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { FaFileInvoiceDollar, FaSignOutAlt } from 'react-icons/fa';
import './Navbar.css';

const Navbar = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <Link to="/" className="navbar-logo">
          <FaFileInvoiceDollar className="logo-icon" /> <span>Devis & Factures</span>
        </Link>
        <div className="navbar-menu">
          {user ? (
            <>
              <Link to="/dashboard" className="navbar-link">
                Tableau de bord
              </Link>
              <Link to="/document/new" className="navbar-link">
                Nouveau document
              </Link>
              <Link to="/clients" className="navbar-link">
                Clients
              </Link>
              <Link to="/cv" className="navbar-link">
                CV
              </Link>
              {user.email === 'admin@admin.com' && (
                <Link to="/admin" className="navbar-link">
                  Admin
                </Link>
              )}
              <span className="navbar-user">{user.email}</span>
              <button onClick={handleLogout} className="btn btn-secondary btn-sm" style={{ padding: '8px 16px' }}>
                <FaSignOutAlt />
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-secondary">
                Connexion
              </Link>
              <Link to="/register" className="btn btn-primary">
                Inscription
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;

