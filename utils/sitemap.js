const db = require('../config/db');

module.exports = async (req, res) => {
  const baseUrl = process.env.BASE_URL || 'http://localhost:3000';

  // Pages statiques
  const staticPages = [
    { url: '/', priority: '1.0', changefreq: 'weekly' },
    { url: '/simulateur', priority: '0.9', changefreq: 'monthly' },
    { url: '/estimateur-travaux', priority: '0.9', changefreq: 'monthly' },
    { url: '/prix-immobilier', priority: '0.8', changefreq: 'weekly' },
    { url: '/guide', priority: '0.7', changefreq: 'monthly' }
  ];

  // Pages dynamiques (villes)
  let villePages = [];
  try {
    const [villes] = await db.query('SELECT slug FROM villes_populaires');
    villePages = villes.map(v => ({
      url: `/prix-immobilier/${v.slug}`,
      priority: '0.7',
      changefreq: 'weekly'
    }));
  } catch (e) { /* DB pas prête */ }

  const allPages = [...staticPages, ...villePages];
  const today = new Date().toISOString().split('T')[0];

  let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`;

  allPages.forEach(page => {
    xml += `
  <url>
    <loc>${baseUrl}${page.url}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`;
  });

  xml += `
</urlset>`;

  res.header('Content-Type', 'application/xml');
  res.send(xml);
};
