(function (global) {
  "use strict";

  var Cintia = global.Cintia;
  var Sheet = global.Sheet;
  var Format = global.Format;
  var Icons = global.Icons;

  // A aba "Compras": um cartão por item, com as 4 formas de pagar do
  // protótipo (não comprar, à vista, 6 e 12 parcelas) e, embaixo, o mês da
  // compra.
  //
  // A regra é a do protótipo: o saldo da Cíntia não pode ficar negativo. Em
  // vez de deixar escolher e depois bloquear, o que não cabe já aparece
  // apagado (e o toque nele diz quanto faltaria), e a forma escolhida começa
  // no primeiro mês em que ela cabe.
  //
  // Os cartões são montados uma vez; depois, só o que muda é atualizado, pra
  // não tirar o foco de quem está no teclado.

  var root = null;
  var ops = {};          // o que cabe em cada item (Cintia.opcoes)
  var avisos = {};       // o aviso de cada item, depois de um toque no que não cabe

  function esc(s) { return Format.esc(s); }
  function $(id, s) { return root.querySelector('[data-item="' + id + '"] ' + s); }

  function setText(node, text) {
    if (node && node.textContent !== text) node.textContent = text;
  }

  /* ============ montagem ============ */
  function formaHTML(it, f) {
    var id = it.id + "-" + f.id;
    var valor, sub;
    if (!f.campo) {
      valor = "";
      sub = it.sem;
    } else if (f.parcelas === 1) {
      valor = esc(Format.money(it[f.campo]));
      sub = "Pagamento único";
    } else {
      valor = esc(Format.money(it[f.campo])) + '<span class="forma__mes">/mês</span>';
      sub = "Total " + esc(Format.money(Cintia.totalItem(it, f)));
    }
    return '<label class="forma" data-forma="' + f.id + '">' +
      '<input type="radio" name="' + it.id + '" id="f-' + id + '" value="' + f.id + '">' +
      '<span class="forma__card">' +
        '<span class="forma__nome">' + f.label + "</span>" +
        (valor ? '<span class="forma__valor">' + valor + "</span>" : "") +
        '<span class="forma__sub" data-sub-forma data-normal="' + esc(sub) + '">' + esc(sub) + "</span>" +
      "</span>" +
      "</label>";
  }

  function mesesHTML(it) {
    var out = "";
    for (var m = 1; m <= Cintia.meses; m++) {
      out += '<label class="mes" data-mes="' + m + '">' +
        '<input type="radio" name="' + it.id + '-mes" value="' + m + '" aria-label="Mês ' + m + '">' +
        '<span class="mes__n">' + m + "</span>" +
        "</label>";
    }
    return out;
  }

  function itemHTML(it) {
    return '<section class="card item" data-item="' + it.id + '" aria-labelledby="item-' + it.id + '">' +
      '<div class="item__head fx">' +
        Icons.tile(it.icon, "neutral") +
        '<div><h3 class="item__nome" id="item-' + it.id + '">' + esc(it.nome) + "</h3>" +
        '<p class="item__status" data-status></p></div>' +
      "</div>" +
      '<fieldset class="formas"><legend class="sr-only">Como a Cíntia vai comprar ' + esc(it.artigo) + "?</legend>" +
        Cintia.formas.map(function (f) { return formaHTML(it, f); }).join("") +
      "</fieldset>" +
      '<p class="aviso" role="alert" data-aviso hidden></p>' +
      '<div class="quando" data-quando hidden>' +
        '<fieldset class="meses" data-meses aria-describedby="nota-' + it.id + '">' +
          '<legend class="meses__legend" data-legend></legend>' +
          '<div class="meses__grid">' + mesesHTML(it) + "</div>" +
        "</fieldset>" +
        '<p class="quando__nota" id="nota-' + it.id + '" data-nota></p>' +
      "</div>" +
      "</section>";
  }

  /* ============ a tela acompanha o estado ============ */
  function statusTxt(f, mes) {
    if (!f.campo) return "Não vai comprar";
    if (f.parcelas === 1) return "À vista, no mês " + mes;
    return "Em " + f.parcelas + " parcelas, do mês " + mes + " ao mês " + (mes + f.parcelas - 1);
  }

  function syncItem(it, sel) {
    var s = sel[it.id];
    var f = Cintia.forma(s.forma);
    var op = ops[it.id] = Cintia.opcoes(sel, it.id);
    var card = root.querySelector('[data-item="' + it.id + '"]');
    card.classList.toggle("is-on", !!f.campo);
    setText($(it.id, "[data-status]"), statusTxt(f, s.mes));

    Cintia.formas.forEach(function (x) {
      var box = $(it.id, '[data-forma="' + x.id + '"]');
      var input = box.querySelector("input");
      var fora = op[x.id].primeiro === null;
      input.checked = x.id === s.forma;
      input.disabled = fora;
      box.classList.toggle("is-fora", fora);
      var sub = box.querySelector("[data-sub-forma]");
      setText(sub, fora ? "Não cabe no saldo" : sub.getAttribute("data-normal"));
    });

    // o mês: 12 pra compra à vista, 7 pro começo das 6 parcelas (elas
    // terminam até o mês 12) e nenhum pras 12 (só cabem do mês 1 ao 12)
    $(it.id, "[data-quando]").hidden = !f.campo;
    if (f.campo) {
      var lista = op[f.id].meses;
      var temEscolha = lista.length > 1;
      var fora = 0;
      $(it.id, "[data-meses]").hidden = !temEscolha;
      $(it.id, "[data-meses]").classList.toggle("is-7", lista.length === 7);
      setText($(it.id, "[data-legend]"), f.parcelas === 1 ? "Em qual mês ela compra?" : "Em qual mês ela paga a 1ª parcela?");
      for (var m = 1; m <= Cintia.meses; m++) {
        var box = $(it.id, '[data-mes="' + m + '"]');
        var info = lista[m - 1];
        box.hidden = !info;
        if (!info) continue;
        var input = box.querySelector("input");
        input.checked = m === s.mes;
        input.disabled = !!info.falta;
        box.classList.toggle("is-fora", !!info.falta);
        if (info.falta) fora++;
      }
      setText($(it.id, "[data-nota]"), !temEscolha
        ? "As 12 parcelas vão do mês 1 ao mês 12."
        : fora ? "Nos meses riscados, o saldo dela ficaria negativo." : "Ela pode comprar em qualquer um destes meses.");
    }

    var aviso = $(it.id, "[data-aviso]");
    setText(aviso, avisos[it.id] || "");
    aviso.hidden = !avisos[it.id];
  }

  function sync() {
    var sel = Sheet.sel();
    Cintia.itens.forEach(function (it) { syncItem(it, sel); });
  }

  /* ============ eventos ============ */
  function idDe(node) { return node.closest("[data-item]").getAttribute("data-item"); }

  function handleChange(e) {
    var t = e.target;
    var id = idDe(t);
    var atual = Sheet.sel()[id];
    avisos = {};
    if (t.name === id) {
      var op = ops[id][t.value];
      if (op.primeiro === null) { sync(); return; }
      Sheet.comprar(id, t.value, op.primeiro);
    } else {
      Sheet.comprar(id, atual.forma, parseInt(t.value, 10));
    }
  }

  // o toque no que não cabe: diz por quê e quanto faltaria
  function handleClick(e) {
    var fora = e.target.closest(".is-fora");
    if (!fora) return;
    e.preventDefault();
    var id = idDe(fora);
    var sel = Sheet.sel();
    var mes = fora.getAttribute("data-mes");
    var formaId = fora.getAttribute("data-forma") || sel[id].forma;
    var op = ops[id][formaId];
    avisos = {};
    avisos[id] = mes
      ? "No mês " + mes + " não dá: o saldo dela ficaria negativo em " + Format.money(op.meses[mes - 1].falta) + "."
      : "Com as outras compras, não cabe em nenhum mês: faltariam pelo menos " + Format.money(op.falta) + ".";
    sync();
  }

  function render() {
    avisos = {};
    root.innerHTML = Cintia.itens.map(itemHTML).join("");
    sync();
  }

  function mount(box) {
    root = box;
    render();
    root.addEventListener("change", handleChange);
    root.addEventListener("click", handleClick);
  }

  global.ComprasView = { mount: mount, render: render, sync: sync };
})(window);
