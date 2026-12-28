export const num = t => Number(String(t).trim().replace(',', '.'));
export function lerData(t) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(t.trim());
  if (!m) return null;
  const d = new Date(+m[3], +m[2] - 1, +m[1]);
  return d.getDate() === +m[1] && d.getMonth() === +m[2] - 1 ? d.getTime() : null;
}
// km/l real: só entre dois abastecimentos de tanque cheio
export function trechos(lista) {
  const r = [];
  let ini = null, litros = 0, custo = 0;
  [...lista].sort((a, b) => a.km - b.km).forEach(a => {
    if (ini !== null) { litros += a.litros; custo += a.total; }
    if (a.cheio) {
      if (ini !== null && a.km > ini) r.push({ id: a.id, data: a.data, km: a.km - ini, litros, custo, kml: (a.km - ini) / litros });
      ini = a.km; litros = 0; custo = 0;
    }
  });
  return r;
}
export function resumo(lista, hoje = new Date()) {
  const t = trechos(lista);
  const soma = (l, c) => l.reduce((s, x) => s + x[c], 0);
  const km = soma(t, 'km');
  const dia = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate()).getTime();
  const desde = x => soma(lista.filter(a => a.data >= x && a.data <= dia), 'total');
  const meses = [5, 4, 3, 2, 1, 0].map(n => {
    const d = new Date(hoje.getFullYear(), hoje.getMonth() - n, 1);
    const v = lista.filter(a => { const x = new Date(a.data); return x.getMonth() === d.getMonth() && x.getFullYear() === d.getFullYear(); });
    return { nome: `${d.getMonth() + 1}/${d.getFullYear()}`, valor: soma(v, 'total') };
  });
  return {
    trechos: t, meses,
    media: km ? km / soma(t, 'litros') : 0,
    custoKm: km ? soma(t, 'custo') / km : 0,
    total: soma(lista, 'total'),
    hoje: desde(dia), semana: desde(dia - 6 * 864e5),
    mes: desde(new Date(hoje.getFullYear(), hoje.getMonth(), 1).getTime()),
  };
}
