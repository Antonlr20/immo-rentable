/**
 * IMMO RENTABLE — Estimateur de travaux
 */

document.addEventListener('DOMContentLoaded', () => {
  const surfaceInput = document.getElementById('est-surface');
  const typeSelect = document.getElementById('est-type');

  if (surfaceInput && typeSelect) {
    surfaceInput.addEventListener('input', updateQuickEstimate);
    typeSelect.addEventListener('change', updateQuickEstimate);
    updateQuickEstimate(); // Init
  }
});

function updateQuickEstimate() {
  const surface = parseFloat(document.getElementById('est-surface').value) || 0;
  const type = document.getElementById('est-type').value;

  const grilles = {
    rafraichissement: { min: 200, max: 500, moyen: 350 },
    renovation_legere: { min: 500, max: 900, moyen: 700 },
    renovation_lourde: { min: 900, max: 1500, moyen: 1200 },
    rehabilitation: { min: 1500, max: 2500, moyen: 2000 }
  };

  const g = grilles[type];
  if (!g || surface <= 0) return;

  document.getElementById('qe-min').textContent = formatEuros(surface * g.min);
  document.getElementById('qe-moyen').textContent = formatEuros(surface * g.moyen);
  document.getElementById('qe-max').textContent = formatEuros(surface * g.max);
}
