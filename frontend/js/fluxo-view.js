(function (global) {
  "use strict";

  var Cintia = global.Cintia;
  var Sheet = global.Sheet;
  var Format = global.Format;
  var Icons = global.Icons;
  var Chart = global.SaldoChart;
  var TelaCheia = global.TelaCheia;

  // A aba "Fluxo de caixa": o resumo das compras, o gráfico do saldo
  // acumulado e a planilha (inspirada na do Fluxo de Caixa: um gasto por
  // linha, um mês por coluna, com a primeira coluna fixa).
  //
  // Depois que a pandemia aparece, um seletor troca entre os 12 meses do
  // plano e os 26 meses com a pandemia. Com ela, vêm também o que aconteceu
  // com a Cíntia e a comparação com os 2 cenários da aula.

  var P = Cintia.pandemia;
  var root = null;
  var cenario = "plano";                      // "plano" ou "pandemia"
  var mes = { plano: 1, pandemia: P.meses[0] };   // o mês escolhido em cada um
  var meses = [];                             // o fluxo que está na tela

  var semAnimacao = global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function $(s) { return root.querySelector(s); }
  function $$(s) { return Array.prototype.slice.call(root.querySelectorAll(s)); }
  function esc(s) { return Format.esc(s); }
  function nw(s) { return '<span class="nw">' + esc(s) + "</span>"; }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function naPandemia() { return cenario === "pandemia"; }

  // troca só quando muda: sem piscar e sem o leitor de tela repetir
  function setText(node, text) { if (node && node.textContent !== text) node.textContent = text; }
  function setHTML(node, html) {
    if (!node || node.getAttribute("data-html") === html) return;
    node.setAttribute("data-html", html);
    node.innerHTML = html;
  }

  /* ============ montagem ============ */
  function segHTML(valor, nome, n) {
    return '<label class="seg__opt"><input type="radio" name="cenario" value="' + valor + '">' +
      "<span><b>" + nome + "</b>" + n + " meses</span></label>";
  }

  function html() {
    return '<div class="painel__head">' +
        '<h2 class="invcard__title">Fluxo de caixa</h2>' +
        '<p class="invcard__sub" data-sub-titulo></p>' +
      "</div>" +

      '<fieldset class="seg" data-seg hidden><legend class="sr-only">Qual fluxo de caixa mostrar?</legend>' +
        segHTML("plano", "O plano", Cintia.meses) + segHTML("pandemia", "Com a pandemia", P.total) +
      "</fieldset>" +

      '<div class="verdict" data-veredito tabindex="-1" hidden>' +
        '<p class="verdict__tag">' + Icons.svg("virus") + "Pandemia</p>" +
        '<p class="verdict__title" data-v-titulo></p>' +
        '<p class="verdict__text" data-v-texto></p>' +
      "</div>" +

      '<div class="stats" data-stats></div>' +
      '<p class="nota" data-nota hidden></p>' +

      '<div class="card grafico">' +
        '<h3 class="bloco__titulo">Saldo acumulado em cada mês</h3>' +
        '<div class="leitura">' +
          '<button class="iconbtn glass" type="button" data-passo="-1" aria-label="Mês anterior">' + Icons.svg("volta") + "</button>" +
          '<div class="leitura__txt" aria-live="polite">' +
            '<p class="leitura__mes" data-l-mes></p>' +
            '<p class="leitura__saldo" data-l-saldo></p>' +
            '<p class="leitura__sobra" data-l-sobra></p>' +
          "</div>" +
          '<button class="iconbtn glass" type="button" data-passo="1" aria-label="Próximo mês">' + Icons.svg("vai") + "</button>" +
        "</div>" +
        '<div class="grafico__area" data-grafico></div>' +
        '<ul class="legenda" data-legenda></ul>' +
      "</div>" +

      '<div class="card folha">' +
        '<div class="folha__head"><div><h3 class="bloco__titulo">Planilha mês a mês</h3><p class="folha__un">Valores em R$</p></div>' +
          '<button class="btn btn--ghost glass btn--sm tc-abrir" type="button" data-expandir aria-haspopup="dialog">' + Icons.svg("expandir") + "Expandir</button></div>" +
        '<div class="folha__scroll" data-scroll tabindex="0" role="region" aria-label="Planilha do fluxo de caixa, mês a mês">' +
          '<table class="sheet"><thead data-thead></thead><tbody data-tbody></tbody></table>' +
        "</div>" +
        '<p class="folha__dica" aria-hidden="true">Arraste para o lado ou toque em Expandir para ver todos os meses</p>' +
      "</div>" +

      '<details class="card cenarios" data-cenarios hidden>' +
        "<summary>Comparar com os 2 cenários da aula</summary>" +
        '<table class="comp"><thead><tr><th scope="col">Cenário</th><th scope="col">Meses no negativo</th>' +
          '<th scope="col">Juros pagos</th><th scope="col">Saldo no mês ' + P.total + "</th></tr></thead>" +
        "<tbody data-comp></tbody></table>" +
        '<p class="comp__nota">Em R$. Os juros pagos são os das parcelas mais os do cheque especial.</p>' +
      "</details>" +

      '<p class="takeaway" data-licao hidden>' + Icons.svg("lampada") +
        "<span>O crédito <strong>aumenta o poder de compra</strong>, mas as parcelas comprometem o saldo dos meses seguintes. " +
        "Com uma <strong>reserva</strong>, um imprevisto não vira dívida.</span></p>";
  }

  /* ============ o resumo ============ */
  function statHTML(label, valor, how, tom) {
    return '<div class="stat' + (tom ? " stat--" + tom : "") + '">' +
      '<p class="stat__label">' + label + "</p>" +
      '<p class="stat__value">' + esc(valor) + "</p>" +
      (how ? '<p class="stat__how">' + how + "</p>" : "") +
      "</div>";
  }

  function tomSaldo(v) { return Cintia.negativo(v) ? "ruim" : "bom"; }

  function statsPlano(r) {
    return statHTML("Total das compras", Format.money(r.total),
        r.comprados ? "À vista, seria " + nw(Format.money(r.avista)) : "Nenhum item escolhido") +
      statHTML("Juros das parcelas", Format.money(r.jurosCompras),
        r.jurosCompras > 0 ? "O que ela paga a mais por parcelar" : r.comprados ? "À vista, ela não paga juros" : "Nenhuma parcela",
        r.jurosCompras > 0 ? "ruim" : "") +
      statHTML("Saldo no mês " + Cintia.meses, Format.money(r.saldoFinal),
        "Menor saldo: " + nw(Format.money(r.pior.saldo)) + ", no " + nw("mês " + r.pior.m), tomSaldo(r.saldoFinal)) +
      statHTML("Salário nas parcelas", Math.round(r.comprometida * 100) + "%",
        r.maiorParcela ? nw(Format.money(r.maiorParcela)) + " no mês mais pesado" : "Nenhuma parcela");
  }

  // o menor saldo de quando a pandemia começa em diante (o do mês 1 não diz
  // nada sobre ela)
  function piorNaCrise() {
    return meses.slice(P.meses[0] - 1).reduce(function (a, b) { return b.saldo < a.saldo ? b : a; });
  }

  function statsPandemia(r) {
    var neg = r.negativos;
    var pior = piorNaCrise();
    return statHTML("Meses no negativo", String(neg.length),
        !neg.length ? "O saldo ficou positivo" : neg.length === 1 ? "No mês " + neg[0] : "Do mês " + neg[0] + " ao mês " + neg[neg.length - 1],
        neg.length ? "ruim" : "bom") +
      statHTML("Juros do cheque especial", Format.money(r.jurosCheque),
        r.jurosCompras > 0 && r.jurosCheque > 0
          ? "Com os das parcelas: " + nw(Format.money(r.jurosCompras + r.jurosCheque))
          : Format.pct(P.juros) + " ao mês, quando o saldo fica negativo",
        r.jurosCheque > 0 ? "ruim" : "bom") +
      statHTML("Menor saldo", Format.money(pior.saldo), "No mês " + pior.m, tomSaldo(pior.saldo)) +
      statHTML("Saldo no mês " + P.total, Format.money(r.saldoFinal),
        "Sem comprar nada: " + nw(Format.money(Cintia.resumo(Cintia.nenhuma(), Cintia.fluxo(Cintia.nenhuma(), true)).saldoFinal)), tomSaldo(r.saldoFinal));
  }

  // o aviso do plano: os meses que usam a reserva e os que quase não sobra
  function syncNota(r) {
    var partes = [];
    if (!naPandemia()) {
      if (r.usaReserva.length) partes.push(cap(Format.nosMeses(r.usaReserva)) + ", ela gasta mais do que ganha e usa o dinheiro guardado.");
      if (r.apertados.length) partes.push(cap(Format.nosMeses(r.apertados)) + ", sobra menos de " + Format.moneyInt(Cintia.aperto) + ".");
    }
    var box = $("[data-nota]");
    box.hidden = !partes.length;
    setHTML(box, partes.length ? Icons.svg("alerta") + "<span>" + esc(partes.join(" ")) + "</span>" : "");
  }

  function syncVeredito(r) {
    $("[data-veredito]").hidden = !naPandemia();
    $("[data-licao]").hidden = !naPandemia();
    if (!naPandemia()) return;
    var neg = r.negativos;
    var queda = "O salário caiu para " + nw(Format.money(P.salario)) + " " + Format.nosMeses(P.meses);
    if (!neg.length) {
      var pior = piorNaCrise();
      setText($("[data-v-titulo]"), "A reserva da Cíntia segurou a pandemia.");
      setHTML($("[data-v-texto]"), queda + ", e mesmo assim o saldo não ficou negativo. O menor foi de <strong>" +
        nw(Format.money(pior.saldo)) + "</strong>, no " + nw("mês " + pior.m) + ".");
      return;
    }
    var fim = neg[neg.length - 1];
    setText($("[data-v-titulo]"), "A Cíntia ficou " + Format.qtd(neg.length, "mês", "meses") + " com o saldo negativo.");
    setHTML($("[data-v-texto]"), queda + ". Para pagar as contas, ela usou o <strong>cheque especial</strong>, um empréstimo automático do banco" +
      (r.jurosCheque > 0 ? ", e pagou <strong>" + nw(Format.money(r.jurosCheque)) + "</strong> só de juros" : "") + ". " +
      (fim < P.total ? "O saldo só volta a ser positivo no " + nw("mês " + (fim + 1)) + "." : "No " + nw("mês " + fim) + ", o saldo ainda está negativo."));
  }

  /* ============ o gráfico ============ */
  // o mês escolhido, escrito em cima do gráfico
  function leitura(m) {
    var x = meses[m - 1];
    setText($("[data-l-mes]"), "Mês " + m + (x.pandemia ? " · pandemia" : ""));
    var s = $("[data-l-saldo]");
    setText(s, Format.money(x.saldo));
    s.classList.toggle("is-neg", Cintia.negativo(x.saldo));
    setText($("[data-l-sobra]"), "Sobra do mês: " + Format.money(x.sobra));
  }

  function syncGrafico() {
    var r = Cintia.resumo(Sheet.sel(), meses);
    var atual = mes[cenario];
    leitura(atual);
    $('[data-passo="-1"]').disabled = atual === 1;
    $('[data-passo="1"]').disabled = atual === meses.length;
    var base = r.comprados ? Cintia.fluxo(Cintia.nenhuma(), naPandemia()) : null;
    Chart.draw($("[data-grafico]"), {
      meses: meses, base: base, atual: atual, onPick: escolherMes, onPreview: leitura,
      label: "Saldo acumulado em " + meses.length + " meses. Menor: " + Format.money(r.pior.saldo) + ", no mês " + r.pior.m +
        ". No mês " + meses.length + ": " + Format.money(r.saldoFinal) + ". Todos os valores estão na planilha."
    });
    setHTML($("[data-legenda]"),
      '<li><span class="legenda__cor legenda__cor--pos"></span>Saldo da Cíntia</li>' +
      (r.negativos.length ? '<li><span class="legenda__cor legenda__cor--neg"></span>Saldo negativo</li>' : "") +
      (base ? '<li><span class="legenda__cor legenda__cor--base"></span>Se não comprasse nada</li>' : ""));
  }

  /* ============ a planilha ============ */
  function linha(cls, label, sub, valor) {
    return '<tr class="' + cls + '"><th scope="row" class="sheet__rowhead">' + esc(label) +
      (sub ? '<span class="sheet__sub">' + esc(sub) + "</span>" : "") + "</th>" +
      meses.map(function (x) {
        var v = valor(x);
        return '<td data-m="' + x.m + '" class="' + (x.pandemia ? "is-crise" : "") + (v !== null && Cintia.negativo(v) ? " is-neg" : "") + '">' +
          (v === null ? '<span class="sheet__nada">–</span>' : Format.plain(v)) + "</td>";
      }).join("") + "</tr>";
  }

  function syncPlanilha() {
    var sel = Sheet.sel();
    setHTML($("[data-thead]"), '<tr><th class="sheet__corner" scope="col">Itens</th>' + meses.map(function (x) {
      return '<th scope="col" data-m="' + x.m + '" class="' + (x.pandemia ? "is-crise" : "") + '">Mês ' + x.m +
        (x.pandemia ? '<span class="sheet__sub">pandemia</span>' : "") + "</th>";
    }).join("") + "</tr>");

    var rows = linha("sheet__row--receita", "Salário", "", function (x) { return x.salario; });
    Cintia.gastos.forEach(function (g) { rows += linha("", g.label, "", function () { return g.valor; }); });
    Cintia.itens.forEach(function (it) {
      var f = Cintia.forma(sel[it.id].forma);
      if (!f.campo) return;
      rows += linha("sheet__row--compra", it.nome, f.parcelas === 1 ? "à vista" : "em " + f.parcelas + " parcelas",
        function (x) { return x.compras[it.id] || null; });
    });
    if (meses.some(function (x) { return x.juros > 0; })) {
      rows += linha("sheet__row--juros", "Juros do cheque especial", "", function (x) { return x.juros || null; });
    }
    rows += linha("sheet__row--total", "Total de gastos", "", function (x) { return x.total; });
    rows += linha("sheet__row--sobra", "Sobra do mês", "", function (x) { return x.sobra; });
    rows += linha("sheet__row--saldo", "Saldo acumulado", "", function (x) { return x.saldo; });
    setHTML($("[data-tbody]"), rows);
    marcarColuna();
    TelaCheia.ajustar();
  }

  function marcarColuna() {
    var m = String(mes[cenario]);
    $$(".sheet [data-m]").forEach(function (c) { c.classList.toggle("is-sel", c.getAttribute("data-m") === m); });
  }

  // leva a planilha até a coluna do mês escolhido (só pro lado: a página não
  // sai do lugar)
  function rolarAteMes(suave) {
    var box = $("[data-scroll]");
    var col = $('[data-thead] [data-m="' + mes[cenario] + '"]');
    if (!box.clientWidth || !col) return;
    var z = TelaCheia.zoom(); // na tela cheia, a planilha pode estar maior ou menor
    var fixa = $(".sheet__corner").offsetWidth * z;
    var folga = Math.max(0, (box.clientWidth - fixa - col.offsetWidth * z) / 2);
    box.scrollTo({ left: Math.max(0, col.offsetLeft * z - fixa - folga), behavior: suave && !semAnimacao ? "smooth" : "auto" });
  }

  function escolherMes(m) {
    mes[cenario] = Math.max(1, Math.min(meses.length, m));
    syncGrafico();
    marcarColuna();
    rolarAteMes(true);
  }

  /* ============ os 2 cenários da aula ============ */
  function syncCenarios() {
    $("[data-cenarios]").hidden = !naPandemia();
    if (!naPandemia()) return;
    var linhas = [["Suas escolhas", Sheet.sel()], ["Tudo em 12x", Cintia.tudo12x()], ["Sem comprar nada", Cintia.nenhuma()]];
    setHTML($("[data-comp]"), linhas.map(function (l, i) {
      var r = Cintia.resumo(l[1], Cintia.fluxo(l[1], true));
      return "<tr" + (i ? "" : ' class="is-aluno"') + '><th scope="row">' + l[0] + "</th><td>" + r.negativos.length + "</td><td>" +
        Format.plain(r.jurosCompras + r.jurosCheque) + "</td><td>" + Format.plain(r.saldoFinal) + "</td></tr>";
    }).join(""));
  }

  /* ============ a tela acompanha o estado ============ */
  function sync() {
    if (!Sheet.pandemia()) cenario = "plano";
    meses = Cintia.fluxo(Sheet.sel(), naPandemia());
    var r = Cintia.resumo(Sheet.sel(), meses);

    $("[data-seg]").hidden = !Sheet.pandemia();
    $$('[name="cenario"]').forEach(function (i) { i.checked = i.value === cenario; });
    setText($("[data-sub-titulo]"), naPandemia()
      ? P.total + " meses, com o salário pela metade " + Format.nosMeses(P.meses) + "."
      : Cintia.meses + " meses, " + (r.comprados ? "com as compras que você escolheu." : "sem nenhuma compra ainda."));

    setHTML($("[data-stats]"), naPandemia() ? statsPandemia(r) : statsPlano(r));
    syncNota(r);
    syncVeredito(r);
    syncGrafico();
    syncPlanilha();
    syncCenarios();
  }

  // troca entre o plano e a pandemia
  function mostrar(qual) {
    cenario = qual;
    sync();
    TelaCheia.ajustar(true);
    rolarAteMes(false);
  }

  /* ============ API ============ */
  function mount(box) {
    root = box;
    if (Sheet.pandemia()) cenario = "pandemia";
    root.innerHTML = html();
    sync();

    // a planilha em tela cheia (tela-cheia.js), com o seletor de cenário junto
    $("[data-expandir]").addEventListener("click", function () {
      TelaCheia.abrir({
        titulo: "Planilha mês a mês",
        planilha: $("[data-scroll]"),
        extras: [$("[data-seg]")],
        botao: this
      });
    });

    root.addEventListener("click", function (e) {
      var b = e.target.closest("[data-passo]");
      if (b) { escolherMes(mes[cenario] + Number(b.getAttribute("data-passo"))); return; }
      // tocar numa coluna da planilha também escolhe o mês
      var c = e.target.closest(".sheet [data-m]");
      if (!c) return;
      mes[cenario] = Number(c.getAttribute("data-m"));
      syncGrafico();
      marcarColuna();
    });
    root.addEventListener("change", function (e) {
      if (e.target.name === "cenario") mostrar(e.target.value);
    });

    // redesenha o gráfico quando a largura muda (girar o celular, abrir a aba)
    var larg = 0;
    function redesenhar() {
      var w = $("[data-grafico]").clientWidth;
      if (!w || w === larg) return;
      var abriu = !larg;
      larg = w;
      syncGrafico();
      if (abriu && naPandemia()) rolarAteMes(false);
    }
    if (global.ResizeObserver) new ResizeObserver(redesenhar).observe($("[data-grafico]"));
    else global.addEventListener("resize", redesenhar);
  }

  global.FluxoView = {
    mount: mount,
    sync: sync,
    mostrar: mostrar,
    focarVeredito: function () { $("[data-veredito]").focus({ preventScroll: true }); }
  };
})(window);
