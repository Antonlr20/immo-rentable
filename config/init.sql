-- ===========================================
-- IMMO RENTABLE - Initialisation BDD
-- ===========================================
-- Exécuter: mysql -u root < config/init.sql
-- ===========================================

CREATE DATABASE IF NOT EXISTS immo_rentable
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE immo_rentable;

-- -------------------------------------------
-- Table des simulations sauvegardées
-- -------------------------------------------
CREATE TABLE IF NOT EXISTS simulations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  session_id VARCHAR(128),
  
  -- Informations du bien
  titre VARCHAR(255) NOT NULL,
  adresse VARCHAR(500),
  code_postal VARCHAR(10),
  ville VARCHAR(100),
  type_bien ENUM('appartement', 'maison', 'immeuble', 'terrain', 'local_commercial') DEFAULT 'appartement',
  surface_m2 DECIMAL(10,2),
  nb_pieces INT,
  annee_construction INT,
  dpe CHAR(1),
  
  -- Coûts d'achat
  prix_achat DECIMAL(12,2) NOT NULL,
  frais_notaire DECIMAL(10,2),
  frais_agence DECIMAL(10,2) DEFAULT 0,
  
  -- Travaux
  type_renovation ENUM('aucune', 'rafraichissement', 'renovation_legere', 'renovation_lourde', 'rehabilitation') DEFAULT 'aucune',
  cout_travaux DECIMAL(12,2) DEFAULT 0,
  detail_travaux JSON,
  
  -- Financement
  apport_personnel DECIMAL(12,2) DEFAULT 0,
  montant_emprunt DECIMAL(12,2) DEFAULT 0,
  taux_interet DECIMAL(5,3) DEFAULT 0,
  duree_emprunt_mois INT DEFAULT 240,
  mensualite DECIMAL(10,2) DEFAULT 0,
  
  -- Revenus / Revente
  loyer_mensuel_estime DECIMAL(10,2) DEFAULT 0,
  prix_revente_estime DECIMAL(12,2) DEFAULT 0,
  
  -- Résultats calculés
  cout_total DECIMAL(12,2),
  benefice_revente DECIMAL(12,2),
  rentabilite_brute DECIMAL(5,2),
  rentabilite_nette DECIMAL(5,2),
  cashflow_mensuel DECIMAL(10,2),
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  INDEX idx_ville (ville),
  INDEX idx_code_postal (code_postal),
  INDEX idx_session (session_id),
  INDEX idx_type_bien (type_bien)
) ENGINE=InnoDB;

-- -------------------------------------------
-- Table des prix DVF par commune (cache)
-- -------------------------------------------
CREATE TABLE IF NOT EXISTS dvf_cache (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code_commune VARCHAR(10) NOT NULL,
  code_postal VARCHAR(10),
  nom_commune VARCHAR(100),
  type_bien VARCHAR(50),
  prix_moyen_m2 DECIMAL(10,2),
  prix_median_m2 DECIMAL(10,2),
  nb_transactions INT,
  annee INT,
  trimestre INT,
  derniere_maj TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  UNIQUE KEY uk_commune_type_annee (code_commune, type_bien, annee, trimestre),
  INDEX idx_cp (code_postal)
) ENGINE=InnoDB;

-- -------------------------------------------
-- Grille des coûts de travaux (référentiel)
-- -------------------------------------------
CREATE TABLE IF NOT EXISTS grille_travaux (
  id INT AUTO_INCREMENT PRIMARY KEY,
  categorie VARCHAR(100) NOT NULL,
  sous_categorie VARCHAR(100),
  description VARCHAR(500),
  prix_min_m2 DECIMAL(8,2),
  prix_max_m2 DECIMAL(8,2),
  prix_moyen_m2 DECIMAL(8,2),
  unite VARCHAR(20) DEFAULT 'm2',
  derniere_maj DATE DEFAULT (CURRENT_DATE)
) ENGINE=InnoDB;

-- -------------------------------------------
-- Données initiales : grille de travaux
-- -------------------------------------------
INSERT INTO grille_travaux (categorie, sous_categorie, description, prix_min_m2, prix_max_m2, prix_moyen_m2, unite) VALUES
-- Rafraîchissement
('Rafraîchissement', 'Peinture', 'Peinture murs et plafonds (2 couches)', 15, 35, 25, 'm2'),
('Rafraîchissement', 'Revêtement sol', 'Pose parquet flottant / stratifié', 20, 50, 35, 'm2'),
('Rafraîchissement', 'Faïence', 'Pose carrelage mural cuisine/SDB', 40, 80, 60, 'm2'),

-- Rénovation légère
('Rénovation légère', 'Électricité', 'Mise aux normes partielle', 80, 120, 100, 'm2'),
('Rénovation légère', 'Plomberie', 'Remplacement sanitaires + robinetterie', 800, 2500, 1500, 'piece'),
('Rénovation légère', 'Cuisine', 'Cuisine équipée entrée/milieu de gamme', 3000, 8000, 5000, 'forfait'),
('Rénovation légère', 'Salle de bain', 'Rénovation complète SDB', 4000, 10000, 6500, 'forfait'),
('Rénovation légère', 'Menuiseries', 'Remplacement fenêtres double vitrage', 300, 800, 500, 'piece'),

