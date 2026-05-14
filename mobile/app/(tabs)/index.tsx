import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, Alert, Modal } from 'react-native';
import { useFocusEffect } from 'expo-router';
import api from '../../services/api';

export default function ProdutosScreen() {
  const [produtos, setProdutos] = useState([]);
  const [busca, setBusca] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [editando, setEditando] = useState<any>(null);
  const [form, setForm] = useState({ nome: '', preco: '' });

  const carregar = useCallback(() => {
    api.get('/produtos').then(res => setProdutos(res.data));
  }, []);

  useFocusEffect(carregar);

  const salvar = async () => {
    if (!form.nome || !form.preco) return;
    if (editando) {
      await api.put(`/produtos/${editando.id}`, form);
    } else {
      await api.post('/produtos', form);
    }
    setModalVisible(false);
    setEditando(null);
    setForm({ nome: '', preco: '' });
    carregar();
  };

  const excluir = (id: number) => {
    Alert.alert("Excluir", "Deseja apagar este produto?", [
      { text: "Não" },
      { text: "Sim", onPress: async () => { await api.delete(`/produtos/${id}`); carregar(); } }
    ]);
  };

  const produtosFiltrados = produtos.filter(p => p.nome.toLowerCase().includes(busca.toLowerCase()));

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Cardápio Selva</Text>
      
      <TextInput style={styles.search} placeholder="Pesquisar produto..." placeholderTextColor="#666" value={busca} onChangeText={setBusca} />

      <TouchableOpacity style={styles.btnNovo} onPress={() => { setEditando(null); setForm({nome:'', preco:''}); setModalVisible(true); }}>
        <Text style={styles.btnNovoText}>+ Novo Produto</Text>
      </TouchableOpacity>

      <FlatList data={produtosFiltrados} renderItem={({ item }) => (
        <View style={styles.card}>
          <TouchableOpacity style={{flex:1}} onPress={() => { setEditando(item); setForm({nome: item.nome, preco: item.preco.toString()}); setModalVisible(true); }}>
            <Text style={styles.nome}>{item.nome}</Text>
            <Text style={styles.preco}>R$ {item.preco.toFixed(2)}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => excluir(item.id)}><Text style={{color:'#ff4444'}}>Excluir</Text></TouchableOpacity>
        </View>
      )} />

      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modal}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{editando ? 'Editar' : 'Novo'} Produto</Text>
            <TextInput style={styles.input} placeholder="Nome" placeholderTextColor="#888" value={form.nome} onChangeText={t => setForm({...form, nome: t})} />
            <TextInput style={styles.input} placeholder="Preço" placeholderTextColor="#888" keyboardType="numeric" value={form.preco} onChangeText={t => setForm({...form, preco: t})} />
            <View style={styles.modalBtns}>
              <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.btnCancel}><Text style={{color:'#fff'}}>Cancelar</Text></TouchableOpacity>
              <TouchableOpacity onPress={salvar} style={styles.btnSave}><Text style={{color:'#000', fontWeight:'bold'}}>Salvar</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#121212', padding: 20, paddingTop: 60 },
  title: { fontSize: 28, color: '#fff', fontWeight: 'bold', marginBottom: 20 },
  search: { backgroundColor: '#1E1E1E', color: '#fff', padding: 15, borderRadius: 10, marginBottom: 15 },
  btnNovo: { backgroundColor: '#00ff00', padding: 15, borderRadius: 10, alignItems: 'center', marginBottom: 20 },
  btnNovoText: { fontWeight: 'bold', fontSize: 16 },
  card: { backgroundColor: '#1E1E1E', padding: 20, borderRadius: 12, marginBottom: 10, flexDirection: 'row', alignItems: 'center' },
  nome: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  preco: { color: '#00ff00', fontSize: 16 },
  modal: { flex: 1, justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.8)', padding: 20 },
  modalContent: { backgroundColor: '#1E1E1E', padding: 25, borderRadius: 20 },
  modalTitle: { color: '#fff', fontSize: 20, fontWeight: 'bold', marginBottom: 20 },
  input: { backgroundColor: '#333', color: '#fff', padding: 15, borderRadius: 10, marginBottom: 10 },
  modalBtns: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 10 },
  btnCancel: { padding: 15, marginRight: 10 },
  btnSave: { backgroundColor: '#00ff00', padding: 15, borderRadius: 10 }
});