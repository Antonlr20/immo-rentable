/**
 * IMMO RENTABLE - Fonctions de calcul immobilier
 * ===============================================
 * Calculs conformes à la législation française 2024-2025
 */

/**
 * Calculer les frais de notaire
 * Barème officiel des émoluments + droits de mutation
 */
function calculerFraisNotaire(prixAchat, typeBien = 'appartement', ancien = true) {
  // Droits de mutation (DMTO)
  // Ancien : ~5.80% | Neuf : ~0.715%
  const tauxDMTO = ancien ? 0.058 : 0.00715;
  const droitsMutation = prixAchat * tauxDMTO;

  // Émoluments du notaire (barème dégressif 2024)
  let emoluments = 0;
  const tranches = [
    { limite: 6500, taux: 0.03870 },
    { limite: 17000, taux: 0.01596 },
    { limite: 60000, taux: 0.01064 },
    { limite: Infinity, taux: 0.00799 }
  ];

  let restant = prixAchat;
  let precedent = 0;

  for (const tranche of tranches) {
    const assiette = Math.min(restant, tranche.limite - precedent);
    if (assiette <= 0) break;
    emoluments += assiette * tranche.taux;
    restant -= assiette;
    precedent = tranche.limite;
  }

  // TVA sur émoluments (20%)
  const tvaEmoluments = emoluments * 0.20;

  // Frais divers (formalités, débours) : ~1000-1500€
  const fraisDivers = Math.max(1000, prixAchat * 0.001);

  // Contribution de sécurité immobilière (0.10%)
  const csi = prixAchat * 0.001;

  const total = droitsMutation + emoluments + tvaEmoluments + fraisDivers + csi;
  const pourcentage = (total / prixAchat) * 100;

  return {
    prix_achat: prixAchat,
    ancien,
    droits_mutation: Math.round(droitsMutation),
    emoluments_notaire: Math.round(emoluments),
    tva_emoluments: Math.round(tvaEmoluments),
    frais_divers: Math.round(fraisDivers),
    contribution_securite: Math.round(csi),
    total: Math.round(total),
    pourcentage: Math.round(pourcentage * 100) / 100
  };
}

/**
 * Calculer la mensualité d'un prêt immobilier
 * Formule standard d'amortissement
 */
function calculerMensualite(montant, tauxAnnuel, dureeMois) {
  if (tauxAnnuel === 0) {
    return {
      mensualite: Math.round(montant / dureeMois),
      cout_total_credit: montant,
      cout_interets: 0
    };
  }

  const tauxMensuel = tauxAnnuel / 100 / 12;
  const mensualite = montant * (tauxMensuel * Math.pow(1 + tauxMensuel, dureeMois)) /
    (Math.pow(1 + tauxMensuel, dureeMois) - 1);

  const coutTotalCredit = mensualite * dureeMois;
  const coutInterets = coutTotalCredit - montant;

  // Tableau d'amortissement simplifié (première et dernière année)
  const amortissement = [];
  let capitalRestant = montant;

  for (let mois = 1; mois <= dureeMois; mois++) {
    const interetsMois = capitalRestant * tauxMensuel;
    const capitalMois = mensualite - interetsMois;
    capitalRestant -= capitalMois;

    // On ne garde que les 12 premiers mois et les 12 derniers
    if (mois <= 12 || mois > dureeMois - 12) {
      amortissement.push({
        mois,
        mensualite: Math.round(mensualite),
        capital: Math.round(capitalMois),
        interets: Math.round(interetsMois),
        capital_restant: Math.max(0, Math.round(capitalRestant))
      });
    }
  }

  return {
    mensualite: Math.round(mensualite * 100) / 100,
    cout_total_credit: Math.round(coutTotalCredit),
    cout_interets: Math.round(coutInterets),
    taux_annuel: tauxAnnuel,
    duree_mois: dureeMois,
    duree_annees: Math.round(dureeMois / 12 * 10) / 10,
    amortissement
  };
}

/**
 * Calculer la rentabilité complète d'un investissement
 */
