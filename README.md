# Simulador da Cíntia

O simulador da **Aula 11 (Crédito)**, "O caso da Cíntia": o aluno ajuda a Cíntia a comprar 4 itens para a casa. Ele escolhe o que ela compra, como ela paga (à vista, em 6 ou em 12 parcelas) e em qual mês, e vê na hora o que acontece com o fluxo de caixa dela. Depois, quando o professor manda, chega a **pandemia**: o salário cai pela metade por 3 meses e o aluno descobre se o plano dele aguenta.

- **O simulador** (`index.html`): a abertura e as 2 abas do protótipo da aula, **Compras** e **Fluxo de caixa**. Veja [O simulador](#o-simulador).
- **O login** é o mesmo do Simulador do carro, da Calculadora custo por uso, do Milionário em 3 passos, da Teoria das caixas, do Fluxo de Caixa e das Escolhas da Vanessa e da Karine, com o mesmo banco (Supabase): quem já tem conta lá entra aqui com o mesmo e-mail e a mesma senha (ou com o Google). Veja [O login e o banco](#o-login-e-o-banco).

Não tem build nem instalação: é uma página `.html` + alguns arquivos `.js` e `.css` estáticos, na identidade visual da Financial Experts. Para rodar, basta publicar a pasta no GitHub Pages (ou abrir o `index.html` no navegador, com internet, por causa do login). Ele foi feito primeiro para o celular: os alunos entram pelo QR code do slide.

---

## O simulador

**A abertura** mostra o problema numa conta: salário (R$ 3.000) − gastos fixos (R$ 2.500) = sobra (R$ 500 por mês), e o que fazer em 3 linhas (as etapas 1 e 2 do slide).

No celular aparece **uma aba por vez**, e a barra das abas fica grudada no alto. Embaixo do nome de cada uma vai um resumo: quantos itens foram comprados e o saldo no fim. Assim, o aluno vê o saldo mudar enquanto escolhe, sem trocar de aba. No computador, as duas ficam lado a lado.

### Compras

Um cartão por item, com as 4 formas do protótipo:

| Item | À vista | 6 parcelas | 12 parcelas |
| --- | --- | --- | --- |
| Televisão | R$ 1.119,00 | R$ 194,00 (total R$ 1.164,00) | R$ 100,00 (total R$ 1.200,00) |
| Micro-ondas | R$ 499,00 | R$ 86,51 (total R$ 519,06) | R$ 44,59 (total R$ 535,08) |
| Lavadora de roupas | R$ 1.299,00 | R$ 225,21 (total R$ 1.351,26) | R$ 116,09 (total R$ 1.393,08) |
| Ar-condicionado | R$ 2.133,00 | R$ 369,80 (total R$ 2.218,80) | R$ 190,62 (total R$ 2.287,44) |

O total é a parcela × o número de parcelas, como no protótipo. Em alguns itens ele fica alguns centavos diferente do slide dos preços (519,06 aqui e 519,07 lá), porque a parcela do slide já está arredondada. É com este total que dá os R$ 365,60 de juros do slide "Fluxo cenário 1".

Embaixo, **o mês**: de 1 a 12 para a compra à vista e de 1 a 7 para a 1ª das 6 parcelas (elas terminam até o mês 12). As 12 parcelas vão sempre do mês 1 ao 12.

**A regra do saldo** é a do protótipo: o saldo da Cíntia não pode ficar negativo. O que não cabe aparece apagado, e ao tocar nele o aluno lê por quê e quanto faltaria ("No mês 2 não dá: o saldo dela ficaria negativo em R$ 119,00."). A forma de pagamento escolhida começa no primeiro mês em que ela cabe, e o aluno pode mudar para outro.

### Fluxo de caixa

- **4 números**: o total das compras (e quanto seria à vista), os juros das parcelas, o saldo no mês 12 e quanto do salário vai para as parcelas no mês mais pesado (o "comprometimento de renda" da aula).
- **Um aviso**, nos meses em que ela gasta mais do que ganha (e usa o que guardou) ou em que sobra menos de R$ 100.
- **O gráfico do saldo acumulado**, uma coluna por mês. O traço cinza é o saldo que ela teria se não comprasse nada. Tocar num mês (ou usar as setas) mostra o saldo e a sobra dele e leva a planilha até a coluna.
- **A planilha**, inspirada na do Fluxo de Caixa: um gasto por linha, um mês por coluna, com a primeira coluna fixa. Cada item comprado ganha a sua linha. O botão **Expandir** abre ela em tela cheia.

**A planilha em tela cheia.** A planilha sai do cartão, entra na janela e volta pro lugar ao fechar (não é uma cópia), então tudo o que funciona nela funciona igual ali.

- **O tamanho**: ao abrir, ela já vem com todos os meses na tela, quando dá pra ler. Os botões **−** e **+** (ou dois dedos, em pinça) mudam o tamanho, e o **Ver tudo** encaixa todos os meses na largura. Com meses demais pra caber, o botão diz **Ver mais**.
- **Virar a tela** (só em celular e tablet): no Android, o navegador entra em tela cheia e trava deitado. O iPhone não deixa um site fazer isso, então a janela é que gira e o aluno vira o celular; funciona mesmo com a rotação da tela bloqueada.
- **Fechar**: o botão, o Esc do teclado ou o "voltar" do celular (que não sai da página).
- O saldo acumulado fica preso embaixo e os meses, em cima. Com a pandemia na tela, o seletor (**O plano** / **Com a pandemia**) vai junto.

O código fica em `frontend/js/tela-cheia.js` e `frontend/css/tela-cheia.css`, a **mesma cópia do Fluxo de Caixa**: o que mudar num, copie pro outro.

### A pandemia (o botão "Professor")

O botão **Professor** fica no fim da página, como o slide "Analise seu novo fluxo de caixa" manda procurar. Ele abre a janela "Surpresa!" e, ao confirmar, o fluxo passa a ter **26 meses**, com o salário de R$ 1.500 nos meses 9, 10 e 11 e o **cheque especial** (6,25% ao mês) quando o saldo fica negativo. Nada na página fala da pandemia antes disso. Aparecem:

- **o que aconteceu**: quantos meses ela ficou com o saldo negativo, quanto pagou de juros e quando o saldo volta a ser positivo (ou que a reserva segurou);
- os números, o gráfico e a planilha dos 26 meses, com a pandemia destacada. O seletor volta para **O plano** (12 meses) quando o aluno quiser comparar;
- **Comparar com os 2 cenários da aula** (fechado até o aluno tocar): as escolhas dele ao lado de "Tudo em 12x" e "Sem comprar nada".

O aluno pode mudar as compras com a pandemia na tela ("Agora você mudaria suas decisões de compra?") e ver o resultado mudar. O mesmo botão, que vira **Tirar a pandemia**, volta para antes.

### As contas

```
total de gastos  = gastos fixos + compras do mês + juros do cheque especial
sobra do mês     = salário − total de gastos
saldo acumulado  = saldo do mês anterior + sobra do mês
juros do cheque especial = saldo negativo do mês anterior × 6,25%   (só com a pandemia)
```

São as contas do protótipo, conferidas com ele em todas as combinações de compras possíveis. Elas dão os números dos slides:

| | Tudo em 12x (cenário 1) | Sem comprar nada (cenário 2) |
| --- | --- | --- |
| Juros das compras | R$ 365,60 | R$ 0,00 |
| Juros do cheque especial | R$ 2.684,29 | R$ 0,00 |
| Prejuízo total | R$ 3.049,89 | R$ 0,00 |
| Meses com o saldo negativo | 17 (do 9 ao 25) | nenhum |
| Saldo antes da pandemia / no mês 12 | R$ 389,60 / −R$ 4.405,16 | R$ 4.000,00 / R$ 1.500,00 |

No cenário 1, o saldo volta a ser positivo no **mês 26**: no mês 25 ainda faltam R$ 94,01. O slide diz "só conseguiu ficar positiva no mês 25", mas 17 meses negativos a partir do mês 9 terminam no 25.

### Acessibilidade

- Os textos do simulador passam de 4,5:1 de contraste nos dois temas (a tela de entrar também). No gráfico, o verde e o vermelho passam de 3:1, e quem não distingue as cores tem o lado da linha do zero e o sinal de menos. Todos os valores do gráfico estão na planilha.
- As formas de pagamento, os meses e o seletor são botões de rádio de verdade: funcionam com as setas do teclado. O que não cabe fica desativado e tem o motivo escrito.
- O saldo é anunciado pelo leitor de tela a cada escolha.
- Quem pede menos movimento no sistema operacional não vê animação nenhuma.

---

## O login e o banco

A página abre numa tela de **Entrar / Criar conta**, a mesma do Simulador do carro, e com o **mesmo banco**: o projeto Supabase `xorqsuqjmvkyzgagdxfz`, em [`frontend/js/config.js`](frontend/js/config.js). O simulador só aparece depois que o aluno entra.

A tela de entrar tem dois lados. Num fica a **capa**, que é só deste sistema: o nome, um título, uma frase, dois celulares com telas de verdade e uma figura. No outro, o **cartão de entrar**, igual em todos os sistemas. O visual é o `frontend/css/login.css`, uma **cópia idêntica em todos**: o que mudar num, copie pros outros. Os textos ficam nos `data-*` do `<section id="view-auth">`, no `index.html`, e as imagens, em `frontend/img/login/`: `cintia-…` (`-1` é o celular da frente, `-2` o de trás, cada um no claro e no escuro, e `-figura`). Os celulares são fotos das telas: se uma delas mudar muito, troque o arquivo por uma foto nova, com o mesmo nome e o mesmo tamanho.

No topo da página fica o botão **Acessar outros sistemas**, que leva para a página com todos os sistemas da Financial Experts (https://financialexperts.github.io/Todos-os-Sistemas/). Na tela estreita ele encurta para "Outros sistemas" e, depois de entrar, fica só o ícone. O visual dele é o `frontend/css/outros-sistemas.css`, também uma cópia idêntica em todos.

### Onde fica guardado

Na tabela **`worksheets`**, a mesma do Simulador do carro, da Calculadora custo por uso e do Milionário em 3 passos (já criada: **não precisa criar nada no Supabase**): uma linha por aluno e por folha, separadas pela coluna `sheet`. Aqui, `sheet` é **`simulador-cintia`**.

| Coluna | O que guarda |
| --- | --- |
| `user_id` | o aluno (a conta do login); com `sheet`, é a chave da linha |
| `sheet` | `simulador-cintia` |
| `player_name` | o nome que o aluno cadastrou no login (pra achar no painel) |
| `data` | as escolhas: `{ "tv": "6x", "tv_mes": "3", "pandemia": "1" }`. Os itens são `tv`, `micro`, `lavadora` e `ar`; as formas, `avista`, `6x` e `12x`. O item que ele não compra não aparece |
| `updated_at` | quando mudou pela última vez |

Cada aluno só lê, grava e apaga a própria linha (RLS). Sem acesso à tabela (ou sem internet), o simulador funciona igual, guardado só naquele navegador, e o aviso ao lado de "Compras" diz **Salvo só neste navegador**. Ao abrir, vale a versão mais nova (a do banco ou a do navegador).

Pra os links do e-mail (trocar a senha, confirmar a conta) e o **Continuar com o Google** voltarem pra este sistema, o endereço dele tem que estar em **Authentication → URL Configuration → Redirect URLs**, no painel do Supabase (no GitHub Pages: `https://financialexperts.github.io/Simulador-Cintia/**`).

---

## Estrutura de arquivos

```
index.html                      a página: a abertura, as 2 abas e o botão do professor
imagem-slide-cintia.png         a imagem do sistema para o slide da aula (fundo transparente; não é usada na página)
frontend/
  css/styles.css                o visual da Financial Experts (o mesmo do Simulador do carro):
                                cores, cartões, botões, ícones animados e o login
  css/tela-cheia.css            a janela da planilha em tela cheia (a mesma no Fluxo de Caixa)
  css/cintia.css                o visual que é só desta página
  img/                          logos, favicon e o rosto da Cíntia (dos slides da aula)
  css/login.css                 a tela de entrar (a mesma em todos os sistemas)
  css/outros-sistemas.css       o botão Acessar outros sistemas (o mesmo em todos)
  img/login/                    as imagens da capa da tela de entrar
  img/link-*.jpg                a imagem da prévia do link (WhatsApp)
  js/config.js                  o projeto Supabase do login (o mesmo dos outros sistemas)
  js/supabaseClient.js          liga o cliente do Supabase (cópia idêntica)
  js/auth.js                    a tela de entrar / criar conta / esqueci a senha
  js/google-auth.js             o botão "Continuar com o Google" (cópia idêntica)
  js/session.js                 o login: qual tela aparece, quem entrou, o botão de sair
  js/ui.js                      tema claro/escuro, o brilho do vidro e as animações dos ícones
  js/format.js                  formatação do dinheiro, das porcentagens e das listas de meses
  js/icons.js                   os desenhos dos ícones
  js/sheet.js                   o estado: as escolhas do aluno e o guardar no navegador
  js/sync.js                    o guardar no banco (tabela worksheets)
  js/dialog.js                  a janela da surpresa e das confirmações
  js/chart.js                   o gráfico do saldo acumulado
  js/compras-view.js            a aba Compras
  js/tela-cheia.js              o botão "Expandir": tela cheia, tamanho e virar a tela (idem)
  js/fluxo-view.js              a aba Fluxo de caixa (o plano e a pandemia)
  js/cintia-app.js              liga tudo: as abas, o professor e o apagar
backend/
  js/cintia.js                  o dinheiro da Cíntia, os itens, a pandemia e as contas
```

Os arquivos em `backend/js/` não tocam no DOM: são os dados e as contas.

---

## Onde mexer para mudar cada coisa

| Para mudar… | Edite |
| --- | --- |
| O salário e os gastos fixos | `SALARIO` e `GASTOS`, em `backend/js/cintia.js` |
| Os itens e os preços | `ITENS`, em `backend/js/cintia.js` (o `id` não deve mudar: as escolhas dos alunos nele se perdem) |
| As parcelas e até que mês dá pra começar | `FORMAS`, em `backend/js/cintia.js` |
| A pandemia (os meses, o salário, os juros, quantos meses aparecem) | `PANDEMIA`, em `backend/js/cintia.js` |
| O aviso de "sobra menos de R$ 100" | `APERTO`, em `backend/js/cintia.js` |
| O texto da surpresa | `revelar()`, em `frontend/js/cintia-app.js` |
| O que aconteceu com a Cíntia e a lição | `syncVeredito()` e `html()`, em `frontend/js/fluxo-view.js` |
| As cores do saldo | `--pos` e `--neg`, no começo do `frontend/css/cintia.css` |
| Os textos fixos (o título, o que fazer, o rodapé) | o `index.html` |
| A tabela e o nome da folha no banco | `TABLE` e `SHEET`, em `frontend/js/sync.js` |
| **Login:** os textos da capa da tela de entrar | `data-tag`, `data-title` e `data-text`, no `<section id="view-auth">` do `index.html` |

---

## O que fica guardado

- **As escolhas do aluno**, no banco (tabela `worksheets`) e no navegador, na chave `simulador-cintia:` + o id da conta. Num computador compartilhado, cada aluno vê só as dele.
- **O tema** claro ou escuro, na chave `tema` (a mesma dos outros sistemas). Quem nunca trocou o tema vê o claro.
- **A sessão do login**, guardada pelo próprio Supabase.
