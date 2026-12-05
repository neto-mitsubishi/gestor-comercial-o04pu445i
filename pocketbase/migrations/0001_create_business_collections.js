migrate(
  (app) => {
    // 1. customers collection
    const customers = new Collection({
      name: 'customers',
      type: 'base',
      listRule: "@request.auth.id != '' && owner = @request.auth.id",
      viewRule: "@request.auth.id != '' && owner = @request.auth.id",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != '' && owner = @request.auth.id",
      deleteRule: "@request.auth.id != '' && owner = @request.auth.id",
      fields: [
        {
          name: 'owner',
          type: 'relation',
          required: true,
          collectionId: '_pb_users_auth_',
          cascadeDelete: true,
          maxSelect: 1,
        },
        {
          name: 'nome',
          type: 'text',
          required: true,
        },
        {
          name: 'contato',
          type: 'text',
        },
        {
          name: 'observacoes',
          type: 'text',
        },
        {
          name: 'created',
          type: 'autodate',
          onCreate: true,
          onUpdate: false,
        },
        {
          name: 'updated',
          type: 'autodate',
          onCreate: true,
          onUpdate: true,
        },
      ],
      indexes: [
        'CREATE INDEX idx_customers_owner ON customers (owner)',
        'CREATE INDEX idx_customers_nome ON customers (nome)',
      ],
    })
    app.save(customers)

    // 2. items collection
    const items = new Collection({
      name: 'items',
      type: 'base',
      listRule: "@request.auth.id != '' && owner = @request.auth.id",
      viewRule: "@request.auth.id != '' && owner = @request.auth.id",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != '' && owner = @request.auth.id",
      deleteRule: "@request.auth.id != '' && owner = @request.auth.id",
      fields: [
        {
          name: 'owner',
          type: 'relation',
          required: true,
          collectionId: '_pb_users_auth_',
          cascadeDelete: true,
          maxSelect: 1,
        },
        {
          name: 'nome',
          type: 'text',
          required: true,
        },
        {
          name: 'descricao',
          type: 'text',
        },
        {
          name: 'categoria',
          type: 'select',
          required: true,
          values: ['Eletrônicos', 'Eletrodomésticos', 'Peças', 'Serviços', 'Outros'],
          maxSelect: 1,
        },
        {
          name: 'quantidade',
          type: 'number',
          required: false,
        },
        {
          name: 'preco',
          type: 'number',
        },
        {
          name: 'data_compra',
          type: 'date',
          required: true,
        },
        {
          name: 'garantia_dias',
          type: 'number',
          required: true,
        },
        {
          name: 'foto',
          type: 'file',
          maxSelect: 1,
          maxSize: 2097152,
          mimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
        },
        {
          name: 'created',
          type: 'autodate',
          onCreate: true,
          onUpdate: false,
        },
        {
          name: 'updated',
          type: 'autodate',
          onCreate: true,
          onUpdate: true,
        },
      ],
      indexes: [
        'CREATE INDEX idx_items_owner ON items (owner)',
        'CREATE INDEX idx_items_categoria ON items (categoria)',
        'CREATE INDEX idx_items_quantidade ON items (quantidade)',
      ],
    })
    app.save(items)

    const itemsCollection = app.findCollectionByNameOrId('items')
    const customersCollection = app.findCollectionByNameOrId('customers')

    // 3. movements collection
    const movements = new Collection({
      name: 'movements',
      type: 'base',
      listRule: "@request.auth.id != '' && owner = @request.auth.id",
      viewRule: "@request.auth.id != '' && owner = @request.auth.id",
      createRule: "@request.auth.id != ''",
      updateRule: null, // superuser only / immutable for clients
      deleteRule: "@request.auth.id != '' && owner = @request.auth.id",
      fields: [
        {
          name: 'owner',
          type: 'relation',
          required: true,
          collectionId: '_pb_users_auth_',
          cascadeDelete: true,
          maxSelect: 1,
        },
        {
          name: 'tipo',
          type: 'select',
          required: true,
          values: ['entrada', 'saida', 'atendimento'],
          maxSelect: 1,
        },
        {
          name: 'item',
          type: 'relation',
          required: true,
          collectionId: itemsCollection.id,
          cascadeDelete: false,
          maxSelect: 1,
        },
        {
          name: 'cliente',
          type: 'relation',
          required: false,
          collectionId: customersCollection.id,
          cascadeDelete: false,
          maxSelect: 1,
        },
        {
          name: 'quantidade',
          type: 'number',
          required: true,
        },
        {
          name: 'valor',
          type: 'number',
        },
        {
          name: 'data',
          type: 'date',
          required: true,
        },
        {
          name: 'observacoes',
          type: 'text',
        },
        {
          name: 'created',
          type: 'autodate',
          onCreate: true,
          onUpdate: false,
        },
        {
          name: 'updated',
          type: 'autodate',
          onCreate: true,
          onUpdate: true,
        },
      ],
      indexes: [
        'CREATE INDEX idx_movements_owner ON movements (owner)',
        'CREATE INDEX idx_movements_tipo ON movements (tipo)',
        'CREATE INDEX idx_movements_data ON movements (data)',
        'CREATE INDEX idx_movements_item ON movements (item)',
        'CREATE INDEX idx_movements_cliente ON movements (cliente)',
      ],
    })
    app.save(movements)
  },
  (app) => {
    try {
      const movements = app.findCollectionByNameOrId('movements')
      app.delete(movements)
    } catch (_) {}

    try {
      const items = app.findCollectionByNameOrId('items')
      app.delete(items)
    } catch (_) {}

    try {
      const customers = app.findCollectionByNameOrId('customers')
      app.delete(customers)
    } catch (_) {}
  },
)
