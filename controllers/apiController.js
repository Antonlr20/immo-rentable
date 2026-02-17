const axios = require('axios');
const db = require('../config/db');
const { calculerFraisNotaire, calculerMensualite, calculerRentabilite } = require('../utils/calculs');

const DVF_API = process.env.DVF_API_URL || 'https://api.cquest.org/dvf';

module.exports = {
  // ============================================
  // DVF - Recherche de transactions
  // ============================================
  rechercheDVF: async (req, res) => {
    try {
      const { code_postal, commune, type_local, annee_min, annee_max } = req.query;

      if (!code_postal && !commune) {
        return res.status(400).json({ 
          error: 'Veuillez fournir un code postal ou un nom de commune.' 
        });
      }

      // Construire les paramètres de l'API DVF
      const params = {};
      if (code_postal) params.code_postal = code_postal;
      if (commune) params.code_commune = commune;
      if (type_local) params.type_local = type_local;

      const response = await axios.get(DVF_API, {
        params,
        timeout: 10000
      });

      let resultats = response.data.resultats || [];

      // Filtrer par année si demandé
      if (annee_min || annee_max) {
        resultats = resultats.filter(r => {
          const annee = new Date(r.date_mutation).getFullYear();
          if (annee_min && annee < parseInt(annee_min)) return false;
          if (annee_max && annee > parseInt(annee_max)) return false;
          return true;
        });
      }

      // Calculer les statistiques
      const stats = calculerStatsDVF(resultats);

      res.json({
        nb_resultats: resultats.length,
        stats,
        transactions: resultats.slice(0, 50) // Limiter à 50 résultats
      });

    } catch (error) {
      console.error('Erreur API DVF:', error.message);
      res.status(500).json({ 
        error: 'Erreur lors de la recherche DVF. Veuillez réessayer.' 
      });
    }
  },

  // ============================================
  // DVF - Prix moyens par code postal
  // ============================================
  prixMoyens: async (req, res) => {
    try {
      const { codePostal } = req.params;

      // Vérifier le cache en base
      let cached;
      try {
        const [rows] = await db.query(
          `SELECT * FROM dvf_cache 
           WHERE code_postal = ? 
           AND derniere_maj > DATE_SUB(NOW(), INTERVAL 7 DAY)`,
          [codePostal]
        );
        cached = rows;
      } catch (e) {
        cached = [];
      }

      if (cached && cached.length > 0) {
        return res.json({ source: 'cache', data: cached });
      }

      // Sinon, appeler l'API DVF
      const response = await axios.get(DVF_API, {
        params: { code_postal: codePostal },
        timeout: 10000
      });

      const resultats = response.data.resultats || [];
      const stats = calculerStatsDVF(resultats);

      // Mettre en cache si BDD dispo
      try {
        for (const [type, data] of Object.entries(stats.par_type)) {
          await db.query(
            `INSERT INTO dvf_cache (code_postal, type_bien, prix_moyen_m2, prix_median_m2, nb_transactions, annee, trimestre)
             VALUES (?, ?, ?, ?, ?, YEAR(NOW()), QUARTER(NOW()))
             ON DUPLICATE KEY UPDATE prix_moyen_m2 = VALUES(prix_moyen_m2), prix_median_m2 = VALUES(prix_median_m2), 
             nb_transactions = VALUES(nb_transactions), derniere_maj = NOW()`,
            [codePostal, type, data.prix_moyen_m2, data.prix_median_m2, data.nb_transactions]
          );
        }
      } catch (e) { /* Cache échoué, pas grave */ }

      res.json({ source: 'api', stats });

    } catch (error) {
      console.error('Erreur prix moyens:', error.message);
      res.status(500).json({ error: 'Erreur lors de la récupération des prix.' });
    }
  },

  // ============================================
  // CALCUL - Frais de notaire
  // ============================================
  calculFraisNotaire: (req, res) => {
    try {
      const { prix_achat, type_bien, ancien } = req.body;

      if (!prix_achat || prix_achat <= 0) {
        return res.status(400).json({ error: 'Prix d\'achat invalide.' });
      }

      const frais = calculerFraisNotaire(
        parseFloat(prix_achat),
        type_bien || 'appartement',
        ancien !== false // Par défaut, ancien
      );

      res.json(frais);
    } catch (error) {
      res.status(500).json({ error: 'Erreur calcul frais de notaire.' });
    }
  },

  // ============================================
  // CALCUL - Mensualité d'emprunt
  // ============================================
  calculMensualite: (req, res) => {
    try {
      const { montant, taux, duree_mois } = req.body;

      if (!montant || !taux || !duree_mois) {
        return res.status(400).json({ error: 'Paramètres manquants.' });
      }

      const result = calculerMensualite(
        parseFloat(montant),
        parseFloat(taux),
        parseInt(duree_mois)
      );

      res.json(result);
    } catch (error) {
      res.status(500).json({ error: 'Erreur calcul mensualité.' });
    }
  },

  // ============================================
  // CALCUL - Rentabilité complète
  // ============================================
  calculRentabilite: (req, res) => {
    try {
      const data = req.body;
      const result = calculerRentabilite(data);
      res.json(result);
    } catch (error) {
      console.error('Erreur calcul rentabilité:', error);
      res.status(500).json({ error: 'Erreur calcul rentabilité.' });
    }
  },

  // ============================================
  // TRAVAUX - Grille de prix
  // ============================================
  grilleTravaux: async (req, res) => {
    try {
      const [rows] = await db.query(
        'SELECT * FROM grille_travaux ORDER BY categorie, sous_categorie'
      );
      
      // Grouper par catégorie
      const grille = {};
      rows.forEach(item => {
        if (!grille[item.categorie]) grille[item.categorie] = [];
        grille[item.categorie].push(item);
      });

      res.json(grille);
    } catch (error) {
      // Fallback avec données en dur
      res.json(getGrilleFallback());
    }
  },

  // ============================================
  // TRAVAUX - Estimation rapide
  // ============================================
  estimationTravaux: (req, res) => {
    try {
      const { surface_m2, type_renovation, postes } = req.body;

      if (!surface_m2 || surface_m2 <= 0) {
        return res.status(400).json({ error: 'Surface invalide.' });
      }

      const surface = parseFloat(surface_m2);
      let estimation = { min: 0, max: 0, moyen: 0, detail: [] };

      // Estimation par type de rénovation (prix/m² moyens)
      const grilles = {
        rafraichissement: { min: 200, max: 500, moyen: 350 },
        renovation_legere: { min: 500, max: 900, moyen: 700 },
        renovation_lourde: { min: 900, max: 1500, moyen: 1200 },
        rehabilitation: { min: 1500, max: 2500, moyen: 2000 }
      };

      if (type_renovation && grilles[type_renovation]) {
        const g = grilles[type_renovation];
        estimation.min = Math.round(surface * g.min);
        estimation.max = Math.round(surface * g.max);
        estimation.moyen = Math.round(surface * g.moyen);
      }

      // Si des postes spécifiques sont fournis
      if (postes && Array.isArray(postes)) {
        let totalMin = 0, totalMax = 0, totalMoyen = 0;
        
        postes.forEach(poste => {
          const quantite = poste.quantite || surface;
          totalMin += (poste.prix_min || 0) * quantite;
          totalMax += (poste.prix_max || 0) * quantite;
          totalMoyen += (poste.prix_moyen || 0) * quantite;
          
          estimation.detail.push({
            nom: poste.nom,
            quantite,
            unite: poste.unite || 'm2',
            cout_min: Math.round((poste.prix_min || 0) * quantite),
            cout_max: Math.round((poste.prix_max || 0) * quantite),
            cout_moyen: Math.round((poste.prix_moyen || 0) * quantite)
          });
        });

        estimation.min = Math.round(totalMin);
        estimation.max = Math.round(totalMax);
        estimation.moyen = Math.round(totalMoyen);
      }

      res.json(estimation);
    } catch (error) {
      res.status(500).json({ error: 'Erreur estimation travaux.' });
    }
  },

  // ============================================
  // VILLES - Autocomplétion
  // ============================================
  searchVilles: async (req, res) => {
    try {
      const { q } = req.query;
      if (!q || q.length < 2) return res.json([]);

      const [rows] = await db.query(
        `SELECT nom, code_postal, slug, prix_moyen_m2_appart, prix_moyen_m2_maison 
         FROM villes_populaires 
         WHERE nom LIKE ? OR code_postal LIKE ? 
         ORDER BY population DESC LIMIT 10`,
        [`%${q}%`, `${q}%`]
      );

      res.json(rows);
    } catch (error) {
      res.json([]);
    }
  }
};

