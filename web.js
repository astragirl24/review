// File: /app.js
// WHY: books.xml ở cùng thư mục với index.html
const BOOKS_LOCAL_PATH = new URL('./books.xml', location.href).href;
const BOOKS_REMOTE_URL = 'https://tranduythanh.com/datasets/books.xml';

// Thông tin sinh viên
const STUDENT = { id: '113', name: 'Tran Thanh Cong', className: 'BW114', avatar: 'https://i.pravatar.cc/150?img=12' };

// Utils
const qs = (s, e = document) => e.querySelector(s);
const ce = (t, p = {}) => Object.assign(document.createElement(t), p);
function setActive(page){ document.querySelectorAll('.nav-link').forEach(b => b.classList.toggle('active', b.dataset.page === page)); }
async function fetchWithFallback(url){
  const proxy = u => `https://api.allorigins.win/raw?url=${encodeURIComponent(u)}`;
  try { const r = await fetch(url); if (!r.ok) throw new Error(r.statusText); return r; } catch { return fetch(proxy(url)); }
}
function renderTable(cols, rows){
  const t = ce('table', { className: 'table' });
  const thead = ce('thead'); const head = ce('tr');
  cols.forEach(c => head.appendChild(ce('th', { textContent: c })));
  thead.appendChild(head); t.appendChild(thead);
  const tb = ce('tbody');
  rows.forEach(r => { const tr = ce('tr'); r.forEach(c => tr.appendChild(ce('td', { innerHTML: c }))); tb.appendChild(tr); });
  t.appendChild(tb); return t;
}

// Renderers
function renderAbout(){
  setActive('about'); const root = qs('#content'); root.innerHTML = '';
  const hero = ce('div', { className: 'card' });
  hero.innerHTML = `<div class="grid-2" style="align-items:center">
    <div><div class="h2">${STUDENT.name}</div><div class="muted">Student ID: ${STUDENT.id} • Class: ${STUDENT.className}</div></div>
    <div style="text-align:right"><img class="avatar" src="${STUDENT.avatar}" alt="Avatar"></div>
  </div>`;
  root.append(hero);
}

// Q3: Books (XML) + chọn nguồn Local/Remote/Upload
async function renderBooks(){
  setActive('books');
  const root = qs('#content'); root.innerHTML = '';
  const controls = ce('div', { className: 'card' });
  controls.innerHTML = `
    <div class="h2">Books (XML)</div>
    <div class="grid-3">
      <label>Source
        <select class="sel" id="booksSrc">
          <option value="local">Local (./books.xml)</option>
          <option value="remote">Remote (tranduythanh.com)</option>
          <option value="upload">Upload XML…</option>
        </select>
      </label>
      <label id="booksUploadWrap" style="display:none">Choose XML
        <input class="inp" type="file" id="booksFile" accept=".xml,text/xml">
      </label>
      <div style="display:flex;align-items:end;gap:8px">
        <button class="btn" id="booksLoadBtn" type="button">Load</button>
      </div>
    </div>`;
  const result = ce('div', { className: 'card', id: 'booksResult' });
  root.append(controls, result);

  const srcSel = qs('#booksSrc', controls);
  const fileWrap = qs('#booksUploadWrap', controls);
  const fileInput = qs('#booksFile', controls);
  const loadBtn = qs('#booksLoadBtn', controls);

  srcSel.addEventListener('change', () => { fileWrap.style.display = srcSel.value === 'upload' ? '' : 'none'; });

  loadBtn.addEventListener('click', async () => {
    try{
      result.innerHTML = '<div class="muted">Loading…</div>';
      let xmlText = '';
      if (srcSel.value === 'local') {
        const res = await fetch(BOOKS_LOCAL_PATH); // WHY: chạy qua http server để tránh CORS file://
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        xmlText = await res.text();
      } else if (srcSel.value === 'remote') {
        const res = await fetchWithFallback(BOOKS_REMOTE_URL);
        xmlText = await res.text();
      } else {
        const f = fileInput.files?.[0]; if (!f) throw new Error('Chưa chọn tệp XML');
        xmlText = await f.text();
      }
      const rows = parseBooksXml(xmlText);
      result.innerHTML = ''; result.append(renderTable(['ID','Title','Author','Price','Year'], rows));
    } catch (e) {
      result.innerHTML = `<div class="muted">Lỗi: ${e.message || e}</div>`;
    }
  });

  loadBtn.click(); // auto-load local
}

function parseBooksXml(xmlText){
  const doc = new DOMParser().parseFromString(xmlText, 'text/xml');
  const books = [...doc.getElementsByTagName('book')];
  if (!books.length) throw new Error('Không tìm thấy thẻ <book>');
  return books.map(b => {
    const id = b.getAttribute('id') || (b.querySelector('id')?.textContent ?? '');
    const title = b.querySelector('title')?.textContent ?? '';
    const author = b.querySelector('author')?.textContent ?? '';
    const price = b.querySelector('price')?.textContent ?? '';
    const year = (b.querySelector('publish_date')?.textContent ?? '').slice(0,4);
    return [id, title, author, price, year];
  });
}