-- Rénovation lourde
('Rénovation lourde', 'Électricité', 'Réfection complète NF C 15-100', 120, 200, 150, 'm2'),
('Rénovation lourde', 'Plomberie', 'Réfection complète réseaux EU/EV/EF', 100, 180, 140, 'm2'),
('Rénovation lourde', 'Isolation', 'Isolation thermique murs (ITE/ITI)', 80, 180, 120, 'm2'),
('Rénovation lourde', 'Chauffage', 'Installation PAC air/eau', 8000, 15000, 11000, 'forfait'),
('Rénovation lourde', 'Toiture', 'Réfection couverture tuiles', 100, 250, 160, 'm2'),
('Rénovation lourde', 'Charpente', 'Reprise charpente bois', 80, 200, 130, 'm2'),

-- Réhabilitation complète
('Réhabilitation', 'Structure', 'Reprise maçonnerie / structure', 200, 500, 350, 'm2'),
('Réhabilitation', 'Plancher', 'Création / reprise plancher', 100, 300, 180, 'm2'),
('Réhabilitation', 'VRD', 'Viabilisation terrain (eau, élec, assainissement)', 5000, 15000, 9000, 'forfait'),
('Réhabilitation', 'Assainissement', 'Fosse septique / micro-station', 5000, 12000, 8000, 'forfait'),
('Réhabilitation', 'Terrassement', 'Terrassement et mise à niveau', 25, 60, 40, 'm3'),

-- Extérieurs
('Extérieur', 'Piscine', 'Piscine coque 8x4m', 15000, 35000, 22000, 'forfait'),
('Extérieur', 'Terrasse', 'Terrasse bois composite', 80, 180, 120, 'm2'),
('Extérieur', 'Clôture', 'Clôture grillage rigide + portail', 60, 150, 90, 'ml'),
('Extérieur', 'Aménagement paysager', 'Engazonnement + plantations', 15, 40, 25, 'm2');

-- -------------------------------------------
-- Table des villes populaires (SEO + suggestions)
-- -------------------------------------------
CREATE TABLE IF NOT EXISTS villes_populaires (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nom VARCHAR(100) NOT NULL,
  code_postal VARCHAR(10),
  code_insee VARCHAR(10),
  departement VARCHAR(100),
  slug VARCHAR(120) UNIQUE,
  prix_moyen_m2_appart DECIMAL(10,2),
  prix_moyen_m2_maison DECIMAL(10,2),
  population INT,
  description_seo TEXT,
  
  INDEX idx_slug (slug),
  INDEX idx_cp (code_postal)
) ENGINE=InnoDB;

-- Quelques villes principales pour le SEO
INSERT INTO villes_populaires (nom, code_postal, code_insee, departement, slug, prix_moyen_m2_appart, prix_moyen_m2_maison, population, description_seo) VALUES
('La Rochelle', '17000', '17300', 'Charente-Maritime', 'la-rochelle', 4200, 3800, 79000, 'Simulez votre investissement immobilier à La Rochelle. Prix au m², rentabilité locative et estimation des travaux dans la capitale de Charente-Maritime.'),
('Paris', '75000', '75056', 'Paris', 'paris', 10500, 11000, 2161000, 'Calculez la rentabilité de votre achat immobilier à Paris. Analyse des prix DVF, estimation des travaux et projection de revente.'),
('Lyon', '69000', '69123', 'Rhône', 'lyon', 5100, 4800, 522969, 'Investissement immobilier à Lyon : simulez votre projet avec les prix réels du marché et estimez vos coûts de rénovation.'),
('Marseille', '13000', '13055', 'Bouches-du-Rhône', 'marseille', 3200, 3500, 870731, 'Analysez la rentabilité immobilière à Marseille. Comparatif des prix par quartier et simulateur de travaux intégré.'),
('Bordeaux', '33000', '33063', 'Gironde', 'bordeaux', 4600, 4200, 260958, 'Simulation d\'investissement immobilier à Bordeaux. Prix DVF actualisés et calcul de rentabilité locative.'),
('Toulouse', '31000', '31555', 'Haute-Garonne', 'toulouse', 3600, 3400, 498003, 'Estimez votre projet immobilier à Toulouse : prix au m², coûts de rénovation et bénéfice à la revente.'),
('Nantes', '44000', '44109', 'Loire-Atlantique', 'nantes', 3800, 3600, 320732, 'Simulateur immobilier Nantes : calculez votre rentabilité avec les données de transactions réelles.'),
('Royan', '17200', '17306', 'Charente-Maritime', 'royan', 3800, 3200, 19200, 'Investir à Royan : simulation complète avec prix du marché local et estimation des coûts de rénovation.'),
('Rochefort', '17300', '17299', 'Charente-Maritime', 'rochefort', 2100, 1800, 24000, 'Analysez vos opportunités immobilières à Rochefort. Prix attractifs et forte rentabilité potentielle.'),
('Saintes', '17100', '17415', 'Charente-Maritime', 'saintes', 2000, 1700, 26000, 'Simulation immobilière à Saintes : marché accessible avec des opportunités de rénovation rentables.');
