const express = require('express');
const db = require('../database/db');
const auth = require('../middleware/auth');
const PDFDocument = require('pdfkit');
const router = express.Router();

// Obtenir tous les documents de l'utilisateur
router.get('/', auth, (req, res) => {
  db.all(
    'SELECT * FROM documents WHERE user_id = ? ORDER BY created_at DESC',
    [req.user.id],
    (err, documents) => {
      if (err) {
        return res.status(500).json({ message: 'Erreur serveur' });
      }
      res.json(documents.map(doc => ({
        ...doc,
        items: JSON.parse(doc.items || '[]')
      })));
    }
  );
});

// Créer un nouveau document
router.post('/', auth, (req, res) => {
  const {
    type,
    document_number,
    template,
    client_id,
    client_name,
    client_email,
    client_address,
    items,
    total_amount,
    tax_rate,
    siret,
    vat_number,
    payment_terms,
    payment_deadline,
    validity_date,
    notes,
    status
  } = req.body;

  const itemsJson = JSON.stringify(items || []);

  db.run(
    `INSERT INTO documents 
    (user_id, type, document_number, template, client_id, client_name, client_email, client_address, items, total_amount, tax_rate, siret, vat_number, payment_terms, payment_deadline, validity_date, notes, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [req.user.id, type, document_number, template || 'classic', client_id || null, client_name || '', client_email || '', client_address || '', itemsJson, total_amount, tax_rate || 0, siret || '', vat_number || '', payment_terms || '', payment_deadline || null, validity_date || '', notes || '', status || 'draft'],
    function (err) {
      if (err) {
        console.error('Erreur SQL:', err);
        return res.status(500).json({ message: 'Erreur lors de la création: ' + err.message });
      }
      res.json({
        id: this.lastID,
        message: 'Document créé avec succès'
      });
    }
  );
});

// Mettre à jour un document
router.put('/:id', auth, (req, res) => {
  const { id } = req.params;
  const {
    type,
    document_number,
    template,
    client_id,
    client_name,
    client_email,
    client_address,
    items,
    total_amount,
    tax_rate,
    siret,
    vat_number,
    payment_terms,
    payment_deadline,
    validity_date,
    notes,
    status
  } = req.body;

  const itemsJson = JSON.stringify(items || []);

  db.run(
    `UPDATE documents SET
    type = ?, document_number = ?, template = ?, client_id = ?, client_name = ?, client_email = ?, client_address = ?,
    items = ?, total_amount = ?, tax_rate = ?, siret = ?, vat_number = ?, payment_terms = ?, payment_deadline = ?, validity_date = ?, notes = ?, status = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ? AND user_id = ?`,
    [type, document_number, template || 'classic', client_id || null, client_name, client_email, client_address, itemsJson, total_amount, tax_rate || 0, siret, vat_number, payment_terms, payment_deadline, validity_date, notes, status, id, req.user.id],
    function (err) {
      if (err) {
        return res.status(500).json({ message: 'Erreur lors de la mise à jour' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ message: 'Document non trouvé' });
      }
      res.json({ message: 'Document mis à jour avec succès' });
    }
  );
});

// Supprimer un document
router.delete('/:id', auth, (req, res) => {
  const { id } = req.params;

  db.run(
    'DELETE FROM documents WHERE id = ? AND user_id = ?',
    [id, req.user.id],
    function (err) {
      if (err) {
        return res.status(500).json({ message: 'Erreur serveur' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ message: 'Document non trouvé' });
      }
      res.json({ message: 'Document supprimé avec succès' });
    }
  );
});

// Générer un PDF
router.get('/:id/pdf', auth, (req, res) => {
  const { id } = req.params;

  db.get(
    'SELECT * FROM documents WHERE id = ? AND user_id = ?',
    [id, req.user.id],
    (err, doc) => {
      if (err || !doc) {
        return res.status(404).json({ message: 'Document non trouvé' });
      }

      const items = JSON.parse(doc.items || '[]');
      const docType = doc.type === 'invoice' ? 'FACTURE' : 'DEVIS';

      const pdfDoc = new PDFDocument({ margin: 0, size: 'A4' });
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename=${docType}_${doc.document_number}.pdf`);

      pdfDoc.pipe(res);

      // --- COLORS & FONTS ---
      // --- COLORS & FONTS ---
      const PRIMARY_COLOR = '#1e2f38'; // Dark Slate Blue (Matches CV)
      const ACCENT_COLOR = '#536b78';  // Lighter Slate
      const TEXT_COLOR = '#333333';
      const TEXT_MUTED = '#666666';
      const BORDER_COLOR = '#E5E7EB';

      // --- HEADER BACKGROUND ---
      // Full width header bar
      pdfDoc.rect(0, 0, 600, 160).fill('#f8f9fa');

      // Left Accent Line
      pdfDoc.rect(0, 0, 10, 160).fill(PRIMARY_COLOR);

      // Document Title
      pdfDoc.fillColor(PRIMARY_COLOR)
        .fontSize(28)
        .font('Helvetica-Bold')
        .text(docType, 50, 50);

      pdfDoc.fillColor(TEXT_MUTED)
        .fontSize(10)
        .font('Helvetica')
        .text(`N° ${doc.document_number}`, 50, 85);

      // Dates (Right Aligned in Header)
      const dateX = 400;
      pdfDoc.fillColor(TEXT_COLOR)
        .fontSize(10)
        .font('Helvetica-Bold')
        .text('Date d\'émission:', dateX, 50);
      pdfDoc.font('Helvetica')
        .text(new Date(doc.created_at).toLocaleDateString('fr-FR'), dateX, 65);

      if (doc.validity_date && doc.type === 'quote') {
        pdfDoc.font('Helvetica-Bold').text('Valable jusqu\'au:', dateX, 85);
        pdfDoc.font('Helvetica').text(new Date(doc.validity_date).toLocaleDateString('fr-FR'), dateX, 100);
      }

      // --- CLIENT & SELLER INFO (Below Header) ---
      const infoY = 190;

      // Client Info (Left)
      pdfDoc.fillColor(TEXT_MUTED).fontSize(10).text('FACTURÉ À', 50, infoY);
      pdfDoc.fillColor(TEXT_COLOR).fontSize(12).font('Helvetica-Bold').text(doc.client_name, 50, infoY + 15);
      pdfDoc.font('Helvetica').fontSize(10).fillColor(TEXT_MUTED);
      if (doc.client_address) pdfDoc.text(doc.client_address, 50, infoY + 30, { width: 200 });
      if (doc.client_email) pdfDoc.text(doc.client_email, 50, pdfDoc.y + 5);

      // Your Info (Right) - Placeholder if not in DB, assuming user info might be added later or hardcoded
      // For now, let's keep it simple or just show Client info prominently. 
      // Ideally, the user's company info should be in the DB or settings. 
      // We will place a placeholder or skip if not available.

      pdfDoc.moveDown();

      // --- ITEMS TABLE ---
      const tableTop = 300;
      const itemX = 50;
      const qtyX = 350;
      const priceX = 420;
      const totalX = 500;

      // Table Header
      pdfDoc.fillColor(TEXT_MUTED).fontSize(9).font('Helvetica-Bold');
      pdfDoc.text('DESCRIPTION', itemX, tableTop);
      pdfDoc.text('QTÉ', qtyX, tableTop, { align: 'right' });
      pdfDoc.text('PRIX UNT.', priceX, tableTop, { align: 'right' });
      pdfDoc.text('TOTAL', totalX, tableTop, { align: 'right' });

      // Divider
      pdfDoc.strokeColor(BORDER_COLOR).lineWidth(1)
        .moveTo(50, tableTop + 15)
        .lineTo(550, tableTop + 15)
        .stroke();

      // Items Loop
      let y = tableTop + 30;
      pdfDoc.font('Helvetica').fontSize(10).fillColor(TEXT_COLOR);

      items.forEach((item, i) => {
        const itemTotal = (item.quantity || 0) * (item.price || 0);

        // Striped background for even rows
        if (i % 2 === 0) {
          pdfDoc.rect(50, y - 5, 500, 20).fill('#F9FAFB');
          pdfDoc.fillColor(TEXT_COLOR); // Reset fill color for text
        }

        pdfDoc.text(item.description || '-', itemX + 5, y);
        pdfDoc.text((item.quantity || 0).toString(), qtyX, y, { align: 'right' });
        pdfDoc.text(`${(item.price || 0).toFixed(2)} €`, priceX, y, { align: 'right' });
        pdfDoc.text(`${itemTotal.toFixed(2)} €`, totalX, y, { align: 'right' });

        y += 25;
      });

      // --- TOTALS SECTION ---
      y += 20;
      const totalsX = 400;
      const totalsValX = 500;

      const subtotal = doc.total_amount / (1 + (doc.tax_rate || 0) / 100);
      const tax = doc.total_amount - subtotal;

      // Divider Line
      pdfDoc.strokeColor(BORDER_COLOR).moveTo(totalsX, y).lineTo(550, y).stroke();
      y += 10;

      // Subtotal
      pdfDoc.fontSize(10).fillColor(TEXT_MUTED).text('Sous-total', totalsX, y);
      pdfDoc.fillColor(TEXT_COLOR).text(`${subtotal.toFixed(2)} €`, totalsValX, y, { align: 'right' });
      y += 15;

      // Tax
      if (doc.tax_rate > 0) {
        pdfDoc.fillColor(TEXT_MUTED).text(`TVA (${doc.tax_rate}%)`, totalsX, y);
        pdfDoc.fillColor(TEXT_COLOR).text(`${tax.toFixed(2)} €`, totalsValX, y, { align: 'right' });
        y += 15;
      }

      // Divider Line
      y += 5;
      pdfDoc.strokeColor(BORDER_COLOR).moveTo(totalsX, y).lineTo(550, y).stroke();
      y += 10;

      // Grand Total
      pdfDoc.fontSize(14).font('Helvetica-Bold').fillColor(PRIMARY_COLOR);
      pdfDoc.text('Total TTC', totalsX, y);
      pdfDoc.text(`${doc.total_amount.toFixed(2)} €`, totalsValX, y, { align: 'right' });

      // --- FOOTER / LEGAL ---
      const footerY = 700;
      pdfDoc.fontSize(8).fillColor(TEXT_MUTED).font('Helvetica');

      let legalText = '';
      if (doc.siret) legalText += `SIRET: ${doc.siret}  |  `;
      if (doc.vat_number) legalText += `TVA: ${doc.vat_number}`;

      pdfDoc.text(legalText, 50, footerY, { align: 'center', width: 500 });

      if (doc.payment_terms || doc.payment_deadline) {
        let terms = '';
        if (doc.payment_terms) terms += `Conditions: ${doc.payment_terms} `;
        if (doc.payment_deadline) terms += `(Délai: ${doc.payment_deadline} jours)`;
        pdfDoc.text(terms, 50, footerY + 15, { align: 'center', width: 500 });
      }

      if (doc.notes) {
        pdfDoc.moveDown();
        pdfDoc.text(`Notes: ${doc.notes}`, 50, footerY + 30, { align: 'center', width: 500 });
      }

      pdfDoc.end();
    }
  );
});

module.exports = router;

