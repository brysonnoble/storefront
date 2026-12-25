// Items come from products.json. See README.md for the fields.
const $ = id => document.getElementById(id);
const TINTS = ['#ffd9a8', '#b7d3ea', '#f6bfa8', '#c9d4ee', '#cfdcc0', '#bfe0df'];
const SORTS = {
  featured: (a, b) => !!b.featured - !!a.featured || SORTS.newest(a, b),
  newest: (a, b) => (b.added || '').localeCompare(a.added || ''),
  'price-low': (a, b) => byPrice(a, b, 1),
  'price-high': (a, b) => byPrice(a, b, -1),
  name: (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }),
  'name-desc': (a, b) => SORTS.name(b, a),
};
// Items with no price go last in both directions.
function byPrice(a, b, dir) {
  const pa = hasPrice(a), pb = hasPrice(b);
  return pa && pb ? dir * (a.price - b.price) : pb - pa;
}
const hasPrice = p => typeof p.price === 'number';

let items = [], categories = [];
const state = { cats: new Set(), sort: 'featured', q: '' };

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter(Boolean));
  return node;
}

function webUrl(value) {
  try {
    const url = new URL(value);
    return /^https?:$/.test(url.protocol) ? url : null;
  } catch { return null; }
}
// Working links, best placement first, from a "links" list or a single "url".
// A link with an "expires" date (YYYY-MM-DD) disappears after that day.
const today = new Date().toLocaleDateString('en-CA');
const linksOf = p => (p.links || [{ store: p.store, url: p.url }])
  .filter(link => !link.expires || link.expires >= today)
  .map(link => ({ store: link.store, url: webUrl(link.url) }))
  .filter(link => link.url);
// A color's own links go first, then the item's links for any other store.
function linksFor(p, color) {
  const own = color && color.links ? linksOf(color) : [];
  return [...own, ...linksOf(p).filter(link => !own.some(o => o.store === link.store))];
}
const allLinks = p => [...linksOf(p), ...(p.colors || []).flatMap(c => c.links ? linksOf(c) : [])];
const onAmazon = links => links.some(link => isAmazon(link.url));
const isAmazon = url => !!url && /(^|\.)(amazon\.[a-z.]+|link\.amazon|amzn\.to|a\.co)$/.test(url.hostname);

function placeholder() {
  const box = document.createElement('div');
  box.innerHTML = '<svg viewBox="0 0 100 90" aria-hidden="true"><path d="M12 34h76v50H12z" fill="#c98f55"/><path d="M70 34h18v50H70z" fill="#ab7440"/><path d="M12 34L2 18h38l10 16zM88 34l10-16H60L50 34z" fill="#e8bd8b"/><path d="M43 34h14v22l-7-5-7 5z" fill="#fff3dc"/></svg>';
  return box.firstChild;
}

// Amazon's affiliate policy doesn't allow hand-typed prices next to its links,
// so for those the price is used for sorting only.
function priceLine(p, links) {
  if (!hasPrice(p)) return null;
  const digits = p.price % 1 ? 2 : 0;
  const amount = p.price.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  return el('p', { className: 'price', textContent: onAmazon(links) ? 'See price on Amazon' : `About $${amount}` });
}

// Colors are buttons when they lead to different listings, and plain text when they don't.
function colorLine(colors, showLinks) {
  if (!colors.length) return null;
  if (!colors.some(c => c.links && linksOf(c).length)) {
    return el('p', { textContent: `Colors: ${colors.map(c => c.name).join(', ')}` });
  }
  const row = el('div', { className: 'colors' });
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'Color');
  row.append(...colors.map((c, i) => {
    const b = el('button', { type: 'button', textContent: c.name });
    b.setAttribute('aria-pressed', i === 0);
    b.onclick = () => {
      for (const other of row.children) other.setAttribute('aria-pressed', other === b);
      showLinks(c);
    };
    return b;
  }));
  return row;
}

