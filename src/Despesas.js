import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { num, lerData } from './calculos';
import { chaveMes, nomeMes, gerar, situacao, doMes } from './logicaDespesas';

const CATS = ['Água', 'Energia', 'Internet', 'Aluguel', 'Alimentação', 'Mercado', 'Combustível', 'Transporte', 'Saúde', 'Lazer', 'Cartão de crédito', 'Outros'];
const real = v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const dataTxt = t => t ? new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '';
const F0 = () => ({ nome: '', valor: '', categoria: 'Outros', venc: dataTxt(Date.now()), pago: '', desc: '', rec: 'Não' });

export default function Despesas({ s, relatorio }) {
  const [db, setDb] = useState(null);
  const [abast, setAbast] = useState([]);
  const [mes, setMes] = useState(chaveMes(Date.now()));
  const [f, setF] = useState(F0());
  const [renda, setRenda] = useState('');
  const gravar = novo => {
    setDb(novo);
    AsyncStorage.setItem('despesas', JSON.stringify(novo)).catch(() => Alert.alert('Erro', 'Não foi possível salvar.'));
  };

  useEffect(() => {
    Promise.all([AsyncStorage.getItem('despesas'), AsyncStorage.getItem('combustivel')])
      .then(([d, c]) => {
        const salvo = gerar(d ? JSON.parse(d) : { despesas: [], series: {}, renda: 0 });
        setRenda(salvo.renda ? String(salvo.renda).replace('.', ',') : '');
        setAbast(c ? JSON.parse(c).abastecimentos : []);
        gravar(salvo);
      })
      .catch(() => Alert.alert('Erro', 'Não foi possível ler as despesas.'));
  }, []);
  if (!db) return <Text style={s.vazio}>Carregando...</Text>;

  const m = doMes(db, abast, mes);
  const soma = l => l.reduce((t, d) => t + d.valor, 0);
  const card = (titulo, filhos) => <View style={s.card}><Text style={s.secaoTitulo}>{titulo}</Text>{filhos}</View>;
  const linha = (n, v, k) => <View style={s.linha} key={k || n}><Text style={s.textoCinza}>{n}</Text><Text style={s.valorNormal}>{v}</Text></View>;
  const botao = (t, fn) => <TouchableOpacity style={s.botaoPrincipal} onPress={fn}><Text style={s.botaoPrincipalTexto}>{t}</Text></TouchableOpacity>;
  const opcoes = (ops, atual, fn) => (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
      {ops.map(o => (
        <TouchableOpacity key={o} style={[s.botaoEditarProduto, atual === o && { backgroundColor: '#247FE0' }]} onPress={() => fn(o)}>
          <Text style={[s.botaoEditarTexto, atual === o && { color: '#FFF' }]}>{o}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
  const campo = (rotulo, k, numero) => (
    <View>
      <Text style={s.label}>{rotulo}</Text>
      <TextInput style={s.input} value={f[k]} keyboardType={numero ? 'decimal-pad' : 'default'} onChangeText={t => setF({ ...f, [k]: t })} />
    </View>
  );
  const barras = itens => {
    const max = Math.max(...itens.map(i => i[1]), 1);
    return itens.map(([n, v]) => (
      <View key={n} style={s.graficoItem}>
        {linha(n, real(v))}
        <View style={s.barraFundo}><View style={[s.barra, { width: `${(v / max) * 100}%` }]} /></View>
      </View>
    ));
  };

  function salvar() {
    const valor = num(f.valor), venc = lerData(f.venc), pago = f.pago ? lerData(f.pago) : null;
    if (!f.nome.trim() || !(valor > 0) || venc === null || (f.pago && pago === null)) {
      return Alert.alert('Confira', 'Nome, valor e datas (DD/MM/AAAA) precisam ser válidos.');
    }
    const id = f.id || Date.now().toString();
    const serie = f.serie || id;
    const item = { id, nome: f.nome.trim(), valor, categoria: f.categoria, venc, pago, desc: f.desc.trim(), ...(f.rec === 'Sim' || f.serie ? { serie } : {}) };
    const series = { ...db.series };
    if (f.rec === 'Sim') {
      const antiga = series[serie];
      const k = chaveMes(venc);
      // editar um mês antigo não muda o modelo das próximas
      if (!antiga || k >= antiga.ultimo) series[serie] = { ultimo: k, dia: new Date(venc).getDate(), modelo: item };
    } else delete series[serie];
    gravar(gerar({ ...db, series, despesas: [...db.despesas.filter(d => d.id !== id), item] }));
    setMes(chaveMes(venc));
    setF(F0());
  }

  const editar = d => setF({ ...d, valor: String(d.valor).replace('.', ','), venc: dataTxt(d.venc), pago: dataTxt(d.pago), rec: db.series[d.serie] ? 'Sim' : 'Não' });
  function excluir(d) {
    const tirar = parar => {
      const series = { ...db.series };
      if (parar) delete series[d.serie];
      gravar({ ...db, series, despesas: db.despesas.filter(x => x.id !== d.id && !(parar && x.serie === d.serie && x.venc > d.venc)) });
    };
    Alert.alert('Excluir', d.nome, db.series[d.serie]
      ? [{ text: 'Cancelar' }, { text: 'Só esta', onPress: () => tirar(false) }, { text: 'Esta e próximas', onPress: () => tirar(true) }]
      : [{ text: 'Cancelar' }, { text: 'Excluir', onPress: () => tirar(false) }]);
  }

  const seletor = (
    <View style={s.linha}>
      {opcoes(['‹ Anterior'], '', () => setMes(mes - 1))}
      <Text style={s.secaoTitulo}>{nomeMes(mes)}</Text>
      {opcoes(['Próximo ›'], '', () => setMes(mes + 1))}
    </View>
  );
  const pagas = m.itens.filter(d => d.pago), abertas = m.itens.filter(d => !d.pago);
  const vencidas = abertas.filter(d => situacao(d) === 'Vencida');
  const historico = card('Últimos 6 meses', barras([5, 4, 3, 2, 1, 0].map(n => [nomeMes(mes - n), doMes(db, abast, mes - n).total])));
  const resumo = card('Resumo do mês', <View>
    {linha('Total geral', real(m.total))}{linha('Gasto com veículos (combustível)', real(m.comb))}
    {linha('Pagas', `${pagas.length} • ${real(soma(pagas))}`)}
    {linha('Pendentes', `${abertas.length - vencidas.length} • ${real(soma(abertas) - soma(vencidas))}`)}
    {linha('Vencidas', `${vencidas.length} • ${real(soma(vencidas))}`)}
    {linha('Saldo restante', db.renda ? real(db.renda - m.total) : '—')}
    {linha('Renda comprometida', db.renda ? `${Math.round(m.total / db.renda * 100)}%` : '—')}
    {linha('Diferença do mês anterior', real(m.total - doMes(db, abast, mes - 1).total))}
  </View>);

  if (relatorio) {
    const cats = {};
    m.itens.forEach(d => { cats[d.categoria] = (cats[d.categoria] || 0) + d.valor; });
    return (
      <View>
        <Text style={s.titulo}>Despesas e combustível</Text>
        {seletor}{resumo}
        {card('Por categoria', m.total ? barras(Object.entries(cats).sort((a, b) => b[1] - a[1])) : <Text style={s.vazio}>Sem gastos neste mês.</Text>)}
        {card('Maiores despesas', [...m.itens].sort((a, b) => b.valor - a.valor).slice(0, 5).map((d, i) => linha(d.nome, real(d.valor), i)))}
        {historico}
      </View>
    );
  }

  return (
    <View>
      <View style={s.cabecalho}><Text style={s.logo}>COMPRAS DE CASA</Text><Text style={s.titulo}>Minhas Despesas</Text></View>
      {seletor}{resumo}
      {card('Renda mensal', <View>
        <TextInput style={s.input} value={renda} onChangeText={setRenda} keyboardType="decimal-pad" placeholder="Ex: 3000,00" />
        {botao('SALVAR RENDA', () => num(renda) >= 0 ? gravar({ ...db, renda: num(renda) }) : Alert.alert('Confira', 'Valor inválido.'))}
      </View>)}
      {card(f.id ? 'Editar despesa' : 'Nova despesa', <View>
        {campo('Nome', 'nome')}{campo('Valor', 'valor', true)}
        {opcoes(CATS, f.categoria, categoria => setF({ ...f, categoria }))}
        {f.categoria === 'Combustível' && <Text style={s.alerta}>Abastecimentos da aba Combustível já entram sozinhos. Não lance de novo.</Text>}
        {campo('Vencimento (DD/MM/AAAA)', 'venc')}{campo('Pagamento (vazio = não paga)', 'pago')}{campo('Descrição (opcional)', 'desc')}
        <Text style={s.label}>Repete todo mês?</Text>
        {opcoes(['Sim', 'Não'], f.rec, rec => setF({ ...f, rec }))}
        {botao('SALVAR DESPESA', salvar)}
        {f.id && botao('CANCELAR', () => setF(F0()))}
      </View>)}
      {card('Contas do mês', m.contas.length ? [...m.contas].sort((a, b) => a.venc - b.venc).map(d => (
        <View key={d.id}>
          {linha(`${d.nome} • ${d.categoria}`, real(d.valor))}
          <Text style={situacao(d) === 'Vencida' ? s.alerta : s.textoCinza}>{situacao(d)} • vence {dataTxt(d.venc)} {d.desc}</Text>
          {opcoes(d.pago ? ['Editar', 'Excluir'] : ['Marcar paga', 'Editar', 'Excluir'], '', o => o === 'Editar' ? editar(d) : o === 'Excluir' ? excluir(d)
            : gravar({ ...db, despesas: db.despesas.map(x => x.id === d.id ? { ...x, pago: Date.now() } : x) }))}
          <View style={s.divisor} />
        </View>
      )) : <Text style={s.vazio}>Nenhuma conta neste mês.</Text>)}
      {historico}
    </View>
  );
}