function renderCustomers(){
  setActive('customers'); const root = qs('#content'); root.innerHTML = '';
  const form = ce('form', { className: 'card' });
  form.innerHTML = `<div class="h2">Customers</div>
  <div class="grid-3">
    <label>ID<input class="inp" required name="id"></label>
    <label>Name<input class="inp" required name="name"></label>
    <label>Phone<input class="inp" required name="phone" pattern="^[0-9+\\-()\\s]{6,}$" title="Phone number"></label>
    <label>Email<input class="inp" required type="email" name="email"></label>
    <label>Age<input class="inp" required type="number" min="1" max="120" name="age"></label>
  </div>
  <div style="margin-top:10px;display:flex;gap:8px">
    <button class="btn" type="submit">Add</button>
    <button class="btn" type="button" id="resetList">Reset List</button>
  </div>
  <div class="muted" style="margin-top:6px">18–35: nền vàng; ngoài khoảng: nền cam.</div>`;
  const tableWrap = ce('div', { className: 'card' });
  tableWrap.append(renderTable(['ID','Name','Phone','Email','Age',''], []));
  const key = 'customers.list.v1'; let list = [];
  const save = () => localStorage.setItem(key, JSON.stringify(list));
  const load = () => list = JSON.parse(localStorage.getItem(key) || '[]');

  function paint(){
    const body = ce('tbody');
    list.forEach((c, i) => {
      const tr = ce('tr'); tr.className = (c.age >= 18 && c.age <= 35) ? 'age-18-35' : 'age-other';
      tr.innerHTML = `<td>${c.id}</td><td>${c.name}</td><td>${c.phone}</td><td>${c.email}</td><td>${c.age}</td>`;
      const del = ce('button', { className: 'btn', textContent: 'Delete' });
      del.onclick = () => { if (confirm('Delete this customer?')) { list.splice(i,1); save(); paint(); } };
      const td = ce('td'); td.append(del); tr.append(td); body.append(tr);
    });
    tableWrap.querySelector('tbody')?.replaceWith(body);
  }
  form.onsubmit = e => { e.preventDefault(); const f = new FormData(form); const c = Object.fromEntries(f.entries()); c.age = Number(c.age); list.push(c); save(); paint(); form.reset(); };
  form.querySelector('#resetList').onclick = () => { if (confirm('Clear all customers?')) { list = []; save(); paint(); } };
  load(); paint(); root.append(form, tableWrap);
}

function renderStyle(){
  setActive('style'); const root = qs('#content'); root.innerHTML = '';
  const theory = ce('div', { className: 'card' });
  theory.innerHTML = `<div class="h2">Style – Inline / Internal / External</div>
  <ol class="muted"><li>Inline: <code>style=""</code></li><li>Internal: thẻ <code>&lt;style&gt;</code></li><li>External: file <code>.css</code> qua <code>&lt;link&gt;</code></li></ol>`;
  const internal = document.createElement('style'); internal.textContent = `.internal-demo{color:#18c964;font-weight:800}`; document.head.appendChild(internal);
  const blob = new Blob([`.external-demo{font-style:italic;border:1px dashed rgba(255,255,255,.3);padding:8px}`], { type: 'text/css' });
  const link = document.createElement('link'); link.rel = 'stylesheet'; link.href = URL.createObjectURL(blob); document.head.appendChild(link);
  const demo = ce('div', { className: 'grid-3' });
  demo.innerHTML = `<div class="card" style="background:rgba(124,58,237,.15)">Inline style ví dụ.</div>
  <div class="card internal-demo">Internal style ví dụ.</div>
  <div class="card external-demo">External style ví dụ.</div>`;
  root.append(theory, demo);
}

async function renderWeather(){
  setActive('weather'); const root = qs('#content'); root.innerHTML = '<div class="muted">Loading weather…</div>';
  const cities = [
    {name:'Hà Nội',lat:21.0285,lon:105.8542},{name:'TP.HCM',lat:10.8231,lon:106.6297},{name:'Đà Nẵng',lat:16.0544,lon:108.2022},
    {name:'Huế',lat:16.4637,lon:107.5909},{name:'Hải Phòng',lat:20.8449,lon:106.6881},{name:'Cần Thơ',lat:10.0452,lon:105.7469},
    {name:'Nha Trang',lat:12.2388,lon:109.1967},{name:'Đà Lạt',lat:11.9404,lon:108.4583},{name:'Vũng Tàu',lat:10.4114,lon:107.1362},
    {name:'Phan Thiết',lat:10.9804,lon:108.2615},{name:'Quy Nhơn',lat:13.7829,lon:109.2193},{name:'Buôn Ma Thuột',lat:12.6664,lon:108.0378},
    {name:'Thanh Hóa',lat:19.8067,lon:105.7852},{name:'Vinh',lat:18.6796,lon:105.6813},{name:'Hạ Long',lat:20.9714,lon:107.0448},
    {name:'Nam Định',lat:20.4344,lon:106.1773},{name:'Bắc Ninh',lat:21.1861,lon:106.0763},{name:'Thái Nguyên',lat:21.5673,lon:105.8253}
  ];
  try{
    const urls = cities.map(c => `https://api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}&daily=temperature_2m_max,temperature_2m_min&timezone=Asia%2FHo_Chi_Minh&forecast_days=1`);
    const data = await Promise.all(urls.map(u => fetchWithFallback(u).then(r => r.json())));
    const rows = data.map((d,i) => [cities[i].name, `${d.daily.temperature_2m_min[0].toFixed(1)} °C`, `${d.daily.temperature_2m_max[0].toFixed(1)} °C`]);
    root.innerHTML = '<div class="h2">Weather – Low/High (Hôm nay)</div>'; root.append(renderTable(['City/Province','Low','High'], rows));
  } catch (e) {
    root.innerHTML = `<div class="card">Lỗi tải Weather: ${e.message || 'CORS/Network'}</div>`;
  }
}

