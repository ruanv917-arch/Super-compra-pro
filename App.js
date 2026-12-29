import { Alert } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  ScrollView, StyleSheet, StatusBar
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Combustivel from './src/Combustivel';
import Despesas from './src/Despesas';

const CHAVE = 'superCompra';

const CESTA = ['Arroz', 'Feijão', 'Açúcar', 'Café', 'Óleo', 'Sal', 'Macarrão', 'Farinha', 'Leite', 'Pão', 'Manteiga', 'Carne', 'Frango', 'Ovos', 'Batata', 'Tomate', 'Banana'];

function Principal() {
  const [nome, setNome] = useState('');
  const [quantidade, setQuantidade] = useState('1');
  const [preco, setPreco] = useState('');
  const [orcamento, setOrcamento] = useState('');
  const [produtos, setProdutos] = useState([]);
  const [historico, setHistorico] = useState([]);
  const [telaAtiva, setTelaAtiva] = useState('Inicio');
  const [carregado, setCarregado] = useState(false);

  const [compraEditandoId, setCompraEditandoId] = useState(null);
  const [produtoEditandoId, setProdutoEditandoId] = useState(null);
  const [nomeEditado, setNomeEditado] = useState('');
  const [quantidadeEditada, setQuantidadeEditada] = useState('');
  const [precoEditado, setPrecoEditado] = useState('');

  useEffect(() => {
    async function carregarDados() {
      try {
        const dados = await AsyncStorage.getItem(CHAVE);

        if (dados) {
          const salvo = JSON.parse(dados);
          setProdutos(salvo.produtos || []);
          setOrcamento(String(salvo.orcamento ?? ''));
          setHistorico(salvo.historico || []);
          setCompraEditandoId(salvo.compraEditandoId || null);
        }
      } catch (erro) {
        console.log('Erro ao carregar:', erro);
      } finally {
        setCarregado(true);
      }
    }

    carregarDados();
  }, []);

  useEffect(() => {
    if (!carregado) return;

    AsyncStorage.setItem(CHAVE, JSON.stringify({
      produtos,
      orcamento,
      historico,
      compraEditandoId
    })).catch(erro => console.log('Erro ao salvar:', erro));
  }, [produtos, orcamento, historico, compraEditandoId, carregado]);

  const total = produtos.reduce(
    (soma, item) => soma + Number(item.subtotal || 0), 0
  );

  const limite = Number(String(orcamento).replace(',', '.')) || 0;
  const saldo = limite - total;

  const dinheiro = valor =>
    Number(valor || 0).toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    });

  function adicionarProduto() {
    const valor = Number(preco.replace(',', '.'));
    const qtd = Number(quantidade.replace(',', '.'));

    if (!nome.trim() || !preco.trim() || valor <= 0 || qtd <= 0) {
      alert('Preencha o nome, a quantidade e o preço corretamente.');
      return;
    }

    const novo = {
      id: Date.now().toString(),
      nome: nome.trim(),
      quantidade: qtd,
      preco: valor,
      subtotal: qtd * valor
    };

    setProdutos(atual => [...atual, novo]);
    setNome('');
    setQuantidade('1');
    setPreco('');
  }

  function excluirProduto(id) {
    setProdutos(atual => atual.filter(item => item.id !== id));

    if (produtoEditandoId === id) {
      cancelarEdicaoProduto();
    }
  }

  function iniciarEdicaoProduto(item) {
    setProdutoEditandoId(item.id);
    setNomeEditado(item.nome);
    setQuantidadeEditada(String(item.quantidade));
    setPrecoEditado(String(item.preco).replace('.', ','));
  }

  function cancelarEdicaoProduto() {
    setProdutoEditandoId(null);
    setNomeEditado('');
    setQuantidadeEditada('');
    setPrecoEditado('');
  }

  function salvarEdicaoProduto(id) {
    const valor = Number(precoEditado.replace(',', '.'));
    const qtd = Number(quantidadeEditada.replace(',', '.'));

    if (!nomeEditado.trim() || !precoEditado.trim() || valor <= 0 || qtd <= 0) {
      alert('Preencha os dados do produto corretamente.');
      return;
    }

    setProdutos(atual =>
      atual.map(item =>
        item.id === id
          ? {
              ...item,
              nome: nomeEditado.trim(),
              quantidade: qtd,
              preco: valor,
              subtotal: qtd * valor
            }
          : item
      )
    );

    cancelarEdicaoProduto();
  }

  function finalizarCompra() {
    if (produtos.length === 0) {
      alert('Adicione produtos antes de finalizar.');
      return;
    }

    const compraAnterior = compraEditandoId
      ? historico.find(item => item.id === compraEditandoId)
      : null;

    const compra = {
      id: compraEditandoId || Date.now().toString(),
      data: compraAnterior
        ? compraAnterior.data
        : new Date().toLocaleString('pt-BR'),
      total,
      produtos: [...produtos]
    };

    if (compraEditandoId) {
      setHistorico(atual =>
        atual.map(item =>
          item.id === compraEditandoId ? compra : item
        )
      );
    } else {
      setHistorico(atual => [compra, ...atual]);
    }

    setProdutos([]);
    setCompraEditandoId(null);
    cancelarEdicaoProduto();
    setTelaAtiva('Historico');

    alert(
      compraAnterior
        ? 'Compra atualizada com sucesso!'
        : 'Compra finalizada e salva com sucesso!'
    );
  }

  function editarCompra(compra) {
    setProdutos(compra.produtos.map(item => ({ ...item })));
    setCompraEditandoId(compra.id);
    cancelarEdicaoProduto();
    setTelaAtiva('Compras');
  }

  function cancelarEdicaoCompra() {
    setProdutos([]);
    setCompraEditandoId(null);
    cancelarEdicaoProduto();
    setTelaAtiva('Historico');
    alert('Edição cancelada. A compra original foi mantida.');
  }

  function excluirCompra(id) {
    Alert.alert('Excluir compra', 'Apagar esta compra do histórico?', [
      { text: 'Cancelar' },
      { text: 'Excluir', style: 'destructive', onPress: () => {
        setHistorico(atual => atual.filter(c => c.id !== id));
        if (compraEditandoId === id) { setCompraEditandoId(null); setProdutos([]); }
      } }
    ]);
  }

  const totalHistorico = historico.reduce(
    (soma, compra) => soma + Number(compra.total || 0), 0
  );

  const media = historico.length
    ? totalHistorico / historico.length
    : 0;

  const ultimasCompras = [...historico].slice(0, 5).reverse();

  const maiorCompra = Math.max(
    ...ultimasCompras.map(item => Number(item.total || 0)),
    1
  );

  function cabecalho(titulo, subtitulo) {
    return (
      <View style={styles.cabecalho}>
        <Text style={styles.logo}>MEUS GASTOS</Text>
        <Text style={styles.titulo}>{titulo}</Text>
        <Text style={styles.subtitulo}>{subtitulo}</Text>
      </View>
    );
  }

  function cardTotal() {
    return (
      <View style={styles.cardTotal}>
        <Text style={styles.textoClaro}>TOTAL DA COMPRA ATUAL</Text>
        <Text style={styles.valorTotal}>{dinheiro(total)}</Text>
        <Text style={styles.textoClaro}>
          {produtos.length} {produtos.length === 1 ? 'produto' : 'produtos'} na lista
        </Text>
      </View>
    );
  }

  function cardOrcamentoCompra() {
    return (
      <View style={styles.cardTotal}>
        <Text style={styles.textoClaro}>
          SEU ORÇAMENTO: {dinheiro(limite)}
        </Text>

        <View style={styles.divisorOrcamento} />

        <Text style={styles.textoClaro}>TOTAL GASTO</Text>
        <Text style={styles.valorTotal}>{dinheiro(total)}</Text>

        <View style={styles.linha}>
          <Text style={styles.textoClaro}>Saldo restante</Text>
          <Text style={[
            styles.saldoPequeno,
            { color: limite > 0 && saldo < 0 ? '#FF7777' : '#55DDA5' }
          ]}>
            {dinheiro(saldo)}
          </Text>
        </View>

        {limite > 0 && saldo < 0 && (
          <Text style={styles.alertaOrcamento}>
            ⚠️ Você ultrapassou seu orçamento!
          </Text>
        )}
      </View>
    );
  }

  function listaProdutos() {
    return (
      <View style={styles.secao}>
        <Text style={styles.secaoTitulo}>🛒 Seus produtos</Text>

        {produtos.length === 0 ? (
          <Text style={styles.vazio}>
            Nenhum produto adicionado ainda.
          </Text>
        ) : (
          produtos.map(item => (
            <View style={styles.produto} key={item.id}>
              <View style={{ flex: 1 }}>

                {produtoEditandoId === item.id ? (
                  <>
                    
                    <TextInput
                      style={styles.input}
                      value={nomeEditado}
                      onChangeText={setNomeEditado}
                    />

                    <Text style={styles.label}>Quantidade</Text>
                    <TextInput
                      style={styles.input}
                      keyboardType="decimal-pad"
                      value={quantidadeEditada}
                      onChangeText={setQuantidadeEditada}
                    />

                    <Text style={styles.label}>Preço unitário (R$)</Text>
                    <TextInput
                      style={styles.input}
                      keyboardType="decimal-pad"
                      value={precoEditado}
                      onChangeText={setPrecoEditado}
                    />

                    <Text style={styles.textoCinza}>
                      Subtotal: {dinheiro(
                        (Number(quantidadeEditada.replace(',', '.')) || 0) *
                        (Number(precoEditado.replace(',', '.')) || 0)
                      )}
                    </Text>

                    <TouchableOpacity
                      style={styles.botaoSalvarEdicao}
                      onPress={() => salvarEdicaoProduto(item.id)}
                    >
                      <Text style={styles.botaoPrincipalTexto}>
                        SALVAR PRODUTO
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.botaoCancelarEdicao}
                      onPress={cancelarEdicaoProduto}
                    >
                      <Text style={styles.botaoCancelarTexto}>
                        CANCELAR
                      </Text>
                    </TouchableOpacity>
                  </>
                ) : (
                  <>
                    <Text style={styles.produtoNome}>{item.nome}</Text>
                    <Text style={styles.produtoInfo}>
                      {item.quantidade} x {dinheiro(item.preco)}
                    </Text>
                    <Text style={styles.produtoValor}>
                      {dinheiro(item.subtotal)}
                    </Text>

                    <TouchableOpacity
                      style={styles.botaoEditarProduto}
                      onPress={() => iniciarEdicaoProduto(item)}
                    >
                      <Text style={styles.botaoEditarTexto}>
                        ✏️ EDITAR PRODUTO
                      </Text>
                    </TouchableOpacity>
                  </>
                )}

              </View>

              {produtoEditandoId !== item.id && (
                <TouchableOpacity
                  style={styles.botaoExcluir}
                  onPress={() => excluirProduto(item.id)}
                >
                  <Text style={styles.botaoExcluirTexto}>EXCLUIR</Text>
                </TouchableOpacity>
              )}
            </View>
          ))
        )}
      </View>
    );
  }

  function telaInicio() {
    return (
      <>
        {cabecalho('Bem-vindo!', 'Organize suas compras com facilidade.')}
        {cardTotal()}

        <View style={styles.card}>
          <Text style={styles.secaoTitulo}>💰 Seu orçamento</Text>

          <TextInput
            style={styles.input}
            placeholder="Digite seu orçamento"
            placeholderTextColor="#8A96A8"
            keyboardType="decimal-pad"
            value={orcamento}
            onChangeText={setOrcamento}
          />

          <View style={styles.linha}>
            <Text style={styles.textoCinza}>Total gasto</Text>
            <Text style={styles.valorNormal}>{dinheiro(total)}</Text>
          </View>

          <View style={styles.linha}>
            <Text style={styles.textoCinza}>Saldo restante</Text>
            <Text style={[
              styles.valorNormal,
              { color: limite > 0 && saldo < 0 ? '#E04444' : '#168B61' }
            ]}>
              {dinheiro(saldo)}
            </Text>
          </View>

          {limite > 0 && saldo < 0 && (
            <Text style={styles.alerta}>
              ⚠️ Você ultrapassou seu orçamento!
            </Text>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.secaoTitulo}>📊 Resumo das compras</Text>

          <View style={styles.linha}>
            <Text style={styles.textoCinza}>Compras finalizadas</Text>
            <Text style={styles.valorNormal}>{historico.length}</Text>
          </View>

          <View style={styles.linha}>
            <Text style={styles.textoCinza}>Total já comprado</Text>
            <Text style={styles.valorNormal}>{dinheiro(totalHistorico)}</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.botaoPrincipal}
          onPress={() => setTelaAtiva('Compras')}
        >
          <Text style={styles.botaoPrincipalTexto}>+ NOVA COMPRA</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.botaoPrincipal} onPress={() => setTelaAtiva('Combustivel')}>
          <Text style={styles.botaoPrincipalTexto}>⛽ COMBUSTÍVEL</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.botaoPrincipal} onPress={() => setTelaAtiva('Despesas')}>
          <Text style={styles.botaoPrincipalTexto}>💳 MINHAS DESPESAS</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.botaoPrincipal} onPress={() => setTelaAtiva('Relatorios')}>
          <Text style={styles.botaoPrincipalTexto}>📊 RELATÓRIOS</Text>
        </TouchableOpacity>
      </>
    );
  }

  function telaCompras() {
    return (
      <>
        {cabecalho(
          compraEditandoId ? 'Editando compra' : 'Minhas compras',
          compraEditandoId
            ? 'Altere os produtos e salve sua compra.'
            : 'Adicione e acompanhe seus produtos.'
        )}

        {cardOrcamentoCompra()}

        {compraEditandoId && (
          <View style={styles.avisoEdicao}>
            <Text style={styles.avisoEdicaoTexto}>
              ✏️ Você está editando uma compra do histórico.
            </Text>
          </View>
        )}

        <View style={styles.card}>
          <Text style={styles.secaoTitulo}>➕ Adicionar produto</Text>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
            {CESTA.map(item => (
              <TouchableOpacity key={item} style={[styles.botaoEditarProduto, nome === item && { backgroundColor: '#247FE0' }]} onPress={() => setNome(item)}>
                <Text style={[styles.botaoEditarTexto, nome === item && { color: '#FFF' }]}>{item}</Text>
              </TouchableOpacity>
            ))}
          </View><Text style={styles.label}>Nome do produto</Text>
          <TextInput
            style={styles.input}
            placeholder="Nome do produto"
            placeholderTextColor="#8A96A8"
            value={nome}
            onChangeText={setNome}
          />

          <Text style={styles.label}>Quantidade</Text>
          <TextInput
            style={styles.input}
            placeholder="Ex: 2"
            placeholderTextColor="#8A96A8"
            keyboardType="decimal-pad"
            value={quantidade}
            onChangeText={setQuantidade}
          />

          <Text style={styles.label}>Preço unitário (R$)</Text>
          <TextInput
            style={styles.input}
            placeholder="Ex: 25,90"
            placeholderTextColor="#8A96A8"
            keyboardType="decimal-pad"
            value={preco}
            onChangeText={setPreco}
          />

          <TouchableOpacity
            style={styles.botaoPrincipal}
            onPress={adicionarProduto}
          >
            <Text style={styles.botaoPrincipalTexto}>
              ADICIONAR PRODUTO
            </Text>
          </TouchableOpacity>
        </View>

        {listaProdutos()}

        {produtos.length > 0 && (
          <TouchableOpacity
            style={styles.botaoFinalizar}
            onPress={finalizarCompra}
          >
            <Text style={styles.botaoPrincipalTexto}>
              {compraEditandoId
                ? '✓ SALVAR ALTERAÇÕES'
                : '✓ FINALIZAR COMPRA'}
            </Text>
          </TouchableOpacity>
        )}

        {compraEditandoId && (
          <TouchableOpacity
            style={styles.botaoCancelarEdicao}
            onPress={cancelarEdicaoCompra}
          >
            <Text style={styles.botaoCancelarTexto}>
              CANCELAR EDIÇÃO
            </Text>
          </TouchableOpacity>
        )}
      </>
    );
  }

  function telaHistorico() {
    return (
      <>
        {cabecalho('Histórico', 'Veja suas compras anteriores.')}

        <View style={styles.cardTotal}>
          <Text style={styles.textoClaro}>TOTAL GASTO</Text>
          <Text style={styles.valorTotal}>
            {dinheiro(totalHistorico)}
          </Text>
          <Text style={styles.textoClaro}>
            {historico.length} compras finalizadas
          </Text>
        </View>

        {historico.length === 0 ? (
          <View style={styles.card}>
            <Text style={styles.vazio}>
              Seu histórico aparecerá aqui após finalizar uma compra.
            </Text>
          </View>
        ) : (
          historico.map(compra => (
            <View style={styles.card} key={compra.id}>
              <View style={styles.linha}>
                <Text style={styles.secaoTitulo}>🧾 Compra</Text>
                <Text style={styles.produtoValor}>
                  {dinheiro(compra.total)}
                </Text>
              </View>

              <Text style={styles.textoCinza}>{compra.data}</Text>

              <View style={styles.divisor} />

              {(compra.produtos || []).map(item => (
                <View style={styles.linha} key={item.id}>
                  <Text style={styles.textoCinza}>
                    {item.nome} ({item.quantidade}x)
                  </Text>
                  <Text style={styles.textoCinza}>
                    {dinheiro(item.subtotal)}
                  </Text>
                </View>
              ))}

              <TouchableOpacity
                style={styles.botaoPrincipal}
                onPress={() => editarCompra(compra)}
              >
                <Text style={styles.botaoPrincipalTexto}>
                  ✏️ REABRIR PARA EDITAR
                </Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.botaoCancelarEdicao} onPress={() => excluirCompra(compra.id)}>
                <Text style={styles.botaoExcluirTexto}>🗑️ EXCLUIR COMPRA</Text>
              </TouchableOpacity>
            </View>
          ))
        )}
      </>
    );
  }

  function telaRelatorios() {
    return (
      <>
        {cabecalho('Relatórios', 'Acompanhe seus gastos.')}

        <View style={styles.card}>
          <Text style={styles.secaoTitulo}>📈 Resumo geral</Text>

          <View style={styles.linha}>
            <Text style={styles.textoCinza}>Compras realizadas</Text>
            <Text style={styles.valorNormal}>{historico.length}</Text>
          </View>

          <View style={styles.linha}>
            <Text style={styles.textoCinza}>Total gasto</Text>
            <Text style={styles.valorNormal}>
              {dinheiro(totalHistorico)}
            </Text>
          </View>

          <View style={styles.linha}>
            <Text style={styles.textoCinza}>Média por compra</Text>
            <Text style={styles.valorNormal}>{dinheiro(media)}</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.secaoTitulo}>📊 Últimas 5 compras</Text>

          {ultimasCompras.length === 0 ? (
            <Text style={styles.vazio}>
              Finalize uma compra para gerar seu gráfico.
            </Text>
          ) : (
            ultimasCompras.map((compra, index) => (
              <View style={styles.graficoItem} key={compra.id}>
                <View style={styles.linha}>
                  <Text style={styles.textoCinza}>
                    Compra {index + 1}
                  </Text>
                  <Text style={styles.valorNormal}>
                    {dinheiro(compra.total)}
                  </Text>
                </View>

                <View style={styles.barraFundo}>
                  <View style={[
                    styles.barra,
                    {
                      width: `${Math.max(
                        3,
                        (Number(compra.total) / maiorCompra) * 100
                      )}%`
                    }
                  ]} />
                </View>
              </View>
            ))
          )}
        </View>
      </>
    );
  }

  if (!carregado) {
    return (
      <View style={styles.carregando}>
        <Text style={styles.logo}>MEUS GASTOS</Text>
        <Text style={styles.textoCinza}>
          Carregando seus dados...
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar
        backgroundColor="#102544"
        barStyle="light-content"
      />

      <ScrollView
        style={styles.conteudo}
        contentContainerStyle={{ paddingBottom: 25 }}
        keyboardShouldPersistTaps="handled"
      >
        {telaAtiva === 'Inicio' && telaInicio()}
        {telaAtiva === 'Compras' && telaCompras()}
        {telaAtiva === 'Historico' && telaHistorico()}
        {telaAtiva === 'Relatorios' && telaRelatorios()}
        {telaAtiva === 'Combustivel' && <Combustivel s={styles} />}
        {telaAtiva === 'Despesas' && <Despesas s={styles} />}
        {telaAtiva === 'Relatorios' && <Despesas s={styles} relatorio />}
      </ScrollView>

      <View style={styles.menu}>
        {[
          { id: 'Inicio', icone: '⌂', nome: 'Início' },
          { id: 'Despesas', icone: '💳', nome: 'Despesas' },
          { id: 'Compras', icone: '🛒', nome: 'Mercado' },
          { id: 'Combustivel', icone: '⛽', nome: 'Combustível' },
          { id: 'Historico', icone: '📋', nome: 'Histórico' },
          { id: 'Relatorios', icone: '📊', nome: 'Relatórios' }
        ].map(item => (
          <TouchableOpacity
            key={item.id}
            style={styles.menuItem}
            onPress={() => setTelaAtiva(item.id)}
          >
            <Text style={[
              styles.menuIcone,
              telaAtiva === item.id && styles.menuAtivo
            ]}>
              {item.icone}
            </Text>

            <Text style={[
              styles.menuTexto,
              telaAtiva === item.id && styles.menuAtivo
            ]}>
              {item.nome}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: '#121418' }}>
        <Principal />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121418'
  },
  conteudo: {
    flex: 1,
    paddingHorizontal: 18
  },
  carregando: {
    flex: 1,
    backgroundColor: '#121418',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12
  },
  cabecalho: {
    paddingTop: 25,
    paddingBottom: 20
  },
  logo: {
    color: '#F1F4F9',
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: 1
  },
  titulo: {
    color: '#F1F4F9',
    fontSize: 27,
    fontWeight: '800',
    marginTop: 17
  },
  subtitulo: {
    color: '#78869A',
    fontSize: 14,
    marginTop: 5
  },
  cardTotal: {
    backgroundColor: '#172E4F',
    borderRadius: 20,
    padding: 23,
    marginBottom: 17
  },
  textoClaro: {
    color: '#D5E5F8',
    fontSize: 13
  },
  valorTotal: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '900',
    marginVertical: 9
  },
  saldoPequeno: {
    fontSize: 13,
    fontWeight: '800'
  },
  divisorOrcamento: {
    height: 1,
    backgroundColor: '#55708F',
    marginVertical: 12
  },
  alertaOrcamento: {
    color: '#FF7777',
    fontSize: 12,
    fontWeight: '800',
    marginTop: 8
  },
  card: {
    backgroundColor: '#1C2027',
    borderRadius: 18,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#2E3440'
  },
  secao: {
    marginBottom: 16
  },
  secaoTitulo: {
    color: '#E8ECF3',
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 13
  },
  label: {
    color: '#B4BECD',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 7,
    marginTop: 8
  },
  input: {
    backgroundColor: '#262B34',
    borderWidth: 1,
    borderColor: '#2E3440',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
    color: '#E8ECF3',
    marginBottom: 10
  },
  botaoPrincipal: {
    backgroundColor: '#247FE0',
    borderRadius: 13,
    padding: 16,
    alignItems: 'center',
    marginTop: 8
  },
  botaoPrincipalTexto: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0.5
  },
  botaoFinalizar: {
    backgroundColor: '#168B61',
    borderRadius: 13,
    padding: 17,
    alignItems: 'center',
    marginBottom: 20
  },
  botaoSalvarEdicao: {
    backgroundColor: '#168B61',
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
    marginTop: 8
  },
  botaoCancelarEdicao: {
    backgroundColor: '#2E3440',
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 12
  },
  botaoCancelarTexto: {
    color: '#B4BECD',
    fontSize: 13,
    fontWeight: '900'
  },
  botaoEditarProduto: {
    backgroundColor: '#1E3350',
    padding: 9,
    borderRadius: 9,
    alignSelf: 'flex-start',
    marginTop: 10
  },
  botaoEditarTexto: {
    color: '#247FE0',
    fontSize: 11,
    fontWeight: '900'
  },
  avisoEdicao: {
    backgroundColor: '#1E3350',
    padding: 13,
    borderRadius: 12,
    marginBottom: 15
  },
  avisoEdicaoTexto: {
    color: '#247FE0',
    fontSize: 13,
    fontWeight: '700'
  },
  linha: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 7
  },
  textoCinza: {
    color: '#718096',
    fontSize: 13
  },
  valorNormal: {
    color: '#E8ECF3',
    fontSize: 15,
    fontWeight: '800'
  },
  alerta: {
    color: '#D13E3E',
    fontWeight: '700',
    marginTop: 10
  },
  produto: {
    backgroundColor: '#262B34',
    borderRadius: 13,
    padding: 14,
    marginBottom: 9,
    flexDirection: 'row',
    alignItems: 'center'
  },
  produtoNome: {
    color: '#E8ECF3',
    fontSize: 15,
    fontWeight: '800'
  },
  produtoInfo: {
    color: '#718096',
    fontSize: 12,
    marginTop: 4
  },
  produtoValor: {
    color: '#168B61',
    fontSize: 15,
    fontWeight: '900'
  },
  botaoExcluir: {
    backgroundColor: '#3D2226',
    padding: 10,
    borderRadius: 9,
    marginLeft: 8
  },
  botaoExcluirTexto: {
    color: '#D04444',
    fontSize: 11,
    fontWeight: '900'
  },
  vazio: {
    color: '#8793A5',
    textAlign: 'center',
    paddingVertical: 20,
    fontSize: 13
  },
  divisor: {
    height: 1,
    backgroundColor: '#2E3440',
    marginVertical: 12
  },
  graficoItem: {
    marginBottom: 17
  },
  barraFundo: {
    height: 12,
    backgroundColor: '#2E3440',
    borderRadius: 10,
    overflow: 'hidden',
    marginTop: 7
  },
  barra: {
    height: 12,
    backgroundColor: '#2785E8',
    borderRadius: 10
  },
  menu: {
    flexDirection: 'row',
    backgroundColor: '#1C2027',
    borderTopWidth: 1,
    borderTopColor: '#2E3440',
    paddingTop: 10,
    paddingBottom: 9,
    justifyContent: 'space-around'
  },
  menuItem: {
    alignItems: 'center',
    flex: 1
  },
  menuIcone: {
    fontSize: 20,
    color: '#8492A6'
  },
  menuTexto: {
    fontSize: 10,
    color: '#8492A6',
    marginTop: 4,
    fontWeight: '700'
  },
  menuAtivo: {
    color: '#247FE0',
    fontWeight: '900'
  }
});
