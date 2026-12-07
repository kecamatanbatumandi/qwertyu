import Dexie from 'dexie'
import { newId } from './money'
export type Product = { id: string; name: string; price: number; unit: string; stock: number; cat: string; code: string }
export type Line = { pid: string; name: string; price: number; qty: number } // harga dikunci saat dijual (FR-KSR-08 AC3)
export type Sale = { id: string; no: string; at: number; items: Line[]; total: number; cash: number; change: number; rounding: number; synced: 0 }
export const CATS: Record<string, string> = { Beras: '#F5C400', Minyak: '#E8A317', Gula: '#2F6FED', Mie: '#E5372B', Rokok: '#8B5A2B' }
class DB extends Dexie {
  products!: Dexie.Table<Product, string>; sales!: Dexie.Table<Sale, string>; meta!: Dexie.Table<{ k: string; v: number }, string>
  constructor() { super('kasir_warung'); this.version(1).stores({ products: 'id,cat,code', sales: 'id,at', meta: 'k' }) }
}
export const db = new DB()
const P = (name: string, price: number, unit: string, cat: string, code: string, stock = 20): Product => ({ id: newId(), name, price, unit, cat, code, stock })
export async function seed() {
  if (await db.products.count()) return
  await db.products.bulkAdd([P('Beras 5 kg', 72000, 'karung', 'Beras', 'BRS'), P('Minyak Goreng 1 L', 18000, 'pcs', 'Minyak', 'MYK'),
    P('Gula Pasir 1 kg', 17500, 'kg', 'Gula', 'GLA'), P('Indomie Goreng', 3500, 'pcs', 'Mie', 'IDM'), P('Mie Sedaap', 3300, 'pcs', 'Mie', 'MSD'),
    P('Telur 1 kg', 28000, 'kg', 'Gula', 'TLR'), P('Rokok Surya 12', 24000, 'bks', 'Rokok', 'SRY'), P('Beras 1 kg', 15000, 'kg', 'Beras', 'BR1'),
    P('Minyak 2 L', 34000, 'pcs', 'Minyak', 'MY2'), P('Gula Merah', 20000, 'kg', 'Gula', 'GLM'), P('Kopi Kapal Api', 2000, 'sct', 'Rokok', 'KPI'), P('Supermie', 3200, 'pcs', 'Mie', 'SPM')])
}
// SELESAI: simpan transaksi + kurangi stok + nomor struk dalam satu transaksi atomik (FR-KSR-08 AC1)
export async function saveSale(items: Line[], total: number, cash: number, change: number, rounding: number) {
  return db.transaction('rw', db.products, db.sales, db.meta, async () => {
    const n = ((await db.meta.get('seq'))?.v ?? 0) + 1
    await db.meta.put({ k: 'seq', v: n })
    const sale: Sale = { id: newId(), no: 'A1-' + String(n).padStart(6, '0'), at: Date.now(), items, total, cash, change, rounding, synced: 0 }
    await db.sales.add(sale)
    for (const l of items) { const p = await db.products.get(l.pid); if (p) await db.products.update(p.id, { stock: p.stock - l.qty }) }
    return sale
  })
}
