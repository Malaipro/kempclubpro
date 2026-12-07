// Шесть уровней Пирамиды КЭМП. Порядок строго снизу вверх: первый — основание, последний — вершина.
export const V2_PYRAMID_LEVELS = [
  {
    id: 'environment',
    title: 'Окружение',
    meaning: 'Люди и среда, которые влияют на наши решения и привычки.',
    example:
      'Регулярно находиться среди мужчин, которые тренируются, выполняют обязательства и поддерживают друг друга.',
  },
  {
    id: 'behavior',
    title: 'Поведение',
    meaning: 'Конкретные действия, через которые человек начинает менять привычный образ жизни.',
    example: 'Прийти на тренировку в 06:00, даже когда хочется остаться дома.',
  },
  {
    id: 'capabilities',
    title: 'Способности',
    meaning: 'Навыки, развивающиеся через практику, обучение и преодоление трудностей.',
    example:
      'Сохранять самообладание под нагрузкой, осваивать техники единоборств и принимать решения в сложных ситуациях.',
  },
  {
    id: 'values',
    title: 'Убеждения и ценности',
    meaning: 'Внутренние принципы, которые определяют выбор мужчины.',
    example:
      'Перейти от установки «у меня нет времени» к ответственности за собственные приоритеты.',
  },
  {
    id: 'identity',
    title: 'Идентичность',
    meaning: 'Представление мужчины о себе и о том, каким человеком он становится.',
    example:
      'Воспринимать дисциплину не как временный эксперимент, а как часть своего образа жизни.',
  },
  {
    id: 'mission',
    title: 'Миссия',
    meaning: 'Ради чего мужчина развивается и какой вклад хочет оставить.',
    example:
      'Сформулировать, каким мужчиной, отцом, руководителем или наставником он хочет быть.',
  },
] as const;

/* Объёмная модель: шесть усечённых ярусов квадратной пирамиды, спроецированных
   под фиксированным углом — слегка сверху и справа. Единица = половина ширины основания. */
const HALF = [1, 0.855, 0.71, 0.565, 0.42, 0.275]; // половина ширины низа каждого яруса
const LEDGE = 0.03; // верх яруса шире низа следующего: видимая полка
const TIER = 0.27; // высота яруса
// Наклон граней общий для всех ярусов; вершина сходится в точку на центральной оси с тем же наклоном.
const SLOPE = (HALF[0] - HALF[1] - LEDGE) / TIER;
const TOP_TIER = HALF[HALF.length - 1] / SLOPE;
const GAP = 0.035; // зазор с подсветкой
const YAW = (16 * Math.PI) / 180;
const PITCH = (9 * Math.PI) / 180;
const DISTANCE = 9;
const SCALE = 400;
const PAD = 46;
const PULL = 0.16; // насколько ярус выдвигается к зрителю

type Point = [number, number];

const project = (x: number, y: number, z: number): Point => {
  const x1 = x * Math.cos(YAW) - z * Math.sin(YAW);
  const z1 = x * Math.sin(YAW) + z * Math.cos(YAW);
  const y2 = y * Math.cos(PITCH) - z1 * Math.sin(PITCH);
  const z2 = y * Math.sin(PITCH) + z1 * Math.cos(PITCH);
  const k = DISTANCE / (DISTANCE - z2);
  return [x1 * k * SCALE, -y2 * k * SCALE];
};

const round = (value: number) => Math.round(value * 10) / 10;

/** Геометрия Пирамиды в координатах SVG. tiers[0] — основание. */
export const v2PyramidGeometry = () => {
  const count = HALF.length;
  let y0 = 0;
  const raw = HALF.map((b, index) => {
    const apex = index === count - 1;
    const a = apex ? 0 : HALF[index + 1] + LEDGE;
    const y1 = y0 + (apex ? TOP_TIER : TIER);
    const at = (f: number) => ({ y: y0 + (y1 - y0) * f, w: b + (a - b) * f });
    const labelAt = at(apex ? 0.27 : 0.5);
    const widthAt = at(apex ? 0.4 : 0.5);
    const tier = {
      FBL: project(-b, y0, b), FBR: project(b, y0, b), BBR: project(b, y0, -b),
      FTL: project(-a, y1, a), FTR: project(a, y1, a), BTR: project(a, y1, -a), BTL: project(-a, y1, -a),
      center: project(0, labelAt.y, labelAt.w),
      spanL: project(-widthAt.w, widthAt.y, widthAt.w),
      spanR: project(widthAt.w, widthAt.y, widthAt.w),
      pulled: project(0, labelAt.y, labelAt.w + PULL),
    };
    y0 = y1 + GAP;
    return tier;
  });

  const corners = raw.flatMap((t) => [t.FBL, t.FBR, t.BBR, t.FTL, t.FTR, t.BTR, t.BTL]);
  const minX = Math.min(...corners.map((p) => p[0])) - PAD;
  const minY = Math.min(...corners.map((p) => p[1])) - PAD;
  const width = Math.max(...corners.map((p) => p[0])) + PAD - minX;
  const height = Math.max(...corners.map((p) => p[1])) + PAD * 1.6 - minY;
  const move = (p: Point): Point => [round(p[0] - minX), round(p[1] - minY)];
  const path = (...points: Point[]) => points.map((p) => move(p).join(',')).join(' ');

  const tiers = raw.map((t) => {
    const [cx, cy] = move(t.center);
    const dx = t.FBR[0] - t.FBL[0];
    const dy = t.FBR[1] - t.FBL[1];
    const length = Math.hypot(dx, dy);
    return {
      front: path(t.FBL, t.FBR, t.FTR, t.FTL),
      side: path(t.FBR, t.BBR, t.BTR, t.FTR),
      top: path(t.FTL, t.FTR, t.BTR, t.BTL),
      glow: path(t.FBL, t.FBR, t.BBR),
      edge: path(t.FTL, t.FTR, t.BTR),
      corner: path(t.FTR, t.FBR),
      outline: path(t.FBL, t.FTL, t.BTL, t.BTR, t.BBR, t.FBR),
      frontWidth: round(length), // ширина низа передней грани
      // наклон левого ребра передней грани и правого ребра боковой: сдвиг по x на единицу высоты
      leftLean: (t.FTL[0] - t.FBL[0]) / (t.FBL[1] - t.FTL[1]),
      rightLean: (t.BBR[0] - t.BTR[0]) / (t.BBR[1] - t.BTR[1]),
      tipX: move(t.FTL)[0],
      silhouette: [move(t.FBL)[0], move(t.BBR)[0]] as const,
      baseY: move(t.FBL)[1],
      label: {
        x: cx, y: cy,
        ux: round(dx / length * 1000) / 1000, uy: round(dy / length * 1000) / 1000,
        width: round(t.spanR[0] - t.spanL[0]),
        height: round(Math.abs(t.FBL[1] - t.FTL[1])),
      },
      pull: { dx: round(t.pulled[0] - t.center[0]), dy: round(t.pulled[1] - t.center[1]) },
    };
  });

  return { width: round(width), height: round(height), tiers };
};
