import React, { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { toast } from 'react-toastify';
import './Clients.css';

const Clients = () => {
  const { user } = useContext(AuthContext);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    siret: '',
    preferences: {},
    notes: ''
  });

  useEffect(() => {
    fetchClients();
  }, []);

  const fetchClients = async () => {
    try {
      const res = await axios.get('/api/clients');
      setClients(res.data);
    } catch (error) {
      toast.error('Erreur lors du chargement des clients');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingClient) {
        await axios.put(`/api/clients/${editingClient.id}`, formData);
        toast.success('Client mis à jour');
      } else {
        await axios.post('/api/clients', formData);
        toast.success('Client créé');
      }
      setShowModal(false);
      setEditingClient(null);
      resetForm();
      fetchClients();
    } catch (error) {
      toast.error('Erreur lors de la sauvegarde');
    }
  };

  const handleEdit = (client) => {
    setEditingClient(client);
    setFormData({
      name: client.name || '',
      email: client.email || '',
      phone: client.phone || '',
      address: client.address || '',
      siret: client.siret || '',
      preferences: client.preferences || {},
      notes: client.notes || ''
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer ce client ?')) {
      return;
    }
    try {
      await axios.delete(`/api/clients/${id}`);
      toast.success('Client supprimé');
      fetchClients();
    } catch (error) {
      toast.error('Erreur lors de la suppression');
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      email: '',
      phone: '',
      address: '',
      siret: '',
      preferences: {},
      notes: ''
    });
  };

  const handleChange = (e) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  if (loading) {
    return <div className="loading">Chargement...</div>;
  }

  return (
    <div className="clients-page">
      <div className="container">
        <div className="clients-header">
          <h1>Mes Clients</h1>
          <button
            onClick={() => {
              setEditingClient(null);
              resetForm();
              setShowModal(true);
            }}
            className="btn btn-primary"
          >
            + Nouveau Client
          </button>
        </div>

        {clients.length === 0 ? (
          <div className="card text-center">
            <p style={{ fontSize: '18px', marginBottom: '20px' }}>
              Vous n'avez pas encore de clients
            </p>
            <button
              onClick={() => {
                setEditingClient(null);
                resetForm();
                setShowModal(true);
              }}
              className="btn btn-primary"
            >
              Créer votre premier client
            </button>
          </div>
        ) : (
          <div className="clients-grid">
            {clients.map((client) => (
              <div key={client.id} className="client-card">
                <div className="client-header">
                  <h3>{client.name}</h3>
                  <div className="client-actions">
                    <Link
                      to={`/document/new?clientId=${client.id}`}
                      className="btn btn-success btn-sm"
                      title="Créer un document"
                    >
                      📄
                    </Link>
                    <button
                      onClick={() => handleEdit(client)}
                      className="btn btn-secondary btn-sm"
                    >
                      Modifier
                    </button>
                    <button
                      onClick={() => handleDelete(client.id)}
                      className="btn btn-danger btn-sm"
                    >
                      Supprimer
                    </button>
                  </div>
                </div>
                <div className="client-info">
                  {client.email && <p>📧 {client.email}</p>}
                  {client.phone && <p>📞 {client.phone}</p>}
                  {client.address && <p>📍 {client.address}</p>}
                  {client.siret && <p>🏢 SIRET: {client.siret}</p>}
                  {client.notes && (
                    <div className="client-notes">
                      <strong>Notes:</strong> {client.notes}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {showModal && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <h2>{editingClient ? 'Modifier le client' : 'Nouveau client'}</h2>
              <form onSubmit={handleSubmit}>
                <div className="input-group">
                  <label>Nom *</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    placeholder="Nom du client"
                  />
                </div>
                <div className="form-row">
                  <div className="input-group">
                    <label>Email</label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="client@email.com"
                    />
                  </div>
                  <div className="input-group">
                    <label>Téléphone</label>
                    <input
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      placeholder="+33 1 23 45 67 89"
                    />
                  </div>
                </div>
                <div className="input-group">
                  <label>Adresse</label>
                  <textarea
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    placeholder="Adresse complète"
                    rows="3"
                  />
                </div>
                <div className="input-group">
                  <label>SIRET</label>
                  <input
                    type="text"
                    name="siret"
                    value={formData.siret}
                    onChange={handleChange}
                    placeholder="123 456 789 00012"
                  />
                </div>
                <div className="input-group">
                  <label>Notes</label>
                  <textarea
                    name="notes"
                    value={formData.notes}
                    onChange={handleChange}
                    placeholder="Notes sur le client, préférences, etc."
                    rows="4"
                  />
                </div>
                <div className="form-actions">
                  <button
                    type="button"
                    onClick={() => {
                      setShowModal(false);
                      setEditingClient(null);
                      resetForm();
                    }}
                    className="btn btn-secondary"
                  >
                    Annuler
                  </button>
                  <button type="submit" className="btn btn-primary">
                    {editingClient ? 'Enregistrer' : 'Créer'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Clients;

