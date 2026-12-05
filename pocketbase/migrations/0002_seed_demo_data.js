migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('_pb_users_auth_')
    const itemsCol = app.findCollectionByNameOrId('items')
    const customersCol = app.findCollectionByNameOrId('customers')
    const movementsCol = app.findCollectionByNameOrId('movements')

    // 1. Seed or find demo user nettho007@gmail.com
    let userRecord
    try {
      userRecord = app.findAuthRecordByEmail('_pb_users_auth_', 'nettho007@gmail.com')
    } catch (_) {
      userRecord = new Record(users)
      userRecord.setEmail('nettho007@gmail.com')
      userRecord.setPassword('Skip@Pass')
      userRecord.setVerified(true)
      userRecord.set('name', 'Proprietário')
      app.save(userRecord)
    }

    const userId = userRecord.id

    // Helper for relative date YYYY-MM-DD
    const relativeDate = (daysAgo) => {
      const d = new Date()
      d.setDate(d.getDate() - daysAgo)
      return d.toISOString().split('T')[0] + ' 12:00:00.000Z'
    }

    // 2. Seed items if not already present
    const itemsToSeed = [
      {
        nome: 'Smartphone Galaxy A54 256GB',
        categoria: 'Eletrônicos',
        quantidade: 5,
        preco: 1899.0,
        daysAgo: 420,
        garantia_dias: 365,
        descricao: 'Smartphone 5G com tela AMOLED e câmera de 50MP',
      },
      {
        nome: 'Notebook Dell Inspiron 15',
        categoria: 'Eletrônicos',
        quantidade: 0,
        preco: 3499.9,
        daysAgo: 300,
        garantia_dias: 365,
        descricao: 'Notebook Intel Core i5 16GB RAM 512GB SSD',
      },
      {
        nome: 'Geladeira Brastemp 400L',
        categoria: 'Eletrodomésticos',
        quantidade: 2,
        preco: 3999.0,
        daysAgo: 500,
        garantia_dias: 730,
        descricao: 'Frost Free Duplex Evox com painel digital',
      },
      {
        nome: 'Máquina de Lavar LG 11kg',
        categoria: 'Eletrodomésticos',
        quantidade: 1,
        preco: 2499.0,
        daysAgo: 700,
        garantia_dias: 730,
        descricao: 'Lava e Seca com tecnologia AI DD e Steam',
      },
      {
        nome: "Smart TV LG 50'' 4K",
        categoria: 'Eletrônicos',
        quantidade: 2,
        preco: 2799.0,
        daysAgo: 800,
        garantia_dias: 365,
        descricao: 'Smart TV UHD 4K ThinQ AI com Bluetooth',
      },
      {
        nome: 'Fone Bluetooth JBL',
        categoria: 'Peças',
        quantidade: 12,
        preco: 299.9,
        daysAgo: 20,
        garantia_dias: 90,
        descricao: 'Fone de ouvido sem fio Pure Bass intra-auricular',
      },
      {
        nome: 'Carregador Turbo 65W',
        categoria: 'Peças',
        quantidade: 28,
        preco: 149.9,
        daysAgo: 20,
        garantia_dias: 90,
        descricao: 'Carregador rápido GaN USB-C duplo compatível multi-marca',
      },
      {
        nome: 'Aspirador de Pó WAP',
        categoria: 'Eletrodomésticos',
        quantidade: 4,
        preco: 349.9,
        daysAgo: 60,
        garantia_dias: 365,
        descricao: 'Aspirador vertical portátil e ciclônico 1200W',
      },
      {
        nome: 'Instalação de Ar-Condicionado',
        categoria: 'Serviços',
        quantidade: 0,
        preco: 450.0,
        daysAgo: 10,
        garantia_dias: 90,
        descricao: 'Serviço técnico de instalação padrão split até 12000 BTUs',
      },
    ]

    const itemRecordsMap = {}
    for (const itemData of itemsToSeed) {
      let rec
      try {
        rec = app.findFirstRecordByFilter(
          'items',
          `owner = '${userId}' && nome = '${itemData.nome}'`,
        )
      } catch (_) {
        rec = new Record(itemsCol)
        rec.set('owner', userId)
        rec.set('nome', itemData.nome)
        rec.set('categoria', itemData.categoria)
        rec.set('quantidade', itemData.quantidade)
        rec.set('preco', itemData.preco)
        rec.set('data_compra', relativeDate(itemData.daysAgo))
        rec.set('garantia_dias', itemData.garantia_dias)
        rec.set('descricao', itemData.descricao)
        app.save(rec)
      }
      itemRecordsMap[itemData.nome] = rec
    }

    // 3. Seed customers if not already present
    const customersToSeed = [
      {
        nome: 'Maria Aparecida Silva',
        contato: '(11) 98888-1234',
        observacoes: 'Prefere atendimento à tarde.',
      },
      {
        nome: 'João Pereira Lima',
        contato: '(21) 97777-4567',
        observacoes: 'Cliente desde 2023, paga à vista.',
      },
      {
        nome: 'Ana Beatriz Souza',
        contato: 'contato@techplus.com.br',
        observacoes: 'Empresa TechPlus LTDA.',
      },
      {
        nome: 'Carlos Eduardo Oliveira',
        contato: '(31) 96666-7890',
        observacoes: 'Comprou 3 itens, acompanha garantias.',
      },
    ]

    const customerRecordsMap = {}
    for (const custData of customersToSeed) {
      let rec
      try {
        rec = app.findFirstRecordByFilter(
          'customers',
          `owner = '${userId}' && nome = '${custData.nome}'`,
        )
      } catch (_) {
        rec = new Record(customersCol)
        rec.set('owner', userId)
        rec.set('nome', custData.nome)
        rec.set('contato', custData.contato)
        rec.set('observacoes', custData.observacoes)
        app.save(rec)
      }
      customerRecordsMap[custData.nome] = rec
    }

    // 4. Seed movements if none exist for owner
    const existingMovements = app.findRecordsByFilter(
      'movements',
      `owner = '${userId}'`,
      '-created',
      1,
      0,
    )
    if (existingMovements.length === 0) {
      const movementsToSeed = [
        {
          tipo: 'entrada',
          itemName: 'Fone Bluetooth JBL',
          clienteName: null,
          quantidade: 10,
          valor: 2999.0,
          daysAgo: 5,
          observacoes: 'Lote de reposição inicial',
        },
        {
          tipo: 'saida',
          itemName: 'Smartphone Galaxy A54 256GB',
          clienteName: 'Maria Aparecida Silva',
          quantidade: 1,
          valor: 1899.0,
          daysAgo: 4,
          observacoes: 'Venda com garantia estendida de loja',
        },
        {
          tipo: 'atendimento',
          itemName: 'Instalação de Ar-Condicionado',
          clienteName: 'João Pereira Lima',
          quantidade: 1,
          valor: 450.0,
          daysAgo: 3,
          observacoes: 'Visita técnica realizada com sucesso',
        },
        {
          tipo: 'saida',
          itemName: 'Carregador Turbo 65W',
          clienteName: null,
          quantidade: 2,
          valor: 299.8,
          daysAgo: 2,
          observacoes: 'Venda avulsa balcão',
        },
        {
          tipo: 'entrada',
          itemName: 'Aspirador de Pó WAP',
          clienteName: null,
          quantidade: 4,
          valor: 1399.6,
          daysAgo: 1,
          observacoes: 'Entrada de nota fiscal de reposição',
        },
      ]

      for (const mov of movementsToSeed) {
        const itemRec = itemRecordsMap[mov.itemName]
        if (!itemRec) continue
        const custRec = mov.clienteName ? customerRecordsMap[mov.clienteName] : null

        const rec = new Record(movementsCol)
        rec.set('owner', userId)
        rec.set('tipo', mov.tipo)
        rec.set('item', itemRec.id)
        if (custRec) {
          rec.set('cliente', custRec.id)
        }
        rec.set('quantidade', mov.quantidade)
        rec.set('valor', mov.valor)
        rec.set('data', relativeDate(mov.daysAgo))
        rec.set('observacoes', mov.observacoes)
        app.save(rec)
      }
    }
  },
  (app) => {
    // down migration: idempotent clean up if needed
  },
)
