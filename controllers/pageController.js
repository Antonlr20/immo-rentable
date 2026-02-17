const db = require('../config/db');

module.exports = {
  // ============================================
  // ACCUEIL
  // ============================================
  home: async (req, res) => {
    try {
      // Récupérer les villes populaires pour le maillage interne
      let villes = [];
      try {
        const [rows] = await db.query(
          'SELECT nom, slug, prix_moyen_m2_appart, prix_moyen_m2_maison FROM villes_populaires ORDER BY population DESC LIMIT 10'
        );
        villes = rows;
      } catch (e) {
        // DB pas encore initialisée, pas grave
      }

      res.render('pages/home', { villes });
    } catch (error) {
      console.error('Erreur page accueil:', error);
      res.render('pages/home', { villes: [] });
    }
  },

  // ============================================
  // SIMULATEUR
  // ============================================
  simulateur: async (req, res) => {
    let grilleTravaux = [];
    try {
      const [rows] = await db.query(
        'SELECT * FROM grille_travaux ORDER BY categorie, sous_categorie'
      );
      grilleTravaux = rows;
    } catch (e) { /* DB pas prête */ }

    res.render('pages/simulateur', { grilleTravaux });
  },

  // ============================================
  // ESTIMATEUR DE TRAVAUX
  // ============================================
  estimateurTravaux: async (req, res) => {
    let grilleTravaux = [];
    try {
      const [rows] = await db.query(
        'SELECT * FROM grille_travaux ORDER BY categorie, sous_categorie'
      );
      grilleTravaux = rows;
    } catch (e) { /* DB pas prête */ }

    // Grouper par catégorie pour l'affichage
    const categories = {};
    grilleTravaux.forEach(item => {
      if (!categories[item.categorie]) {
        categories[item.categorie] = [];
      }
      categories[item.categorie].push(item);
    });

    res.render('pages/estimateur-travaux', { categories, grilleTravaux });
  },

  // ============================================
  // PRIX IMMOBILIER (liste villes)
  // ============================================
  prixImmobilier: async (req, res) => {
    let villes = [];
    try {
      const [rows] = await db.query(
        'SELECT * FROM villes_populaires ORDER BY nom ASC'
      );
      villes = rows;
    } catch (e) { /* DB pas prête */ }

    res.render('pages/prix-immobilier', { villes });
  },

  // ============================================
  // PRIX PAR VILLE (page SEO dynamique)
  // ============================================
  prixVille: async (req, res) => {
    const { slug } = req.params;
    
    try {
      const [rows] = await db.query(
        'SELECT * FROM villes_populaires WHERE slug = ?', [slug]
      );

      if (rows.length === 0) {
        return res.status(404).render('pages/404', {
          seo: { ...res.locals.seo, title: 'Ville introuvable', noindex: true }
        });
      }

      const ville = rows[0];
      const baseUrl = process.env.BASE_URL || 'http://localhost:3000';

      // SEO dynamique pour cette ville
      res.locals.seo = {
        title: `Prix immobilier ${ville.nom} — Prix m² et rentabilité | Immo Rentable`,
        description: ville.description_seo || `Découvrez les prix immobiliers à ${ville.nom} (${ville.code_postal}). Prix au m², transactions DVF et simulateur de rentabilité.`,
        keywords: `prix immobilier ${ville.nom}, prix m2 ${ville.nom}, investir ${ville.nom}, ${ville.code_postal}`,
        canonical: `${baseUrl}/prix-immobilier/${slug}`,
        ogType: 'WebPage',
        ogImage: `${baseUrl}/images/og-immo-rentable.jpg`,
        baseUrl,
        noindex: false,
        schema: JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'Place',
          'name': ville.nom,
          'address': {
            '@type': 'PostalAddress',
            'addressLocality': ville.nom,
            'postalCode': ville.code_postal,
            'addressCountry': 'FR'
          }
        })
      };

      res.render('pages/prix-ville', { ville });
    } catch (error) {
      console.error('Erreur page ville:', error);
      res.status(500).render('pages/500');
    }
  },

  // ============================================
  // GUIDE
  // ============================================
  guide: (req, res) => {
    res.render('pages/guide');
  }
};
