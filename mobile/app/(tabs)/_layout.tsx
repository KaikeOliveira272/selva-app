import { Tabs } from 'expo-router';
import React from 'react';
import { HapticTab } from '@/components/haptic-tab';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
// Importação dos ícones universais
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons'; 

export default function TabLayout() {
  const colorScheme = useColorScheme();

  return (
    <Tabs
      screenOptions={{
        // Forçando o verde neon para combinar com o Selva Bar
        tabBarActiveTintColor: '#00ff00', 
        tabBarInactiveTintColor: '#888',
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarStyle: {
          backgroundColor: '#121212',
          borderTopColor: '#333',
        },
      }}>

      <Tabs.Screen
        name="index"
        options={{
          title: 'Produtos', 
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons name="tent" size={26} color={color} />
          ), 
        }}
      />

      <Tabs.Screen
        name="comandas"
        options={{
          title: 'Comandas',
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons name="clipboard-text" size={26} color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="historico"
        options={{
          title: 'Relatório',
          tabBarIcon: ({ color }) => (
            <Ionicons name="stats-chart" size={24} color={color} />
          ),
        }}
      />
      
    </Tabs>
  );
}