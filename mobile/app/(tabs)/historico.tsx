import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Platform } from 'react-native';
import { useFocusEffect } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import api from '../../services/api';

export default function HistoricoScreen() {
  const [historicoTotal, setHistoricoTotal] = useState([]); // Todos os dados do banco
  const [historicoFiltrado, setHistoricoFiltrado] = useState([]); // Dados exibidos na tela
  const [dataFiltro, setDataFiltro] = useState(new Date());
  const [showPicker, setShowPicker] = useState(false);

  // Carrega os dados do servidor
  const carregarHistorico = useCallback(() => {
    api.get('/comandas/fechadas')
      .then(res => {
        setHistoricoTotal(res.data);
        filtrarPorData(res.data, dataFiltro);
      })
      .catch(err => console.log("Erro:", err));
  }, [dataFiltro]);

  useFocusEffect(carregarHistorico);

  // Função que filtra a lista localmente baseada na data
  const filtrarPorData = (dados: any[], data: Date) => {
    const filtrados = dados.filter(item => {
      const dataItem = new Date(item.createdAt);
      return dataItem.toLocaleDateString() === data.toLocaleDateString();
    });
    setHistoricoFiltrado(filtrados);
  };

  // Quando o usuário muda a data no calendário
  const onChange = (event: any, selectedDate?: Date) => {
    const currentDate = selectedDate || dataFiltro;
    setShowPicker(Platform.OS === 'ios');
    setDataFiltro(currentDate);
    filtrarPorData(historicoTotal, currentDate);
  };

  const totalFaturadoNoDia = historicoFiltrado.reduce((acc, c) => acc + c.total, 0);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Relatório Diário</Text>

      {/* Seletor de Data */}
      <TouchableOpacity 
        style={styles.dateSelector} 
        onPress={() => setShowPicker(true)}
      >
        <Text style={styles.dateLabel}>Filtrando data:</Text>
        <Text style={styles.dateValue}>
          {dataFiltro.toLocaleDateString('pt-BR')} 📅
        </Text>
      </TouchableOpacity>

      {showPicker && (
        <DateTimePicker
          value={dataFiltro}
          mode="date"
          display="default"
          onChange={onChange}
        />
      )}

      {/* Card de Faturamento do Dia */}
      <View style={styles.cardFaturamento}>
        <Text style={styles.label}>Faturamento do Dia:</Text>
        <Text style={styles.valorTotal}>R$ {totalFaturadoNoDia.toFixed(2)}</Text>
        <Text style={styles.subLabel}>{historicoFiltrado.length} comandas nesta data</Text>
      </View>

      <FlatList 
        data={historicoFiltrado}
        keyExtractor={item => item.id.toString()}
        ListEmptyComponent={
          <Text style={styles.empty}>Nenhuma comanda fechada nesta data.</Text>
        }
        renderItem={({ item }) => (
          <View style={styles.cardHist}>
            <View>
              <Text style={styles.txtMesa}>{item.identificador}</Text>
              <Text style={styles.txtData}>
                {new Date(item.createdAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
              </Text>
            </View>
            <Text style={styles.txtValor}>R$ {item.total.toFixed(2)}</Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#121212', padding: 20, paddingTop: 60 },
  title: { fontSize: 26, color: '#fff', fontWeight: 'bold', marginBottom: 10 },
  
  dateSelector: {
    backgroundColor: '#1E1E1E',
    padding: 15,
    borderRadius: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#333'
  },
  dateLabel: { color: '#888', fontSize: 14 },
  dateValue: { color: '#00ff00', fontWeight: 'bold', fontSize: 16 },

  cardFaturamento: { 
    backgroundColor: '#1E1E1E', 
    padding: 20, 
    borderRadius: 12, 
    marginBottom: 20, 
    borderLeftWidth: 5, 
    borderLeftColor: '#00ff00' 
  },
  label: { color: '#888', fontSize: 14 },
  subLabel: { color: '#666', fontSize: 12, marginTop: 5 },
  valorTotal: { color: '#fff', fontSize: 32, fontWeight: 'bold' },
  
  cardHist: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center',
    padding: 15, 
    backgroundColor: '#1E1E1E', 
    borderRadius: 8, 
    marginBottom: 10 
  },
  txtMesa: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  txtData: { color: '#666', fontSize: 12 },
  txtValor: { color: '#00ff00', fontWeight: 'bold', fontSize: 16 },
  empty: { color: '#555', textAlign: 'center', marginTop: 50, fontSize: 16 }
});