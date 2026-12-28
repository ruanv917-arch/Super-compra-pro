export const chaveMes = t => { const d = new Date(t); return d.getFullYear() * 12 + d.getMonth(); };
export const nomeMes = k => `${(k % 12) + 1}/${Math.floor(k / 12)}`;
export const noMes = (k, dia) => new Date(Math.floor(k / 12), k % 12, Math.min(dia, new Date(Math.floor(k / 12), (k % 12) + 1, 0).getDate())).getTime();
// cria as contas mensais que faltam até o mês atual (excluídas não voltam)
export function gerar(db, hoje = Date.now()) {
  const despesas = [...db.despesas], series = {};
  Object.entries(db.series).forEach(([id, s]) => {
    let k = s.ultimo;
    while (k < chaveMes(hoje)) {
      k++;
      despesas.push({ ...s.modelo, id: `${id}-${k}`, serie: id, venc: noMes(k, s.dia), pago: null });
    }
    series[id] = { ...s, ultimo: k };
  });
  return { ...db, despesas, series };
}
export const situacao = (d, hoje = new Date().setHours(0, 0, 0, 0)) => d.pago ? 'Paga' : d.venc < hoje ? 'Vencida' : 'Pendente';
// abastecimentos são só lidos daqui, nunca copiados: não contam duas vezes
export function doMes(db, abast, k) {
  const contas = db.despesas.filter(d => chaveMes(d.venc) === k);
  const comb = abast.filter(a => chaveMes(a.data) === k).reduce((s, a) => s + a.total, 0);
  const itens = comb ? [...contas, { nome: 'Abastecimentos', valor: comb, categoria: 'Combustível', pago: true }] : contas;
  return { contas, itens, comb, total: itens.reduce((s, d) => s + d.valor, 0) };
}
