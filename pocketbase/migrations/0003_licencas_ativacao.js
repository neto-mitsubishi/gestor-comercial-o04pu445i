// Licenças: cada comprador tem sua conta, que só funciona depois de ativada pelo administrador.
// - users ganha CPF, celular (ambos servem para login), código do cliente e campos de licença
// - regras: só contas com licença válida leem/gravam dados; só o administrador mexe em licenças
// - corrige createRule das coleções para não permitir criar registros em nome de outra conta

migrate(
  (app) => {
    const LICENCA_OK =
      "@request.auth.id != '' && @request.auth.bloqueado = false && " +
      '(@request.auth.licenca_vitalicia = true || @request.auth.licenca_ate > @now)'

    const CAMPOS_PROTEGIDOS = [
      'is_admin',
      'licenca_ate',
      'licenca_vitalicia',
      'bloqueado',
      'codigo_cliente',
    ]
    const SEM_CAMPOS_PROTEGIDOS = CAMPOS_PROTEGIDOS.map(
      (f) => `@request.body.${f}:isset = false`,
    ).join(' && ')

    const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
    const novoCodigo = () => {
      const s = $security.randomStringWithAlphabet(8, ALFABETO)
      return `GC-${s.slice(0, 4)}-${s.slice(4)}`
    }

    const users = app.findCollectionByNameOrId('_pb_users_auth_')

    users.fields.add(new TextField({ name: 'cpf', pattern: '^[0-9]{11}$' }))
    users.fields.add(new TextField({ name: 'telefone', pattern: '^[0-9]{10,13}$' }))
    users.fields.add(new TextField({ name: 'codigo_cliente' }))
    users.fields.add(new BoolField({ name: 'is_admin' }))
    users.fields.add(new BoolField({ name: 'bloqueado' }))
    users.fields.add(new BoolField({ name: 'licenca_vitalicia' }))
    users.fields.add(new DateField({ name: 'licenca_ate' }))
    users.fields.add(new TextField({ name: 'licenca_obs' }))

    users.addIndex('idx_users_cpf', true, 'cpf', "cpf != ''")
    users.addIndex('idx_users_telefone', true, 'telefone', "telefone != ''")
    users.addIndex('idx_users_codigo_cliente', true, 'codigo_cliente', "codigo_cliente != ''")

    // Login com e-mail, CPF ou celular (+ senha)
    users.passwordAuth.identityFields = ['email', 'cpf', 'telefone']

    users.listRule = 'id = @request.auth.id || @request.auth.is_admin = true'
    users.viewRule = 'id = @request.auth.id || @request.auth.is_admin = true'
    users.createRule = SEM_CAMPOS_PROTEGIDOS
    users.updateRule = `@request.auth.is_admin = true || (id = @request.auth.id && ${SEM_CAMPOS_PROTEGIDOS})`
    users.deleteRule = '@request.auth.is_admin = true'
    app.save(users)

    // Contas que já existiam antes das licenças continuam funcionando (vitalícia).
    const existentes = app.findAllRecords('_pb_users_auth_')
    for (const u of existentes) {
      if (!u.getString('codigo_cliente')) u.set('codigo_cliente', novoCodigo())
      u.setEmailVisibility(true)
      u.set('licenca_vitalicia', true)
      app.save(u)
    }

    // Conta do proprietário do sistema vira administradora.
    try {
      const dono = app.findAuthRecordByEmail('_pb_users_auth_', 'nettho007@gmail.com')
      dono.set('is_admin', true)
      dono.set('licenca_vitalicia', true)
      app.save(dono)
    } catch (_) {}

    // Dados do negócio: só com licença válida, só os próprios registros.
    const DONO_OK = `${LICENCA_OK} && owner = @request.auth.id`
    for (const name of ['customers', 'items']) {
      const col = app.findCollectionByNameOrId(name)
      col.listRule = DONO_OK
      col.viewRule = DONO_OK
      col.createRule = `${LICENCA_OK} && @request.body.owner = @request.auth.id`
      col.updateRule = `${DONO_OK} && (@request.body.owner:isset = false || @request.body.owner = @request.auth.id)`
      col.deleteRule = DONO_OK
      app.save(col)
    }

    const movements = app.findCollectionByNameOrId('movements')
    movements.listRule = DONO_OK
    movements.viewRule = DONO_OK
    movements.createRule =
      `${LICENCA_OK} && @request.body.owner = @request.auth.id && ` +
      `@request.body.item.owner = @request.auth.id && ` +
      `(@request.body.cliente:isset = false || @request.body.cliente = '' || @request.body.cliente.owner = @request.auth.id)`
    movements.updateRule = null
    movements.deleteRule = DONO_OK
    app.save(movements)
  },
  (app) => {
    const antes = "@request.auth.id != '' && owner = @request.auth.id"
    for (const name of ['customers', 'items', 'movements']) {
      const col = app.findCollectionByNameOrId(name)
      col.listRule = antes
      col.viewRule = antes
      col.createRule = "@request.auth.id != ''"
      col.updateRule = name === 'movements' ? null : antes
      col.deleteRule = antes
      app.save(col)
    }

    const users = app.findCollectionByNameOrId('_pb_users_auth_')
    users.passwordAuth.identityFields = ['email']
    users.removeIndex('idx_users_cpf')
    users.removeIndex('idx_users_telefone')
    users.removeIndex('idx_users_codigo_cliente')
    for (const f of [
      'cpf',
      'telefone',
      'codigo_cliente',
      'is_admin',
      'bloqueado',
      'licenca_vitalicia',
      'licenca_ate',
      'licenca_obs',
    ]) {
      users.fields.removeByName(f)
    }
    users.listRule = 'id = @request.auth.id'
    users.viewRule = 'id = @request.auth.id'
    users.createRule = ''
    users.updateRule = 'id = @request.auth.id'
    users.deleteRule = 'id = @request.auth.id'
    app.save(users)
  },
)
