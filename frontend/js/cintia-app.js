// O simulador só abre quando alguém entra (session.js): cada conta tem as
// suas escolhas, guardadas no banco e neste navegador.
window.Session.ready(function (user) {
  "use strict";

  var Cintia = window.Cintia;
  var Sheet = window.Sheet;
  var Format = window.Format;
  var Icons = window.Icons;
  var Dialog = window.Dialog;
  var Compras = window.ComprasView;
  var Fluxo = window.FluxoView;
  var P = Cintia.pandemia;

  Sheet.open(user.id);

  function el(id) { return document.getElementById(id); }
  function $(s) { return document.querySelector(s); }
  function setText(node, text) { if (node.textContent !== text) node.textContent = text; }

  // o tema, o vidro e os ícones animados ficam no ui.js
  var semAnimacao = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ============ a abertura ============ */
  setText($('[data-conta="salario"]'), Format.moneyInt(Cintia.salario));
  setText($('[data-conta="fixos"]'), Format.moneyInt(Cintia.fixos));
  setText($('[data-conta="sobra"]'), Format.moneyInt(Cintia.sobra));

  /* ============ as abas (no celular) ============ */
  // No computador, as duas aparecem juntas e a barra some (cintia.css): o
  // .is-off só esconde a aba na tela estreita.
  var aberta = "compras";

  function abrirAba(nome) {
    aberta = nome;
    ["compras", "fluxo"].forEach(function (a) {
      var on = a === nome;
      el("aba-" + a).setAttribute("aria-selected", String(on));
      el("aba-" + a).tabIndex = on ? 0 : -1;
      el("painel-" + a).classList.toggle("is-off", !on);
    });
  }

  // o começo da aba, logo embaixo das barras que ficam grudadas no alto.
  // sempre: vai até lá; sem ele, só volta quem já tinha passado dali.
  function irProPainel(sempre, suave) {
    var y = $(".paineis").getBoundingClientRect().top - $(".topbar").offsetHeight - el("abas").offsetHeight - 14;
    if (!sempre && y >= 0) return;
    window.scrollTo({ top: window.scrollY + y, behavior: suave && !semAnimacao ? "smooth" : "auto" });
  }

  el("abas").addEventListener("click", function (e) {
    var b = e.target.closest("[data-aba]");
    if (!b || b.getAttribute("data-aba") === aberta) return;
    abrirAba(b.getAttribute("data-aba"));
    irProPainel(false);
  });
  el("abas").addEventListener("keydown", function (e) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    abrirAba(aberta === "compras" ? "fluxo" : "compras");
    el("aba-" + aberta).focus();
  });
  el("btn-ver-fluxo").addEventListener("click", function () {
    abrirAba("fluxo");
    irProPainel(true);
    el("aba-fluxo").focus({ preventScroll: true });
  });

  /* ============ o resumo nas abas ============ */
  // Embaixo do nome de cada aba: quem está escolhendo as compras vê o saldo
  // mudar sem trocar de aba. Devolve o texto do saldo.
  function syncAbas() {
    var sel = Sheet.sel();
    var pan = Sheet.pandemia();
    var r = Cintia.resumo(sel, Cintia.fluxo(sel, pan));
    var saldo = "Mês " + (pan ? P.total : Cintia.meses) + ": " + Format.money(r.saldoFinal);
    setText($('[data-sub="compras"]'), r.comprados + " de " + Cintia.itens.length + " itens");
    setText($('[data-sub="fluxo"]'), saldo);
    setText($("[data-professor-txt]"), pan ? "Tirar a pandemia" : "Professor");
    return saldo;
  }

  // a cada escolha, as duas abas se atualizam (e o leitor de tela fala o saldo)
  function sync() {
    Compras.sync();
    Fluxo.sync();
    setText(el("c-live"), "Saldo, " + syncAbas());
  }

  /* ============ onde está guardado ============ */
  // reason (só quando está só no navegador) vai no title, pra o professor
  // descobrir o motivo
  var STATUS = {
    loading: { icon: "relogio", text: "Abrindo…" },
    saving: { icon: "relogio", text: "Salvando…" },
    cloud: { icon: "conferir", text: "Salvo na sua conta" },
    local: { icon: "alerta", text: "Salvo só neste navegador" }
  };
  function setStatus(state, reason) {
    var s = STATUS[state];
    var box = el("c-save");
    if (!s) return;
    box.title = reason || "";
    if (box.getAttribute("data-state") === state) return;
    box.setAttribute("data-state", state);
    box.innerHTML = Icons.svg(s.icon) + "<span>" + s.text + "</span>";
  }

  /* ============ a pandemia ============ */
  // O "Professor" do slide "Analise seu novo fluxo de caixa": a surpresa
  // aparece, o salário cai e o fluxo passa a ter 26 meses. Depois, o mesmo
  // botão tira a pandemia (pra outra turma, ou pra testar outro plano).
  function revelar() {
    var quando = Format.nosMeses(P.meses);
    Dialog.open({
      tone: "surpresa",
      icon: "virus",
      title: "Surpresa!",
      html: "<p>Pouco tempo depois de a Cíntia fazer as compras, chegou uma pandemia.</p>" +
        '<div class="queda"><p>' + quando.charAt(0).toUpperCase() + quando.slice(1) + ", o salário caiu pela metade:</p>" +
        '<p class="queda__valor">' + Format.moneyInt(Cintia.salario) + '<span class="sr-only"> para </span><span aria-hidden="true"> → </span>' + Format.moneyInt(P.salario) + "</p></div>" +
        "<p>Quando o saldo fica negativo, ela usa o <strong>cheque especial</strong>, com juros de <strong>" + Format.pct(P.juros) + " ao mês</strong>.</p>",
      ok: "Ver o impacto no fluxo de caixa"
    }).then(function (ok) {
      if (!ok) return;
      abrirAba("fluxo");
      Sheet.setPandemia(true);
      Fluxo.mostrar("pandemia");
      irProPainel(true, true);
      Fluxo.focarVeredito();
    });
  }

  el("btn-professor").addEventListener("click", function () {
    if (Sheet.pandemia()) Sheet.setPandemia(false);
    else revelar();
  });

  /* ============ apagar ============ */
  el("btn-clear").addEventListener("click", function () {
    function apagar() {
      Sheet.reset();
      Compras.render();
      abrirAba("compras");
      window.scrollTo({ top: 0, behavior: semAnimacao ? "auto" : "smooth" });
    }
    if (!Sheet.started()) { apagar(); return; }
    Dialog.open({
      title: "Apagar e começar de novo?",
      html: "<p>As compras que você escolheu saem daqui e da sua conta.</p>",
      ok: "Apagar tudo",
      danger: true
    }).then(function (ok) { if (ok) apagar(); });
  });

  /* ============ começa ============ */
  Compras.mount(el("c-itens"));
  Fluxo.mount(el("painel-fluxo"));
  syncAbas();
  Sheet.onChange(sync);

  // o que está no banco, quando é mais novo que o deste navegador, entra no
  // lugar e a tela se redesenha
  window.Sync.start(user.id, window.Session.fullName, function () {
    Compras.render();
    Fluxo.mostrar(Sheet.pandemia() ? "pandemia" : "plano");
    syncAbas();
  }, setStatus);
});
