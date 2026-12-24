const table = (grid) => `<table>${Array.from({ length: 9 }, (_, r) =>
  `<tr>${grid.slice(r * 9, r * 9 + 9).map((v) => `<td>${v || ''}</td>`).join('')}</tr>`).join('')}</table>`;

const page = (title, games, key) => `<section class="sheet-page n${games.length}"><h2>${title}</h2><div>${
  games.map((g, i) => `<figure><figcaption>${i + 1}</figcaption>${table(g[key])}</figure>`).join('')}</div></section>`;

export function printGames(target, games, levelLabel, withSolutions) {
  target.innerHTML = page(`Sudoku, ${levelLabel}`, games, 'puzzle')
    + (withSolutions ? page('Çözümler', games, 'solution') : '');
  window.print();
}
