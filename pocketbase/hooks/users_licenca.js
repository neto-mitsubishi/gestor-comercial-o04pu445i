// pocketbase/hooks/users_licenca.js
// Cadastro de compradores do sistema:
// - normaliza CPF e celular (só números) e valida o CPF
// - deixa o e-mail visível para o administrador
// - gera o código do cliente (ex.: GC-7K3P-9XQ2), que ele envia ao administrador para ativar
// Obs.: no PocketBase cada handler roda isolado, por isso a lógica fica dentro de cada um.

onRecordCreateRequest((e) => {
  const rec = e.record
  const cpf = String(rec.getString('cpf') || '').replace(/\D/g, '')
  const tel = String(rec.getString('telefone') || '').replace(/\D/g, '')
  rec.set('cpf', cpf)
  rec.set('telefone', tel)
  if (cpf) {
    let ok = /^\d{11}$/.test(cpf) && !/^(\d)\1{10}$/.test(cpf)
    for (const len of [9, 10]) {
      if (!ok) break
      let soma = 0
      for (let i = 0; i < len; i++) soma += Number(cpf[i]) * (len + 1 - i)
      const r = (soma * 10) % 11
      ok = (r === 10 ? 0 : r) === Number(cpf[len])
    }
    if (!ok) throw new BadRequestError('CPF inválido.')
  }
  e.next()
}, 'users')

onRecordUpdateRequest((e) => {
  const rec = e.record
  const cpf = String(rec.getString('cpf') || '').replace(/\D/g, '')
  const tel = String(rec.getString('telefone') || '').replace(/\D/g, '')
  rec.set('cpf', cpf)
  rec.set('telefone', tel)
  if (cpf) {
    let ok = /^\d{11}$/.test(cpf) && !/^(\d)\1{10}$/.test(cpf)
    for (const len of [9, 10]) {
      if (!ok) break
      let soma = 0
      for (let i = 0; i < len; i++) soma += Number(cpf[i]) * (len + 1 - i)
      const r = (soma * 10) % 11
      ok = (r === 10 ? 0 : r) === Number(cpf[len])
    }
    if (!ok) throw new BadRequestError('CPF inválido.')
  }
  e.next()
}, 'users')

onRecordCreate((e) => {
  // O administrador precisa ver o e-mail no painel (a regra de leitura já limita a ele e ao dono).
  e.record.setEmailVisibility(true)
  if (!e.record.getString('codigo_cliente')) {
    const s = $security.randomStringWithAlphabet(8, 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789')
    e.record.set('codigo_cliente', 'GC-' + s.slice(0, 4) + '-' + s.slice(4))
  }
  e.next()
}, 'users')
