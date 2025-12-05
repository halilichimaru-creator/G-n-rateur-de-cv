import React, { useState, useEffect, useContext, useMemo } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { toast } from 'react-toastify';
import { format } from 'date-fns';
import fr from 'date-fns/locale/fr';
import { FaFileInvoice, FaFilePdf, FaPlus, FaTrash, FaEdit, FaDownload, FaChartLine, FaWallet, FaClock } from 'react-icons/fa';
import './Dashboard.css';

const Dashboard = () => {
  const { user } = useContext(AuthContext);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchDocuments();
    } else {
      setLoading(false);
    }
  }, [user]);

  const fetchDocuments = async () => {
    try {
      const res = await axios.get('/api/documents');
      setDocuments(res.data);
    } catch (error) {
      toast.error('Erreur lors du chargement des documents');
    } finally {
      setLoading(false);
    }
  };

  const stats = useMemo(() => {
    const totalDocs = documents.length;
    const totalRevenue = documents
      .filter(d => d.type === 'invoice' && d.status === 'paid')
      .reduce((acc, curr) => acc + (curr.total_amount || 0), 0);
    const pendingRevenue = documents
      .filter(d => d.type === 'invoice' && d.status === 'sent')
      .reduce((acc, curr) => acc + (curr.total_amount || 0), 0);

    return { totalDocs, totalRevenue, pendingRevenue };
  }, [documents]);

  const handleDelete = async (id) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer ce document ?')) {
      return;
    }

    try {
      await axios.delete(`/api/documents/${id}`);
      toast.success('Document supprimé');
      fetchDocuments();
    } catch (error) {
      toast.error('Erreur lors de la suppression');
    }
  };

  const handleDownloadPDF = async (id, documentNumber, type) => {
    try {
      const res = await axios.get(`/api/documents/${id}/pdf`, {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${type === 'invoice' ? 'FACTURE' : 'DEVIS'}_${documentNumber}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('PDF téléchargé avec succès');
    } catch (error) {
      toast.error('Erreur lors du téléchargement du PDF');
    }
  };

  if (loading) {
    return <div className="loading">Chargement...</div>;
  }

  if (!user) {
    return (
      <div className="container">
        <div className="card text-center" style={{ maxWidth: '600px', margin: '100px auto' }}>
          <h2>Connexion requise</h2>
          <p style={{ margin: '20px 0', color: 'var(--text-muted)' }}>Veuillez vous connecter pour accéder à vos documents.</p>
          <Link to="/login" className="btn btn-primary">
            Se connecter
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <div className="container">
        <div className="dashboard-header">
          <div>
            <h1>Tableau de bord</h1>
            <p className="welcome-text">Bienvenue, {user.name || 'Utilisateur'}</p>
          </div>
          <Link to="/document/new" className="btn btn-primary">
            <FaPlus /> Nouveau Document
          </Link>
        </div>

        {/* Stats Section */}
        <div className="stats-grid">
          <div className="card stat-card">
            <div className="stat-icon revenue"><FaWallet /></div>
            <div className="stat-info">
              <h3>Chiffre d'affaires</h3>
              <p>{stats.totalRevenue.toFixed(2)} €</p>
            </div>
          </div>
          <div className="card stat-card">
            <div className="stat-icon pending"><FaClock /></div>
            <div className="stat-info">
              <h3>En attente</h3>
              <p>{stats.pendingRevenue.toFixed(2)} €</p>
            </div>
          </div>
          <div className="card stat-card">
            <div className="stat-icon total"><FaChartLine /></div>
            <div className="stat-info">
              <h3>Documents</h3>
              <p>{stats.totalDocs}</p>
            </div>
          </div>
        </div>

        <h2 className="section-title">Documents récents</h2>

        {documents.length === 0 ? (
          <div className="card text-center empty-state">
            <div className="empty-icon"><FaFileInvoice /></div>
            <h3>Aucun document</h3>
            <p>Commencez par créer votre premier devis ou facture.</p>
            <Link to="/document/new" className="btn btn-primary mt-2">
              Créer un document
            </Link>
          </div>
        ) : (
          <div className="documents-grid">
            {documents.map((doc) => (
              <div key={doc.id} className="card document-card">
                <div className="document-header">
                  <div className="doc-icon">
                    {doc.type === 'invoice' ? <FaFileInvoice /> : <FaFilePdf />}
                  </div>
                  <div className="doc-title-group">
                    <h3>{doc.type === 'invoice' ? 'Facture' : 'Devis'}</h3>
                    <span className="document-number">{doc.document_number}</span>
                  </div>
                  <span className={`status-badge ${doc.status}`}>
                    {doc.status === 'draft' ? 'Brouillon' : doc.status === 'sent' ? 'Envoyé' : 'Payé'}
                  </span>
                </div>

                <div className="document-body">
                  <div className="doc-row">
                    <span className="label">Client</span>
                    <span className="value">{doc.client_name || '—'}</span>
                  </div>
                  <div className="doc-row">
                    <span className="label">Date</span>
                    <span className="value">{format(new Date(doc.created_at), 'dd MMM yyyy', { locale: fr })}</span>
                  </div>
                  <div className="doc-row total-row">
                    <span className="label">Montant</span>
                    <span className="value highlight">{doc.total_amount?.toFixed(2)} €</span>
                  </div>
                </div>

                <div className="document-actions">
                  <Link to={`/document/${doc.id}`} className="btn-icon secondary" title="Modifier">
                    <FaEdit />
                  </Link>
                  <button
                    onClick={() => handleDownloadPDF(doc.id, doc.document_number, doc.type)}
                    className="btn-icon success"
                    title="Télécharger PDF"
                  >
                    <FaDownload />
                  </button>
                  <button
                    onClick={() => handleDelete(doc.id)}
                    className="btn-icon danger"
                    title="Supprimer"
                  >
                    <FaTrash />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;

