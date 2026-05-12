const API_BASE = 'http://localhost:8000';

const MAIN_STOCKS = [
  { ticker: 'PETR4', name: 'Petrobras' },
  { ticker: 'VALE3', name: 'Vale' },
  { ticker: 'ITUB4', name: 'Itaú Unibanco' },
  { ticker: 'BBAS3', name: 'Banco do Brasil' },
  { ticker: 'MGLU3', name: 'Magazine Luiza' },
  { ticker: 'WEGE3', name: 'WEG' },
];

let stockData = {};
let selectedPeriod = '5d';

function showToast(msg, ok = true) {
  const t = document.getElementById('toast');
  document.getElementById('toast-msg').textContent = msg;
  t.querySelector('.toast-dot').style.background = ok ? 'var(--purple-400)' : 'var(--red)';
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3200);
}

function formatBRL(n) {
  return 'R$ ' + parseFloat(n).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatTime() {
  const now = new Date();
  return now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

function getInitials(ticker) {
  return ticker.slice(0, 2);
}

function buildSparkline(bars, isUp) {
  if (!bars || bars.length < 2) return '';
  const vals = bars.filter(Boolean);
  const min = Math.min(...vals), max = Math.max(...vals);
  const range = max - min || 1;
  const W = 200, H = 40;
  const pts = vals.map((v, i) => {
    const x = (i / (vals.length - 1)) * W;
    const y = H - ((v - min) / range) * H;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
  const color = isUp ? '#1D9E75' : '#E24B4A';
  const fill = isUp ? 'rgba(29,158,117,0.08)' : 'rgba(226,75,74,0.08)';
  const pts_area = `0,${H} ` + pts + ` ${W},${H}`;
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
    <polygon points="${pts_area}" fill="${fill}"/>
    <polyline points="${pts}" fill="none" stroke="${color}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
}

async function fetchStockData(ticker, range = selectedPeriod) {
  try {
    const url = `${API_BASE}/quote/${ticker}?range=${range}&interval=1d`;
    const resp = await fetch(url);
    if (!resp.ok) return null;
    const data = await resp.json();
    if (!data.results) return null;
    const r = data.results[0];
    const hist = (r.historicalDataPrice || []).map(d => d.close).filter(Boolean);

    const curr = r.regularMarketPrice || 0;
    const prev = r.regularMarketPreviousClose || 0;

    // Variação do período: primeiro fechamento do histórico até o preço atual
    const periodoInicio = hist.length > 1 ? hist[0] : prev;
    const change = periodoInicio ? ((curr - periodoInicio) / periodoInicio * 100) : 0;

    return { name: r.longName || r.shortName || ticker, price: curr, prev, change, hist };
  } catch (e) { return null; }
}

function renderStockCard(ticker, d) {
  const isUp = d.change >= 0;
  const dir = isUp ? 'up' : 'down';
  const arrow = isUp ? '▲' : '▼';
  const sparkSVG = buildSparkline(d.hist, isUp);
  return `
    <div class="stock-card ${dir}">
      <div class="stock-card-header">
        <div class="stock-avatar">${getInitials(ticker)}</div>
        <div class="stock-ticker-badge">${ticker}</div>
      </div>
      <div class="stock-name">${d.name}</div>
      <div class="stock-price"><sup>R$</sup>${d.price.toLocaleString('pt-BR', {minimumFractionDigits:2,maximumFractionDigits:2})}</div>
      <div class="stock-change-row">
        <div class="stock-change ${dir}">${arrow} ${Math.abs(d.change).toFixed(2)}%</div>
        <div class="stock-prev">ant. ${formatBRL(d.prev)}</div>
      </div>
      <div class="sparkline-wrap">${sparkSVG}</div>
    </div>
  `;
}

function renderTickerItem(ticker, d) {
  const isUp = d.change >= 0;
  const arr = isUp ? '▲' : '▼';
  const cls = isUp ? 'up' : 'down';
  return `
    <div class="ticker-item">
      <span class="ticker-name">${ticker}</span>
      <span class="ticker-price">${formatBRL(d.price)}</span>
      <span class="ticker-change ${cls}">${arr} ${Math.abs(d.change).toFixed(2)}%</span>
    </div>
  `;
}

function updateTickerTape() {
  const tickers = Object.keys(stockData);
  if (!tickers.length) return;
  const items = tickers.map(t => renderTickerItem(t, stockData[t])).join('');
  document.getElementById('tickerTrack').innerHTML = items + items;
}

function updateMetrics() {
  const tickers = Object.keys(stockData);
  if (!tickers.length) return;
  const ups = tickers.filter(t => stockData[t].change >= 0).length;
  const total = tickers.length;
  document.getElementById('ativos-val').textContent = total;
  const upBadge = ups > total / 2 ? 'up' : 'down';
  document.getElementById('ativos-badge').textContent = `${ups}/${total} alta`;
  document.getElementById('ativos-badge').className = `metric-badge ${upBadge}`;
  document.getElementById('update-val').textContent = formatTime();
  document.getElementById('update-badge').textContent = 'agora';
}

async function refreshPrices() {
  const btn = document.getElementById('refresh-btn');
  btn.disabled = true;
  btn.style.opacity = '0.5';
  const grid = document.getElementById('stocksGrid');

  grid.innerHTML = MAIN_STOCKS.map(s => `
    <div class="stock-card" style="display:flex;align-items:center;justify-content:center;min-height:160px">
      <div class="loading-spinner show"></div>
    </div>
  `).join('');

  const promises = MAIN_STOCKS.map(async s => {
    const d = await fetchStockData(s.ticker);
    if (d) { stockData[s.ticker] = d; return { ticker: s.ticker, d }; }
    return null;
  });

  const results = await Promise.allSettled(promises);
  grid.innerHTML = '';

  for (const r of results) {
    if (r.status === 'fulfilled' && r.value) {
      grid.innerHTML += renderStockCard(r.value.ticker, r.value.d);
    }
  }

  updateTickerTape();
  updateMetrics();
  btn.disabled = false;
  btn.style.opacity = '1';
  showToast('Preços atualizados — ' + formatTime());
}

async function loadUsers() {
  const list = document.getElementById('user-list');
  list.innerHTML = '<div class="empty-state">Carregando…</div>';
  try {
    const resp = await fetch(`${API_BASE}/users`);
    if (!resp.ok) throw new Error('API offline');
    const data = await resp.json();
    if (!data.length) {
      list.innerHTML = '<div class="empty-state">Nenhum cadastro ainda.</div>';
      return;
    }
    list.innerHTML = data.map(([email, ticker]) => {
      const ini = email.slice(0, 2).toUpperCase();
      return `
        <div class="user-item">
          <div class="user-avatar">${ini}</div>
          <span class="user-email">${email}</span>
          <span class="user-ticker">${ticker}</span>
        </div>
      `;
    }).join('');
  } catch (e) {
    list.innerHTML = `<div class="empty-state">Não foi possível conectar à API.<br><small style="color:var(--gray-600)">Verifique se o backend está rodando em ${API_BASE}</small></div>`;
  }
}

async function cadastrar() {
  const email = document.getElementById('cad-email').value.trim();
  const ticker = document.getElementById('cad-ticker').value.trim().toUpperCase();
  if (!email || !ticker) { showToast('Preencha email e ticker', false); return; }
  try {
    const resp = await fetch(`${API_BASE}/cadastro`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, ticker }),
    });
    if (!resp.ok) {
      const err = await resp.json().catch(() => ({}));
      throw new Error(err.detail || 'Erro na API');
    }
    document.getElementById('cad-email').value = '';
    document.getElementById('cad-ticker').value = '';
    showToast(`Alerta ativado para ${ticker}`);
    loadUsers();
  } catch (e) {
    showToast(`Erro ao cadastrar: ${e.message}`, false);
  }
}

function setPeriod(range) {
  selectedPeriod = range;
  document.querySelectorAll('.btn-period').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.range === range);
  });

  // Re-consulta automaticamente se já tiver um ticker
  const ticker = document.getElementById('search-ticker').value.trim().toUpperCase();
  if (ticker) lookupTicker();
}

