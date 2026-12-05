// pocketbase/hooks/apply_movement_stock_delete.js
// Reverses stock effect when a movement is deleted:
// - 'entrada': decrements stock (since original added)
// - 'saida': increments stock back (since original subtracted)
// - 'atendimento': no effect

onRecordDelete((e) => {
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

  try {
    const item = e.app.findRecordById('items', itemId)
    const currentStock = item.getInt('quantidade') || 0
    const movementQty = mov.getInt('quantidade') || 0

    if (tipo === 'entrada') {
      const nextStock = Math.max(0, currentStock - movementQty)
      item.set('quantidade', nextStock)
      e.app.save(item)
    } else if (tipo === 'saida') {
      item.set('quantidade', currentStock + movementQty)
      e.app.save(item)
    }
  } catch (_) {
    // If item was already deleted, ignore
  }

  e.next()
}, 'movements')
