import { useEffect, useState } from 'react'
import { db, seed, saveSale, CATS, type Product, type Line, type Sale } from './db'
import { rp, rb, QUICK, saran, receh } from './money'

type Screen = 'home' | 'kasir' | 'bayar' | 'done'
const PER_PAGE = 6 // HP: 2 kolom x 3 baris (FR-KSR-01 AC3)

function useOnline() {
  const [on, setOn] = useState(navigator.onLine)
  useEffect(() => { const u = () => setOn(navigator.onLine); addEventListener('online', u); addEventListener('offline', u); return () => { removeEventListener('online', u); removeEventListener('offline', u) } }, [])
  return on
}
const Pill = ({ pending }: { pending: number }) => {
  const on = useOnline()
  return <span className={'pill ' + (on ? '' : 'off')}>{on ? 'ONLINE' : 'OFFLINE'} · {pending} menunggu kirim</span>
}

export default function App() {
  const [scr, setScr] = useState<Screen>('home')
  const [prods, setProds] = useState<Product[]>([])
  const [cart, setCart] = useState<Line[]>([])
  const [sale, setSale] = useState<Sale | null>(null)
  const [today, setToday] = useState({ n: 0, sum: 0 })
  const load = async () => {
    setProds(await db.products.toArray())
    const s = (await db.sales.toArray()).filter(x => new Date(x.at).toDateString() === new Date().toDateString())
    setToday({ n: s.length, sum: s.reduce((a, x) => a + x.total, 0) })
  }
  useEffect(() => { seed().then(load) }, [])
  const total = cart.reduce((a, l) => a + l.price * l.qty, 0)
  const count = cart.reduce((a, l) => a + l.qty, 0)
  const add = (p: Product) => setCart(c => c.some(l => l.pid === p.id) ? c.map(l => l.pid === p.id ? { ...l, qty: l.qty + 1 } : l) : [...c, { pid: p.id, name: p.name, price: p.price, qty: 1 }])
  const qty = (pid: string, d: number) => setCart(c => c.map(l => l.pid === pid ? { ...l, qty: l.qty + d } : l).filter(l => l.qty > 0))

  if (scr === 'home') return <Home today={today} onJual={() => setScr('kasir')} />
  if (scr === 'kasir') return <Kasir prods={prods} cart={cart} total={total} count={count} add={add} qty={qty} clear={() => setCart([])} back={() => setScr('home')} pay={() => setScr('bayar')} />
  if (scr === 'bayar') return <Bayar total={total} back={() => setScr('kasir')} done={async (cash, change, rounding) => { setSale(await saveSale(cart, total - rounding, cash, change, rounding)); setCart([]); await load(); setScr('done') }} />
  return <Done sale={sale!} onNext={() => setScr('kasir')} onHome={() => setScr('home')} />
}

function Home({ today, onJual }: { today: { n: number; sum: number }; onJual: () => void }) {
  return <div className="page">
    <div className="bar"><b>Warung Bu Sri</b><Pill pending={0} /></div>
    <div className="card">Penjualan hari ini<b className="big">{rp(today.sum)}</b>{today.n} transaksi</div>
    <button className="btn go tall" onClick={onJual}>JUAL</button>
    <div className="grid2">
      {['KASBON & SALDO', 'BARANG MASUK', 'CEK HARGA', 'TUTUP LACI'].map(t => <button key={t} className="btn sec" disabled title="Belum dibuat">{t}</button>)}
    </div>
  </div>
}

