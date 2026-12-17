(function (global) {
  "use strict";

  // Os ícones da tela, todos de traço numa grade de 24×24, como nos outros
  // sistemas (a TV é a das Escolhas da Vanessa e da Karine; o vírus, o do
  // Sistema de Receita). A cor vem do texto em volta (currentColor). As peças
  // com classe (ico-line, ico-keys…) são as que se mexem na animação de cada
  // ícone (styles.css e cintia.css). pathLength="1" deixa o traço "se
  // desenhar" sem precisar medir o caminho.
  var PATHS = {
    // os 4 itens
    tv: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M8 21h8M12 18v3"/><path class="ico-antenna" d="M8.5 2.5L12 6l3.5-3.5"/>',
    micro: '<rect x="2.5" y="5" width="19" height="13.5" rx="2"/><rect x="5.5" y="8" width="9" height="7.5" rx="1"/><path class="ico-keys" d="M18 8.9h.01M18 11.8h.01M18 14.7h.01"/><path d="M5.5 18.5V20M18.5 18.5V20"/>',
    lavadora: '<rect x="4" y="2.5" width="16" height="19" rx="2.2"/><path d="M4 7.2h16"/><path class="ico-keys" d="M7.2 4.9h.01M10 4.9h.01"/><g class="ico-tambor"><circle cx="12" cy="14.2" r="4.4"/><path d="M8.3 14.8c1.2-1.1 2.5-1.1 3.7 0s2.5 1.1 3.7 0"/></g>',
    ar: '<rect x="2.5" y="4" width="19" height="8.5" rx="2"/><path d="M6 9.3h12"/><path class="ico-vento" d="M7.5 15.6c0 1.7-1.6 1.7-1.6 3.6M12 15.6v4.2M16.5 15.6c0 1.7 1.6 1.7 1.6 3.6"/>',

    // as 2 abas
    carrinho: '<path d="M2.5 3.5h2.4l2.5 11a1.7 1.7 0 0 0 1.7 1.3h8.2a1.7 1.7 0 0 0 1.6-1.2l1.9-6.9H5.9"/><circle cx="9.6" cy="19.7" r="1.5"/><circle cx="16.9" cy="19.7" r="1.5"/>',
    barras: '<path d="M3 3v18h18"/><path class="ico-barras" d="M8 17v-4M12.5 17V8M17 17v-6.5"/>',

    // o fluxo de caixa
    expandir: '<path d="M14.5 4H20v5.5M9.5 20H4v-5.5M20 4l-6.5 6.5M4 20l6.5-6.5"/>',
    planilha: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9.3h18M3 14.6h18M9 4v16"/>',
    alerta: '<path d="M12 3.5 21.5 20h-19z"/><path class="ico-mark" d="M12 9.8v4.6M12 17.1h.01"/>',
    info: '<circle cx="12" cy="12" r="9"/><path class="ico-mark" d="M12 11v5M12 8h.01"/>',
    volta: '<path d="M14.5 5.5 8 12l6.5 6.5"/>',
    vai: '<path d="M9.5 5.5 16 12l-6.5 6.5"/>',
    lampada: '<path d="M9.3 17.6h5.4M10.2 20.6h3.6"/><path d="M12 3.4a5.9 5.9 0 0 0-3.5 10.6c.6.5 1 1.1 1 1.9v.2h5v-.2c0-.8.4-1.4 1-1.9A5.9 5.9 0 0 0 12 3.4z"/>' +
      '<path class="ico-rays ico-thin" d="M12 .9v.01M4.6 4.1l.01.01M19.4 4.1l-.01.01M1.9 10.2h.01M22.1 10.2h-.01"/>',
    virus: '<circle cx="12" cy="12" r="5"/><path d="M12 7V4M12 20v-3M7 12H4M20 12h-3M8.5 8.5L6.3 6.3M17.7 17.7l-2.2-2.2M8.5 15.5l-2.2 2.2M17.7 6.3l-2.2 2.2"/><circle cx="12" cy="3" r="1"/><circle cx="12" cy="21" r="1"/><circle cx="3" cy="12" r="1"/><circle cx="21" cy="12" r="1"/><circle cx="5.6" cy="5.6" r="1"/><circle cx="18.4" cy="18.4" r="1"/><circle cx="5.6" cy="18.4" r="1"/><circle cx="18.4" cy="5.6" r="1"/><path d="M10.5 11h.01M13.5 13.5h.01M13 10h.01"/>',
    escudo: '<path d="M12 3l7.5 2.8v5.4c0 4.6-3.1 8-7.5 9.8-4.4-1.8-7.5-5.2-7.5-9.8V5.8z"/><path class="ico-line" pathLength="1" d="M8.6 12.1l2.4 2.4 4.5-4.9"/>',

    // o salvar e os botões
    relogio: '<circle cx="12" cy="12" r="9"/><path class="ico-hands" d="M12 7v5l3 2"/>',
    conferir: '<circle cx="12" cy="12" r="9"/><path class="ico-line" pathLength="1" d="M7.8 12.4l2.9 2.9 5.5-6"/>',
    lixeira: '<path d="M4 6.5h16"/><path class="ico-lid" d="M9.5 6.5V4h5v2.5"/><path d="M6 6.5l1 14h10l1-14"/><path d="M10 10.5v6M14 10.5v6"/>',
    engrenagem: '<g class="ico-gira"><circle cx="12" cy="12" r="6.6"/><circle cx="12" cy="12" r="2.5"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M5.5 18.5l1.8-1.8M16.7 7.3l1.8-1.8"/></g>'
  };

  function svg(name) {
    return '<svg class="ico ico--' + name + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
      (PATHS[name] || "") + "</svg>";
  }

  // o ícone dentro de um quadrinho colorido; tone = a cor (green, amber…);
  // extra = classes a mais (tamanho…)
  function tile(name, tone, extra) {
    return '<span class="itile itile--' + (tone || "neutral") + (extra ? " " + extra : "") + '" aria-hidden="true">' +
      svg(name) + "</span>";
  }

  // Os ícones fixos da página são marcados com data-icon="nome" e
  // desenhados aqui, pra os desenhos ficarem num lugar só.
  function mount(root) {
    Array.prototype.forEach.call((root || document).querySelectorAll("[data-icon]"), function (el) {
      el.innerHTML = svg(el.getAttribute("data-icon"));
      el.setAttribute("aria-hidden", "true");
    });
  }

  global.Icons = {
    svg: svg,
    tile: tile,
    mount: mount
  };
})(window);
