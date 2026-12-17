(function (global) {
  "use strict";

  // Formatação dos números do jeito brasileiro (a mesma do Simulador do
  // carro, com o sinal de menos na frente do "R$").

  var NBSP = "\u00a0";    // prende o "R$" ao número, pra linha não quebrar no meio
  var MENOS = "\u2212";

  var fmtCents = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  var fmtInt = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });
  var fmtPct = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });

  // negativo só quando sobra alguma coisa depois de arredondar (sem "−0,00")
  function sinal(v, casas) { return v < 0 && Math.round(-v * casas) > 0 ? MENOS : ""; }

  // o número de uma célula da planilha, sem o "R$": "1.200,00", "−48,70"
  function plain(v) { return sinal(v, 100) + fmtCents.format(Math.abs(v || 0)); }

  // um valor com o "R$": "R$ 1.200,00", "−R$ 48,70"
  function money(v) { return sinal(v, 100) + "R$" + NBSP + fmtCents.format(Math.abs(v || 0)); }

  // um valor redondo, sem os centavos: "R$ 3.000"
  function moneyInt(v) { return sinal(v, 1) + "R$" + NBSP + fmtInt.format(Math.abs(v || 0)); }

  // a escala do gráfico: "4.000", "−2.000"
  function int(v) { return sinal(v, 1) + fmtInt.format(Math.abs(v || 0)); }

  // uma porcentagem, de 0 a 1: 0.15 vira "15%"
  function pct(v) { return fmtPct.format((v || 0) * 100) + "%"; }

  // (1, "mês", "meses") vira "1 mês" e (2, ...) "2 meses"
  function qtd(v, um, varios) { return v + NBSP + (v === 1 ? um : varios); }

  // uma lista de meses, com os seguidos juntos: [1,2,3,8] vira "nos meses
  // 1 a 3 e 8", e [5], "no mês 5"
  function nosMeses(ms) {
    if (ms.length === 1) return "no mês" + NBSP + ms[0];
    var grupos = [];
    ms.forEach(function (m) {
      var g = grupos[grupos.length - 1];
      if (g && g[1] === m - 1) g[1] = m;
      else grupos.push([m, m]);
    });
    var txt = [];
    grupos.forEach(function (g) {
      if (g[1] - g[0] >= 2) txt.push(g[0] + " a " + g[1]);
      else for (var m = g[0]; m <= g[1]; m++) txt.push(String(m));
    });
    return "nos meses " + (txt.length > 1 ? txt.slice(0, -1).join(", ") + " e " + txt[txt.length - 1] : txt[0]);
  }

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  }

  global.Format = {
    plain: plain,
    money: money,
    moneyInt: moneyInt,
    int: int,
    pct: pct,
    qtd: qtd,
    nosMeses: nosMeses,
    esc: esc
  };
})(window);