// ============================================
// FONCTIONS UTILITAIRES
// ============================================

function calculerStatsDVF(resultats) {
  if (!resultats || resultats.length === 0) {
    return { nb_transactions: 0, par_type: {} };
  }

  const parType = {};

  resultats.forEach(r => {
    const type = r.type_local || 'Autre';
    if (!parType[type]) parType[type] = { prix: [], surfaces: [], prix_m2: [] };

    const prix = parseFloat(r.valeur_fonciere);
    const surface = parseFloat(r.surface_reelle_bati || r.surface_terrain);

    if (prix > 0) parType[type].prix.push(prix);
    if (surface > 0) parType[type].surfaces.push(surface);
    if (prix > 0 && surface > 0) {
      parType[type].prix_m2.push(prix / surface);
    }
  });

  const stats = { nb_transactions: resultats.length, par_type: {} };

  for (const [type, data] of Object.entries(parType)) {
    const prixM2Sorted = [...data.prix_m2].sort((a, b) => a - b);
    const median = prixM2Sorted.length > 0 
      ? prixM2Sorted[Math.floor(prixM2Sorted.length / 2)] 
      : 0;

    stats.par_type[type] = {
      nb_transactions: data.prix.length,
      prix_moyen: data.prix.length ? Math.round(data.prix.reduce((a, b) => a + b, 0) / data.prix.length) : 0,
      prix_moyen_m2: data.prix_m2.length ? Math.round(data.prix_m2.reduce((a, b) => a + b, 0) / data.prix_m2.length) : 0,
      prix_median_m2: Math.round(median),
      surface_moyenne: data.surfaces.length ? Math.round(data.surfaces.reduce((a, b) => a + b, 0) / data.surfaces.length) : 0
    };
  }

  return stats;
}

function getGrilleFallback() {
  return {
    'Rafraîchissement': [
      { sous_categorie: 'Peinture', prix_min_m2: 15, prix_max_m2: 35, prix_moyen_m2: 25, unite: 'm2' },
      { sous_categorie: 'Revêtement sol', prix_min_m2: 20, prix_max_m2: 50, prix_moyen_m2: 35, unite: 'm2' }
    ],
    'Rénovation légère': [
      { sous_categorie: 'Électricité', prix_min_m2: 80, prix_max_m2: 120, prix_moyen_m2: 100, unite: 'm2' },
      { sous_categorie: 'Cuisine', prix_min_m2: 3000, prix_max_m2: 8000, prix_moyen_m2: 5000, unite: 'forfait' }
    ],
    'Rénovation lourde': [
      { sous_categorie: 'Électricité', prix_min_m2: 120, prix_max_m2: 200, prix_moyen_m2: 150, unite: 'm2' },
      { sous_categorie: 'Isolation', prix_min_m2: 80, prix_max_m2: 180, prix_moyen_m2: 120, unite: 'm2' }
    ]
  };
}
