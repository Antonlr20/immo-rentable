/**
 * IMMO RENTABLE — Recherche DVF
 */

async function rechercherDVF() {
  const cp = document.getElementById('search-cp').value;
  if (!cp || cp.length < 5) {
    showToast('Veuillez entrer un code postal à 5 chiffres.', 'error');
    return;
  }

  const resultsDiv = document.getElementById('dvf-results');
  resultsDiv.hidden = false;
  resultsDiv.innerHTML = '<p class="loading">Recherche des transactions DVF...</p>';

  try {
    const data = await apiGet(`/api/dvf/recherche?code_postal=${cp}`);
    
    if (!data.nb_resultats) {
      resultsDiv.innerHTML = '<p>Aucune transaction trouvée pour ce code postal.</p>';
      return;
    }

    let html = `<h3>${data.nb_resultats} transactions trouvées</h3>`;
    
    // Stats
    if (data.stats && data.stats.par_type) {
      html += '<div class="dvf-stats">';
      for (const [type, info] of Object.entries(data.stats.par_type)) {
        html += `
          <div class="dvf-stat">
            <div class="dvf-stat-value">${formatEuros(info.prix_moyen_m2)}/m²</div>
            <div class="dvf-stat-label">${type}</div>
            <small>${info.nb_transactions} ventes — moy. ${formatEuros(info.prix_moyen)}</small>
          </div>`;
      }
      html += '</div>';
    }

    // Dernières transactions
    if (data.transactions && data.transactions.length > 0) {
      html += '<h4 style="margin-top: 1.5rem;">Dernières transactions</h4>';
      html += '<div class="table-responsive"><table class="travaux-table">';
      html += '<thead><tr><th>Date</th><th>Type</th><th>Surface</th><th>Prix</th><th>Prix/m²</th></tr></thead><tbody>';
      
      data.transactions.slice(0, 20).forEach(t => {
        const prix = parseFloat(t.valeur_fonciere);
        const surface = parseFloat(t.surface_reelle_bati || t.surface_terrain) || 0;
        const prixM2 = surface > 0 ? Math.round(prix / surface) : 0;
        
        html += `<tr>
          <td>${t.date_mutation || '—'}</td>
          <td>${t.type_local || '—'}</td>
          <td>${surface > 0 ? surface + ' m²' : '—'}</td>
          <td>${formatEuros(prix)}</td>
          <td class="prix-moyen">${prixM2 > 0 ? formatEuros(prixM2) + '/m²' : '—'}</td>
        </tr>`;
      });
      
      html += '</tbody></table></div>';
    }

    resultsDiv.innerHTML = html;

  } catch (e) {
    resultsDiv.innerHTML = '<p>Erreur lors de la recherche. Veuillez réessayer.</p>';
  }
}

// Chargement DVF pour page ville
async function loadVilleDVF(codePostal) {
  const container = document.getElementById('ville-dvf-results');
  if (!container || !codePostal) return;

  try {
    const data = await apiGet(`/api/dvf/recherche?code_postal=${codePostal}`);
    
    if (!data.nb_resultats) {
      container.innerHTML = '<p>Aucune donnée DVF disponible pour cette commune.</p>';
      return;
    }

    let html = '';
    
    if (data.stats && data.stats.par_type) {
      html += '<div class="dvf-stats">';
      for (const [type, info] of Object.entries(data.stats.par_type)) {
        html += `
          <div class="dvf-stat">
            <div class="dvf-stat-value">${formatEuros(info.prix_moyen_m2)}/m²</div>
            <div class="dvf-stat-label">${type}</div>
            <small>${info.nb_transactions} transactions<br>Surface moy. ${info.surface_moyenne} m²</small>
          </div>`;
      }
      html += '</div>';
    }

    if (data.transactions && data.transactions.length > 0) {
      html += '<div class="table-responsive" style="margin-top:1.5rem;"><table class="travaux-table">';
      html += '<thead><tr><th>Date</th><th>Type</th><th>Surface</th><th>Prix</th><th>Prix/m²</th></tr></thead><tbody>';
      
      data.transactions.slice(0, 15).forEach(t => {
        const prix = parseFloat(t.valeur_fonciere);
        const surface = parseFloat(t.surface_reelle_bati || t.surface_terrain) || 0;
        const prixM2 = surface > 0 ? Math.round(prix / surface) : 0;
        
        html += `<tr>
          <td>${t.date_mutation || '—'}</td>
          <td>${t.type_local || '—'}</td>
          <td>${surface > 0 ? surface + ' m²' : '—'}</td>
          <td>${formatEuros(prix)}</td>
          <td class="prix-moyen">${prixM2 > 0 ? formatEuros(prixM2) + '/m²' : '—'}</td>
        </tr>`;
      });
      
      html += '</tbody></table></div>';
    }

    container.innerHTML = html;

  } catch (e) {
    container.innerHTML = '<p>Impossible de charger les données DVF.</p>';
  }
}

// Permettre la recherche avec Entrée
document.addEventListener('DOMContentLoaded', () => {
  const searchInput = document.getElementById('search-cp');
  if (searchInput) {
    searchInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') rechercherDVF();
    });
  }
});