function card(p) {
  const links = allLinks(p);
  const pic = el('div', { className: 'pic' });
  const tint = categories.indexOf(p.categories[0]);
  if (tint >= 0) pic.style.setProperty('--tint', TINTS[tint % TINTS.length]);
  if (p.image) {
    const img = el('img', { src: p.image, className: p.image.endsWith('.svg') ? 'drawing' : '', alt: '', loading: 'lazy' });
    img.onerror = () => img.replaceWith(placeholder());
    pic.append(img);
  } else pic.append(placeholder());
  if (p.example) pic.append(el('span', { className: 'tag', textContent: 'Example' }));

  const buy = el('div', { className: 'buy' });
  const showLinks = color => {
    const shown = linksFor(p, color);
    buy.replaceChildren(...(shown.length
      ? shown.map(link => el('a', { href: link.url.href, target: '_blank', rel: 'sponsored noopener' },
        link.store ? `View at ${link.store}` : 'View item'))
      : [el('span', { textContent: 'Link coming soon' })]));
  };
  const colors = (p.colors || []).map(c => typeof c === 'string' ? { name: c } : c);
  showLinks(colors[0]);

  return el('li', { className: 'item' }, pic,
    el('h2', { textContent: p.name }),
    priceLine(p, links),
    p.note && el('p', { textContent: p.note }),
    colorLine(colors, showLinks),
    buy);
}

function render() {
  const words = state.q.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = items.filter(p =>
    (!state.cats.size || p.categories.some(c => state.cats.has(c))) &&
    words.every(w => [p.name, p.note, p.store, ...allLinks(p).map(l => l.store), ...p.categories].join(' ').toLowerCase().includes(w))
  ).sort(SORTS[state.sort]);

  $('grid').replaceChildren(...shown.map(card));
  $('count').textContent = shown.length === 1 ? '1 item' : `${shown.length} items`;
  $('empty').hidden = shown.length > 0;
  $('reset').hidden = !items.length;
  $('empty-text').textContent = items.length ? 'Nothing matches that search and category.' : 'New picks are on the way.';
  for (const b of $('filters').children) {
    b.setAttribute('aria-pressed', b.dataset.cat ? state.cats.has(b.dataset.cat) : !state.cats.size);
  }

  // Keep the view in the address, so a category can be linked to directly.
  const params = new URLSearchParams();
  for (const c of state.cats) params.append('category', c);
  if (state.sort !== 'featured') params.set('sort', state.sort);
  if (state.q) params.set('q', state.q);
  history.replaceState(null, '', location.pathname + (params.size ? '?' + params : ''));
}

function filterButton(label, cat, count) {
  const b = el('button', { type: 'button' }, label + ' ', el('span', { textContent: count }));
  if (cat) b.dataset.cat = cat;
  b.onclick = () => {
    if (!cat) state.cats.clear();
    else if (!state.cats.delete(cat)) state.cats.add(cat);
    render();
  };
  return b;
}

async function start() {
  try {
    const res = await fetch('products.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(res.status);
    items = (await res.json()).map(p => ({ ...p, name: String(p.name || 'Untitled'), categories: p.categories || [] }));
  } catch (err) {
    console.error('Could not load products.json', err);
    $('count').textContent = "The items couldn't load. Please refresh the page.";
    return;
  }
  categories = [...new Set(items.flatMap(p => p.categories))].sort((a, b) => a.localeCompare(b));
  $('filters').append(filterButton('All', '', items.length),
    ...categories.map(c => filterButton(c, c, items.filter(p => p.categories.includes(c)).length)));
  $('amazon').hidden = !items.some(p => onAmazon(allLinks(p)));
  $('price-note').hidden = !items.some(p => hasPrice(p) && !onAmazon(allLinks(p)));
  $('examples').hidden = !items.some(p => p.example);

  // Price sorting only makes sense once some items have prices.
  if (!items.some(hasPrice)) {
    for (const option of [...$('sort').options]) if (option.value.startsWith('price')) option.remove();
  }

  const params = new URLSearchParams(location.search);
  for (const wanted of params.getAll('category')) {
    const match = categories.find(c => c.toLowerCase() === wanted.toLowerCase());
    if (match) state.cats.add(match);
  }
  if ([...$('sort').options].some(o => o.value === params.get('sort'))) state.sort = params.get('sort');
  state.q = params.get('q') || '';
  $('sort').value = state.sort;
  $('search').value = state.q;
  render();
}

$('sort').onchange = e => { state.sort = e.target.value; render(); };
$('search').oninput = e => { state.q = e.target.value.trim(); render(); };
$('reset').onclick = () => { state.cats.clear(); state.q = $('search').value = ''; render(); };
start();
