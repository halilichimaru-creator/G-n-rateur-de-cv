import React, { useState, useEffect, useContext, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { toast } from 'react-toastify';
import { FaSave, FaArrowLeft, FaPlus, FaTrash, FaLightbulb, FaUserPlus } from 'react-icons/fa';
import './DocumentEditor.css';

const DocumentEditor = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [clients, setClients] = useState([]);
  const [selectedClientId, setSelectedClientId] = useState('');

  const [formData, setFormData] = useState({
    type: 'quote',
    document_number: '',
    template: 'classic',
    client_id: null,
    client_name: '',
    client_email: '',
    client_address: '',
    items: [{ description: '', quantity: 1, price: 0 }],
    tax_rate: 20,
    siret: '',
    vat_number: '',
    payment_terms: '',
    payment_deadline: 30,
    validity_date: '',
    notes: '',
    status: 'draft'
  });

  const generateSuggestions = useCallback(() => {
    const suggestionsList = [
      {
        type: 'cv',
        title: 'Améliorez votre CV',
        content: 'Ajoutez des compétences techniques spécifiques, quantifiez vos réalisations avec des chiffres concrets, et utilisez des mots-clés pertinents pour votre secteur.'
      },
      {
        type: 'invoice',
        title: 'Facture professionnelle',
        content: 'Assurez-vous d\'inclure toutes les informations légales : numéro SIRET, TVA si applicable, conditions de paiement claires, et délai de paiement.'
      },
      {
        type: 'quote',
        title: 'Devis compétitif',
        content: 'Détaillez chaque prestation, proposez des options supplémentaires, et incluez une date de validité pour inciter à la décision rapide.'
      },
      {
        type: 'client',
        title: 'Gestion client',
        content: 'Enregistrez les préférences de vos clients, leurs coordonnées complètes, et leur historique pour personnaliser vos futurs devis.'
      },
      {
        type: 'template',
        title: 'Templates Personnalisés',
        content: 'Choisissez parmi plusieurs templates professionnels pour personnaliser l\'apparence de vos documents selon votre image de marque.'
      }
    ];
    setSuggestions(suggestionsList);
  }, []);

  useEffect(() => {
    generateSuggestions();

    fetchClients();

    if (id) {
      fetchDocument();
    } else {
      generateDocumentNumber();
      // Récupérer clientId depuis l'URL si présent
      const urlParams = new URLSearchParams(window.location.search);
      const clientId = urlParams.get('clientId');
      if (clientId) {
        setSelectedClientId(clientId);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, generateSuggestions]);

  const fetchDocument = async () => {
    try {
      const res = await axios.get('/api/documents');
      const doc = res.data.find(d => d.id === parseInt(id));
      if (doc) {
        setFormData({
          ...doc,
          items: doc.items || [{ description: '', quantity: 1, price: 0 }]
        });
      }
    } catch (error) {
      toast.error('Erreur lors du chargement du document');
    }
  };

  const generateDocumentNumber = () => {
    const prefix = formData.type === 'invoice' ? 'FAC' : 'DEV';
    const number = `${prefix}-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`;
    setFormData(prev => ({ ...prev, document_number: number }));
  };

  const fetchClients = async () => {
    try {
      const res = await axios.get('/api/clients');
      setClients(res.data);
    } catch (error) {
      // Ignorer l'erreur si pas de clients
    }
  };

  const handleClientSelect = (clientId) => {
    setSelectedClientId(clientId);
    if (clientId) {
      const client = clients.find(c => c.id === parseInt(clientId));
      if (client) {
        setFormData(prev => ({
          ...prev,
          client_id: parseInt(clientId),
          client_name: client.name || '',
          client_email: client.email || '',
          client_address: client.address || '',
          siret: client.siret || ''
        }));
      }
    } else {
      setFormData(prev => ({
        ...prev,
        client_id: null,
        client_name: '',
        client_email: '',
        client_address: '',
        siret: ''
      }));
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (name === 'type') {
      generateDocumentNumber();
    }
  };

  const handleItemChange = (index, field, value) => {
    const newItems = [...formData.items];
    newItems[index][field] = field === 'quantity' || field === 'price' ? parseFloat(value) || 0 : value;
    setFormData(prev => ({ ...prev, items: newItems }));
  };

  const addItem = () => {
    setFormData(prev => ({
      ...prev,
      items: [...prev.items, { description: '', quantity: 1, price: 0 }]
    }));
  };

  const removeItem = (index) => {
    if (formData.items.length > 1) {
      setFormData(prev => ({
        ...prev,
        items: prev.items.filter((_, i) => i !== index)
      }));
    }
  };

  const calculateTotal = () => {
    const subtotal = formData.items.reduce((sum, item) => {
      return sum + (item.quantity || 0) * (item.price || 0);
    }, 0);
    const tax = subtotal * (formData.tax_rate / 100);
    return {
      subtotal: subtotal.toFixed(2),
      tax: tax.toFixed(2),
      total: (subtotal + tax).toFixed(2)
    };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    const totals = calculateTotal();
    const documentData = {
      ...formData,
      total_amount: parseFloat(totals.total)
    };

    try {
      if (id) {
        await axios.put(`/api/documents/${id}`, documentData);
        toast.success('Document mis à jour avec succès');
      } else {
        await axios.post('/api/documents', documentData);
        toast.success('Document créé avec succès');
      }
      navigate('/dashboard');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Erreur lors de la sauvegarde');
    } finally {
      setSaving(false);
    }
  };

  const totals = calculateTotal();

  if (!user) {
    return (
      <div className="container">
        <div className="card text-center">
          <h2>Connexion requise</h2>
          <p>Veuillez vous connecter pour créer des documents.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="document-editor">
      <div className="container">
        <div className="editor-layout">
          <div className="editor-main">
            <div className="card">
              <div className="card-header">
                <h2>{id ? 'Modifier le document' : 'Nouveau document'}</h2>
                <button
                  type="button"
                  onClick={() => navigate('/dashboard')}
                  className="btn btn-secondary btn-sm"
                >
                  <FaArrowLeft /> Retour
                </button>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="form-row">
                  <div className="input-group">
                    <label>Type de document</label>
                    <select name="type" value={formData.type} onChange={handleChange}>
                      <option value="quote">Devis</option>
                      <option value="invoice">Facture</option>
                    </select>
                  </div>
                  <div className="input-group">
                    <label>Numéro de document</label>
                    <input
                      type="text"
                      name="document_number"
                      value={formData.document_number}
                      onChange={handleChange}
                      required
                    />
                  </div>
                </div>

                {/* Template selection removed */}

                <h3 className="section-title">Informations client</h3>
                {clients.length > 0 && (
                  <div className="input-group">
                    <label>Sélectionner un client existant</label>
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                      <select
                        value={selectedClientId}
                        onChange={(e) => handleClientSelect(e.target.value)}
                        style={{ flex: 1 }}
                      >
                        <option value="">-- Nouveau client --</option>
                        {clients.map(client => (
                          <option key={client.id} value={client.id}>
                            {client.name}
                          </option>
                        ))}
                      </select>
                      <Link to="/clients" className="btn btn-secondary btn-sm" title="Gérer les clients"><FaUserPlus /></Link>
                    </div>
                  </div>
                )}
                <div className="form-row">
                  <div className="input-group">
                    <label>Nom du client</label>
                    <input
                      type="text"
                      name="client_name"
                      value={formData.client_name}
                      onChange={handleChange}
                      placeholder="Nom complet"
                    />
                  </div>
                  <div className="input-group">
                    <label>Email</label>
                    <input
                      type="email"
                      name="client_email"
                      value={formData.client_email}
                      onChange={handleChange}
                      placeholder="client@email.com"
                    />
                  </div>
                </div>
                <div className="input-group">
                  <label>Adresse</label>
                  <textarea
                    name="client_address"
                    value={formData.client_address}
                    onChange={handleChange}
                    placeholder="Adresse complète"
                    rows="3"
                  />
                </div>

                <h3 className="section-title">Articles</h3>
                {formData.items.map((item, index) => (
                  <div key={index} className="item-row">
                    <div className="input-group desc-group">
                      <label>Description</label>
                      <input
                        type="text"
                        value={item.description}
                        onChange={(e) => handleItemChange(index, 'description', e.target.value)}
                        placeholder="Description"
                      />
                    </div>
                    <div className="input-group qty-group">
                      <label>Qté</label>
                      <input
                        type="number"
                        value={item.quantity}
                        onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
                        min="0"
                        step="0.01"
                      />
                    </div>
                    <div className="input-group price-group">
                      <label>Prix U. (€)</label>
                      <input
                        type="number"
                        value={item.price}
                        onChange={(e) => handleItemChange(index, 'price', e.target.value)}
                        min="0"
                        step="0.01"
                      />
                    </div>
                    <div className="input-group total-group">
                      <label>Total</label>
                      <div className="item-total">
                        {(item.quantity * item.price).toFixed(2)} €
                      </div>
                    </div>
                    {formData.items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeItem(index)}
                        className="btn-icon danger remove-btn"
                        title="Supprimer"
                      >
                        <FaTrash />
                      </button>
                    )}
                  </div>
                ))}

                <button type="button" onClick={addItem} className="btn btn-secondary mt-1">
                  <FaPlus /> Ajouter un article
                </button>

                <h3 className="section-title">Informations légales</h3>
                <div className="form-row">
                  <div className="input-group">
                    <label>Numéro SIRET</label>
                    <input
                      type="text"
                      name="siret"
                      value={formData.siret}
                      onChange={handleChange}
                      placeholder="123 456 789 00012"
                    />
                  </div>
                  <div className="input-group">
                    <label>Numéro TVA</label>
                    <input
                      type="text"
                      name="vat_number"
                      value={formData.vat_number}
                      onChange={handleChange}
                      placeholder="FR XX XXX XXX XXX"
                    />
                  </div>
                </div>
                <div className="form-row">
                  <div className="input-group">
                    <label>Conditions de paiement</label>
                    <input
                      type="text"
                      name="payment_terms"
                      value={formData.payment_terms}
                      onChange={handleChange}
                      placeholder="Ex: Virement bancaire"
                    />
                  </div>
                  <div className="input-group">
                    <label>Délai (jours)</label>
                    <input
                      type="number"
                      name="payment_deadline"
                      value={formData.payment_deadline}
                      onChange={handleChange}
                      min="0"
                    />
                  </div>
                </div>
                {formData.type === 'quote' && (
                  <div className="input-group">
                    <label>Date de validité</label>
                    <input
                      type="date"
                      name="validity_date"
                      value={formData.validity_date}
                      onChange={handleChange}
                    />
                  </div>
                )}

                <div className="form-row mt-3">
                  <div className="input-group">
                    <label>Taux de TVA (%)</label>
                    <input
                      type="number"
                      name="tax_rate"
                      value={formData.tax_rate}
                      onChange={handleChange}
                      min="0"
                      max="100"
                      step="0.1"
                    />
                  </div>
                  <div className="input-group">
                    <label>Statut</label>
                    <select name="status" value={formData.status} onChange={handleChange}>
                      <option value="draft">Brouillon</option>
                      <option value="sent">Envoyé</option>
                      <option value="paid">Payé</option>
                    </select>
                  </div>
                </div>

                <div className="input-group">
                  <label>Notes</label>
                  <textarea
                    name="notes"
                    value={formData.notes}
                    onChange={handleChange}
                    placeholder="Notes additionnelles..."
                    rows="4"
                  />
                </div>

                <div className="totals-section">
                  <div className="total-row">
                    <span>Sous-total</span>
                    <span>{totals.subtotal} €</span>
                  </div>
                  <div className="total-row">
                    <span>TVA ({formData.tax_rate}%)</span>
                    <span>{totals.tax} €</span>
                  </div>
                  <div className="total-row total-final">
                    <span>Total TTC</span>
                    <span className="amount">{totals.total} €</span>
                  </div>
                </div>

                <div className="form-actions">
                  <button type="submit" className="btn btn-primary btn-lg" disabled={saving}>
                    <FaSave /> {saving ? 'Sauvegarde...' : 'Enregistrer le document'}
                  </button>
                </div>
              </form>
            </div>
          </div>

          <div className="editor-sidebar">
            <div className="suggestion-container">
              <h3><FaLightbulb /> Suggestions</h3>
              {suggestions.map((suggestion, index) => (
                <div key={index} className="suggestion-card glass-panel">
                  <h4>{suggestion.title}</h4>
                  <p>{suggestion.content}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DocumentEditor;