function Kasir(p: { prods: Product[]; cart: Line[]; total: number; count: number; add: (x: Product) => void; qty: (id: string, d: number) => void; clear: () => void; back: () => void; pay: () => void }) {
  const [q, setQ] = useState(''), [cat, setCat] = useState(''), [page, setPage] = useState(0), [open, setOpen] = useState(false), [flash, setFlash] = useState('')
  const term = q.trim().toLowerCase()
  const list = p.prods.filter(x => (!cat || x.cat === cat) && (!term || x.name.toLowerCase().includes(term) || x.code.toLowerCase() === term))
  const pages = Math.max(1, Math.ceil(list.length / PER_PAGE)), pg = Math.min(page, pages - 1)
  return <div className="kasir">
    <section className="left">
      <div className="bar"><button className="link" onClick={p.back}>◀ Menu</button><Pill pending={0} /></div>
      <input className="inp" placeholder="Ketik nama atau kode…" value={q} onChange={e => { setQ(e.target.value); setPage(0) }} />
      <div className="tabs">{['', ...Object.keys(CATS)].map(c => <button key={c} className={'chip' + (cat === c ? ' on' : '')} onClick={() => { setCat(c); setPage(0) }}>{c || 'Semua'}</button>)}</div>
      <div className="prods">{list.slice(pg * PER_PAGE, pg * PER_PAGE + PER_PAGE).map(x =>
        <button key={x.id} className={'prod' + (flash === x.id ? ' flash' : '')} style={{ borderLeftColor: CATS[x.cat] }}
          onClick={() => { p.add(x); setFlash(x.id); setTimeout(() => setFlash(''), 300); navigator.vibrate?.(30) }}>
          <span className="nm">{x.name}</span><span className="pr">{rp(x.price)}</span>{x.stock <= 0 && <small className="danger">Stok habis</small>}
        </button>)}
        {!list.length && <p className="muted">Barang tidak ada.</p>}</div>
      <div className="pager"><button className="chip" disabled={pg === 0} onClick={() => setPage(pg - 1)}>◀</button><b>{pg + 1} / {pages}</b><button className="chip" disabled={pg >= pages - 1} onClick={() => setPage(pg + 1)}>▶</button></div>
    </section>
    <section className={'cart' + (open ? ' open' : '')}>
      <div className="bar"><b>KERANJANG</b><button className="link w" onClick={() => setOpen(false)}>Tutup ▼</button></div>
      <div className="lines">{p.cart.map(l => <div key={l.pid} className="line"><b>{l.name}</b>
        <div className="row"><button className="sq" onClick={() => p.qty(l.pid, -1)}>−</button><b>{l.qty}</b><button className="sq" onClick={() => p.qty(l.pid, 1)}>+</button><span>{rp(l.price * l.qty)}</span></div></div>)}
        {!p.cart.length && <p>Keranjang kosong.</p>}</div>
      {!!p.cart.length && <button className="link w" onClick={() => confirm('Batalkan semua barang?') && p.clear()}>Batalkan semua</button>}
      <div className="tot">TOTAL<b>{rp(p.total)}</b></div>
      <button className="btn go" disabled={!p.cart.length} onClick={p.pay}>BAYAR</button>
    </section>
    <button className="sumbar" onClick={() => setOpen(true)}><span>{p.count} barang · {rp(p.total)}</span><b className="go-t">LIHAT</b></button>
  </div>
}

function Bayar({ total, back, done }: { total: number; back: () => void; done: (cash: number, change: number, rounding: number) => void }) {
  const [cash, setCash] = useState(0), [round, setRound] = useState(false)
  const change = cash - total, r = change > 0 ? receh(change) : 0
  const rounding = round && r ? r : 0 // Dibulatkan: kembalian turun ke kelipatan Rp1.000, selisihnya jadi baris pembulatan (FR-BYR-02 AC2)
  const key = (k: string) => setCash(c => k === '⌫' ? Math.floor(c / 10) : k === '000' ? c * 1000 : c * 10 + Number(k))
  useEffect(() => { if (!r) setRound(false) }, [r])
  return <div className="page">
    <div className="bar"><button className="link" onClick={back}>◀ Kembali</button><b>TOTAL</b></div>
    <div className="big">{rp(total)}</div>
    <div className="chips"><button className="chip" onClick={() => setCash(total)}>Uang Pas</button>
      {QUICK.map(n => <button key={n} className="chip" onClick={() => setCash(n)}>{rb(n)}</button>)}
      <button className="chip sug" onClick={() => setCash(saran(total))}>Saran: {rb(saran(total))}</button></div>
    <div className="inp big2">Tunai {rp(cash)}</div>
    <div className="keys">{['7', '8', '9', '4', '5', '6', '1', '2', '3', '000', '0', '⌫'].map(k => <button key={k} className="key" onClick={() => key(k)}>{k}</button>)}</div>
    {change >= 0 ? <div className="panel">KEMBALIAN<b className="warn">{rp(change - rounding)}</b>
      {r > 0 && <div className="chips"><button className={'chip' + (!round ? ' on' : '')} onClick={() => setRound(false)}>Kembalian pas {rp(change)}</button>
        <button className={'chip' + (round ? ' on' : '')} onClick={() => setRound(true)}>Dibulatkan {rp(change - r)}</button></div>}</div>
      : <div className="panel danger-bg">Uang kurang {rp(-change)}</div>}
    <button className="btn go" disabled={change < 0} onClick={() => done(cash, change - rounding, rounding)}>SELESAI</button>
  </div>
}

function Done({ sale, onNext, onHome }: { sale: Sale; onNext: () => void; onHome: () => void }) {
  return <div className="page">
    <div className="toast">✔ Tersimpan · {sale.no}</div>
    <div className="card">Kembalian<b className="big warn-d">{rp(sale.change)}</b></div>
    <div className="card receipt">{sale.items.map(l => <div key={l.pid} className="row"><span>{l.name} ×{l.qty}</span><span>{rp(l.price * l.qty)}</span></div>)}
      {sale.rounding > 0 && <div className="row"><span>Pembulatan</span><span>−{rp(sale.rounding)}</span></div>}
      <div className="row"><b>Total</b><b>{rp(sale.total)}</b></div><div className="row"><span>Tunai</span><span>{rp(sale.cash)}</span></div></div>
    <button className="btn go" onClick={onNext}>TRANSAKSI BARU</button><button className="btn sec" onClick={onHome}>Menu</button>
  </div>
}
