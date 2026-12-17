(function (global) {
  "use strict";

  // A planilha em tela cheia: o botão "Expandir" abre só o fluxo de caixa, na
  // tela inteira, com o tamanho ajustável e o botão de virar a tela. É a mesma
  // cópia no Fluxo de Caixa e no Simulador da Cíntia (com o tela-cheia.css).
  //
  // A planilha não é copiada: ela sai do cartão, entra na janela e volta pro
  // lugar ao fechar. Assim, tudo o que já funciona nela (editar, escolher o
  // mês, salvar) funciona igual aqui.
  //
  // Virar a tela: no Android, o navegador entra em tela cheia e trava deitado.
  // O iPhone não deixa a página fazer isso, então é a janela que gira, e o
  // aluno vira o celular (funciona mesmo com a rotação da tela bloqueada).

  var MIN = 0.4, MAX = 2.4;      // os limites do tamanho da planilha
  var PASSO = 1.15;              // quanto cada toque no − e no + muda
  var LARGA = 860;               // em pé, a partir daqui os botões cabem no alto
  var BAIXA = 480;               // celular deitado: barras mais finas

  var doc = global.document;
  var st = null;                 // o que está aberto (null = nada)

  var ICONES = {
    expandir: '<path d="M14.5 4H20v5.5M9.5 20H4v-5.5M20 4l-6.5 6.5M4 20l6.5-6.5"/>',
    fechar: '<path d="M6 6l12 12M18 6L6 18"/>',
    menos: '<path d="M6 12h12"/>',
    mais: '<path d="M6 12h12M12 6v12"/>',
    tudo: '<path d="M3 5v14M21 5v14M6.5 12h11M9.5 9l-3 3 3 3M14.5 9l3 3-3 3"/>',
    virar: '<rect x="3.5" y="10" width="17" height="10" rx="2"/><path d="M7.5 6.4A6 6 0 0 1 16.8 6M17.2 2.8V6.3h-3.5"/>'
  };
  function icone(nome) {
    return '<svg class="tc-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + ICONES[nome] + "</svg>";
  }

  function toque() { return !!global.matchMedia && global.matchMedia("(pointer:coarse)").matches; }
  function iphone() {
    return /iP(hone|ad|od)/.test(global.navigator.userAgent) ||
      (global.navigator.platform === "MacIntel" && global.navigator.maxTouchPoints > 1);
  }
  // o aparelho está em pé? (não dá pra olhar só o tamanho da janela: o teclado
  // aberto deixa ela mais larga que alta)
  function emPe() {
    var o = global.screen && global.screen.orientation;
    if (o && o.type) return o.type.indexOf("portrait") === 0;
    if (typeof global.orientation === "number") return global.orientation % 180 === 0;
    return global.innerHeight > global.innerWidth;
  }
  function limite(z) { return Math.max(MIN, Math.min(MAX, z)); }
  function campo(el) { return !!(el && el.matches && el.matches("input") && st && st.planilha.contains(el)); }

  /* ============ o tamanho da planilha ============ */
  // a largura da coluna fixa e a altura do cabeçalho: um campo que recebe o
  // foco nunca para embaixo delas
  function margens(box, z) {
    var canto = box.querySelector("thead th");
    if (!canto) return;
    var linhas = box.querySelectorAll("tbody tr");
    var ultima = linhas.length ? linhas[linhas.length - 1].offsetHeight : 0;
    box.style.scrollPadding = Math.ceil(canto.offsetHeight * z) + "px 6px " +
      (st && st.planilha === box ? Math.ceil(ultima * z) + 4 : 0) + "px " + Math.ceil(canto.offsetWidth * z) + "px";
  }

  function aplicar(z) {
    st.z = limite(z);
    st.tabela.style.zoom = Math.abs(st.z - 1) < 0.005 ? "" : String(Math.round(st.z * 1000) / 1000);
  }

  // o tamanho em que todos os meses cabem na largura, sem arrastar
  function quantoCabe() {
    st.tabela.style.zoom = "";
    var livre = st.corpo.clientWidth - 2;
    var z = livre / Math.max(1, st.tabela.offsetWidth);
    // confere na tela: uma barra de rolagem ou um arredondamento tiram uns pixels
    for (var i = 0; i < 8 && z > MIN; i++) {
      st.tabela.style.zoom = String(limite(z));
      if (st.planilha.scrollWidth <= st.planilha.clientWidth) break;
      z *= 0.985;
    }
    return z;
  }

  // Ao abrir (e ao virar): tudo na tela, se der pra ler. Senão, um tamanho
  // confortável, e o aluno arrasta ou toca em "Ver tudo".
  function escolher() {
    var cabe = st.cabe = quantoCabe();
    if (st.modo === "livre") return aplicar(st.z);
    if (st.modo === "tudo") return aplicar(cabe);
    var deitado = st.toque && st.lw > st.lh;
    if (cabe >= 1) return aplicar(Math.min(cabe, 1.35));
    if (cabe >= (deitado ? 0.55 : 0.8)) return aplicar(cabe);
    aplicar(deitado ? 0.8 : 1);
  }

  function botoes() {
    var alvo = Math.max(st.cabe, MIN);
    var b = st.botoes;
    b.menos.disabled = st.z <= MIN + 0.005;
    b.mais.disabled = st.z >= MAX - 0.005;
    b.tudo.disabled = st.z <= alvo + 0.005;
    b.tudo.querySelector("span").textContent = st.cabe >= MIN ? "Ver tudo" : "Ver mais";
    b.virar.hidden = !st.toque || !(emPe() || st.virada);
    b.virar.setAttribute("aria-pressed", String(st.virada));
    b.virar.querySelector("span").textContent = st.virada ? "Desvirar" : "Virar a tela";
  }

  // muda o tamanho sem perder o ponto da planilha que está em (x, y)
  function redimensionar(z, x, y) {
    var p = st.planilha, antes = st.z;
    var l = p.scrollLeft, t = p.scrollTop;
    aplicar(z);
    var k = st.z / antes;
    p.scrollLeft = (l + (x || 0)) * k - (x || 0);
    p.scrollTop = (t + (y || 0)) * k - (y || 0);
    margens(p, st.z);
    botoes();
  }

  /* ============ o tamanho da janela ============ */
  function medir(forcar) {
    if (!st) return;
    // o celular foi virado de verdade: a janela não precisa mais girar
    if (st.gira && !emPe()) st.gira = st.virada = false;

    // com o teclado aberto, a janela fica só com a parte que sobrou da tela
    var vv = global.visualViewport;
    var ok = vv && vv.scale < 1.02;
    var w = global.innerWidth;
    var h = Math.round(ok ? vv.height : global.innerHeight);
    var deLado = st.gira && !st.digitando;
    var lw = deLado ? h : w, lh = deLado ? w : h;

    st.dentro.style.top = (ok ? Math.round(vv.offsetTop) : 0) + "px";
    var chave = [lw, lh, deLado, !!st.digitando].join();
    if (chave === st.chave && forcar !== true) return botoes();
    var rl = st.planilha.scrollLeft / st.z, rt = st.planilha.scrollTop / st.z;
    st.chave = chave;
    st.lw = lw;
    st.lh = lh;
    st.dentro.style.width = lw + "px";
    st.dentro.style.height = lh + "px";
    st.dentro.style.transform = deLado ? "translateX(" + w + "px) rotate(90deg)" : "";
    st.dentro.classList.toggle("is-larga", (lw > lh && !st.digitando) || lw >= LARGA);
    st.dentro.classList.toggle("is-baixa", lh < BAIXA);
    st.dentro.classList.toggle("is-digitando", !!st.digitando);
    // digitando, o texto volta pelo menos ao tamanho normal
    if (st.digitando) aplicar(Math.max(1, st.digitando.z));
    else escolher();
    botoes();
    margens(st.planilha, st.z);
    st.planilha.scrollLeft = rl * st.z;
    st.planilha.scrollTop = rt * st.z;
    if (campo(doc.activeElement)) doc.activeElement.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  /* ============ virar a tela ============ */
  function sairDaTelaCheia() {
    if (doc.fullscreenElement && doc.exitFullscreen) doc.exitFullscreen().catch(function () {});
  }

  function virar() {
    var s = st;
    s.modo = "auto";
    if (s.virada) {
      s.virada = s.gira = false;
      sairDaTelaCheia();
      medir(true);
      return;
    }
    s.virada = true;
    var o = global.screen && global.screen.orientation;
    function girar() {
      if (st !== s || !s.virada) return;
      s.gira = true;
      medir(true);
    }
    if (!s.tela.requestFullscreen || !o || !o.lock) return girar();
    s.tela.requestFullscreen({ navigationUI: "hide" }).then(function () {
      return o.lock("landscape");
    }).then(function () { if (st === s) medir(true); }, girar);
  }

  /* ============ digitar no celular ============ */
  // Com o teclado aberto, a planilha fica em pé e no tamanho normal: dá pra
  // ler o que se digita. Ao terminar, volta a ser como estava.
  var espera = null;
  function aoFocar(e) {
    if (!st || !st.toque || !campo(e.target)) return;
    clearTimeout(espera);
    if (st.digitando) return;
    var s = st;
    // só depois do toque terminar, pra planilha não sair de baixo do dedo
    espera = setTimeout(function () {
      if (st !== s || !campo(doc.activeElement)) return;
      s.digitando = { z: s.z };
      medir(true);
    }, 0);
  }
  function aoSair(e) {
    if (!st || !campo(e.target)) return;
    clearTimeout(espera);
    espera = setTimeout(function () {
      if (!st || !st.digitando || campo(doc.activeElement)) return;
      st.z = st.digitando.z;
      st.digitando = null;
      medir(true);
    }, 120);
  }

  /* ============ pinça: dois dedos mudam o tamanho ============ */
  function dedos(e) {
    var a = e.touches[0], b = e.touches[1];
    var r = st.planilha.getBoundingClientRect();
    var mx = (a.clientX + b.clientX) / 2, my = (a.clientY + b.clientY) / 2;
    var girada = st.gira && !st.digitando;
    return {
      d: Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)),
      x: girada ? my - r.top : mx - r.left,
      y: girada ? r.right - mx : my - r.top
    };
  }
  function pincaComeca(e) {
    if (!st || e.touches.length !== 2) return;
    var p = dedos(e);
    st.pinca = { d: p.d, z: st.z };
  }
  function pincaMexe(e) {
    if (!st || !st.pinca || e.touches.length !== 2) return;
    if (e.cancelable) e.preventDefault();
    var p = dedos(e);
    st.modo = "livre";
    redimensionar(st.pinca.z * p.d / st.pinca.d, p.x, p.y);
  }
  function pincaTermina(e) { if (st && e.touches.length < 2) st.pinca = null; }

  /* ============ abrir e fechar ============ */
  // tira um elemento do lugar, deixando uma marca pra ele voltar
  function mudar(el, destino, altura) {
    var marca = doc.createElement("div");
    marca.className = "tc-marca";
    marca.hidden = !altura;
    if (altura) marca.style.height = altura + "px";
    el.parentNode.insertBefore(marca, el);
    destino.appendChild(el);
    st.lugares.push({ el: el, marca: marca });
  }

  function botao(nome, texto, cls) {
    return '<button type="button" class="tc__btn' + (cls || "") + '" data-tc="' + nome + '">' + icone(nome) + "<span>" + texto + "</span></button>";
  }

  // cfg = {
  //   titulo: o nome da planilha,
  //   planilha: a caixa que rola, com a <table> dentro,
  //   extras: [elementos que vão junto, ao lado do título] (opcional),
  //   situacao: o aviso de salvo, que vai embaixo do título (opcional),
  //   botao: quem abriu (recebe o foco de volta)
  // }
  function abrir(cfg) {
    if (st || !cfg.planilha) return;
    if (doc.activeElement && doc.activeElement.blur) doc.activeElement.blur();

    var dlg = doc.createElement("dialog");
    dlg.className = "tc";
    dlg.setAttribute("aria-labelledby", "tc-titulo");
    dlg.innerHTML = '<div class="tc__tela"><div class="tc__dentro">' +
      '<div class="tc__nome"><h2 class="tc__titulo" id="tc-titulo" tabindex="-1" autofocus></h2></div>' +
      '<div class="tc__extra"></div>' +
      '<div class="tc__ferr" role="group" aria-label="Tamanho da planilha">' +
        botao("menos", "Diminuir", " tc__btn--ico") + botao("mais", "Aumentar", " tc__btn--ico") +
        botao("tudo", "Ver tudo") + botao("virar", "Virar a tela", " tc__btn--virar") +
      "</div>" +
      botao("fechar", "Fechar", " tc__btn--fechar") +
      '<div class="tc__corpo"></div>' +
      "</div></div>";

    var p = cfg.planilha;
    var altura = p.offsetHeight, esquerda = p.scrollLeft, cima = p.scrollTop;
    st = {
      cfg: cfg, dlg: dlg, planilha: p, tabela: p.querySelector("table"), lugares: [],
      tela: dlg.querySelector(".tc__tela"), dentro: dlg.querySelector(".tc__dentro"), corpo: dlg.querySelector(".tc__corpo"),
      botoes: {}, toque: toque(), z: 1, cabe: 1, modo: "auto", virada: false, gira: false, digitando: null, pinca: null,
      chave: "", pagina: global.scrollY, recuo: p.style.scrollPadding, voltar: false, viewport: null
    };
    ["menos", "mais", "tudo", "virar"].forEach(function (n) { st.botoes[n] = dlg.querySelector('[data-tc="' + n + '"]'); });
    dlg.querySelector("#tc-titulo").textContent = cfg.titulo;

    // a janela abre no lugar da planilha (e não no fim da página), pra quem
    // procura a planilha dentro do seu cartão continuar achando
    p.parentNode.insertBefore(dlg, p);
    mudar(p, st.corpo, altura);
    p.classList.add("tc__planilha");
    (cfg.extras || []).forEach(function (el) { mudar(el, dlg.querySelector(".tc__extra")); });
    if (cfg.situacao) mudar(cfg.situacao, dlg.querySelector(".tc__nome"));

    // no iPhone, tocar num campo de letra pequena aproxima a página inteira:
    // aqui não precisa, a própria planilha aumenta
    var meta = doc.querySelector('meta[name="viewport"]');
    if (meta && iphone()) {
      st.viewport = meta.getAttribute("content");
      meta.setAttribute("content", st.viewport + ", maximum-scale=1");
    }

    doc.documentElement.classList.add("tc-aberta");
    dlg.showModal();
    // o "voltar" do celular fecha a planilha, em vez de sair da página
    try {
      global.history.pushState({ telaCheia: true }, "");
      st.voltar = true;
    } catch (err) {}

    dlg.addEventListener("click", aoClicar);
    dlg.addEventListener("cancel", function (e) {
      if (e.target !== dlg) return;
      e.preventDefault();
      fechar();
    });
    dlg.addEventListener("close", function (e) { if (e.target === dlg) fechar(); });
    dlg.addEventListener("focusin", aoFocar);
    dlg.addEventListener("focusout", aoSair);
    st.corpo.addEventListener("touchstart", pincaComeca, { passive: true });
    st.corpo.addEventListener("touchmove", pincaMexe, { passive: false });
    st.corpo.addEventListener("touchend", pincaTermina);
    st.corpo.addEventListener("touchcancel", pincaTermina);

    medir(true);
    p.scrollLeft = esquerda * st.z;
    p.scrollTop = cima * st.z;
  }

  function aoClicar(e) {
    var b = e.target.closest && e.target.closest("[data-tc]");
    if (!b || !st) return;
    var qual = b.getAttribute("data-tc");
    if (qual === "fechar") return fechar();
    if (qual === "virar") return virar();
    if (qual === "tudo") {
      st.modo = "tudo";
      redimensionar(st.cabe);
      return;
    }
    st.modo = "livre";
    redimensionar(qual === "mais" ? st.z * PASSO : st.z / PASSO);
  }

  function fechar() {
    if (!st) return;
    // o que estava sendo digitado é guardado antes de a planilha sair daqui
    if (doc.activeElement && doc.activeElement.blur) doc.activeElement.blur();
    clearTimeout(espera);
    var s = st, p = s.planilha;
    var esquerda = p.scrollLeft / s.z, cima = p.scrollTop / s.z;
    st = null;
    sairDaTelaCheia();
    s.tabela.style.zoom = "";
    p.style.scrollPadding = s.recuo;
    p.classList.remove("tc__planilha");
    s.lugares.forEach(function (l) {
      l.marca.parentNode.insertBefore(l.el, l.marca);
      l.marca.remove();
    });
    if (s.dlg.open) s.dlg.close();
    s.dlg.remove();
    doc.documentElement.classList.remove("tc-aberta");
    if (s.viewport !== null) doc.querySelector('meta[name="viewport"]').setAttribute("content", s.viewport);
    p.scrollLeft = esquerda;
    p.scrollTop = cima;
    global.scrollTo(0, s.pagina);
    if (s.cfg.botao) s.cfg.botao.focus({ preventScroll: true });
    if (s.voltar && global.history.state && global.history.state.telaCheia) global.history.back();
  }

  // O que está na planilha mudou (outro mês, outro gasto, outro período).
  // recomecar: esquece o tamanho escolhido e ajusta de novo.
  function ajustar(recomecar) {
    if (!st) return;
    if (recomecar) st.modo = "auto";
    medir(true);
  }

  global.addEventListener("popstate", function () {
    if (!st) return;
    st.voltar = false;
    fechar();
  });
  global.addEventListener("resize", function () { medir(); });
  if (global.visualViewport) {
    global.visualViewport.addEventListener("resize", function () { medir(); });
    global.visualViewport.addEventListener("scroll", function () { medir(); });
  }
  if (global.screen && global.screen.orientation && global.screen.orientation.addEventListener) {
    global.screen.orientation.addEventListener("change", function () { medir(); });
  }
  // saiu da tela cheia pelo gesto do celular: a planilha volta a ficar em pé
  doc.addEventListener("fullscreenchange", function () {
    if (!st || doc.fullscreenElement || !st.virada) return;
    st.virada = st.gira = false;
    st.modo = "auto";
    medir(true);
  });

  global.TelaCheia = {
    abrir: abrir,
    fechar: fechar,
    ajustar: ajustar,
    margens: function (box) { margens(box, st && st.planilha === box ? st.z : 1); },
    aberta: function () { return !!st; },
    zoom: function () { return st ? st.z : 1; }
  };
})(window);
