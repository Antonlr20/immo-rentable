/**
 * Middleware SEO - Gestion automatique des meta tags,
 * données structurées et headers de performance
 */

// Données SEO par défaut pour chaque route
const seoDefaults = {
  '/': {
    title: 'Immo Rentable — Simulateur d\'investissement immobilier gratuit',
    description: 'Calculez la rentabilité de votre achat immobilier : frais de notaire, coût des travaux, bénéfice à la revente. Données DVF officielles et estimateur de travaux BTP.',
    keywords: 'simulateur immobilier, rentabilité immobilière, calcul investissement, frais notaire, estimation travaux, DVF, prix immobilier',
    type: 'WebSite',
    schema: {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      'name': 'Immo Rentable',
      'description': 'Simulateur d\'investissement immobilier avec calculateur de rentabilité et estimateur de travaux',
      'url': '',
      'applicationCategory': 'FinanceApplication',
      'operatingSystem': 'Web',
      'offers': {
        '@type': 'Offer',
        'price': '0',
        'priceCurrency': 'EUR'
      }
    }
  },
  '/simulateur': {
    title: 'Simulateur de rentabilité immobilière — Calcul gratuit | Immo Rentable',
    description: 'Simulez votre investissement immobilier en 3 étapes : prix d\'achat, estimation des travaux et calcul du bénéfice. Frais de notaire et rentabilité calculés automatiquement.',
    keywords: 'simulateur rentabilité, calcul immobilier, frais notaire, investissement locatif, rendement immobilier',
    type: 'WebPage',
    schema: {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      'name': 'Simulateur de rentabilité immobilière',
      'applicationCategory': 'FinanceApplication',
      'operatingSystem': 'Web'
    }
  },
  '/estimateur-travaux': {
    title: 'Estimateur de travaux de rénovation — Prix au m² 2025 | Immo Rentable',
    description: 'Estimez le coût de vos travaux de rénovation : peinture, électricité, plomberie, isolation, toiture. Grille de prix BTP actualisée par des professionnels du bâtiment.',
    keywords: 'estimation travaux, prix rénovation m2, coût travaux maison, devis rénovation, prix peinture, prix plomberie',
    type: 'WebPage',
    schema: {
      '@context': 'https://schema.org',
      '@type': 'Service',
      'name': 'Estimateur de travaux de rénovation',
      'description': 'Outil gratuit d\'estimation des coûts de travaux de rénovation',
      'provider': { '@type': 'Organization', 'name': 'Immo Rentable' }
    }
  },
  '/prix-immobilier': {
    title: 'Prix immobilier par ville — Données DVF officielles | Immo Rentable',
    description: 'Consultez les prix immobiliers réels par ville grâce aux données DVF (Demandes de Valeurs Foncières). Transactions vérifiées et prix au m² actualisés.',
    keywords: 'prix immobilier, DVF, prix m2, transactions immobilières, prix par ville, données foncières',
    type: 'WebPage',
    schema: {
      '@context': 'https://schema.org',
      '@type': 'Dataset',
      'name': 'Prix immobilier par ville - DVF',
      'description': 'Données de transactions immobilières issues de DVF',
      'license': 'https://www.etalab.gouv.fr/licence-ouverte-open-licence/'
    }
  },
  '/guide': {
    title: 'Guide de l\'investissement immobilier — Conseils pratiques | Immo Rentable',
    description: 'Tout savoir pour investir dans l\'immobilier : frais de notaire, types de rénovation, calcul de rentabilité, fiscalité et pièges à éviter.',
    keywords: 'guide investissement immobilier, conseils achat, frais notaire calcul, rentabilité locative, fiscalité immobilière',
    type: 'Article'
  }
};

module.exports = (req, res, next) => {
  const baseUrl = process.env.BASE_URL || 'http://localhost:3000';
  const path = req.path;
  
  // Récupérer les données SEO pour cette route (ou défaut)
  const pageSeo = seoDefaults[path] || {};
  
  // Construire l'objet SEO
  res.locals.seo = {
    title: pageSeo.title || 'Immo Rentable — Simulateur d\'investissement immobilier',
    description: pageSeo.description || 'Calculez la rentabilité de votre projet immobilier gratuitement.',
    keywords: pageSeo.keywords || 'immobilier, investissement, simulateur',
    canonical: `${baseUrl}${path === '/' ? '' : path}`,
    ogType: pageSeo.type || 'WebPage',
    ogImage: `${baseUrl}/images/og-immo-rentable.jpg`,
    baseUrl: baseUrl,
    noindex: false,
    schema: pageSeo.schema ? JSON.stringify({
      ...pageSeo.schema,
      url: pageSeo.schema.url === '' ? baseUrl : pageSeo.schema.url
    }) : null
  };

  // Headers SEO / performance
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  
  next();
};

// Export pour utilisation dynamique dans les routes
module.exports.seoDefaults = seoDefaults;
