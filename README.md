# CAPY ISLAND | Site oficial

Site do projeto pessoal de Realms. Desenvolvido em HTML, CSS, JavaScript e Jekyll, publicado pelo GitHub Pages.

## Onde editar

| Caminho | Responsabilidade |
|---|---|
| `_data/site.yml` | Menu, wiki, redes sociais e direitos autorais |
| `_includes/header.html` / `footer.html` | Cabeçalho e rodapé compartilhados |
| `_includes/home.html` | Conteúdo da página inicial (raiz e endereço antigo) |
| `_layouts/default.html` | Estrutura HTML comum |
| `_layouts/article.html` / `journal.html` | Modelos de notícias e jornais |
| `assets/css/site.css` | Paleta, tipografia, componentes e responsividade |
| `assets/js/site.js` | Som da interface e carrosséis |
| `articles/*.html` | Conteúdo de novidades e avisos |
| `main/jornal*.html` | Edições do jornal |
| `_layouts/special.html`, `assets/css/special.css`, `assets/js/special.js`, `internal/` | Páginas especiais/ARG, separadas do site público |

## Publicar uma notícia

Crie um arquivo HTML em `articles/` com este cabeçalho de exemplo e o corpo da notícia abaixo:

```yaml
---
layout: article
title: "NOME DA ATUALIZAÇÃO"
theme: paper
section: noticias
subtitle: "PATCH 1.0.2"
image: "https://exemplo.com/capa.png"
category: "NOVO"
author: "Harley"
published_on: "2027-01-01"
home_label: "ATUALIZAÇÃO 1.0.2"
---
```

A notícia aparece automaticamente no arquivo de novidades e, se for a mais recente, na página inicial. Os endereços antigos continuam disponíveis. O campo `home_label` é opcional.

## Publicar um jornal

Antes de substituir `main/jornal.html`, copie seu conteúdo para um arquivo `main/jornal-N.html` com o número da edição anterior. Depois altere a edição, título e conteúdo da página atual. O arquivo de edições é gerado automaticamente pelo layout.

## Executar localmente

O site precisa da etapa de renderização Jekyll (não basta abrir os HTMLs diretamente). Com Ruby e Jekyll instalados, rode `jekyll serve --baseurl /CapyIsland` e abra `http://localhost:4000/CapyIsland/`. O workflow existente publica automaticamente após alterações em `main`.

O som breve da interface é sintetizado localmente por Web Audio, sem copiar arquivos de jogos. Está sempre ligado nas interações (conforme as permissões de áudio do navegador). Os carrosséis são manuais e respeitam navegação por teclado e redução de movimentos.

## Wiki

Acessível em `/wiki/`. Edite os arquivos Markdown em `wiki/` e a navegação em `_data/wiki.yml`. As fotos pertencem à galeria de geração de mundo e ficam em `assets/wiki/`. A migração do Notion é estática: alterações futuras podem ser feitas diretamente neste repositório.
