import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { toast } from 'react-toastify';
import './AdminPanel.css';

const AdminPanel = () => {
  const { user } = useContext(AuthContext);
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user && user.email === 'admin@admin.com') {
      fetchData();
    }
  }, [user]);

  const fetchData = async () => {
    try {
      const [statsRes, usersRes] = await Promise.all([
        axios.get('/api/admin/stats'),
        axios.get('/api/admin/users')
      ]);
      setStats(statsRes.data);
      setUsers(usersRes.data);
    } catch (error) {
      toast.error('Erreur lors du chargement des données');
    } finally {
      setLoading(false);
    }
  };

  const handleGrantPremium = async (userId) => {
    try {
      await axios.post(`/api/admin/grant-premium/${userId}`);
      toast.success('Accès premium accordé');
      fetchData();
    } catch (error) {
      toast.error('Erreur lors de l\'attribution');
    }
  };

  const handleRevokePremium = async (userId) => {
    try {
      await axios.post(`/api/admin/revoke-premium/${userId}`);
      toast.success('Accès premium retiré');
      fetchData();
    } catch (error) {
      toast.error('Erreur lors de la révocation');
    }
  };

  if (!user || user.email !== 'admin@admin.com') {
    return (
      <div className="container">
        <div className="card text-center">
          <h2>Accès refusé</h2>
          <p>Vous devez être administrateur pour accéder à cette page.</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return <div className="loading">Chargement...</div>;
  }

  return (
    <div className="admin-panel">
      <div className="container">
        <h1 style={{ color: 'white', marginBottom: '30px' }}>Panel Administrateur</h1>

        {stats && (
          <div className="stats-grid">
            <div className="stat-card">
              <h3>Utilisateurs totaux</h3>
              <p className="stat-number">{stats.totalUsers}</p>
            </div>
            <div className="stat-card">
              <h3>Utilisateurs Premium</h3>
              <p className="stat-number">{stats.premiumUsers}</p>
            </div>
            <div className="stat-card">
              <h3>Documents créés</h3>
              <p className="stat-number">{stats.totalDocuments}</p>
            </div>
            <div className="stat-card">
              <h3>Revenus (€)</h3>
              <p className="stat-number">{stats.revenue.toFixed(2)}</p>
            </div>
          </div>
        )}

        <div className="card">
          <h2>Gestion des utilisateurs</h2>
          <div className="users-table">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Email</th>
                  <th>Premium</th>
                  <th>Date d'inscription</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>{u.id}</td>
                    <td>{u.email}</td>
                    <td>
                      <span className={`badge ${u.is_premium ? 'premium' : 'free'}`}>
                        {u.is_premium ? 'Premium' : 'Gratuit'}
                      </span>
                    </td>
                    <td>{new Date(u.created_at).toLocaleDateString('fr-FR')}</td>
                    <td>
                      {u.is_premium ? (
                        <button
                          onClick={() => handleRevokePremium(u.id)}
                          className="btn btn-danger btn-sm"
                        >
                          Retirer Premium
                        </button>
                      ) : (
                        <button
                          onClick={() => handleGrantPremium(u.id)}
                          className="btn btn-success btn-sm"
                        >
                          Donner Premium
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminPanel;

