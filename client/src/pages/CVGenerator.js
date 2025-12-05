import React, { useState } from 'react';
import './CVGenerator.css';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import {
  FaUserTie, FaTools, FaBriefcase, FaGraduationCap,
  FaGlobe, FaHeart, FaPhone, FaEnvelope, FaMapMarkerAlt, FaLinkedin
} from 'react-icons/fa';

const CV_TEMPLATES = [
  { key: 'modern', name: 'Professionnel' }
];

const defaultCV = {
  fullname: '',
  title: '',
  photo: '',
  contact: { email: '', phone: '', linkedin: '', address: '' },
  summary: '',
  skills: [''],
  experience: [{ company: '', job: '', start: '', end: '', description: '' }],
  education: [{ school: '', degree: '', start: '', end: '', description: '' }],
  languages: [''],
  hobbies: ['']
};

const SUGGESTIONS = [
  {
    section: 'summary',
    title: 'Résumé',
    content: "Optez pour un pitch rapide : qui êtes-vous, que recherchez-vous, quelle est votre valeur ajoutée ? (ex: 'Spécialiste en développement web, passionné, rigoureux et orienté résultats, prêt à booster vos projets web !')"
  },
  {
    section: 'skills',
    title: 'Compétences',
    content: "Soyez spécifique : React, Node.js, Gestion de projet, Rédaction, SEO... Ajoutez 6 à 10 mots-clés techniques adaptés à l'offre visée."
  },
  {
    section: 'experience',
    title: 'Expériences',
    content: "Décrivez vos missions avec des chiffres concrets (ex: 'Augmentation du chiffre d'affaires de 20% en 1 an.'), utilisez des verbes d’action."
  },
  {
    section: 'education',
    title: 'Formation',
    content: "Listez diplômes, écoles, certifications. Ajoutez des éléments valorisants (projet majeur, mention, classement, etc)."
  },
  {
    section: 'photo',
    title: 'Photo',
    content: "Optez pour une photo professionnelle et naturelle (fond neutre, sourire léger)."
  }
];

