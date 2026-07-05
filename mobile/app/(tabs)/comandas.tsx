import React, { useState, useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, FlatList, Alert } from 'react-native';
import { useNavigation, useFocusEffect } from 'expo-router';
import api from '../../services/api';

export default function ComandasScreen() {
  const [comandas, setComandas] = useState([]);
  const [produtos, setProdutos] = useState([]);
  const [comandaSelecionada, setComandaSelecionada] = useState<any>(null);
  const [novoId, setNovoId] = useState('');
  const [buscaProduto, setBuscaProduto] = useState('');
  
  // NOVO ESTADO: Termo para filtrar as comandas na lista inicial
  const [buscaComanda, setBuscaComanda] = useState('');
  
  const navigation = useNavigation();

  // Função para carregar lista global
  const carregarDadosIniciais = async () => {
    try {
      const [resComandas, resProdutos] = await Promise.all([
        api.get('/comandas/abertas'),
        api.get('/produtos')
      ]);
      setComandas(resComandas.data);
      setProdutos(resProdutos.data);

      // Mantém os dados internos sincronizados se a comanda estiver aberta na VIEW 2
      if (comandaSelecionada) {
        const atualizada = resComandas.data.find((c: any) => c.id === comandaSelecionada.id);
        if (atualizada) setComandaSelecionada(atualizada);
      }
    } catch (e) { 
      console.log("Erro ao carregar lista:", e);
    }
  };

  // Sincroniza a comanda aberta caso haja mudanças no banco (ex: preços alterados)
  const atualizarComandaAtiva = async (id: number) => {
    try {
      const res = await api.get('/comandas/abertas');
      const atualizada = res.data.find((c: any) => c.id === id);
      if (atualizada) {
        setComandaSelecionada(atualizada);
      }
      setComandas(res.data);
    } catch (e) {
      console.log("Erro ao sincronizar comanda:", e);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener('tabPress', (e) => {
      setComandaSelecionada(null);
      setBuscaProduto('');
      setBuscaComanda(''); // Limpa a barra de buscas ao resetar a aba
    });

    return unsubscribe;
  }, [navigation]);

  // Carrega os dados iniciais ao ganhar foco
  useFocusEffect(
    useCallback(() => {
      carregarDadosIniciais();
    }, [comandaSelecionada?.id])
  );

  const criarComanda = async () => {
    if (!novoId) return;
    try {
      await api.post('/comandas', { identificador: novoId });
      setNovoId('');
      carregarDadosIniciais();
    } catch (e) {
      Alert.alert("Erro", "Não foi possível abrir a comanda.");
    }
  };

  // NOVA FUNÇÃO: Disparada ao clicar no título interno da comanda (VIEW 2)
  const editarComanda = (item: any) => {
    Alert.prompt(
      "Editar Identificador",
      "Digite o novo nome ou número da mesa:",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Salvar",
          onPress: async (novoNome) => {
            if (!novoNome || novoNome.trim() === '') return;
            try {
              // Rota PATCH que criamos no back-end
              const res = await api.patch(`/comandas/${item.id}`, { identificador: novoNome });
              // Atualiza o estado da tela com os novos dados estruturados retornados pelo back
              setComandaSelecionada(res.data);
              carregarDadosIniciais();
            } catch (e) {
              Alert.alert("Erro", "Não foi possível editar o nome da comanda.");
            }
          }
        }
      ],
      "plain-text",
      item.identificador
    );
  };

  const alterarItem = async (produtoId: number, acao: 'adicionar' | 'remover') => {
    try {
      await api.post('/comandas/item', { 
        comandaId: comandaSelecionada.id, 
        produtoId, 
        acao 
      });
      atualizarComandaAtiva(comandaSelecionada.id);
    } catch (e) {
      console.log("Erro ao alterar item:", e);
    }
  };

  const fecharComanda = (item: any) => {
    const total = calcularTotal(item.itens);
    Alert.alert(
      "Fechar Comanda",
      `Deseja encerrar ${item.identificador}?\nTotal: R$ ${total.toFixed(2)}`,
      [
        { text: "Cancelar", style: "cancel" },
        { 
          text: "Confirmar Pagamento", 
          onPress: async () => {
            try {
              await api.patch(`/comandas/${item.id}/fechar`, { total });
              setComandaSelecionada(null); // Reset após fechar
              carregarDadosIniciais();
            } catch (e) {
              Alert.alert("Erro", "Erro ao fechar.");
            }
          } 
        }
      ]
    );
  };

  const excluirComanda = async (id: number) => {
    Alert.alert("Excluir", "Apagar comanda?", [
      { text: "Cancelar" },
      { text: "Excluir", style: "destructive", onPress: async () => {
          await api.delete(`/comandas/${id}`);
          setComandaSelecionada(null);
          carregarDadosIniciais();
      }}
    ]);
  };

  const calcularTotal = (itens: any[]) => {
    return itens ? itens.reduce((acc, item) => acc + (item.produto.preco * item.quantidade), 0) : 0;
  };

  const produtosFiltrados = produtos.filter(p => 
    p.nome.toLowerCase().includes(buscaProduto.toLowerCase())
  );

  // NOVO FILTRO: Filtra as comandas na View 1 por Identificador ou ID numérico direto
  const comandasFiltradas = comandas.filter(c =>
    c.identificador.toLowerCase().includes(buscaComanda.toLowerCase()) ||
    c.id.toString() === buscaComanda.trim()
  );

  // VIEW 1: LISTA (ESTADO DEFAULT)
  if (!comandaSelecionada) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Comandas Abertas</Text>
        <View style={styles.row}>
          <TextInput 
            style={styles.input} 
            placeholder="Nova Mesa/Nome" 
            placeholderTextColor="#888" 
            value={novoId} 
            onChangeText={setNovoId} 
          />
          <TouchableOpacity style={styles.btnAdd} onPress={criarComanda}>
            <Text style={styles.btnText}>+</Text>
          </TouchableOpacity>
        </View>

        {/* INPUT DE BUSCA DE COMANDAS */}
        <TextInput 
          style={styles.searchComanda} 
          placeholder="Buscar comanda por nome ou ID..." 
          placeholderTextColor="#666" 
          value={buscaComanda} 
          onChangeText={setBuscaComanda} 
        />

        <FlatList 
          data={comandasFiltradas} 
          keyExtractor={item => item.id.toString()} 
          renderItem={({ item }) => (
            <View style={styles.cardWrapper}>
              <TouchableOpacity style={styles.cardComanda} onPress={() => setComandaSelecionada(item)}>
                <Text style={styles.cardTitle}>{item.identificador}</Text>
                <Text style={styles.cardTotal}>R$ {calcularTotal(item.itens).toFixed(2)}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.btnCheck} onPress={() => fecharComanda(item)}>
                <Text style={styles.btnCheckText}>✓</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.btnDelete} onPress={() => excluirComanda(item.id)}>
                <Text style={styles.btnDeleteText}>X</Text>
              </TouchableOpacity>
            </View>
          )} 
        />
      </View>
    );
  }

  // VIEW 2: INTERIOR DA COMANDA
  return (
    <View style={styles.container}>
      <TouchableOpacity 
        style={styles.backContainer} 
        onPress={() => { setComandaSelecionada(null); setBuscaProduto(''); }}
      >
        <Text style={styles.back}>← Voltar para Lista</Text>
      </TouchableOpacity>
      
      {/* TÍTULO EM BOTÃO INTERATIVO PARA EDIÇÃO DE NOME */}
      <TouchableOpacity 
        style={styles.titleEditContainer} 
        onPress={() => editarComanda(comandaSelecionada)}
        activeOpacity={0.7}
      >
        <Text style={styles.titleInternal}>{comandaSelecionada.identificador}</Text>
        <Text style={styles.editIcon}> ✏️</Text>
      </TouchableOpacity>
      
      <TextInput 
        style={styles.searchProduct} 
        placeholder="Buscar produto..." 
        placeholderTextColor="#666" 
        value={buscaProduto} 
        onChangeText={setBuscaProduto} 
      />

      <View style={{ height: 60 }}>
        <FlatList 
          data={produtosFiltrados} 
          horizontal 
          keyExtractor={item => 'p-' + item.id}
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.chip} onPress={() => alterarItem(item.id, 'adicionar')}>
              <Text style={styles.chipText}>+ {item.nome}</Text>
            </TouchableOpacity>
          )} 
        />
      </View>

      <FlatList 
        data={comandaSelecionada.itens} 
        keyExtractor={item => 'i-' + item.id}
        renderItem={({ item }) => (
          <View style={styles.itemRow}>
            <Text style={styles.itemText}>{item.quantidade}x {item.produto.nome}</Text>
            <View style={styles.actions}>
              <TouchableOpacity onPress={() => alterarItem(item.produtoId, 'remover')} style={styles.btnMin}>
                <Text style={styles.btnActionText}>-</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => alterarItem(item.produtoId, 'adicionar')} style={styles.btnPlus}>
                <Text style={styles.btnActionText}>+</Text>
              </TouchableOpacity>
            </View>
          </View>
        )} 
      />

      <View style={styles.footer}>
        <Text style={styles.totalFinal}>TOTAL: R$ {calcularTotal(comandaSelecionada.itens).toFixed(2)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#121212', padding: 20, paddingTop: 60 },
  title: { fontSize: 26, color: '#fff', fontWeight: 'bold', marginBottom: 20 },
  titleInternal: { fontSize: 26, color: '#fff', fontWeight: 'bold' },
  titleEditContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 20, alignSelf: 'flex-start' },
  editIcon: { fontSize: 18, color: '#00ff00', opacity: 0.8 },
  row: { flexDirection: 'row', marginBottom: 20 },
  input: { flex: 1, backgroundColor: '#1E1E1E', color: '#fff', padding: 12, borderRadius: 8 },
  btnAdd: { backgroundColor: '#00ff00', width: 50, marginLeft: 10, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  btnText: { fontSize: 24, fontWeight: 'bold' },
  searchComanda: { backgroundColor: '#1E1E1E', color: '#fff', padding: 12, borderRadius: 8, marginBottom: 20, borderWidth: 1, borderColor: '#333' },
  cardWrapper: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  cardComanda: { flex: 1, backgroundColor: '#1E1E1E', padding: 20, borderRadius: 12, borderLeftWidth: 5, borderLeftColor: '#00ff00' },
  cardTitle: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  cardTotal: { color: '#00ff00', marginTop: 5 },
  btnCheck: { marginLeft: 10, backgroundColor: '#004400', padding: 15, borderRadius: 10 },
  btnCheckText: { color: '#00ff00', fontWeight: 'bold', fontSize: 20 },
  btnDelete: { marginLeft: 10, backgroundColor: '#331111', padding: 15, borderRadius: 10 },
  btnDeleteText: { color: '#ff4444', fontWeight: 'bold', fontSize: 18 },
  backContainer: { paddingVertical: 10 },
  back: { color: '#00ff00', fontSize: 16, fontWeight: 'bold' },
  searchProduct: { backgroundColor: '#1E1E1E', color: '#fff', padding: 10, borderRadius: 8, marginBottom: 10 },
  chip: { backgroundColor: '#1E1E1E', paddingHorizontal: 15, borderRadius: 20, marginRight: 10, borderWidth: 1, borderColor: '#333', height: 45, justifyContent: 'center' },
  chipText: { color: '#fff' },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: '#222' },
  itemText: { color: '#fff', fontSize: 16 },
  actions: { flexDirection: 'row' },
  btnMin: { backgroundColor: '#331111', width: 40, height: 40, borderRadius: 8, marginRight: 10, justifyContent: 'center', alignItems: 'center' },
  btnPlus: { backgroundColor: '#004400', width: 40, height: 40, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  btnActionText: { color: '#fff', fontSize: 20 },
  footer: { marginTop: 20, borderTopWidth: 1, borderTopColor: '#333', paddingTop: 20 },
  totalFinal: { color: '#fff', fontSize: 28, fontWeight: 'bold', textAlign: 'right' }
});
