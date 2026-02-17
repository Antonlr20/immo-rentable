const db = require('../config/db');
const { calculerRentabilite } = require('../utils/calculs');

module.exports = {
  // Sauvegarder une simulation
  save: async (req, res) => {
    try {
      const data = req.body;
      const sessionId = req.sessionID;

      // Calculer les résultats
      const resultats = calculerRentabilite(data);

      const [result] = await db.query(
        `INSERT INTO simulations (
          session_id, titre, adresse, code_postal, ville, type_bien,
          surface_m2, nb_pieces, annee_construction, dpe,
          prix_achat, frais_notaire, frais_agence,
          type_renovation, cout_travaux, detail_travaux,
          apport_personnel, montant_emprunt, taux_interet, duree_emprunt_mois, mensualite,
          loyer_mensuel_estime, prix_revente_estime,
          cout_total, benefice_revente, rentabilite_brute, rentabilite_nette, cashflow_mensuel
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          sessionId,
          data.titre || `Simulation ${new Date().toLocaleDateString('fr-FR')}`,
          data.adresse || null,
          data.code_postal || null,
          data.ville || null,
          data.type_bien || 'appartement',
          data.surface_m2 || null,
          data.nb_pieces || null,
          data.annee_construction || null,
          data.dpe || null,
          data.prix_achat,
          resultats.frais_notaire,
          data.frais_agence || 0,
          data.type_renovation || 'aucune',
          data.cout_travaux || 0,
          JSON.stringify(data.detail_travaux || []),
          data.apport_personnel || 0,
          data.montant_emprunt || 0,
          data.taux_interet || 0,
          data.duree_emprunt_mois || 240,
          resultats.mensualite || 0,
          data.loyer_mensuel_estime || 0,
          data.prix_revente_estime || 0,
          resultats.cout_total,
          resultats.benefice_revente,
          resultats.rentabilite_brute,
          resultats.rentabilite_nette,
          resultats.cashflow_mensuel
        ]
      );

      res.json({
        success: true,
        id: result.insertId,
        resultats
      });

    } catch (error) {
      console.error('Erreur sauvegarde:', error);
      res.status(500).json({ error: 'Erreur lors de la sauvegarde.' });
    }
  },

  // Charger une simulation
  load: async (req, res) => {
    try {
      const [rows] = await db.query(
        'SELECT * FROM simulations WHERE id = ? AND session_id = ?',
        [req.params.id, req.sessionID]
      );

      if (rows.length === 0) {
        return res.status(404).json({ error: 'Simulation introuvable.' });
      }

      res.json(rows[0]);
    } catch (error) {
      res.status(500).json({ error: 'Erreur chargement.' });
    }
  },

  // Liste des simulations
  list: async (req, res) => {
    try {
      const [rows] = await db.query(
        `SELECT id, titre, ville, prix_achat, cout_total, benefice_revente, 
                rentabilite_brute, created_at
         FROM simulations 
         WHERE session_id = ? 
         ORDER BY created_at DESC 
         LIMIT 20`,
        [req.sessionID]
      );

      res.json(rows);
    } catch (error) {
      res.status(500).json({ error: 'Erreur liste simulations.' });
    }
  },

  // Supprimer
  delete: async (req, res) => {
    try {
      await db.query(
        'DELETE FROM simulations WHERE id = ? AND session_id = ?',
        [req.params.id, req.sessionID]
      );
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Erreur suppression.' });
    }
  }
};
