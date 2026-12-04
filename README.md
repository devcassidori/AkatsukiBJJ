<div align="center">

<img src="assets/cloud.svg" width="110" alt="Nuvem da Akatsuki" />

# Akatsuki BJJ

**Landing page para uma academia de Jiu-Jitsu Brasileiro inspirada na Akatsuki: interativa e cheia de efeitos.**

Sharingan 3D em WebGL · Amaterasu no cursor · transições com corvos · origamis de papel · 100% responsivo

![Hero](docs/screenshots/01-hero-desktop.jpg)

</div>

---

## ✨ Destaques

| Efeito | Como funciona |
|---|---|
| **Sharingan 3D** | Esfera em Three.js com *shader* procedural: íris com fibras, 3 tomoe girando e um olhar que segue o ponteiro (ou o giroscópio no celular). |
| **Amaterasu no cursor** | Quando o cursor entra na área do olho, a kunai pega fogo negro. As chamas são um *shader* WebGL (fbm com domain warp) e as brasas e a fumaça são desenhadas em canvas 2D. |
| **Mangekyō Sharingan** | Com o Amaterasu ativo, o olho vira o Mangekyō de Itachi: as 3 lâminas crescem do centro, aparecem veias vermelhas no branco do olho e gotas de sangue carmesim (estilo anime chapado) pingam. |
| **Transição com corvos** | Ao clicar em um link do menu, um bando de corvos cobre a tela e a página troca de seção no pico da escuridão, no estilo do Itachi. |
| **Tsurus de origami** | Três aves de papel atravessam a tela em formação, em intervalos aleatórios. |
| **Botão "voltar ao topo"** | Um Sharingan que alterna entre os Mangekyō de Itachi, Obito, Sasuke e Shisui e mostra o progresso da rolagem num anel. |
| **Cursor de kunai** | Cursor personalizado em SVG, com uma versão própria para links e botões. |
| **Menu mobile em tela cheia** | Abre num círculo que cresce a partir do botão. Os links entram em sequência, o hambúrguer vira um ✕, a página de fundo não rola e o Esc fecha o menu. |

Também traz letreiros rolantes, títulos que se montam letra por letra, contadores animados, uma imagem com "lanterna" que revela a equipe, cartões de faixa com inclinação 3D e um formulário de recrutamento.

## 📸 Prints

### Amaterasu → Mangekyō Sharingan
![Amaterasu ativa o Mangekyō](docs/screenshots/02-amaterasu-mangekyou.jpg)

### Seções
| Organização | Hierarquia das Faixas |
|---|---|
| ![Organização](docs/screenshots/03-organizacao.jpg) | ![Faixas](docs/screenshots/04-faixas.jpg) |

| Pergaminho de Jutsus | Missões da Semana |
|---|---|
| ![Jutsus](docs/screenshots/05-jutsus.jpg) | ![Horários](docs/screenshots/06-horarios.jpg) |

| Planos | Recrutamento |
|---|---|
| ![Planos](docs/screenshots/07-planos.jpg) | ![Recrutamento](docs/screenshots/08-recrutamento.jpg) |

### Mobile
<p align="center">
  <img src="docs/screenshots/09-mobile-hero.jpg" width="300" alt="Hero no celular" />
  &nbsp;&nbsp;
  <img src="docs/screenshots/10-mobile-menu.jpg" width="300" alt="Menu mobile em tela cheia" />
</p>

## 🛠️ Tecnologias

- **HTML, CSS e JavaScript puros**, sem build e sem framework
- **[Three.js](https://threejs.org/) 0.170**, carregado por *import map* via unpkg, para o Sharingan 3D
- **WebGL (GLSL)** nos shaders do olho, do Mangekyō e do fogo negro
- **Canvas 2D** para corvos, origamis, brasas e partículas
- Fontes: *Bebas Neue*, *Rajdhani* e *Noto Serif JP* (Google Fonts)

## 📁 Estrutura

```
├── index.html              # página, estilos e scripts de interface
├── js/
│   ├── sharingan.js        # Sharingan / Mangekyō 3D, veias e gotas de sangue
│   └── amaterasu-cursor.js # fogo negro na kunai
├── assets/
│   ├── cloud.svg           # nuvem da Akatsuki (logo)
│   ├── kunai.svg           # cursor
│   ├── kunai-hover.svg     # cursor em links e botões
│   └── akatsuki-team.webp  # arte da equipe
└── docs/screenshots/       # prints deste README
```

## 🚀 Rodando localmente

O Sharingan usa módulos ES, então abra o site por um servidor local e não direto pelo arquivo:

```bash
git clone https://github.com/devcassidori/AkatsukiBJJ.git
cd AkatsukiBJJ
python -m http.server 5517
```

Depois acesse **http://localhost:5517**.

> Qualquer servidor estático serve: `npx serve`, a extensão Live Server do VS Code, etc.

## ♿ Acessibilidade e desempenho

- Respeita `prefers-reduced-motion`: animações e transições são desligadas.
- Em telas de toque, o fogo do cursor é desativado e tocar no olho faz o Sharingan sangrar.
- O loader nunca prende o visitante: some em no máximo 4,5 s, mesmo com a rede lenta.
- O render 3D pausa quando o olho sai da tela ou quando a aba fica oculta.
- Foco visível para quem navega pelo teclado.

## ⚠️ Aviso

Projeto de fã, sem fins comerciais. *Naruto*, a Akatsuki e o Sharingan pertencem a Masashi Kishimoto, Shueisha e Studio Pierrot. A academia, os preços e os contatos do site são fictícios.

---

<div align="center">

Desenvolvido por <a href="https://cassidori.dev" target="_blank">cassidori.dev</a>

</div>
