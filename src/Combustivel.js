import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { num, lerData, resumo } from './calculos';

const CHAVE = 'combustivel';
const COMB = ['Gasolina', 'Etanol', 'Diesel'];
const real = v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const dec = v => v.toFixed(2).replace('.', ',');
const hojeTxt = () => new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
const V0 = { nome: '', modelo: '', ano: '', tipo: 'Carro', comb: 'Gasolina', tanque: '', consumo: '' };
const A0 = () => ({ data: hojeTxt(), km: '', litros: '', preco: null, total: '', comb: 'Gasolina', posto: '', cheio: 'Sim' });

export default function Combustivel({ s }) {
  const [db, setDb] = useState(null);
  const [sel, setSel] = useState(null);
  const [v, setV] = useState(null);
  const [a, setA] = useState(A0());
  const [c, setC] = useState({ g: '', e: '', kg: '', ke: '' });

  useEffect(() => {
    AsyncStorage.getItem(CHAVE)
      .then(t => setDb(t ? JSON.parse(t) : { veiculos: [], abastecimentos: [] }))
      .catch(() => Alert.alert('Erro', 'Não foi possível ler os dados de combustível.'));
  }, []);
  if (!db) return <Text style={s.vazio}>Carregando...</Text>;

  const gravar = novo => {
    setDb(novo);
    AsyncStorage.setItem(CHAVE, JSON.stringify(novo)).catch(() => Alert.alert('Erro', 'Não foi possível salvar.'));
  };
  const veic = db.veiculos.find(x => x.id === sel) || db.veiculos[0];
  const lista = db.abastecimentos.filter(x => veic && x.veiculo === veic.id).sort((x, y) => y.km - x.km);
  const r = resumo(lista);
  const txt = n => n > 0 ? n.toFixed(2).replace('.', ',') : '';
  const pTxt = a.preco ?? (lista[0] ? txt(lista[0].preco) : '');
  const iCheio = lista.findIndex(x => x.cheio);
  const depois = lista.slice(0, Math.max(iCheio, 0)).reduce((t, x) => t + x.total, 0);
  const media = r.media || (veic ? num(veic.consumo) || 0 : 0);

  const campo = (rotulo, obj, set, k, numero) => (
    <View>
      <Text style={s.label}>{rotulo}</Text>
      <TextInput style={s.input} value={obj[k]} keyboardType={numero ? 'decimal-pad' : 'default'}
        onChangeText={t => set({ ...obj, [k]: t })} />
    </View>
  );
  const opcoes = (ops, atual, escolher) => (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
      {ops.map(o => (
        <TouchableOpacity key={o} style={[s.botaoEditarProduto, atual === o && { backgroundColor: '#247FE0' }]} onPress={() => escolher(o)}>
          <Text style={[s.botaoEditarTexto, atual === o && { color: '#FFF' }]}>{o}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
  const botao = (texto, fn) => (
    <TouchableOpacity style={s.botaoPrincipal} onPress={fn}><Text style={s.botaoPrincipalTexto}>{texto}</Text></TouchableOpacity>
  );
  const card = (titulo, filhos) => <View style={s.card}><Text style={s.secaoTitulo}>{titulo}</Text>{filhos}</View>;
  const linha = (nome, valor, k) => (
    <View style={s.linha} key={k || nome}><Text style={s.textoCinza}>{nome}</Text><Text style={s.valorNormal}>{valor}</Text></View>
  );
  const barras = (itens, fmt) => {
    const max = Math.max(...itens.map(i => i.valor), 1);
    return itens.map((i, n) => (
      <View key={n} style={s.graficoItem}>
        {linha(i.nome, fmt(i.valor))}
        <View style={s.barraFundo}><View style={[s.barra, { width: `${(i.valor / max) * 100}%` }]} /></View>
      </View>
    ));
  };

  function salvarVeiculo() {
    const ano = num(v.ano);
    if (!v.nome.trim() || !v.modelo.trim() || !(ano >= 1900 && ano <= new Date().getFullYear() + 1) || !(num(v.tanque) > 0) || (v.consumo && !(num(v.consumo) > 0))) {
      return Alert.alert('Confira', 'Preencha nome, marca/modelo, ano e tanque corretamente.');
    }
    const id = v.id || Date.now().toString();
    gravar({ ...db, veiculos: v.id ? db.veiculos.map(x => x.id === id ? v : x) : [...db.veiculos, { ...v, id }] });
    setSel(id); setV(null);
  }

  function salvarAbast() {
    const data = lerData(a.data), km = num(a.km), litros = num(a.litros), preco = num(pTxt);
    const total = a.total ? num(a.total) : Math.round(litros * preco * 100) / 100;
    if (data === null || data > Date.now() || !(km > 0) || !(litros > 0) || !(preco > 0) || !(total > 0)) {
      return Alert.alert('Confira', 'Data (DD/MM/AAAA), quilometragem, litros e preço precisam ser válidos.');
    }
    if (lista.some(x => x.id !== a.id && (x.km === km || (x.data < data && x.km > km) || (x.data > data && x.km < km)))) {
      return Alert.alert('Quilometragem', 'Ela não combina com as datas dos outros abastecimentos.');
    }
    const item = { id: a.id || Date.now().toString(), veiculo: veic.id, data, km, litros, preco, total, comb: a.comb, posto: a.posto.trim(), cheio: a.cheio === 'Sim' };
    gravar({ ...db, abastecimentos: [...db.abastecimentos.filter(x => x.id !== item.id), item] });
    setA(A0());
  }

  const editar = x => setA({ id: x.id, data: new Date(x.data).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }), km: String(x.km), litros: String(x.litros), preco: String(x.preco), total: String(x.total), comb: x.comb, posto: x.posto, cheio: x.cheio ? 'Sim' : 'Não' });
  const excluir = (msg, fn) => Alert.alert('Excluir', msg, [{ text: 'Cancelar' }, { text: 'Excluir', style: 'destructive', onPress: fn }]);

  function comparar() {
    const g = num(c.g), e = num(c.e), kg = num(c.kg), ke = num(c.ke);
    if (!(g > 0 && e > 0)) return <Text style={s.textoCinza}>Informe os dois preços.</Text>;
    const tem = kg > 0 && ke > 0;
    const cg = g / (tem ? kg : 10), ce = e / (tem ? ke : 7);
    return (
      <View>
        <Text style={s.valorNormal}>{ce < cg ? 'Etanol compensa mais' : cg < ce ? 'Gasolina compensa mais' : 'Tanto faz'}</Text>
        {tem ? linha('Economia a cada 100 km', real(Math.abs(cg - ce) * 100))
          : <Text style={s.textoCinza}>Etanol custa {Math.round(e / g * 100)}% da gasolina (regra dos 70%). Informe os consumos para ver a economia.</Text>}
      </View>
    );
  }

  return (
    <View>
      <View style={s.cabecalho}><Text style={s.logo}>MEUS GASTOS</Text><Text style={s.titulo}>Combustível</Text></View>
      {db.veiculos.length > 0 && opcoes(db.veiculos.map(x => x.nome), veic.nome, n => { setSel(db.veiculos.find(x => x.nome === n).id); setA(A0()); setV(null); })}

      {v ? card(v.id ? 'Editar veículo' : 'Novo veículo', <View>
        {campo('Nome do veículo', v, setV, 'nome')}{campo('Marca e modelo', v, setV, 'modelo')}{campo('Ano', v, setV, 'ano', true)}
        {opcoes(['Carro', 'Moto'], v.tipo, tipo => setV({ ...v, tipo }))}
        {opcoes([...COMB, 'Flex'], v.comb, comb => setV({ ...v, comb }))}
        {campo('Capacidade do tanque (L ou m³)', v, setV, 'tanque', true)}{campo('Consumo médio km/l (opcional)', v, setV, 'consumo', true)}
        {botao('SALVAR VEÍCULO', salvarVeiculo)}{botao('CANCELAR', () => setV(null))}
      </View>) : botao('+ NOVO VEÍCULO', () => setV(V0))}

      {veic && !v && <View>
        {card(`${veic.nome} • ${veic.modelo} ${veic.ano}`, <View>
          {linha('Consumo médio', media ? `${dec(media)} km/l` : '—')}
          {linha('Autonomia estimada', media ? `${Math.round(media * num(veic.tanque))} km` : '—')}
          {linha('Custo por km', r.custoKm ? real(r.custoKm) : '—')}
          
          {linha('Este mês', real(r.mes))}{linha('Total gasto', real(r.total))}
          {botao('EDITAR VEÍCULO', () => setV(veic))}
          {botao('EXCLUIR VEÍCULO', () => excluir('Apagar o veículo e seus abastecimentos?', () => gravar({ veiculos: db.veiculos.filter(x => x.id !== veic.id), abastecimentos: db.abastecimentos.filter(x => x.veiculo !== veic.id) })))}
        </View>)}

        {iCheio >= 0 && card('Desde o tanque cheio', <View>
          {linha('Quando completou', real(lista[iCheio].total))}
          {linha('Abasteceu depois', real(depois))}
          {linha('Soma', real(lista[iCheio].total + depois))}
          {linha('Km rodados', `${lista[0].km - lista[iCheio].km} km`)}
        </View>)}

        {card(a.id ? 'Editar abastecimento' : 'Novo abastecimento', <View>
          {opcoes(COMB, a.comb, comb => setA({ ...a, comb }))}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>{campo('Data', a, setA, 'data')}</View>
            <View style={{ flex: 1 }}>{campo('Km atual', a, setA, 'km', true)}</View>
          </View>
          {campo('Preço por litro', { ...a, preco: pTxt }, x => setA({ ...x, litros: x.total ? txt(num(x.total) / num(x.preco)) : x.litros, total: x.total || txt(num(x.litros) * num(x.preco)) }), 'preco', true)}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>{campo('Valor (R$)', a, x => setA({ ...x, litros: txt(num(x.total) / num(pTxt)) }), 'total', true)}</View>
            <View style={{ flex: 1 }}>{campo('Litros', a, x => setA({ ...x, total: txt(num(x.litros) * num(pTxt)) }), 'litros', true)}</View>
          </View>
          <Text style={s.label}>Encheu o tanque?</Text>
          {opcoes(['Sim', 'Não'], a.cheio, cheio => setA({ ...a, cheio }))}
          {botao('SALVAR', salvarAbast)}
          {a.id && botao('CANCELAR', () => setA(A0()))}
        </View>)}

        {card('Gastos por mês', barras(r.meses, real))}
        {card('Consumo (km/l)', r.trechos.length ? barras(r.trechos.slice(-6).map(t => ({ nome: new Date(t.data).toLocaleDateString('pt-BR'), valor: t.kml })), dec)
          : <Text style={s.vazio}>Aparece após dois abastecimentos de tanque cheio.</Text>)}

        {card('Histórico', lista.length ? lista.map(x => (
          <View key={x.id}>
            {linha(`${new Date(x.data).toLocaleDateString('pt-BR')} • ${x.comb} • ${x.km} km`, real(x.total))}
            <Text style={s.textoCinza}>{dec(x.litros)} × {real(x.preco)} {x.posto}</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {opcoes(['Editar', 'Excluir'], '', o => o === 'Editar' ? editar(x) : excluir('Apagar este abastecimento?', () => gravar({ ...db, abastecimentos: db.abastecimentos.filter(y => y.id !== x.id) })))}
            </View>
            <View style={s.divisor} />
          </View>
        )) : <Text style={s.vazio}>Nenhum abastecimento ainda.</Text>)}
      </View>}

      {card('Gasolina ou etanol?', <View>
        {campo('Preço da gasolina', c, setC, 'g', true)}{campo('Preço do etanol', c, setC, 'e', true)}
        {campo('km/l na gasolina (opcional)', c, setC, 'kg', true)}{campo('km/l no etanol (opcional)', c, setC, 'ke', true)}
        {comparar()}
      </View>)}
    </View>
  );
}
