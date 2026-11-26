import type { Store } from "./store";
export const J = (d: any, s = 200, h: any = {}) => new Response(JSON.stringify(d), { status: s, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...h } });
export class Fail extends Error { s: number; constructor(m: string, s = 400) { super(m); this.s = s; } }
export const uniq = (a: any[]) => [...new Set(a)];
export async function currentTerm(st: Store) {
  let t = await st.one("terms", { current: true });
  if (!t) { const y = new Date().getFullYear(); t = await st.insert("terms", { label: `1st Term ${y}/${y + 1}`, current: true, seq: Date.now() }); }
  return t;
}
