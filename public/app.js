const API_BASE = 'https://api.tvmaze.com';
const CATEGORIES = ['Semua', 'Drama', 'Action', 'Comedy', 'Science-Fiction', 'Thriller', 'Horror'];

const FALLBACK_SHOWS = [
  {
    id: 1,
    name: 'Under the Dome',
    genres: ['Drama', 'Science-Fiction', 'Thriller'],
    rating: { average: 6.5 },
    premiered: '2013-06-24',
    image: { medium: 'https://static.tvmaze.com/uploads/images/medium_portrait/81/202627.jpg' }
  },
  {
    id: 2,
    name: 'Person of Interest',
    genres: ['Action', 'Crime', 'Science-Fiction'],
    rating: { average: 8.8 },
    premiered: '2011-09-22',
    image: { medium: 'https://static.tvmaze.com/uploads/images/medium_portrait/163/407679.jpg' }
  },
  {
    id: 3,
    name: 'Bitten',
    genres: ['Drama', 'Horror', 'Romance'],
    rating: { average: 7.5 },
    premiered: '2014-01-11',
    image: { medium: 'https://static.tvmaze.com/uploads/images/medium_portrait/1/3475.jpg' }
  },
  {
    id: 4,
    name: 'Arrow',
    genres: ['Drama', 'Action', 'Science-Fiction'],
    rating: { average: 7.4 },
    premiered: '2012-10-10',
    image: { medium: 'https://static.tvmaze.com/uploads/images/medium_portrait/143/358967.jpg' }
  },
  {
    id: 5,
    name: 'True Detective',
    genres: ['Drama', 'Crime', 'Thriller'],
    rating: { average: 8.9 },
    premiered: '2014-01-12',
    image: { medium: 'https://static.tvmaze.com/uploads/images/medium_portrait/178/445621.jpg' }
  },
  {
    id: 169,
    name: 'Breaking Bad',
    genres: ['Drama', 'Crime', 'Thriller'],
    rating: { average: 9.3 },
    premiered: '2008-01-20',
    image: { medium: 'https://static.tvmaze.com/uploads/images/medium_portrait/0/2400.jpg' }
  }
];

const form = document.getElementById('search-form');
const input = document.getElementById('search-input');
const resetBtn = document.getElementById('reset-btn');
const categoryBar = document.getElementById('category-bar');
const grid = document.getElementById('catalog-grid');
const statusText = document.getElementById('status-text');
const loadingBox = document.getElementById('loading-box');
const loadingText = document.getElementById('loading-text');

let selectedCategory = 'Semua';
let currentShows = [];
let lastLoadMeta = '';

function setLoading(isLoading, message = 'Memuat data...') {
  if (!loadingBox || !loadingText) return;
  if (isLoading) {
    loadingText.textContent = message;
    loadingBox.classList.remove('hidden');
    if (statusText) statusText.textContent = '';
  } else {
    loadingBox.classList.add('hidden');
  }
}

function saveCache(shows) {
  try {
    localStorage.setItem('tvmaze_catalog_cache', JSON.stringify(shows));
  } catch (_) {}
}

function getFallbackShows(query = '') {
  let source = FALLBACK_SHOWS;
  try {
    const cached = JSON.parse(localStorage.getItem('tvmaze_catalog_cache') || 'null');
    if (Array.isArray(cached) && cached.length > 0) {
      source = cached;
    }
  } catch (_) {}

  if (!query) return source;
  const q = query.toLowerCase();
  return source.filter((show) => (show.name || '').toLowerCase().includes(q));
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderCategories() {
  if (!categoryBar) return;
  categoryBar.innerHTML = CATEGORIES.map((cat) => {
    const activeClass = cat === selectedCategory ? 'active' : '';
    const safeCat = escapeHtml(cat);
    return `<button type="button" class="cat-btn ${activeClass}" data-category="${safeCat}">${safeCat}</button>`;
  }).join('');

  categoryBar.querySelectorAll('.cat-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedCategory = btn.dataset.category;
      renderCategories();
      applyCategoryFilter();
    });
  });
}

function applyCategoryFilter() {
  const filtered =
    selectedCategory === 'Semua'
      ? currentShows
      : currentShows.filter(
          (show) => Array.isArray(show.genres) && show.genres.includes(selectedCategory)
        );

  if (filtered.length === 0) {
    grid.innerHTML = '';
    statusText.textContent = `Tidak ada konten kategori "${selectedCategory}" pada daftar saat ini. Coba kategori lain atau klik Reset.`;
    return;
  }

  const baseInfo = lastLoadMeta ? ` (${lastLoadMeta})` : '';
  statusText.textContent =
    selectedCategory === 'Semua'
      ? `Menampilkan ${filtered.length} daftar serial TV${baseInfo}.`
      : `Menampilkan ${filtered.length} konten kategori "${selectedCategory}"${baseInfo}.`;

  renderCards(filtered);
}

async function loadShows(query = '') {
  const trimmed = query.trim();
  setLoading(
    true,
    trimmed ? `Mencari serial TV "${trimmed}"...` : 'Memuat daftar serial TV...'
  );
  grid.innerHTML = '';

  const endpoint = trimmed
    ? `${API_BASE}/search/shows?q=${encodeURIComponent(trimmed)}`
    : `${API_BASE}/shows?page=0`;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);

    const res = await fetch(endpoint, { signal: controller.signal });
    clearTimeout(timeout);

    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const raw = await res.json();
    const shows = trimmed
      ? (Array.isArray(raw) ? raw : []).map((entry) => entry.show).filter(Boolean)
      : (Array.isArray(raw) ? raw : []).slice(0, 12);

    if (!trimmed && shows.length > 0) {
      saveCache(shows);
    }

    currentShows = shows;
    lastLoadMeta = trimmed ? `pencarian: "${trimmed}"` : 'TVmaze API';

    if (shows.length === 0) {
      statusText.textContent = `Tidak ada serial TV ditemukan untuk "${trimmed}".`;
      return;
    }

    applyCategoryFilter();
  } catch (err) {
    const backup = getFallbackShows(trimmed);
    currentShows = backup;
    lastLoadMeta = `data cadangan: ${err.message}`;

    if (backup.length > 0) {
      applyCategoryFilter();
    } else {
      statusText.textContent = `Gagal memuat data (${err.message}).`;
    }
  } finally {
    setLoading(false);
  }
}

function renderCards(shows) {
  grid.innerHTML = shows
    .map((show) => {
      const imgUrl =
        show.image?.medium ||
        show.image?.original ||
        'https://placehold.co/300x420?text=No+Image';
      const rating = show.rating?.average ?? 'N/A';
      const year = show.premiered ? show.premiered.slice(0, 4) : 'N/A';
      const safeName = escapeHtml(show.name || 'Tanpa Judul');

      return `
        <article class="card">
          <img src="${imgUrl}" alt="${safeName}" loading="lazy" />
          <div class="card-body">
            <h2 class="card-title">${safeName}</h2>
            <p class="card-meta">Rating: ${rating} &bull; Tahun: ${year}</p>
            <a href="detail.html?id=${encodeURIComponent(show.id)}">Lihat Detail</a>
          </div>
        </article>
      `;
    })
    .join('');
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  loadShows(input.value);
});

resetBtn.addEventListener('click', () => {
  input.value = '';
  selectedCategory = 'Semua';
  renderCategories();
  loadShows('');
});

renderCategories();
loadShows('');