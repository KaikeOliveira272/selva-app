require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { PrismaClient } = require('@prisma/client');

const app = express();
const prisma = new PrismaClient();

app.use(cors());
app.use(express.json());

// --- 1. ROTA DE TESTE ---
app.get('/saude', (req, res) => {
  res.json({ mensagem: "API do Selva Bar Online!" });
});

// --- 2. PRODUTOS ---
app.get('/produtos', async (req, res) => {
  try {
    const produtos = await prisma.produto.findMany();
    res.json(produtos);
  } catch (error) {
    res.status(500).json({ erro: "Erro ao buscar produtos." });
  }
});

// Criar Produto
app.post('/produtos', async (req, res) => {
  const { nome, preco } = req.body;
  try {
    const novo = await prisma.produto.create({ data: { nome, preco: Number(preco) } });
    res.status(201).json(novo);
  } catch (e) { res.status(400).json({ erro: "Erro ao criar produto" }); }
});

// Editar Produto
app.put('/produtos/:id', async (req, res) => {
  const { id } = req.params;
  const { nome, preco } = req.body;
  try {
    const atualizado = await prisma.produto.update({
      where: { id: Number(id) },
      data: { nome, preco: Number(preco) }
    });
    res.json(atualizado);
  } catch (e) { res.status(400).json({ erro: "Erro ao editar" }); }
});

// Deletar Produto
app.delete('/produtos/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await prisma.produto.delete({ where: { id: Number(id) } });
    res.json({ mensagem: "Deletado" });
  } catch (e) { res.status(400).json({ erro: "Produto em uso em comandas não pode ser deletado" }); }
});


// --- 3. COMANDAS (GERAL) ---

// Criar nova comanda
app.post('/comandas', async (req, res) => {
  const { identificador } = req.body;
  try {
    const novaComanda = await prisma.comanda.create({
      data: { identificador, aberta: true }
    });
    res.status(201).json(novaComanda);
  } catch (error) {
    res.status(400).json({ erro: "Erro ao abrir comanda." });
  }
});

// Listar todas as comandas abertas (trazendo os itens e os dados dos produtos)
app.get('/comandas/abertas', async (req, res) => {
  try {
    const comandas = await prisma.comanda.findMany({
      where: { aberta: true },
      include: { 
        itens: { 
          include: { produto: true } 
        } 
      }
    });
    res.json(comandas);
  } catch (error) {
    res.status(500).json({ erro: "Erro ao listar comandas." });
  }
});

/* * =======================================================
 * ADICIONADO: ROTA PARA EDITAR IDENTIFICADOR DA COMANDA
 * =======================================================
 * Atualiza o nome/mesa e retorna o objeto completo com os itens
 * para que o front-end não perca a renderização da lista interna.
 */
app.patch('/comandas/:id', async (req, res) => {
  const { id } = req.params;
  const { identificador } = req.body;

  try {
    const comandaAtualizada = await prisma.comanda.update({
      where: { id: Number(id) },
      data: { identificador },
      include: { 
        itens: { 
          include: { produto: true } 
        } 
      }
    });
    res.json(comandaAtualizada);
  } catch (error) {
    res.status(400).json({ erro: "Erro ao atualizar o identificador da comanda." });
  }
});

// Rota para excluir uma comanda e seus itens
app.delete('/comandas/:id', async (req, res) => {
  const { id } = req.params;
  try {
    // 1. Deletar primeiro os itens da comanda (para não dar erro de chave estrangeira)
    await prisma.itemComanda.deleteMany({
      where: { comandaId: Number(id) }
    });
    
    // 2. Deletar a comanda
    await prisma.comanda.delete({
      where: { id: Number(id) }
    });
    
    res.json({ mensagem: "Comanda excluída com sucesso!" });
  } catch (error) {
    res.status(500).json({ erro: "Erro ao excluir comanda." });
  }
});

// Rota para FECHAR uma comanda (mudar status e salvar total final)
app.patch('/comandas/:id/fechar', async (req, res) => {
  const { id } = req.params;
  const { total } = req.body;
  try {
    const comandaFechada = await prisma.comanda.update({
      where: { id: Number(id) },
      data: { 
        aberta: false,
        total: Number(total)
      }
    });
    res.json(comandaFechada);
  } catch (error) {
    res.status(500).json({ erro: "Erro ao fechar comanda." });
  }
});

// Rota para listar comandas FECHADAS (Histórico/Relatório)
app.get('/comandas/fechadas', async (req, res) => {
  try {
    const comandas = await prisma.comanda.findMany({
      where: { aberta: false },
      include: { itens: { include: { produto: true } } },
      orderBy: { createdAt: 'desc' }
    });
    res.json(comandas);
  } catch (error) {
    res.status(500).json({ erro: "Erro ao buscar histórico." });
  }
});


// --- 4. ITENS DA COMANDA (ADIÇÃO/REMOÇÃO) ---

app.post('/comandas/item', async (req, res) => {
  const { comandaId, produtoId, acao } = req.body; // acao pode ser 'adicionar' ou 'remover'

  try {
    // 1. Verifica se o item já existe nessa comanda
    const itemExistente = await prisma.itemComanda.findFirst({
      where: { 
        comandaId: Number(comandaId), 
        produtoId: Number(produtoId) 
      }
    });

    if (itemExistente) {
      // 2. Se existe, aumenta ou diminui a quantidade
      const novaQuantidade = acao === 'adicionar' 
        ? itemExistente.quantidade + 1 
        : itemExistente.quantidade - 1;

      if (novaQuantidade <= 0) {
        // Se a quantidade chegar a zero, removemos o item da comanda
        await prisma.itemComanda.delete({
          where: { id: itemExistente.id }
        });
        return res.json({ mensagem: "Item removido da comanda." });
      } else {
        // Atualiza a quantidade no banco
        const itemAtualizado = await prisma.itemComanda.update({
          where: { id: itemExistente.id },
          data: { quantidade: novaQuantidade }
        });
        return res.json(itemAtualizado);
      }
    } else {
      // 3. Se não existe e a ação for adicionar, cria o registro
      if (acao === 'adicionar') {
        const novoItem = await prisma.itemComanda.create({
          data: {
            comandaId: Number(comandaId),
            produtoId: Number(produtoId),
            quantidade: 1
          }
        });
        return res.status(201).json(novoItem);
      }
      return res.status(400).json({ erro: "Item não encontrado para remover." });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ erro: "Erro ao processar item na comanda." });
  }
});

// --- INICIALIZAÇÃO ---
const PORT = 3000;
app.listen(PORT, () => {
  console.log(`
  🚀 SERVIDOR SELVA BAR RODANDO
  ----------------------------------------------
  🏠 Local: http://localhost:${PORT}
  🍺 Produtos: http://localhost:${PORT}/produtos
  📝 Comandas: http://localhost:${PORT}/comandas/abertas
  ----------------------------------------------
  `);
});