async function renderRSS(){
  setActive('rss'); const root = qs('#content'); root.innerHTML = '<div class="muted">Loading RSS…</div>';
  try{
    const res = await fetchWithFallback('https://vnexpress.net/rss/tin-moi-nhat.rss');
    const xml = await res.text(); const doc = new DOMParser().parseFromString(xml,'text/xml');
    const items = [...doc.querySelectorAll('item')].slice(0, 12);
    const grid = ce('div', { className: 'rss-grid' });
    items.forEach(it => {
      const title = it.querySelector('title')?.textContent ?? '';
      const link  = it.querySelector('link')?.textContent ?? '#';
      const date  = it.querySelector('pubDate')?.textContent ?? '';
      const desc  = it.querySelector('description')?.textContent ?? '';
      const img   = (desc.match(/<img[^>]+src=\"([^\"]+)\"/i) || [])[1] || 'https://picsum.photos/640/360?blur=2';
      const card  = ce('div', { className: 'rss-card' });
      const thumb = ce('img', { className: 'rss-thumb', src: img, alt: title });
      const body  = ce('div', { className: 'rss-body' });
      const h     = ce('div', { className: 'rss-title', textContent: title });
      const meta  = ce('div', { className: 'rss-meta', textContent: date });
      const more  = ce('div', { className: 'rss-link' });
      more.innerHTML = `<a target="_blank" href="${link}">Read on VnExpress →</a>`;
      body.append(h, meta, more); card.append(thumb, body); grid.append(card);
    });
    root.innerHTML = '<div class="h2">VnExpress – Tin mới</div>'; root.append(grid);
  } catch (e) {
    root.innerHTML = `<div class="card">Lỗi tải RSS: ${e.message || 'CORS/Network'}</div>`;
  }
}

async function renderStocks(){
  setActive('stocks'); const root = qs('#content'); root.innerHTML = '<div class="muted">Loading stocks…</div>';
  try{
    const res = await fetchWithFallback('https://gadgets.dantri.com.vn/api/finance/stocks');
    const data = await res.json();
    const rows = (Array.isArray(data) ? data : [])
      .map(x => [ x.code || x.name || x.s || '', Number(x.price ?? x.last ?? 0).toLocaleString('en-US'), x.sourceUpdatedAt || x.t || '' ])
      .filter(r => r[0]).sort((a,b) => a[0].localeCompare(b[0]));
    root.innerHTML = '<div class="h2">Stocks <span class="badge">AJAX</span></div>'; root.append(renderTable(['Code','Price','sourceUpdatedAt'], rows));
  } catch (e) {
    root.innerHTML = `<div class="card">Lỗi tải Stocks API: ${e.message || 'CORS/Network'}</div>`;
  }
}

// Router + Dropdown interactions
const routes = { about:renderAbout, books:renderBooks, customers:renderCustomers, style:renderStyle, weather:renderWeather, rss:renderRSS, stocks:renderStocks };

qs('#menu').addEventListener('click', (e) => {
  const btn = e.target.closest('.nav-link'); if(!btn) return;
  if (btn.dataset.toggle === 'submenu') { // toggle parent
    e.preventDefault();
    const li = btn.closest('.has-sub'); const isOpen = li.classList.toggle('open');
    btn.setAttribute('aria-expanded', String(isOpen)); return;
  }
  const page = btn.dataset.page; if (routes[page]) routes[page]();
});

document.addEventListener('click', (e) => {
  if (!e.target.closest('#menu')) {
    document.querySelectorAll('.has-sub.open').forEach(li => {
      li.classList.remove('open'); const b = li.querySelector('[data-toggle="submenu"]'); if (b) b.setAttribute('aria-expanded','false');
    });
  }
});

// Footer clock
qs('#studentName').textContent = STUDENT.name;
const tick = () => qs('#now').textContent = new Date().toLocaleString(); setInterval(tick, 1000); tick();

// Default route
renderAbout();
