// pocketbase/hooks/apply_movement_stock_create.js
// Updates item stock when a movement is created:
// - 'entrada': increments stock
// - 'saida': decrements stock (rejects if insufficient)
// - 'atendimento': does not modify stock

onRecordCreate((e) => {
  const mov = e.record
  const tipo = mov.getString('tipo')
  if (tipo !== 'entrada' && tipo !== 'saida') {
    e.next()
    return
  }

  const itemId = mov.getString('item')
  if (!itemId) {
    e.next()
    return
  }

  const item = e.app.findRecordById('items', itemId)
  const currentStock = item.getInt('quantidade') || 0
  const movementQty = mov.getInt('quantidade') || 0

  if (tipo === 'entrada') {
    item.set('quantidade', currentStock + movementQty)
    e.app.save(item)
  } else if (tipo === 'saida') {
    if (currentStock < movementQty) {
      throw new BadRequestError(
        `Estoque insuficiente para saída. Disponível: ${currentStock}, solicitado: ${movementQty}`,
      )
    }
    item.set('quantidade', currentStock - movementQty)
    e.app.save(item)
  }

  e.next()
}, 'movements')
