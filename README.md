# DigiBook

**Tudo em um só lugar:** edital, videoaulas, resumos e jogo da memória de cada matéria.

<img width="1652" height="837" alt="Captura de Tela (150)" src="https://github.com/user-attachments/assets/b7c05bf1-40c5-4b89-9497-fc39f3e1bf67" />


🔗 **Demo online (GitHub Pages):** https://victorcoding-dev.github.io/digibook/ (Versão 1.0)
📦 **Repositório:** https://github.com/VictorCoding-dev/digibook

---

## Sobre o Projeto

O **DigiBook** é uma aplicação web para estudos desenvolvida para ajudar a organização de disciplinas, leitura e importação de editais em PDF, videoaulas, resumos e ferramentas para auxiliar o aprendizado ativo.

Toda a persistência de dados ocorre localmente no navegador do usuário por meio de `localStorage` e `IndexedDB`, permitindo o uso em computadores e tablets sem necessidade de backend próprio.

---

## Funcionalidades

- **Edital e Importação de PDF:** criação de matérias, organização de tópicos programáticos e extração/importação de conteúdo de editais com `pdf.js`.
- **Videoaulas:** organização e reprodução de aulas por matéria.
- **Resumos:** criação de anotações e esquemas visuais com elementos gráficos.
- **Jogo da memória:** dinâmica interativa para fixação de conteúdos.
- **Persistência local:** dados salvos diretamente no navegador (`localStorage` e `IndexedDB`).

---

## Como Rodar Localmente

1. Clone o repositório:
   ```bash
   git clone https://github.com/VictorCoding-dev/digibook.git
   ```
2. Abra a pasta do projeto no **VS Code**.
3. Execute o projeto (com a extensão **Live Server**) e abra o `index.html` no navegador.

---

## Notas de Uso

- Como os dados ficam salvos no navegador de cada dispositivo, o que você cria no computador não sincroniza automaticamente com o tablet a menos que exporte/importe os dados manualmente.
- Caso o site receber alguma atualização e o dispositivo ainda exiba a versão antiga, basta forçar o recarregamento ou limpar o cache do site no navegador.
