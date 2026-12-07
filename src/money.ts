// Uang = bilangan bulat rupiah, tidak pernah float (Tech_stack §10)
export const rp = (n: number) => (n < 0 ? '-' : '') + 'Rp' + Math.abs(n).toLocaleString('id-ID')
export const QUICK = [2000, 5000, 10000, 20000, 50000, 100000] // BR-TRX-03
export const rb = (n: number) => n / 1000 + 'rb'
// Saran dinamis: pembulatan ke atas dari total (UI-UX 4.25)
export const saran = (total: number) => Math.ceil(total / 5000) * 5000
export const receh = (change: number, step = 1000) => change % step // BR-KMB-01
function uuidv7() {
  const b = crypto.getRandomValues(new Uint8Array(16)), t = BigInt(Date.now())
  for (let i = 0; i < 6; i++) b[i] = Number((t >> BigInt(8 * (5 - i))) & 255n)
  b[6] = (b[6] & 15) | 0x70; b[8] = (b[8] & 63) | 0x80
  const h = [...b].map(x => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}
export const newId = uuidv7
