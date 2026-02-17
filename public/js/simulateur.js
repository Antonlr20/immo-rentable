/**
 * IMMO RENTABLE — Simulateur de rentabilité
 */

let currentStep = 1;
let chartInstance = null;

// ===========================================
// Navigation entre étapes
// ===========================================
function goToStep(step) {
  // Validation étape 1
  if (step > 1 && currentStep === 1) {
    const prixAchat = parseFloat(document.getElementById('prix_achat').value);
    if (!prixAchat || prixAchat <= 0) {
      showToast('Veuillez entrer un prix d\'achat valide.', 'error');
      document.getElementById('prix_achat').focus();
      return;
    }
  }

  // Masquer toutes les étapes
  document.querySelectorAll('.sim-step').forEach(el => el.hidden = true);
  
  // Afficher l'étape demandée
  document.getElementById(`step-${step}`).hidden = false;

  // Mettre à jour la barre de progression
  document.querySelectorAll('.sim-progress-step').forEach(el => {
    const s = parseInt(el.dataset.step);
    el.classList.remove('active', 'done');
    if (s === step) el.classList.add('active');
    if (s < step) el.classList.add('done');
  });

  currentStep = step;

  // Actions spécifiques à l'étape
  if (step === 2) updateTravauxEstimation();
  
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ===========================================
// Étape 1 : Calcul frais de notaire en direct
// ===========================================
document.addEventListener('DOMContentLoaded', () => {
  const prixInput = document.getElementById('prix_achat');
  const ancienSelect = document.getElementById('ancien');
  const cpInput = document.getElementById('code_postal');

  if (prixInput) {
    prixInput.addEventListener('input', updateNotaire);
    if (ancienSelect) ancienSelect.addEventListener('change', updateNotaire);
  }

  // Chargement DVF au changement de code postal
  if (cpInput) {
    cpInput.addEventListener('change', loadDVF);
    cpInput.addEventListener('blur', loadDVF);
  }

  // Radio cards travaux
  document.querySelectorAll('input[name="type_renovation"]').forEach(radio => {
    radio.addEventListener('change', () => {
      document.querySelectorAll('.radio-card').forEach(c => c.classList.remove('active'));
      radio.closest('.radio-card').classList.add('active');
      updateTravauxEstimation();
    });
  });
});

async function updateNotaire() {
  const prix = parseFloat(document.getElementById('prix_achat').value);
  const ancien = document.getElementById('ancien').value === 'true';

  if (!prix || prix <= 0) {
    document.getElementById('notaire-dmto').textContent = '—';
    document.getElementById('notaire-emoluments').textContent = '—';
    document.getElementById('notaire-divers').textContent = '—';
    document.getElementById('notaire-total').textContent = '—';
    return;
  }

  try {
    const data = await apiPost('/api/calcul/frais-notaire', {
      prix_achat: prix,
      ancien: ancien
    });

    document.getElementById('notaire-dmto').textContent = formatEuros(data.droits_mutation);
    document.getElementById('notaire-emoluments').textContent = formatEuros(data.emoluments_notaire + data.tva_emoluments);
    document.getElementById('notaire-divers').textContent = formatEuros(data.frais_divers + data.contribution_securite);
    document.getElementById('notaire-total').textContent = formatEuros(data.total);
  } catch (e) {
    // Calcul local en fallback
    const taux = ancien ? 0.078 : 0.025;
    const total = Math.round(prix * taux);
    document.getElementById('notaire-total').textContent = formatEuros(total);
  }
}

// ===========================================
// Étape 1 : Chargement DVF
// ===========================================
async function loadDVF() {
  const cp = document.getElementById('code_postal').value;
  if (!cp || cp.length < 5) return;

  const dvfPreview = document.getElementById('dvf-preview');
  const dvfData = document.getElementById('dvf-data');

  try {
    dvfPreview.hidden = false;
    dvfData.innerHTML = '<p class="loading">Chargement des données DVF...</p>';

    const data = await apiGet(`/api/dvf/prix-moyens/${cp}`);
    const stats = data.stats || data.data;

    if (!stats || (stats.par_type && Object.keys(stats.par_type).length === 0)) {
      dvfData.innerHTML = '<p>Aucune donnée DVF trouvée pour ce code postal.</p>';
      return;
    }

    let html = '<div class="dvf-stats">';
    
    const parType = stats.par_type || {};
    for (const [type, info] of Object.entries(parType)) {
      html += `
        <div class="dvf-stat">
          <div class="dvf-stat-value">${formatEuros(info.prix_moyen_m2)}/m²</div>
          <div class="dvf-stat-label">${type}</div>
          <small>${info.nb_transactions} transactions</small>
        </div>`;
    }
    
    // Si c'est des données cachées (format différent)
    if (Array.isArray(stats)) {
      stats.forEach(s => {
        html += `
          <div class="dvf-stat">
            <div class="dvf-stat-value">${formatEuros(s.prix_moyen_m2)}/m²</div>
            <div class="dvf-stat-label">${s.type_bien || 'Tous'}</div>
          </div>`;
      });
    }

    html += '</div>';
    dvfData.innerHTML = html;

  } catch (e) {
    dvfData.innerHTML = '<p>Impossible de charger les données DVF. Réessayez plus tard.</p>';
  }
}

// ===========================================
// Étape 2 : Estimation travaux
// ===========================================
function updateTravauxEstimation() {
  const surface = parseFloat(document.getElementById('surface_m2')?.value) || 70;
  const type = document.querySelector('input[name="type_renovation"]:checked')?.value || 'aucune';

  const grilles = {
    aucune: { min: 0, max: 0, moyen: 0 },
    rafraichissement: { min: 200, max: 500, moyen: 350 },
    renovation_legere: { min: 500, max: 900, moyen: 700 },
    renovation_lourde: { min: 900, max: 1500, moyen: 1200 },
    rehabilitation: { min: 1500, max: 2500, moyen: 2000 }
  };

  const g = grilles[type] || grilles.aucune;
  const min = surface * g.min;
  const max = surface * g.max;
  const moyen = surface * g.moyen;

  document.getElementById('travaux-min').textContent = formatEuros(min);
  document.getElementById('travaux-moyen').textContent = formatEuros(moyen);
  document.getElementById('travaux-max').textContent = formatEuros(max);

  // Pré-remplir le champ coût
  document.getElementById('cout_travaux').value = Math.round(moyen);
}

// ===========================================
// Étape 4 : Calcul des résultats
// ===========================================
async function calculerResultats() {
  const data = collectFormData();

  try {
    const resultats = await apiPost('/api/calcul/rentabilite', data);
    afficherResultats(resultats);
    goToStep(4);
  } catch (e) {
    showToast('Erreur lors du calcul. Veuillez réessayer.', 'error');
  }
}

function collectFormData() {
  return {
    titre: document.getElementById('titre')?.value || '',
    type_bien: document.getElementById('type_bien')?.value || 'appartement',
    surface_m2: parseFloat(document.getElementById('surface_m2')?.value) || 0,
    nb_pieces: parseInt(document.getElementById('nb_pieces')?.value) || 0,
    code_postal: document.getElementById('code_postal')?.value || '',
    ville: document.getElementById('ville')?.value || '',
    prix_achat: parseFloat(document.getElementById('prix_achat')?.value) || 0,
    ancien: document.getElementById('ancien')?.value === 'true',
    frais_agence: parseFloat(document.getElementById('frais_agence')?.value) || 0,
    type_renovation: document.querySelector('input[name="type_renovation"]:checked')?.value || 'aucune',
    cout_travaux: parseFloat(document.getElementById('cout_travaux')?.value) || 0,
    apport_personnel: parseFloat(document.getElementById('apport_personnel')?.value) || 0,
    taux_interet: parseFloat(document.getElementById('taux_interet')?.value) || 0,
    duree_emprunt_mois: parseInt(document.getElementById('duree_emprunt')?.value) || 240,
    loyer_mensuel_estime: parseFloat(document.getElementById('loyer_mensuel_estime')?.value) || 0,
    prix_revente_estime: parseFloat(document.getElementById('prix_revente_estime')?.value) || 0
  };
}

function afficherResultats(r) {
  // Indicateur global
  const badge = document.getElementById('indicator-badge');
  const text = document.getElementById('indicator-text');
  
  badge.className = `indicator-badge ${r.indicateur}`;
  const labels = {
    excellent: 'Excellent investissement',
    bon: 'Bon investissement',
    correct: 'Investissement correct',
    faible: 'Rentabilité faible'
  };
  badge.textContent = labels[r.indicateur] || r.indicateur;
  text.textContent = `Rentabilité nette : ${formatPourcent(r.rentabilite_nette)} — Cashflow : ${formatEuros(r.cashflow_mensuel)}/mois`;

  // Coût total
  document.getElementById('res-cout-total').textContent = formatEuros(r.cout_total);
  document.getElementById('res-prix-achat').textContent = formatEuros(r.prix_achat);
  document.getElementById('res-frais-notaire').textContent = formatEuros(r.frais_notaire);
  document.getElementById('res-frais-agence').textContent = formatEuros(r.frais_agence);
  document.getElementById('res-travaux').textContent = formatEuros(r.cout_travaux);

  // Financement
  document.getElementById('res-mensualite').textContent = `${formatEuros(r.mensualite)} /mois`;
  document.getElementById('res-emprunt').textContent = formatEuros(r.montant_emprunt);
  document.getElementById('res-cout-credit').textContent = formatEuros(r.cout_credit);
  document.getElementById('res-apport').textContent = formatEuros(r.apport_personnel);

  // Rentabilité
  document.getElementById('res-renta-nette').textContent = `${formatPourcent(r.rentabilite_nette)} nette`;
  document.getElementById('res-renta-brute').textContent = formatPourcent(r.rentabilite_brute);
  document.getElementById('res-loyer-net').textContent = formatEuros(r.loyer_net_annuel);
  document.getElementById('res-cashflow').textContent = `${formatEuros(r.cashflow_mensuel)} /mois`;

  // Revente
  document.getElementById('res-benefice').textContent = formatEuros(r.benefice_revente);
  document.getElementById('res-prix-revente').textContent = formatEuros(r.prix_revente);
  document.getElementById('res-plus-value').textContent = formatEuros(r.plus_value_brute);
  document.getElementById('res-roi').textContent = formatPourcent(r.roi);

  // Graphique
  createChart(r);
}

function createChart(r) {
  const canvas = document.getElementById('rentabiliteChart');
  if (!canvas) return;

  if (chartInstance) chartInstance.destroy();

  chartInstance = new Chart(canvas, {
    type: 'doughnut',
    data: {
      labels: ['Prix d\'achat', 'Frais de notaire', 'Frais d\'agence', 'Travaux'],
      datasets: [{
        data: [r.prix_achat, r.frais_notaire, r.frais_agence, r.cout_travaux],
        backgroundColor: ['#1a5c3a', '#248a55', '#c8702a', '#e8923e'],
        borderWidth: 0,
        hoverOffset: 8
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            padding: 16,
            font: { family: 'DM Sans', size: 13 }
          }
        },
        tooltip: {
          callbacks: {
            label: function(ctx) {
              const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
              const pct = ((ctx.parsed / total) * 100).toFixed(1);
              return `${ctx.label}: ${formatEuros(ctx.parsed)} (${pct}%)`;
            }
          }
        }
      }
    }
  });
}

// ===========================================
// Sauvegarde
// ===========================================
async function sauvegarderSimulation() {
  const data = collectFormData();
  
  try {
    const result = await apiPost('/simulation/save', data);
    if (result.success) {
      showToast('Simulation sauvegardée avec succès !', 'success');
    }
  } catch (e) {
    showToast('Erreur lors de la sauvegarde.', 'error');
  }
}

function nouvelleSimulation() {
  // Réinitialiser le formulaire
  document.querySelectorAll('.sim-step input[type="number"]').forEach(i => i.value = '');
  document.querySelectorAll('.sim-step input[type="text"]').forEach(i => i.value = '');
  document.getElementById('type_bien').value = 'appartement';
  document.getElementById('ancien').value = 'true';
  document.getElementById('cout_travaux').value = '0';
  document.getElementById('taux_interet').value = '3.50';
  document.getElementById('duree_emprunt').value = '240';

  // Réinitialiser radio
  document.querySelector('input[name="type_renovation"][value="aucune"]').checked = true;
  document.querySelectorAll('.radio-card').forEach(c => c.classList.remove('active'));
  document.querySelector('.radio-card:first-child').classList.add('active');

  goToStep(1);
}
