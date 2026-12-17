(function (global) {
  "use strict";

  // O caso da Cíntia (Aula 11, Crédito): os números dela, os 4 itens da loja
  // e as contas do fluxo de caixa. A tela (compras-view.js e fluxo-view.js) e
  // o que fica guardado (sheet.js) leem daqui. Não toca no DOM.
  //
  // Em cada mês:
  //   total de gastos = gastos fixos + compras do mês + juros do cheque especial
  //   sobra do mês    = salário − total de gastos
  //   saldo acumulado = saldo do mês anterior + sobra do mês
  //
  // Os juros do cheque especial só aparecem na pandemia: quando o saldo do mês
  // anterior está negativo, a Cíntia paga 6,25% dele.
  //
  // São as contas do protótipo da aula. Comprando tudo em 12x, elas dão os
  // números do slide "Fluxo cenário 1": 17 meses com o saldo negativo,
  // R$ 365,60 de juros das compras e R$ 2.684,29 de cheque especial.

  /* ============ o dinheiro da Cíntia ============ */
  var SALARIO = 3000;
  var GASTOS = [
    { id: "aluguel", label: "Aluguel", valor: 1200 },
    { id: "condominio", label: "Condomínio", valor: 400 },
    { id: "contas", label: "Luz, água e internet", valor: 300 },
    { id: "alimentacao", label: "Alimentação, transporte e lazer", valor: 600 }
  ];
  var MESES = 12;

  /* ============ a pandemia ============ */
  var PANDEMIA = {
    meses: [9, 10, 11],   // quando o salário cai
    salario: 1500,        // a metade
    juros: 0.0625,        // o cheque especial, por mês
    total: 26             // quantos meses aparecem (até o saldo se recuperar)
  };

  /* ============ os itens ============ */
  // id: a chave no que fica guardado (não mude depois que os alunos
  // começarem). avista, p6 e p12: o preço à vista e o valor de cada parcela.
  // sem: como fica a vida dela sem o item.
  var ITENS = [
    { id: "tv", nome: "Televisão", artigo: "a televisão", icon: "tv", avista: 1119, p6: 194, p12: 100, sem: "Fica sem TV" },
    { id: "micro", nome: "Micro-ondas", artigo: "o micro-ondas", icon: "micro", avista: 499, p6: 86.51, p12: 44.59, sem: "Esquenta no fogão" },
    { id: "lavadora", nome: "Lavadora de roupas", artigo: "a lavadora de roupas", icon: "lavadora", avista: 1299, p6: 225.21, p12: 116.09, sem: "Lava roupa na mão" },
    { id: "ar", nome: "Ar-condicionado", artigo: "o ar-condicionado", icon: "ar", avista: 2133, p6: 369.80, p12: 190.62, sem: "Passa calor" }
  ];

  /* ============ as formas de pagamento ============ */
  // parcelas: em quantos meses ela paga; campo: o preço no item; inicio: até
  // que mês dá pra começar (as parcelas sempre terminam até o mês 12).
  var FORMAS = [
    { id: "nao", label: "Não comprar", parcelas: 0, campo: null, inicio: 0 },
    { id: "avista", label: "À vista", parcelas: 1, campo: "avista", inicio: 12 },
    { id: "6x", label: "6 parcelas", parcelas: 6, campo: "p6", inicio: 7 },
    { id: "12x", label: "12 parcelas", parcelas: 12, campo: "p12", inicio: 1 }
  ];

  function achar(lista, id) {
    return lista.filter(function (x) { return x.id === id; })[0] || null;
  }
  function item(id) { return achar(ITENS, id); }
  function forma(id) { return achar(FORMAS, id); }

  var FIXOS = GASTOS.reduce(function (s, g) { return s + g.valor; }, 0);

  // menos de meio centavo é arredondamento, e não saldo negativo
  function negativo(v) { return v < -0.005; }

  // quanto o item custa ao todo, na forma escolhida
  function totalItem(it, f) { return f.campo ? it[f.campo] * f.parcelas : 0; }

  /* ============ as escolhas ============ */
  // sel: { id do item: { forma, mes } }, com o mês da compra (à vista) ou da
  // 1ª parcela
  function nenhuma() {
    var sel = {};
    ITENS.forEach(function (it) { sel[it.id] = { forma: "nao", mes: 1 }; });
    return sel;
  }

  // o cenário 1 da aula: tudo em 12x
  function tudo12x() {
    var sel = {};
    ITENS.forEach(function (it) { sel[it.id] = { forma: "12x", mes: 1 }; });
    return sel;
  }

  function com(sel, id, formaId, mes) {
    var out = {};
    ITENS.forEach(function (it) { out[it.id] = sel[it.id]; });
    out[id] = { forma: formaId, mes: mes };
    return out;
  }

  /* ============ o fluxo de caixa ============ */
  // Devolve um objeto por mês. Sem a pandemia, são 12 meses; com ela, 26.
  function fluxo(sel, pandemia) {
    var n = pandemia ? PANDEMIA.total : MESES;
    var saldo = 0;
    var out = [];
    for (var m = 1; m <= n; m++) {
      var crise = !!pandemia && PANDEMIA.meses.indexOf(m) !== -1;
      var mes = {
        m: m, pandemia: crise, salario: crise ? PANDEMIA.salario : SALARIO,
        compras: {}, parcelas: 0, comprasTotal: 0, juros: 0, total: 0, sobra: 0, saldo: 0
      };
      ITENS.forEach(function (it) {
        var s = sel[it.id];
        var f = forma(s.forma);
        if (!f.campo || m < s.mes || m >= s.mes + f.parcelas) return;
        var v = it[f.campo];
        mes.compras[it.id] = v;
        mes.comprasTotal += v;
        if (f.parcelas > 1) mes.parcelas += v;
      });
      if (pandemia && negativo(saldo)) mes.juros = -saldo * PANDEMIA.juros;
      mes.total = FIXOS + mes.comprasTotal + mes.juros;
      mes.sobra = mes.salario - mes.total;
      saldo += mes.sobra;
      mes.saldo = saldo;
      out.push(mes);
    }
    return out;
  }

  // o mês com o menor saldo
  function menorSaldo(meses) {
    return meses.reduce(function (a, b) { return b.saldo < a.saldo ? b : a; });
  }

  /* ============ o que cabe no saldo ============ */
  // A regra do protótipo: antes da pandemia, o saldo acumulado nunca pode
  // ficar negativo (a Cíntia só gasta o que tem). Devolve quanto faltaria
  // (0 quando cabe).
  function falta(sel) {
    var pior = menorSaldo(fluxo(sel, false)).saldo;
    return negativo(pior) ? -pior : 0;
  }

  // Cada forma de pagar um item, com os meses em que ela cabe junto com as
  // outras escolhas: { id da forma: { meses: [{ m, falta }], primeiro, falta } }.
  // primeiro é o 1º mês em que cabe (null quando não cabe em nenhum); falta,
  // quanto faltaria no mês em que chega mais perto.
  function opcoes(sel, id) {
    var out = {};
    FORMAS.forEach(function (f) {
      if (!f.campo) { out[f.id] = { meses: [], primeiro: 1, falta: 0 }; return; }
      var meses = [];
      for (var m = 1; m <= f.inicio; m++) meses.push({ m: m, falta: falta(com(sel, id, f.id, m)) });
      var livre = meses.filter(function (x) { return !x.falta; })[0];
      out[f.id] = {
        meses: meses,
        primeiro: livre ? livre.m : null,
        falta: Math.min.apply(null, meses.map(function (x) { return x.falta; }))
      };
    });
    return out;
  }

  /* ============ o resumo ============ */
  var APERTO = 100;   // sobra menor que isso ganha um aviso

  function resumo(sel, meses) {
    var r = {
      comprados: 0, total: 0, avista: 0, jurosCompras: 0, jurosCheque: 0,
      saldoFinal: meses[meses.length - 1].saldo, pior: menorSaldo(meses),
      maiorParcela: 0, comprometida: 0, apertados: [], usaReserva: [], negativos: []
    };
    ITENS.forEach(function (it) {
      var f = forma(sel[it.id].forma);
      if (!f.campo) return;
      r.comprados++;
      r.total += totalItem(it, f);
      r.avista += it.avista;
    });
    r.jurosCompras = r.total - r.avista;
    meses.forEach(function (x) {
      r.jurosCheque += x.juros;
      r.maiorParcela = Math.max(r.maiorParcela, x.parcelas);
      if (negativo(x.saldo)) r.negativos.push(x.m);
      if (negativo(x.sobra)) r.usaReserva.push(x.m);
      else if (x.sobra < APERTO) r.apertados.push(x.m);
    });
    // a parte do salário (o normal) que vai pras parcelas, no mês mais pesado
    r.comprometida = r.maiorParcela / SALARIO;
    return r;
  }

  global.Cintia = {
    salario: SALARIO,
    gastos: GASTOS,
    fixos: FIXOS,
    sobra: SALARIO - FIXOS,
    meses: MESES,
    pandemia: PANDEMIA,
    itens: ITENS,
    formas: FORMAS,
    aperto: APERTO,
    item: item,
    forma: forma,
    totalItem: totalItem,
    negativo: negativo,
    nenhuma: nenhuma,
    tudo12x: tudo12x,
    com: com,
    fluxo: fluxo,
    falta: falta,
    opcoes: opcoes,
    resumo: resumo
  };
})(typeof window !== "undefined" ? window : globalThis);
