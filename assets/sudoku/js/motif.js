// Her 3×3 kutunun altındaki çini karosu. Köşe ve kenar parçaları komşu karoda
// tamamlanır; dokuz karo yan yana gelince kesintisiz bir pano olur.

const ring = (count, start, shape) =>
  Array.from({ length: count }, (_, i) => `<g transform="rotate(${start + (360 / count) * i})">${shape}</g>`).join('');

const petal = (from, to, width, cls) => {
  const mid = (from + to) / 2;
  return `<path class="${cls}" d="M0 ${-from}C${width} ${-mid + 6} ${width * 0.8} ${-to + 14} 0 ${-to}C${-width * 0.8} ${-to + 14} ${-width} ${-mid + 6} 0 ${-from}Z"/>`;
};

const tulip = `
  <path class="m-line" d="M0-62V-88"/>
  <path class="m-red" d="M0-134C5-124 7-112 5-98L0-88L-5-98C-7-112-5-124 0-134Z"/>
  <path class="m-red" d="M17-130C20-112 16-96 0-88C8-100 10-114 17-130Z"/>
  <path class="m-red" d="M-17-130C-20-112-16-96 0-88C-8-100-10-114-17-130Z"/>`;

const saz = `
  <path class="m-turq" d="M12-64C40-70 52-92 47-120C32-108 14-94 12-64Z"/>
  <path class="m-turq" d="M-12-64C-40-70-52-92-47-120C-32-108-14-94-12-64Z"/>
  <path class="m-vein" d="M15-68C30-80 40-96 45-114M-15-68C-30-80-40-96-45-114"/>`;

const medallion = `
  ${ring(8, 0, petal(18, 62, 21, 'm-blue'))}
  ${ring(8, 0, petal(26, 50, 9, 'm-glaze'))}
  ${ring(8, 22.5, petal(12, 38, 9, 'm-turq'))}
  <circle class="m-red" r="13"/><circle class="m-glaze" r="5"/>`;

const corner = `
  ${ring(12, 15, petal(20, 58, 13, 'm-blue'))}
  ${ring(12, 0, petal(14, 34, 7, 'm-turq'))}
  <circle class="m-red" r="12"/><circle class="m-glaze" r="4.5"/>
  ${ring(4, 45, '<path class="m-line" d="M0-58V-74"/><circle class="m-red" cy="-79" r="6"/>')}`;

const CORNERS = [[0, 0], [300, 0], [0, 300], [300, 300]];

export const tileSvg = () => `
  <svg class="motif" viewBox="0 0 300 300" aria-hidden="true" focusable="false">
    <g transform="translate(150 150)">${ring(4, 0, saz + tulip)}${medallion}</g>
    ${CORNERS.map(([x, y]) => `<g transform="translate(${x} ${y})">${corner}</g>`).join('')}
  </svg>`;
