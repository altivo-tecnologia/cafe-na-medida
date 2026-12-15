// Coordenadas no espaço do SVG. O punho é a origem da chaleira.
const rest = { x: 78, y: 69, angle: 0 };
const cycle = 2600;
function pourPose(t: number) {
  const phase = (t * 2 * Math.PI) / cycle;
  return {
    x: 85 - 7 * Math.cos(phase),
    y: 53 - 3 * Math.sin(phase),
    angle: 12,
  };
}

// Interseção dos círculos do braço e antebraço. A solução inferior
// mantém o cotovelo para baixo tanto no repouso quanto no alcance máximo.
const shoulder = { x: 60, y: 66 };
const upperArm = 18;
function armPose({ x, y, angle }: typeof rest) {
  const dx = x - shoulder.x,
    dy = y - shoulder.y;
  const length = Math.hypot(dx, dy);
  // Ao recolher a chaleira, o antebraço gira em profundidade.
  const reach = Math.min(1, Math.max(0, (length - 18) / 16));
  const forearm = 15.5 + 4.5 * reach;
  const along = (upperArm ** 2 - forearm ** 2 + length ** 2) / (2 * length);
  const offset = Math.sqrt(Math.max(0, upperArm ** 2 - along ** 2));
  const elbowX = shoulder.x + (along * dx - offset * dy) / length;
  const elbowY = shoulder.y + (along * dy + offset * dx) / length;
  const a = (angle * Math.PI) / 180;
  return {
    elbowX,
    elbowY,
    forearm,
    forearmAngle: (Math.atan2(y - elbowY, x - elbowX) * 180) / Math.PI,
    reach,
    tipX: x + 49 * Math.cos(a) + 14 * Math.sin(a),
    tipY: y + 49 * Math.sin(a) - 14 * Math.cos(a),
  };
}

export function createBarista(svg: SVGSVGElement) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const head = svg.querySelector('#barista-head')!;
  const kettle = svg.querySelector('#kettle')!;
  const upper = svg.querySelector('#upper-arm')!;
  const skin = svg.querySelector('#upper-skin')!;
  const fabric = svg.querySelector('#fabric')!;
  const fold = svg.querySelector('#fold')!;
  const hem = svg.querySelector('#hem')!;
  const forearm = svg.querySelector('#forearm')!;
  const forearmOutline = svg.querySelector('#forearm-outline')!;
  const stream = svg.querySelector('#stream')!;
  const spot = stream.querySelector('ellipse')!;
  const lines = stream.querySelectorAll('path');
  let pose = rest,
    frame = 0,
    pouring = false;

  function drawArm(joint: ReturnType<typeof armPose>) {
    const { elbowX, elbowY, forearmAngle, reach } = joint;
    // Eixos locais da manga. A barra recua com a flexão e mantém
    // uma pequena curva em torno do braço.
    const u = (elbowX - shoulder.x) / upperArm,
      v = (elbowY - shoulder.y) / upperArm;
    const point = (along: number, across: number) =>
      `${shoulder.x + u * along - v * across} ${shoulder.y + v * along + u * across}`;
    const edge = 10 + 2 * reach;
    const top = point(edge, -5.9),
      bottom = point(edge, 5.9);
    const arm = `M${point(6, 0)} L${elbowX} ${elbowY}`;
    upper.setAttribute('d', arm);
    skin.setAttribute('d', arm);
    fabric.setAttribute(
      'd',
      `M55 59 Q${point(5, -8)} ${top} Q${point(edge + 2, 0)} ${bottom} Q${point(3, 7.5)} 55 71Z`,
    );
    fold.setAttribute(
      'd',
      `M55 71 Q${point(4, 6)} ${point(edge, 3)} L${bottom} Q${point(3, 7.5)} 55 71Z`,
    );
    hem.setAttribute(
      'd',
      `M${top} Q${point(edge + 2, 0)} ${bottom} L${point(edge - 2.5, 6)} Q${point(edge - 0.5, 0)} ${point(edge - 2.5, -6)}Z`,
    );
    const transform = `translate(${elbowX} ${elbowY}) rotate(${forearmAngle}) scale(${joint.forearm / 16} 1)`;
    forearm.setAttribute('transform', transform);
    forearmOutline.setAttribute('transform', transform);
  }

  function draw(next: typeof rest, flow: boolean) {
    pose = next;
    const { x, y, angle } = pose;
    head.setAttribute('transform', `translate(-4 0) rotate(${angle * 0.25} 48 58)`);
    const joint = armPose(pose);
    const { tipX, tipY } = joint;
    drawArm(joint);
    kettle.setAttribute('transform', `translate(${x} ${y}) rotate(${angle})`);
    stream.setAttribute('visibility', flow ? 'visible' : 'hidden');
    if (!flow) return;
    const surface = 71 + (y - 53) * 0.95;
    const jet = `M${tipX} ${tipY} q2 5 1 ${surface - tipY}`;
    for (const line of lines) line.setAttribute('d', jet);
    spot.setAttribute('cx', String(tipX + 1));
    spot.setAttribute('cy', String(surface));
  }

  function move(on: boolean, instant = false) {
    cancelAnimationFrame(frame);
    pouring = on;
    if (reduced.matches || instant) {
      draw(on ? pourPose(0) : rest, on);
      return;
    }
    const start = performance.now(),
      from = pose;
    const duration = on ? 440 : 540;
    function animate(now: number) {
      const t = Math.max(0, now - start);
      const u = Math.min(1, t / duration);
      const blend = u * u * (3 - 2 * u);
      const target = on ? pourPose(t - duration) : rest;
      const interpolate = (key: keyof typeof rest) => from[key] + blend * (target[key] - from[key]);
      draw(
        {
          x: interpolate('x'),
          y: interpolate('y'),
          angle: interpolate('angle'),
        },
        on && u >= 0.8,
      );
      if (on || u < 1) frame = requestAnimationFrame(animate);
    }
    animate(start);
  }
  reduced.addEventListener('change', () => move(pouring));
  draw(rest, false);
  return move;
}
