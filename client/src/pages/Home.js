import React from 'react';
import { Link } from 'react-router-dom';
import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import './Home.css';

const Home = () => {
  const { user } = useContext(AuthContext);

  return (
    <div className="home">
      <div className="hero">
        <h1>Générateur de Devis & Factures Professionnel</h1>
        <p className="hero-subtitle">
          Créez des devis et factures personnalisés en quelques clics. 
          Exportez en PDF, gérez vos clients et suivez vos paiements.
        </p>
        {!user ? (
          <div className="hero-buttons">
            <Link to="/register" className="btn btn-primary btn-large">
              Commencer gratuitement
            </Link>
            <Link to="/login" className="btn btn-secondary btn-large">
              Se connecter
            </Link>
          </div>
        ) : (
          <div className="hero-buttons">
            <Link to="/dashboard" className="btn btn-primary btn-large">
              Accéder au tableau de bord
            </Link>
          </div>
        )}
      </div>

      <div className="features">
        <div className="container">
          <h2 className="section-title">Fonctionnalités</h2>
          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon">📝</div>
              <h3>Devis & Factures</h3>
              <p>Créez des devis et factures professionnels avec un design personnalisable</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">💡</div>
              <h3>Suggestions Intelligentes</h3>
              <p>Recevez des suggestions pour améliorer vos documents et votre CV</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">📄</div>
              <h3>Export PDF</h3>
              <p>Exportez vos documents en PDF haute qualité pour vos clients</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">💼</div>
              <h3>Gestion Clients</h3>
              <p>Gérez vos clients et leurs informations en toute simplicité</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">📊</div>
              <h3>Suivi des Paiements</h3>
              <p>Suivez le statut de vos devis et factures en temps réel</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">🎨</div>
              <h3>Templates Personnalisés</h3>
              <p>Choisissez parmi plusieurs templates professionnels</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;

