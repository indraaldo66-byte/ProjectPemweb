const params = new URLSearchParams(window.location.search);
const id = params.get('id');

const statusEl = document.getElementById('detail-status');
const cardEl = document.getElementById('detail-card');

function stripHtml(html = '') {
  const div = document.createElement('div');
  div.innerHTML = html;
  return div.textContent || div.innerText || '';
}

async function loadDetail() {
  if (!id) {
    statusEl.textContent = 'ID serial TV tidak ditemukan di URL.';
    return;
  }

  try {
    const res = await fetch(`https://api.tvmaze.com/shows/${encodeURIComponent(id)}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const show = await res.json();

    document.title = `${show.name} - Detail Serial TV`;
    statusEl.classList.add('hidden');
    cardEl.classList.remove('hidden');

    const imgUrl = show.image?.original || show.image?.medium || 'https://placehold.co/400x560?text=No+Image';
    const genres = (show.genres || []).join(', ') || 'Tidak ada';
    const network = show.network?.name || show.webChannel?.name || 'N/A';
    const summary = stripHtml(show.summary) || 'Ringkasan belum tersedia.';

    cardEl.innerHTML = `
      <div>
        <img src="${imgUrl}" alt="${show.name}" />
      </div>
      <div>
        <h1>${show.name}</h1>
        <p class="card-meta">
          Rating: ${show.rating?.average ?? 'N/A'} &bull; Status: ${show.status ?? 'N/A'} &bull; Channel: ${network}
        </p>
        <p style="margin-top: 10px;"><strong>Genre:</strong> ${genres}</p>
        <p style="margin-top: 6px;"><strong>Bahasa:</strong> ${show.language ?? 'N/A'} &bull; <strong>Tayang Perdana:</strong> ${show.premiered ?? 'N/A'}</p>
        <p style="margin-top: 12px;">${summary}</p>
      </div>
    `;
  } catch (err) {
    statusEl.textContent = `Gagal memuat detail serial TV (${err.message}).`;
  }
}

loadDetail();