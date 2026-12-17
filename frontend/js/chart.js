(function (global) {
  "use strict";

  var Format = global.Format;
  var Cintia = global.Cintia;

  // O gráfico do saldo acumulado: uma coluna por mês, pra cima da linha do
  // zero quando sobra dinheiro (verde) e pra baixo quando falta (vermelho).
  // O traço cinza é o saldo de quem não comprou nada, e a faixa, os meses da
  // pandemia. Tocar num mês escolhe ele (o detalhe aparece em cima, e a
  // planilha rola até a coluna); com o mouse, passar por cima já mostra.
  //
  // O desenho usa a largura real do lugar (não um viewBox fixo), pra o texto
  // sair sempre do mesmo tamanho, do celular ao computador.

  var H = 216;
  var PAD = { t: 22, r: 4, b: 24 };
  var PASSOS = [100, 250, 500, 1000, 2000, 2500, 5000, 10000];

  // a escala: números redondos, com no máximo 5 intervalos
  function escala(lo, hi) {
    var passo = PASSOS.filter(function (p) { return Math.ceil(hi / p) - Math.floor(lo / p) <= 5; })[0] || 20000;
    return { passo: passo, lo: Math.floor(lo / passo) * passo, hi: Math.max(passo, Math.ceil(hi / passo) * passo) };
  }

  // uma coluna: reta na linha do zero e arredondada na ponta do valor
  function coluna(x, w, y0, y1) {
    var h = Math.abs(y1 - y0);
    var r = Math.min(4, w / 2, h);
    var s = y1 < y0 ? 1 : -1;   // 1: pra cima; -1: pra baixo
    return "M" + x + " " + y0 + "V" + (y1 + s * r) +
      "Q" + x + " " + y1 + " " + (x + r) + " " + y1 +
      "H" + (x + w - r) + "Q" + (x + w) + " " + y1 + " " + (x + w) + " " + (y1 + s * r) +
      "V" + y0 + "Z";
  }

  // cfg: { meses, base (o fluxo sem nenhuma compra, ou null), atual (o mês
  //        escolhido), label, onPick, onPreview }
  function draw(host, cfg) {
    var W = Math.round(host.clientWidth);
    if (!W) return;   // a aba está fechada: o fluxo-view.js chama de novo quando abrir
    var meses = cfg.meses;
    var n = meses.length;
    var todos = meses.concat(cfg.base || []).map(function (x) { return x.saldo; }).concat([0]);
    var e = escala(Math.min.apply(null, todos), Math.max.apply(null, todos));

    var ticks = [];
    for (var v = e.lo; v <= e.hi + 0.5; v += e.passo) ticks.push(v);
    var maior = Math.max.apply(null, ticks.map(function (t) { return Format.int(t).length; }));
    var L = Math.ceil(maior * 6.7) + 8;
    var iw = W - L - PAD.r;
    var ih = H - PAD.t - PAD.b;
    var slot = iw / n;
    var larg = Math.max(3, Math.min(24, slot - Math.max(2, slot * 0.28)));
    function X(i) { return L + slot * i; }
    function Y(val) { return +(PAD.t + ih - (val - e.lo) / (e.hi - e.lo) * ih).toFixed(1); }

    var s = '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + Format.esc(cfg.label) + '">';

    // a faixa da pandemia
    var crise = meses.filter(function (x) { return x.pandemia; });
    if (crise.length) {
      var a = X(crise[0].m - 1), b = X(crise[crise.length - 1].m);
      s += '<rect class="g-crise" x="' + a.toFixed(1) + '" y="' + (PAD.t - 4) + '" width="' + (b - a).toFixed(1) + '" height="' + (ih + 4) + '"/>' +
        '<text class="g-crise-txt" x="' + ((a + b) / 2).toFixed(1) + '" y="12" text-anchor="middle">pandemia</text>';
    }

    // o mês escolhido
    s += '<rect class="g-sel" data-sel x="' + X(cfg.atual - 1).toFixed(1) + '" y="' + (PAD.t - 4) + '" width="' + slot.toFixed(1) + '" height="' + (ih + 4 + PAD.b) + '" rx="4"/>';

    ticks.forEach(function (t) {
      s += '<line class="' + (t === 0 ? "g-zero" : "g-grade") + '" x1="' + L + '" x2="' + (W - PAD.r) + '" y1="' + Y(t) + '" y2="' + Y(t) + '"/>' +
        '<text class="g-eixo" x="' + (L - 6) + '" y="' + (Y(t) + 4) + '" text-anchor="end">' + Format.int(t) + "</text>";
    });

    meses.forEach(function (x, i) {
      var cx = X(i) + (slot - larg) / 2;
      if (Math.abs(x.saldo) >= 0.005) {
        s += '<path class="' + (Cintia.negativo(x.saldo) ? "g-neg" : "g-pos") + '" d="' + coluna(+cx.toFixed(1), +larg.toFixed(1), Y(0), Y(x.saldo)) + '"/>';
      }
      if (cfg.base) {
        var yb = Y(cfg.base[i].saldo);
        s += '<line class="g-base" x1="' + (cx - 1).toFixed(1) + '" x2="' + (cx + larg + 1).toFixed(1) + '" y1="' + yb + '" y2="' + yb + '"/>';
      }
    });

    // os números dos meses: quantos couberem, sempre com o mês escolhido
    var pulo = slot >= 17 ? 1 : slot >= 11 ? 2 : 3;
    meses.forEach(function (x, i) {
      var sel = x.m === cfg.atual;
      if (!sel && (i % pulo || (pulo > 1 && Math.abs(x.m - cfg.atual) < pulo))) return;
      s += '<text class="g-mes' + (sel ? " is-sel" : "") + '" x="' + (X(i) + slot / 2).toFixed(1) + '" y="' + (H - 7) + '" text-anchor="middle">' + x.m + "</text>";
    });

    host.innerHTML = s + "</svg>";

    function mesEm(ev) {
      var i = Math.floor((ev.clientX - host.getBoundingClientRect().left - L) / slot);
      return Math.max(0, Math.min(n - 1, i)) + 1;
    }
    function marcar(m) { host.querySelector("[data-sel]").setAttribute("x", X(m - 1).toFixed(1)); }

    host.onclick = function (ev) { cfg.onPick(mesEm(ev)); };
    host.onpointermove = function (ev) {
      if (ev.pointerType !== "mouse") return;
      var m = mesEm(ev);
      marcar(m);
      cfg.onPreview(m);
    };
    host.onpointerleave = function (ev) {
      if (ev.pointerType !== "mouse") return;
      marcar(cfg.atual);
      cfg.onPreview(cfg.atual);
    };
  }

  global.SaldoChart = { draw: draw };
})(window);