function CVGenerator() {
  const [cv, setCV] = useState(defaultCV);
  const [template, setTemplate] = useState('modern');
  const [showSuggestions, setShowSuggestions] = useState(true);

  const handleChange = (section, value) => {
    setCV(prev => ({ ...prev, [section]: value }));
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setCV(prev => ({ ...prev, photo: reader.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleArrayChange = (section, idx, field, value) => {
    setCV(prev => ({
      ...prev,
      [section]: prev[section].map((item, i) =>
        i === idx ? (typeof item === 'object' ? { ...item, [field]: value } : value) : item
      )
    }));
  };

  const addArrayItem = section => {
    setCV(prev => ({
      ...prev,
      [section]: [...prev[section], section === 'experience' ? { company: '', job: '', start: '', end: '', description: '' } : section === 'education' ? { school: '', degree: '', start: '', end: '', description: '' } : '']
    }));
  };

  const removeArrayItem = (section, idx) => {
    setCV(prev => ({
      ...prev,
      [section]: prev[section].filter((_, i) => i !== idx)
    }));
  };

  const handleExportPDF = async () => {
    const preview = document.getElementById('cv-preview-pdf');
    if (!preview) return;

    // Correction bug rendu : utiliser une promesse pour s'assurer que les images sont chargées
    const canvas = await html2canvas(preview, {
      scale: 2,
      useCORS: true,
      logging: false,
      allowTaint: true,
      backgroundColor: '#f3f2ee' // Match CSS background
    });

    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
    pdf.save(`CV_${cv.fullname || 'moncv'}.pdf`);
  };

  return (
    <div className="cvgen-layout">
      <div className="cvgen-main card">
        <h2>Générateur de CV</h2>

        {/* Formulaire Saisie infos principales */}
        <div className="form-row">
          <label>Nom complet</label>
          <input type="text" value={cv.fullname} onChange={e => handleChange('fullname', e.target.value)} placeholder="Jean Dupont" />
        </div>
        <div className="form-row">
          <label>Titre (ex: Développeur Web, Chef de projet...)</label>
          <input type="text" value={cv.title} onChange={e => handleChange('title', e.target.value)} />
        </div>
        <div className="form-row">
          <label>Photo de profil</label>
          <input type="file" accept="image/*" onChange={handlePhotoUpload} className="form-control" />
        </div>

        <div className="form-row">
          <label>Email</label>
          <input type="email" value={cv.contact.email} onChange={e => setCV(prev => ({ ...prev, contact: { ...prev.contact, email: e.target.value } }))} placeholder="jean.dupont@email.com" />
        </div>
        <div className="form-row">
          <label>Téléphone</label>
          <input type="text" value={cv.contact.phone} onChange={e => setCV(prev => ({ ...prev, contact: { ...prev.contact, phone: e.target.value } }))} placeholder="06 12 34 56 78" />
        </div>
        <div className="form-row">
          <label>Adresse / Ville</label>
          <input type="text" value={cv.contact.address} onChange={e => setCV(prev => ({ ...prev, contact: { ...prev.contact, address: e.target.value } }))} placeholder="Paris, France" />
        </div>
        <div className="form-row">
          <label>LinkedIn / Site Web</label>
          <input type="text" value={cv.contact.linkedin} onChange={e => setCV(prev => ({ ...prev, contact: { ...prev.contact, linkedin: e.target.value } }))} placeholder="linkedin.com/in/jeandupont" />
        </div>

        <div className="form-row">
          <label>Compétences</label>
          {cv.skills.map((sk, i) => (
            <div key={i} style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '8px' }}>
              <input type="text" value={sk} onChange={e => handleArrayChange('skills', i, null, e.target.value)} placeholder="ex: Python, Gestion de projet..." />
              {cv.skills.length > 1 && <button type="button" className="btn btn-danger btn-sm" onClick={() => removeArrayItem('skills', i)}>✕</button>}
            </div>
          ))}
          <button type="button" className="btn btn-secondary" onClick={() => addArrayItem('skills')}>+ Compétence</button>
        </div>

        <div className="form-row">
          <label>Expériences</label>
          {cv.experience.map((exp, i) => (
            <div key={i} className="input-nested">
              <input type="text" value={exp.company} onChange={e => handleArrayChange('experience', i, 'company', e.target.value)} placeholder="Entreprise (ex: Google)" />
              <input type="text" value={exp.job} onChange={e => handleArrayChange('experience', i, 'job', e.target.value)} placeholder="Poste (ex: Lead Developer)" />
              <div style={{ display: 'flex', gap: '10px' }}>
                <input type="text" value={exp.start} onChange={e => handleArrayChange('experience', i, 'start', e.target.value)} placeholder="Début (ex: 2020)" style={{ flex: 1 }} />
                <input type="text" value={exp.end} onChange={e => handleArrayChange('experience', i, 'end', e.target.value)} placeholder="Fin (ex: Présent)" style={{ flex: 1 }} />
              </div>
              <textarea value={exp.description} onChange={e => handleArrayChange('experience', i, 'description', e.target.value)} placeholder="Description (utilisez des tirets (-) pour créer une liste)" rows={3} />
              {cv.experience.length > 1 && <button type="button" className="btn btn-danger btn-sm" onClick={() => removeArrayItem('experience', i)}>Supprimer</button>}
            </div>
          ))}
          <button type="button" className="btn btn-secondary" onClick={() => addArrayItem('experience')}>+ Expérience</button>
        </div>

        <div className="form-row">
          <label>Formations</label>
          {cv.education.map((ed, i) => (
            <div key={i} className="input-nested">
              <input type="text" value={ed.school} onChange={e => handleArrayChange('education', i, 'school', e.target.value)} placeholder="École (ex: Université de Paris)" />
              <input type="text" value={ed.degree} onChange={e => handleArrayChange('education', i, 'degree', e.target.value)} placeholder="Diplôme (ex: Master Informatique)" />
              <div style={{ display: 'flex', gap: '10px' }}>
                <input type="text" value={ed.start} onChange={e => handleArrayChange('education', i, 'start', e.target.value)} placeholder="Année (ex: 2018)" style={{ flex: 1 }} />
              </div>
              <textarea value={ed.description} onChange={e => handleArrayChange('education', i, 'description', e.target.value)} placeholder="Détail (optionnel)" rows={3} />
              {cv.education.length > 1 && <button type="button" className="btn btn-danger btn-sm" onClick={() => removeArrayItem('education', i)}>Supprimer</button>}
            </div>
          ))}
          <button type="button" className="btn btn-secondary" onClick={() => addArrayItem('education')}>+ Formation</button>
        </div>

        <div className="form-row">
          <label>Prix / Certifications / Autres</label>
          {cv.hobbies.map((hb, i) => (
            <div key={i} style={{ display: 'flex', gap: '7px', marginBottom: '8px' }}>
              <input type="text" value={hb} onChange={e => handleArrayChange('hobbies', i, null, e.target.value)} placeholder="ex: Certification AWS (2021)" />
              {cv.hobbies.length > 1 && <button type="button" onClick={() => removeArrayItem('hobbies', i)}>✕</button>}
            </div>
          ))}
          <button type="button" className="btn btn-secondary" onClick={() => addArrayItem('hobbies')}>+ Élément</button>
        </div>

        <button className="btn btn-primary btn-lg" style={{ marginTop: '30px', width: '100%' }} onClick={handleExportPDF}>Exporter en PDF</button>
      </div>

      <div className="cvgen-sidebar">
        <div className="cv-preview">
          <h3>Aperçu</h3>
          <div className="cv-template" id="cv-preview-pdf">

            {/* SIDEBAR */}
            <div className="cv-sidebar">
              <div className="cv-photo-container">
                {cv.photo ? <img src={cv.photo} alt="Profil" className="cv-photo" /> : <div style={{ width: '100%', height: '100%', background: '#ccc', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#666' }}>Photo</div>}
              </div>
              <div className="cv-name">{cv.fullname || 'JEAN DUPONT'}</div>
              <div className="cv-title">{cv.title || 'Votre Titre'}</div>

              <div className="cv-contact-section">
                {cv.contact.phone && <div className="cv-contact-item"><FaPhone className="cv-contact-icon" /> {cv.contact.phone}</div>}
                {cv.contact.email && <div className="cv-contact-item"><FaEnvelope className="cv-contact-icon" /> {cv.contact.email}</div>}
                {cv.contact.linkedin && <div className="cv-contact-item"><FaLinkedin className="cv-contact-icon" /> {cv.contact.linkedin}</div>}
                {cv.contact.address && <div className="cv-contact-item"><FaMapMarkerAlt className="cv-contact-icon" /> {cv.contact.address}</div>}
              </div>

              <div className="cv-sidebar-section">
                <div className="cv-sidebar-title">COMPÉTENCES</div>
                {cv.skills.filter(Boolean).map((s, i) => (<span key={i} className="cv-skill-item">{s}</span>))}
              </div>
            </div>

            {/* MAIN CONTENT */}
            <div className="cv-main">
              <div className="cv-section">
                <div className="cv-section-title">EXPÉRIENCES</div>
                {cv.experience.filter(e => e.company || e.job).map((exp, i) => (
                  <div key={i} className="cv-item">
                    <div className="cv-item-title">{exp.company} - {exp.job}</div>
                    <div className="cv-item-date">{exp.start && exp.end ? `(${exp.start} - ${exp.end})` : ''}</div>
                    <div className="cv-item-desc">
                      {exp.description && exp.description.split('-').map((line, idx) => (
                        line.trim() && <div key={idx}>• {line.trim()}</div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="cv-section">
                <div className="cv-section-title">FORMATION</div>
                {cv.education.filter(e => e.school || e.degree).map((ed, i) => (
                  <div key={i} className="cv-item">
                    <div className="cv-item-title">{ed.school} - {ed.degree}</div>
                    <div className="cv-item-date">{ed.start ? `(${ed.start})` : ''}</div>
                    <div className="cv-item-desc">{ed.description}</div>
                  </div>
                ))}
              </div>

              {cv.hobbies.filter(Boolean).length > 0 && (
                <div className="cv-section">
                  <div className="cv-section-title">CERTIFICATIONS / LOISIRS</div>
                  {cv.hobbies.filter(Boolean).map((h, i) => (
                    <div key={i} style={{ marginBottom: '8px', color: '#444' }}>• {h}</div>
                  ))}
                </div>
              )}
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}

export default CVGenerator;
