(function (global) {
  "use strict";

  // A janela do sistema (a "Surpresa!" da pandemia e as confirmações), com o
  // visual da do Fluxo de Caixa. Usa o <dialog> do navegador: o foco fica
  // preso nela, o Esc fecha e o resto da página fica parado.
  var dlg = null;
  var resolver = null;

  function ensure() {
    if (dlg) return;
    dlg = document.createElement("dialog");
    dlg.className = "dialog card";
    dlg.setAttribute("aria-labelledby", "dialog-title");
    document.body.appendChild(dlg);
    dlg.addEventListener("click", function (e) {
      var b = e.target.closest("[data-dialog]");
      if (b) close(b.getAttribute("data-dialog") === "ok");
      // o clique fora do conteúdo (no fundo escuro) fecha
      else if (e.target === dlg) close(false);
    });
    dlg.addEventListener("cancel", function (e) { e.preventDefault(); close(false); });
  }

  function close(ok) {
    if (dlg.open) dlg.close();
    document.documentElement.classList.remove("com-dialog");
    var r = resolver;
    resolver = null;
    if (r) r(ok);
  }

  // opts: { title, html, ok, cancel, icon, tone, danger }. Devolve uma
  // Promise com true (o botão principal) ou false (desistiu).
  function open(opts) {
    ensure();
    dlg.className = "dialog card" + (opts.tone ? " dialog--" + opts.tone : "");
    dlg.innerHTML = '<div class="dialog__in">' +
      (opts.icon ? '<span class="dialog__icon">' + global.Icons.svg(opts.icon) + "</span>" : "") +
      '<h2 class="dialog__title" id="dialog-title">' + opts.title + "</h2>" +
      '<div class="dialog__msg">' + opts.html + "</div>" +
      '<div class="dialog__actions">' +
        '<button type="button" class="btn btn--ghost glass" data-dialog="cancel">' + (opts.cancel || "Cancelar") + "</button>" +
        '<button type="button" class="btn glass ' + (opts.danger ? "btn--danger" : "btn--primary") + '" data-dialog="ok" autofocus>' + opts.ok + "</button>" +
      "</div></div>";
    document.documentElement.classList.add("com-dialog");
    dlg.showModal();
    return new Promise(function (resolve) { resolver = resolve; });
  }

  global.Dialog = { open: open };
})(window);