async function lookupTicker() {
  const ticker = document.getElementById('search-ticker').value.trim().toUpperCase();
  if (!ticker) return;
  const spinner = document.getElementById('lookup-spinner');
  const card = document.getElementById('result-card');
  card.classList.add('hidden');
  spinner.classList.add('show');

  const d = await fetchStockData(ticker, selectedPeriod);
  spinner.classList.remove('show');

  if (!d) { showToast('Ticker inválido ou sem dados', false); return; }

  document.getElementById('res-name').textContent = d.name;
  document.getElementById('res-price').textContent = formatBRL(d.price);
  const isUp = d.change >= 0;
  const changeEl = document.getElementById('res-change');
  changeEl.textContent = (isUp ? '▲ +' : '▼ ') + d.change.toFixed(2) + '%';
  changeEl.style.color = isUp ? 'var(--green)' : 'var(--red)';
  document.getElementById('res-status').textContent = isUp ? 'Acima do fechamento anterior' : 'Abaixo do fechamento anterior';
  document.getElementById('res-status').style.color = isUp ? 'var(--green)' : 'var(--red)';
  card.classList.remove('hidden');
}

document.getElementById('search-ticker').addEventListener('keydown', e => {
  if (e.key === 'Enter') lookupTicker();
});

document.getElementById('cad-ticker').addEventListener('input', e => {
  e.target.value = e.target.value.toUpperCase();
});

document.getElementById('search-ticker').addEventListener('input', e => {
  e.target.value = e.target.value.toUpperCase();
});

refreshPrices();
loadUsers();
setInterval(refreshPrices, 15 * 60 * 1000);
