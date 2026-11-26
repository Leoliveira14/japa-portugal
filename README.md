# Japa Portugal · site

🔗 **Online:** https://japaportugal.netlify.app

Site estático: HTML, CSS e JavaScript, sem dependências nem build. Abra `index.html` no browser.

## Publicar no Netlify
Arraste a pasta inteira para https://app.netlify.com/drop ou para os Deploys do site `japaportugal`.
O `netlify.toml` já trata dos cabeçalhos de segurança, da cache e da página 404.

## Estrutura
| Ficheiro | Para quê |
|---|---|
| `index.html` | Página, com SEO (meta, Open Graph, JSON-LD de Restaurant) |
| `styles.css` | Estilos: tokens no `:root`, secções e responsive |
| `script.js` | Cena do salmão, som ambiente, carta, horário, reserva |
| `404.html`, `robots.txt`, `sitemap.xml`, `site.webmanifest`, `icon.svg` | Publicação |

## Destaques
- Cortina noren de entrada, com som ambiente gerado no browser. Só aparece uma vez por sessão.
- A cena do salmão é toda em SVG e avança com o scroll. No telemóvel, a câmara acompanha a faca.
  Inclui brilho do corte e reflexo na lâmina, e há um botão para saltar o ritual.
- Títulos revelados palavra a palavra; botões magnéticos e luz que segue o rato (só em desktop).
- Cabeçalho que esconde ao descer, link ativo da secção visível e indicação "Aberto agora" pela hora de Lisboa.
- Reserva enviada para o WhatsApp, com a data por extenso e uma confirmação.
- Acessível: link para saltar conteúdo, foco visível, separadores navegáveis por teclado e respeito por `prefers-reduced-motion`.

## Antes de publicar, confirme com o restaurante
- O horário: em `index.html` (secção `#visitar`) e em `script.js` (constante `HOURS`).
- A carta e as regras e o preço do rodízio.
- As fotografias: são ilustrativas (Unsplash) e devem ser trocadas pelas fotos reais.
