# DigiBook

**Tudo em um só lugar:** edital, videoaulas, resumos e jogo da memória de cada matéria. Seus dados ficam salvos neste aparelho.

🔗 **Demo online (GitHub Pages):** https://victorcoding-dev.github.io/digibook/  
📦 **Repositório:** https://github.com/VictorCoding-dev/digibook

---

## Sobre o Projeto

O **DigiBook** é uma aplicação web de estudos desenvolvida para centralizar a organização de disciplinas, leitura e importação de editais em PDF, videoaulas, resumos com formas e revisão por jogo da memória em uma única interface.

Toda a persistência de dados ocorre localmente no navegador do usuário por meio de `localStorage` e `IndexedDB`, permitindo o uso em computadores e tablets sem necessidade de backend próprio.

---

## Funcionalidades

- **Edital e Importação de PDF:** criação de matérias, organização de tópicos programáticos e extração/importação de conteúdo de editais com `pdf.js`.
- **Videoaulas:** organização e reprodução de aulas por matéria.
- **Resumos com Formas:** criação de anotações e esquemas visuais com elementos gráficos.
- **Jogo da memória:** dinâmica interativa para fixação de conteúdos.
- **Persistência local:** dados salvos diretamente no navegador (`localStorage` e `IndexedDB`).

---

## Estrutura de Arquivos

```text
digibook/
├── index.html         # Estrutura principal e carregamento dos scripts
├── style.css          # Estilos visuais, telas e responsividade
├── app.js             # Lógica da aplicação, armazenamento local, resumos, vídeos e jogo da memória
└── edital-parser.js   # Processamento e importação de editais em PDF via pdf.js
```

---

## Como Rodar Localmente

1. Clone o repositório:
   ```bash
   git clone https://github.com/VictorCoding-dev/digibook.git
   ```
2. Abra a pasta do projeto no **VS Code**.
3. Sirva os arquivos com um servidor local (como a extensão **Live Server**) e abra o `index.html` no navegador.

---

## Notas de Uso

- Como os dados ficam salvos no navegador de cada dispositivo, o que você cria no computador não sincroniza automaticamente com o tablet a menos que exporte/importe os dados manualmente.
- Após atualizar o código no GitHub Pages, caso algum dispositivo ainda exiba a versão antiga, basta forçar o recarregamento ou limpar o cache do site no navegador.
