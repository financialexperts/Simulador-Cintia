(function (global) {
  "use strict";

  var Cintia = global.Cintia;

  // O estado do simulador: o que o aluno escolheu pra cada item e se a
  // pandemia já apareceu. Não toca no DOM e não guarda conta nenhuma (elas
  // saem das escolhas, no cintia.js). Aqui fica também o guardar no
  // navegador; o guardar no banco é o sync.js.
  //
  // data:    { "tv": "6x", "tv_mes": "3", "pandemia": "1" }. O que está no
  //          padrão (não comprar, sem pandemia) não fica guardado.
  // savedAt: quando mudou pela última vez (ISO), pra saber qual é a mais
  //          nova: a deste navegador ou a do banco (sync.js).
  var data = {};
  var savedAt = null;
  var touched = false;   // o aluno já mexeu desde que a página abriu
  var listeners = [];

  // separado por conta: "simulador-cintia:" e o id de quem entrou
  var BASE = "simulador-cintia";
  var KEY = BASE;

  /* ============ ler ============ */
  // as escolhas, do jeito que o cintia.js usa: { tv: { forma, mes } }
  function ler(src) {
    var sel = Cintia.nenhuma();
    Cintia.itens.forEach(function (it) {
      var f = Cintia.forma(src[it.id]);
      if (!f || !f.campo) return;
      var mes = parseInt(src[it.id + "_mes"], 10);
      if (!(mes >= 1 && mes <= f.inicio)) mes = 1;
      // uma escolha que não cabe no saldo (os preços mudaram depois que ela
      // foi guardada) fica de fora
      var nova = Cintia.com(sel, it.id, f.id, mes);
      if (!Cintia.falta(nova)) sel = nova;
    });
    return sel;
  }

  function sel() { return ler(data); }
  function pandemia() { return data.pandemia === "1"; }

  // o que serve de um texto guardado: só os itens, as formas e os meses que
  // existem
  function clean(src) {
    var out = {};
    if (!src || typeof src !== "object") return out;
    var s = ler(src);
    Cintia.itens.forEach(function (it) { escrever(out, it.id, s[it.id].forma, s[it.id].mes); });
    if (String(src.pandemia) === "1") out.pandemia = "1";
    return out;
  }

  function escrever(alvo, id, formaId, mes) {
    if (formaId === "nao") {
      delete alvo[id];
      delete alvo[id + "_mes"];
    } else {
      alvo[id] = formaId;
      alvo[id + "_mes"] = String(mes);
    }
  }

  /* ============ mudanças ============ */
  function changed() {
    savedAt = new Date().toISOString();
    touched = true;
    save();
    listeners.forEach(function (fn) { fn(); });
  }

  function comprar(id, formaId, mes) {
    escrever(data, id, formaId, mes);
    changed();
  }

  function setPandemia(on) {
    if (on) data.pandemia = "1";
    else delete data.pandemia;
    changed();
  }

  function reset() {
    data = {};
    changed();
  }

  // o que veio do banco, mais novo que o deste navegador (sync.js)
  function replace(src, when) {
    data = clean(src);
    savedAt = when || null;
    save();
  }

  // já escolheu alguma coisa? (pra perguntar antes de apagar)
  function started() { return Object.keys(data).length > 0; }

  /* ============ guardar no navegador ============ */
  // Pode não ter como guardar (janela anônima, navegador que bloqueia): aí o
  // simulador funciona igual, só não lembra depois de recarregar (a não ser
  // que esteja no banco).
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({ data: data, savedAt: savedAt }));
    } catch (err) {}
  }

  function load() {
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (err) { saved = null; }
    if (!saved || typeof saved !== "object") return;
    data = clean(saved.data);
    savedAt = typeof saved.savedAt === "string" && !isNaN(Date.parse(saved.savedAt)) ? saved.savedAt : null;
  }

  function open(userId) {
    KEY = BASE + ":" + userId;
    data = {};
    savedAt = null;
    touched = false;
    load();
  }

  global.Sheet = {
    open: open,
    sel: sel,
    pandemia: pandemia,
    comprar: comprar,
    setPandemia: setPandemia,
    reset: reset,
    replace: replace,
    started: started,
    onChange: function (fn) { listeners.push(fn); },
    touched: function () { return touched; },
    snapshot: function () { return { data: data, savedAt: savedAt }; }
  };
})(window);
