import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { dictionary, languages, type Language, type TextKey } from './i18n';
import { sampleCatalog, price, type Catalog, type Product, type Category } from '../shared/catalog';
import { buildOrderText, formatAFN as fmt, orderLabels, whatsappUrl } from './orders';
import './style.css';

type Cart = Record<number, number>;
type Filter = 'all' | Category;
type Sort = 'featured' | 'low' | 'high';
const categories: Filter[] = ['all','necklaces','rings','bracelets','earrings','bridal'];
function load<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null') ?? fallback; } catch { return fallback; }
}
function save(key: string, value: unknown) { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} }
function initialCart(): Cart {
  const raw = load<unknown>('ariana-cart', {});
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  return Object.fromEntries(Object.entries(raw).filter(([id,q]) => /^[1-9]\d*$/.test(id) && Number.isInteger(q) && q > 0 && q <= 99));
}

function Brand() {
  return <><span className="monogram">A<span>J</span></span><span className="wordmark">ARIANA <small>J E W E L E R S</small></span></>;
}
function Photo({ p }: { p: Product }) { return <span className="photo" style={{ backgroundPosition: p.pos }} />; }
function Modal({ open, onClose, label, children }: { open: boolean; onClose: () => void; label: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const dialog = ref.current; if (!dialog) return; if (open && !dialog.open) dialog.showModal(); if (!open && dialog.open) dialog.close(); }, [open]);
  return <dialog ref={ref} aria-label={label} onCancel={e => { e.preventDefault(); onClose(); }} onClick={e => { if (e.target === ref.current) { const rect = ref.current.getBoundingClientRect(); if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) onClose(); } }}>{children}</dialog>;
}
function App() {
  const [lang, setLang] = useState<Language>(() => { const l = load<Language>('ariana-language', 'en'); return languages.includes(l) ? l : 'en'; });
  const [catalog, setCatalog] = useState<Catalog>(sampleCatalog);
  const [customRate, setCustomRate] = useState<number | null>(() => { const r = load<{ rate?: number }>('ariana-settings', {}).rate; return typeof r === 'number' && r >= 1 && r <= 1000000 && r !== sampleCatalog.rate ? r : null; });
  const [cart, setCart] = useState<Cart>(initialCart);
  const [filter, setFilter] = useState<Filter>('all');
  const [sort, setSort] = useState<Sort>('featured');
  const [query, setQuery] = useState('');
  const [bag, setBag] = useState(false);
  const [calculator, setCalculator] = useState(false);
  const [rateInput, setRateInput] = useState('');
  const [detail, setDetail] = useState<Product | null>(null);
  const [toast, setToast] = useState('');
  const [message, setMessage] = useState('');
  const cartButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const t = (k: TextKey) => dictionary[lang][k];
  const name = (p: Product) => p.name[languages.indexOf(lang)];
  const rate = customRate ?? catalog.rate;
  const actualPrice = (p: Product) => price(p, rate);
  const rows = catalog.products.filter(p => cart[p.id] > 0).map(p => ({ p, q: cart[p.id] }));
  const total = rows.reduce((sum, { p, q }) => sum + actualPrice(p) * q, 0);
  const count = rows.reduce((sum, { q }) => sum + q, 0);
  const items = catalog.products.filter(p => (filter === 'all' || p.cat === filter) &&
    (!query.trim() || (p.name.join(' ') + ' ' + p.cat + ' ' + t(p.cat)).toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())));
  if (sort !== 'featured') items.sort((a,b) => (actualPrice(a)-actualPrice(b)) * (sort === 'low' ? 1 : -1));
  useEffect(() => { document.documentElement.lang = lang; document.documentElement.dir = lang === 'en' ? 'ltr' : 'rtl'; save('ariana-language', lang); }, [lang]);
  useEffect(() => save('ariana-cart', cart), [cart]);
  useEffect(() => {
    const controller = new AbortController();
    const base = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? '';
    fetch(base + '/api/catalog', { signal: controller.signal, headers: { Accept: 'application/json' } })
      .then(async res => { if (!res.ok || !res.headers.get('content-type')?.includes('application/json')) return; const data = await res.json() as Catalog;
        if (Array.isArray(data.products) && Number.isFinite(data.rate) && data.rate >= 1 && /^\d{8,15}$/.test(data.phone)) setCatalog(data);
      }).catch(() => { /* static storefront intentionally uses its bundled sample catalog */ });
    return () => controller.abort();
  }, []);
  useEffect(() => { if (!toast) return; const id = window.setTimeout(() => setToast(''), 2500); return () => window.clearTimeout(id); }, [toast]);
  useEffect(() => { if (!bag) return; closeButton.current?.focus(); const previous = document.body.style.overflow; document.body.style.overflow = 'hidden'; const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') setBag(false);
      if (e.key === 'Tab') {
        const focusable = closeButton.current?.closest('aside')?.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], summary');
        if (focusable?.length) {
          const first = focusable[0], last = focusable[focusable.length - 1];
          if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
      } }; window.addEventListener('keydown', handler); return () => { document.body.style.overflow = previous; window.removeEventListener('keydown', handler); cartButton.current?.focus(); }; }, [bag]);
  function quantity(id: number, delta: number) {
    setCart(prev => { const next = { ...prev }; const q = Math.min(99, (next[id] ?? 0) + delta); if (q <= 0) delete next[id]; else next[id] = q; return next; });
  }
  function add(p: Product) { quantity(p.id, 1); setDetail(null); setToast(t('added')); }
  const orderText = () => buildOrderText(rows, rate, lang, customRate !== null);
  const wa = (text: string) => whatsappUrl(catalog.phone, text);
  async function copyOrder() { try { await navigator.clipboard.writeText(orderText()); setMessage(t('copied')); } catch { setMessage(t('copyFailed') + '\n' + orderText()); } }
  const userRate = lang === 'en' ? 'Your estimate rate' : lang === 'ps' ? 'ستاسو اټکلي بیه' : 'نرخ تخمینی شما';
  const reset = lang === 'en' ? 'Use default rate' : lang === 'ps' ? 'اصلي نرخ وکاروئ' : 'استفاده از نرخ پیش‌فرض';
  const calculatorLabel = lang === 'en' ? 'Estimate with another gold rate' : lang === 'ps' ? 'په بل نرخ اټکل وکړئ' : 'برآورد با نرخ دیگر';
  const calcNote = lang === 'en' ? 'For your estimate only. This does not change the shop’s prices or other customers’ quotes.' : lang === 'ps' ? 'یوازې ستاسو د اټکل لپاره. د دوکان بیې نه بدلېږي.' : 'فقط برای برآورد شما؛ قیمت فروشگاه یا مشتریان دیگر تغییر نمی‌کند.';
  return <>
    <div className="announcement"><span>{t('demo')}</span><span className="dot"/><span>{customRate ? userRate : t('sampleRate')} · {fmt(rate)} / g</span></div>
    <header inert={bag}>
      <a className="brand" href="#home" aria-label="Ariana Jewelers"><Brand /></a>
      <nav aria-label="Main navigation"><a href="#collections">{t('collections')}</a><a href="#gold">{t('gold')}</a><a href="#contact">{t('contact')}</a></nav>
      <div className="header-actions"><select id="language" aria-label="Language" value={lang} onChange={e => setLang(e.target.value as Language)}><option value="en">EN</option><option value="ps">پښتو</option><option value="fa">دری</option></select>
        <button ref={cartButton} className="cart-toggle" aria-label={t('yourBag')} onClick={() => { setMessage(''); setBag(true); }}><span className="bag-icon" aria-hidden="true">♧</span><span>{t('bag')}</span><b>{count}</b></button>
      </div>
    </header>
    <div className="mobile-nav" inert={bag} aria-label="Mobile navigation"><a href="#collections">{t('collections')}</a><a href="#gold">{t('gold')}</a><a href="#contact">{t('contact')}</a></div>
    <main id="home" inert={bag}>
      <section className="hero"><div className="hero-copy"><div className="eyebrow">{t('heroKicker')}</div><h1>{t('hero').split('<br>').map((line,i) => <React.Fragment key={line}>{i > 0 && <br/>}{line}</React.Fragment>)}</h1><p>{t('heroText')}</p><a className="primary" href="#collections">{t('shop')}</a><div className="hero-note">{t('heroNote')}</div></div>
        <div className="hero-visual"><div className="hero-photo" role="img" aria-label="Gold and emerald necklace"/><div className="hero-label"><span>ARIANA</span><span>{t('signature')}</span></div></div>
      </section>
      <section className="perks"><div><b>◇</b><span>{t('purity')}</span></div><div><b>✧</b><span>{t('custom')}</span></div><div><b>♡</b><span>{t('orderMethod')}</span></div></section>
      <section id="collections" className="section"><div className="section-head"><div><div className="eyebrow">{t('collectionKicker')}</div><h2>{t('discover')}</h2><p>{t('sample')}</p></div><div className="searchwrap"><input type="search" placeholder={t('search')} aria-label={t('search')} value={query} onChange={e => setQuery(e.target.value)}/><select aria-label="Sort products" value={sort} onChange={e => setSort(e.target.value as Sort)}>{(['featured','low','high'] as Sort[]).map(s => <option key={s} value={s}>{t(s)}</option>)}</select></div></div>
        <div className="filters">{categories.map(c => <button key={c} className={'filter' + (filter === c ? ' active' : '')} aria-pressed={filter === c} onClick={() => setFilter(c)}>{t(c)}</button>)}</div>
        <div className="products">{items.length ? items.map(p => <article className="product" key={p.id}><button className="product-photo" aria-label={name(p)} onClick={() => setDetail(p)}><Photo p={p}/><span className="product-tag">{t('sampleLabel')} · {p.k}K</span></button><div className="product-info"><h3>{name(p)}</h3><p>{p.k}K · {p.g} g · {t(p.cat)}</p><div className="product-end"><span className="price">{fmt(actualPrice(p))}</span><button className="add" onClick={() => add(p)}>{t('add')} +</button></div></div></article>) : <p>{t('none')}</p>}</div>
      </section>
      <section id="gold" className="gold-section"><div><div className="eyebrow">{t('goldKicker')}</div><h2>{t('goldTitle')}</h2><p>{t('goldText')}</p><button className="secondary" onClick={() => { setRateInput(String(rate)); setCalculator(true); }}>{calculatorLabel}</button></div><div className="rates">{[24,22,18].map(k => <div className="rate" key={k}><span>{k}K</span><strong>{Math.round(rate*k/24).toLocaleString('en-US')}</strong><small>AFN / {t('gram')}</small></div>)}</div></section>
      <section className="atelier" id="contact"><div className="eyebrow">{t('contactKicker')}</div><h2>{t('contactTitle')}</h2><p>{t('contactText')}</p><a className="primary" href={wa(orderLabels(lang).chat)} target="_blank" rel="noopener noreferrer">{t('whatsapp')}</a><div className="contact-details"><span>{t('address')}</span><span>WhatsApp: <bdi>+{catalog.phone}</bdi></span><span>{t('hours')}</span></div></section>
    </main>
    <footer inert={bag}><div className="brand footer-brand"><Brand/></div><p>{t('footer')}</p><a className="text-button" href="#collections">{t('collections')}</a></footer>
    {bag && <><div className="overlay" onClick={() => setBag(false)}/><aside className="drawer" role="dialog" aria-modal="true" aria-label={t('yourBag')}><div className="drawer-head"><h2>{t('yourBag')}</h2><button ref={closeButton} className="close" aria-label="Close" onClick={() => setBag(false)}>×</button></div><div className="cart-items">{rows.length ? rows.map(({p,q}) => <div className="cart-row" key={p.id}><div className="cart-mini"><Photo p={p}/></div><div><h3>{name(p)}</h3><small>{fmt(actualPrice(p))} · {p.k}K · {p.g} g</small><div className="qty"><button aria-label="Decrease quantity" onClick={() => quantity(p.id,-1)}>−</button><span>{q}</span><button aria-label="Increase quantity" onClick={() => quantity(p.id,1)}>+</button></div></div><div className="cart-line"><strong>{fmt(actualPrice(p)*q)}</strong><button className="remove" onClick={() => quantity(p.id,-q)}>{t('remove')}</button></div></div>) : <p className="muted">{t('empty')}</p>}{rows.length > 0 && <details className="order-preview"><summary>{orderLabels(lang).preview}</summary><pre>{orderText().replace(/\*/g, '')}</pre></details>}</div><div className="drawer-bottom"><div className="total"><span>{t('subtotal')}</span><b>{fmt(total)}</b></div><p className="muted">{t('estimateNote')}</p>{rows.length ? <a className="primary wide" href={wa(orderText())} target="_blank" rel="noopener noreferrer">{t('order')}</a> : <button className="primary wide" disabled>{t('order')}</button>}<button className="secondary wide" disabled={!rows.length} onClick={copyOrder}>{t('copy')}</button><p className="status" role="status" style={{whiteSpace:'pre-wrap'}}>{message}</p></div></aside></>}
    <Modal open={calculator} onClose={() => setCalculator(false)} label={calculatorLabel}><form onSubmit={e => { e.preventDefault(); const n = Number(rateInput); if (n < 1 || n > 1000000 || !Number.isFinite(n)) return; setCustomRate(n); save('ariana-settings', { rate: n }); setCalculator(false); }}><div className="drawer-head"><h2>{calculatorLabel}</h2><button type="button" className="close" aria-label="Close" onClick={() => setCalculator(false)}>×</button></div><p className="muted">{calcNote}</p><label htmlFor="goldInput">{t('goldInput')}</label><input id="goldInput" type="number" min="1" max="1000000" step="any" required value={rateInput} onChange={e => setRateInput(e.target.value)}/><button className="primary wide" type="submit">{t('save')}</button><button className="secondary wide" type="button" onClick={() => { setCustomRate(null); save('ariana-settings', {}); setCalculator(false); }}>{reset}</button></form></Modal>
    <Modal open={!!detail} onClose={() => setDetail(null)} label={t('details')}>{detail && <div><div className="drawer-head"><h2>{name(detail)}</h2><button className="close" aria-label="Close" onClick={() => setDetail(null)}>×</button></div><div className="detail-photo"><Photo p={detail}/></div><p>{t('sampleProduct')}</p><p>{t('weight')}: {detail.g} g · {detail.k}K<br/>{t('making')}: {fmt(detail.m)}</p><h3 className="price">{fmt(actualPrice(detail))}</h3><button className="primary wide" onClick={() => add(detail)}>{t('add')} +</button></div>}</Modal>
    {toast && <div role="status" className="toast">{toast}</div>}
  </>;
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>);