function calculerRentabilite(data) {
  const prixAchat = parseFloat(data.prix_achat) || 0;
  const fraisAgence = parseFloat(data.frais_agence) || 0;
  const coutTravaux = parseFloat(data.cout_travaux) || 0;
  const loyerMensuel = parseFloat(data.loyer_mensuel_estime) || 0;
  const prixRevente = parseFloat(data.prix_revente_estime) || 0;
  const apport = parseFloat(data.apport_personnel) || 0;
  const tauxInteret = parseFloat(data.taux_interet) || 0;
  const dureeMois = parseInt(data.duree_emprunt_mois) || 240;
  const ancien = data.ancien !== false;

  // 1. Frais de notaire
  const fraisNotaire = calculerFraisNotaire(prixAchat, data.type_bien, ancien);

  // 2. Coût total d'acquisition
  const coutTotal = prixAchat + fraisNotaire.total + fraisAgence + coutTravaux;

  // 3. Emprunt
  const montantEmprunt = Math.max(0, coutTotal - apport);
  let mensualite = 0;
  let coutCredit = 0;
  
  if (montantEmprunt > 0 && tauxInteret > 0) {
    const emprunt = calculerMensualite(montantEmprunt, tauxInteret, dureeMois);
    mensualite = emprunt.mensualite;
    coutCredit = emprunt.cout_interets;
  } else if (montantEmprunt > 0) {
    mensualite = montantEmprunt / dureeMois;
  }

  // 4. Rentabilité locative brute
  const loyerAnnuel = loyerMensuel * 12;
  const rentaBrute = prixAchat > 0 ? (loyerAnnuel / prixAchat) * 100 : 0;

  // 5. Charges estimées (taxe foncière + charges copro + vacance + entretien)
  // Estimation : ~30% des loyers
  const chargesAnnuelles = loyerAnnuel * 0.30;
  const loyerNetAnnuel = loyerAnnuel - chargesAnnuelles;

  // 6. Rentabilité nette
  const rentaNette = coutTotal > 0 ? (loyerNetAnnuel / coutTotal) * 100 : 0;

  // 7. Cashflow mensuel
  const cashflowMensuel = loyerMensuel - mensualite - (chargesAnnuelles / 12);

  // 8. Bénéfice à la revente
  // Plus-value brute
  const plusValueBrute = prixRevente - prixAchat;
  // Bénéfice net (revente - coût total - intérêts du crédit)
  const beneficeRevente = prixRevente > 0 ? prixRevente - coutTotal - coutCredit : 0;
  
  // Plus-value imposable (simplifié - sans abattements durée de détention)
  const impotPlusValue = Math.max(0, plusValueBrute * 0.362); // 19% IR + 17.2% PS

  // 9. ROI (Return on Investment)
  const roi = apport > 0 ? ((beneficeRevente + loyerNetAnnuel * (dureeMois / 12)) / apport) * 100 : 0;

  return {
    // Coûts
    prix_achat: prixAchat,
    frais_notaire: fraisNotaire.total,
    frais_notaire_detail: fraisNotaire,
    frais_agence: fraisAgence,
    cout_travaux: coutTravaux,
    cout_total: Math.round(coutTotal),

    // Financement
    apport_personnel: apport,
    montant_emprunt: Math.round(montantEmprunt),
    mensualite: Math.round(mensualite * 100) / 100,
    cout_credit: Math.round(coutCredit),

    // Revenus locatifs
    loyer_mensuel: loyerMensuel,
    loyer_annuel: Math.round(loyerAnnuel),
    charges_annuelles_estimees: Math.round(chargesAnnuelles),
    loyer_net_annuel: Math.round(loyerNetAnnuel),

    // Rentabilité
    rentabilite_brute: Math.round(rentaBrute * 100) / 100,
    rentabilite_nette: Math.round(rentaNette * 100) / 100,
    cashflow_mensuel: Math.round(cashflowMensuel),

    // Revente
    prix_revente: prixRevente,
    plus_value_brute: Math.round(plusValueBrute),
    impot_plus_value_estime: Math.round(impotPlusValue),
    benefice_revente: Math.round(beneficeRevente),

    // ROI global
    roi: Math.round(roi * 100) / 100,

    // Indicateurs
    indicateur: rentaNette >= 7 ? 'excellent' :
                rentaNette >= 5 ? 'bon' :
                rentaNette >= 3 ? 'correct' : 'faible'
  };
}

module.exports = { calculerFraisNotaire, calculerMensualite, calculerRentabilite };
