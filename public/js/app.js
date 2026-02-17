/**
 * IMMO RENTABLE — App principale
 */

document.addEventListener('DOMContentLoaded', () => {
  // ===========================================
  // Navigation mobile
  // ===========================================
  const navToggle = document.querySelector('.nav-toggle');
  const navLinks = document.querySelector('.nav-links');

  if (navToggle) {
    navToggle.addEventListener('click', () => {
      const isOpen = navLinks.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', isOpen);
      navToggle.setAttribute('aria-label', isOpen ? 'Fermer le menu' : 'Ouvrir le menu');
    });

    // Fermer le menu en cliquant sur un lien
    navLinks.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => navLinks.classList.remove('open'));
    });
  }
});

// ===========================================
// Utilitaires de formatage
// ===========================================
function formatEuros(montant) {
  if (montant === null || montant === undefined || isNaN(montant)) return '—';
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(montant);
}

function formatPourcent(valeur) {
  if (valeur === null || valeur === undefined || isNaN(valeur)) return '—';
  return valeur.toFixed(2) + ' %';
}

function formatNumber(n) {
  if (n === null || n === undefined || isNaN(n)) return '—';
  return new Intl.NumberFormat('fr-FR').format(n);
}

// ===========================================
// Appel API générique
// ===========================================
async function apiCall(url, options = {}) {
  try {
    const response = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
      ...options
    });
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Erreur réseau' }));
      throw new Error(error.error || `Erreur ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('Erreur API:', error);
    throw error;
  }
}

async function apiPost(url, data) {
  return apiCall(url, {
    method: 'POST',
    body: JSON.stringify(data)
  });
}

async function apiGet(url) {
  return apiCall(url);
}

// ===========================================
// Toast / Notifications
// ===========================================
function showToast(message, type = 'info') {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;
  toast.textContent = message;
  toast.style.cssText = `
    position: fixed; bottom: 24px; right: 24px;
    padding: 14px 24px; border-radius: 8px;
    font-size: 0.9rem; font-weight: 500;
    color: #fff; z-index: 9999;
    animation: fadeInUp 0.3s ease-out;
    background: ${type === 'success' ? '#1a7a42' : type === 'error' ? '#b83232' : '#2a6496'};
  `;
  document.body.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.3s';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}
