# 🏠 Immo Rentable — Simulateur d'investissement immobilier

Simulateur gratuit de rentabilité immobilière avec données DVF officielles et estimateur de travaux BTP.

## Stack technique

- **Backend** : Node.js + Express
- **Templating** : EJS
- **Base de données** : MySQL
- **Frontend** : CSS custom + Chart.js
- **API externe** : DVF (Demandes de Valeurs Foncières)

## Installation

```bash
# 1. Cloner le projet
git clone <repo-url>
cd immo-rentable

# 2. Installer les dépendances
npm install

# 3. Configurer l'environnement
cp .env.example .env
# Éditer .env avec vos paramètres MySQL

# 4. Initialiser la base de données
mysql -u root -p < config/init.sql

# 5. Lancer le serveur
npm run dev
```

Le site sera accessible sur `http://localhost:3000`

## Structure du projet

```
immo-rentable/
├── config/
│   ├── db.js              # Connexion MySQL
│   └── init.sql           # Script d'initialisation BDD
├── controllers/
│   ├── pageController.js  # Pages SEO
│   ├── apiController.js   # API calculs + DVF
│   └── simulationController.js
├── middleware/
│   └── seo.js             # Meta tags, Schema.org, canonical
├── public/
│   ├── css/style.css
│   ├── js/
│   │   ├── app.js         # Utilitaires globaux
│   │   ├── simulateur.js  # Logique simulateur multi-étapes
│   │   ├── estimateur.js  # Estimateur travaux
│   │   └── dvf.js         # Recherche DVF
│   └── images/
├── routes/
│   ├── pages.js           # Routes SEO (URLs propres)
│   ├── api.js             # Endpoints API
│   └── simulation.js      # CRUD simulations
├── utils/
│   ├── calculs.js         # Frais notaire, mensualité, rentabilité
│   └── sitemap.js         # Sitemap.xml dynamique
├── views/
│   ├── partials/          # head.ejs, header.ejs, footer.ejs
│   └── pages/             # Toutes les pages
├── server.js
├── package.json
└── .env.example
```

## Pages et URLs SEO

| URL | Page | Priorité |
|-----|------|----------|
| `/` | Accueil + FAQ rich snippets | 1.0 |
| `/simulateur` | Simulateur multi-étapes | 0.9 |
| `/estimateur-travaux` | Grille de prix BTP | 0.9 |
| `/prix-immobilier` | Liste des villes | 0.8 |
| `/prix-immobilier/:slug` | Page ville dynamique | 0.7 |
| `/guide` | Guide investissement | 0.7 |

## Fonctionnalités SEO intégrées

- **Meta tags** complets (title, description, keywords, canonical)
- **Open Graph** + Twitter Cards
- **Schema.org** : WebApplication, FAQPage, BreadcrumbList, Place
- **Sitemap.xml** dynamique (pages statiques + villes)
- **Robots.txt** avec directives
- **URLs propres** et sémantiques
- **Maillage interne** footer + liens contextuels
- **Contenu riche** : FAQ, guide, descriptions par ville
- **Pages par ville** pour le SEO local (extensible)
- **Fil d'Ariane** (breadcrumb)
- **Balises sémantiques** HTML5 (article, section, nav, main)
- **Accessibilité** : ARIA labels, skip-link, rôles

## API disponibles

| Endpoint | Méthode | Description |
|----------|---------|-------------|
| `/api/dvf/recherche?code_postal=17000` | GET | Transactions DVF |
| `/api/dvf/prix-moyens/:cp` | GET | Prix moyens par CP |
| `/api/calcul/frais-notaire` | POST | Calcul frais notaire |
| `/api/calcul/mensualite` | POST | Mensualité d'emprunt |
| `/api/calcul/rentabilite` | POST | Rentabilité complète |
| `/api/travaux/grille` | GET | Grille de prix BTP |
| `/api/travaux/estimation` | POST | Estimation rapide |
| `/api/villes/search?q=` | GET | Autocomplétion villes |

## Ajouter des villes (SEO)

Pour ajouter de nouvelles pages villes et améliorer le référencement local :

```sql
INSERT INTO villes_populaires 
(nom, code_postal, code_insee, departement, slug, prix_moyen_m2_appart, prix_moyen_m2_maison, population, description_seo)
VALUES 
('Nice', '06000', '06088', 'Alpes-Maritimes', 'nice', 4800, 5200, 342669, 
 'Simulez votre investissement immobilier à Nice...');
```

La page sera automatiquement accessible sur `/prix-immobilier/nice` et ajoutée au sitemap.

## Licence

ISC
