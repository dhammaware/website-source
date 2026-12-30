// SPDX-FileCopyrightText: 2026 Devamanussānaṃ
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Tên miền của email có nhận thư được không (Sư dặn 05/12/2026). Chỉ nhận và hỏi TÊN MIỀN, không nhận cả địa chỉ email.
// Không biết được hộp thư có thật hay không. Hỏi không được thì coi như nhận được (không chặn oan).
export function checkDomain(raw) {
  const d = String(raw || '').trim().toLowerCase();
  return d.length <= 253 && /^([a-z0-9À-ɏḀ-ỿ]([a-z0-9À-ɏḀ-ỿ-]{0,61}[a-z0-9À-ɏḀ-ỿ])?\.)+[a-z]{2,}$/.test(d) ? d : null;
}

export async function domainTakesMail(domain, fetcher = fetch) {
  const ask = async (type) => {
    const r = await fetcher(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=${type}`, { headers: { accept: 'application/dns-json' }, signal: AbortSignal.timeout(3000) });
    if (!r.ok) throw new Error('dns');
    return r.json();
  };
  try {
    const mx = await ask('MX');
    if (mx.Status === 3) return false;                       // không có tên miền này
    if (mx.Status !== 0) return true;
    const list = (mx.Answer || []).filter((a) => a.type === 15);
    if (list.length) return !list.every((a) => /^\d+\s+\.$/.test(a.data));   // "0 ." = tên miền không nhận thư
    const a = await ask('A');                                 // không có MX thì thư gửi thẳng tới địa chỉ A
    return a.Status !== 0 || (a.Answer || []).some((x) => x.type === 1);
  } catch (e) { return true; }
}
