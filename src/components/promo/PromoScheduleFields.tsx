import { Input } from '@/components/ui/input';
import { describePromoSchedule, fromMoscowInput, moscowInput, type PromoCampaign, type PromoTrigger } from '@/lib/promo';

export type PromoDraft = Omit<PromoCampaign, 'id' | 'updated_at' | 'activated_at' | 'archived_at'>;
export type UpdatePromoDraft = (change: Partial<PromoDraft>) => void;

export const promoSelectClass = 'block min-h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';
export const promoFieldClass = 'grid content-start gap-1.5 text-sm font-medium text-card-foreground';
export const promoHintClass = 'text-sm font-normal text-muted-foreground';

const delays = new Map([[5, '5 секунд'], [10, '10 секунд'], [20, '20 секунд'], [30, '30 секунд'],
  [60, '1 минута'], [120, '2 минуты'], [180, '3 минуты'], [300, '5 минут']]);
const depths = new Map([[25, '25% · четверть страницы'], [40, '40% · почти половина страницы'],
  [50, '50% · половина страницы'], [75, '75% · три четверти страницы'], [100, '100% · конец страницы']]);
const intervals = new Map([[24, 'Один раз в сутки'], [72, 'Один раз в три дня'], [168, 'Один раз в неделю']]);

export function PromoScheduleFields({ draft, change }: { draft: PromoDraft; change: UpdatePromoDraft }) {
  const intervalValue = draft.frequency_mode === 'interval' ? String(draft.frequency_hours) : draft.frequency_mode;
  const priority = Math.sign(draft.priority);
  return <div className="grid gap-4 sm:grid-cols-2">
    {(['starts_at', 'ends_at'] as const).map(key => <label key={key} className={promoFieldClass}>
      <span>{key === 'starts_at' ? 'Начало показа (МСК)' : 'Окончание показа (МСК)'}</span>
      <Input className="text-foreground" type="datetime-local" value={moscowInput(draft[key])}
        onChange={e => change({ [key]: fromMoscowInput(e.target.value) })} />
      <span className={promoHintClass}>{key === 'starts_at' ? 'С этого момента предложение активно.' : 'После этого момента предложение скрывается.'}</span>
    </label>)}
    <label className={promoFieldClass}>
      <span>Когда показывать</span>
      <select className={promoSelectClass} value={draft.trigger_mode} onChange={e => {
        const trigger_mode = e.target.value as PromoTrigger;
        change({ trigger_mode, ...(draft.delay_seconds === 0 && trigger_mode === 'delay' ? { delay_seconds: 20 } : {}) });
      }}>
        <option value="immediate">Сразу при входе</option>
        <option value="delay">Через определённое время</option>
        <option value="scroll">После прокрутки страницы</option>
        <option value="either">По времени или прокрутке</option>
      </select>
    </label>
    <label className={promoFieldClass}>
      <span>Частота показа</span>
      <select className={promoSelectClass} value={intervalValue} onChange={e => {
        const value = e.target.value;
        if (value === 'visit' || value === 'campaign') change({ frequency_mode: value });
        else change({ frequency_mode: 'interval', frequency_hours: Number(value) });
      }}>
        <option value="visit">Один раз за посещение</option>
        {[...intervals].map(([hours, label]) => <option key={hours} value={hours}>{label}</option>)}
        <option value="campaign">Один раз за кампанию</option>
        {draft.frequency_mode === 'interval' && !intervals.has(draft.frequency_hours) &&
          <option value={draft.frequency_hours}>Текущий интервал · {draft.frequency_hours} ч</option>}
      </select>
      <span className={promoHintClass}>Ограничение для одного браузера. Одно посещение длится до закрытия вкладки, в том числе при её перезагрузке.</span>
    </label>
    {(draft.trigger_mode === 'delay' || draft.trigger_mode === 'either') && <label className={promoFieldClass}>
      <span>Задержка</span>
      <select className={promoSelectClass} value={draft.delay_seconds}
        onChange={e => change({ delay_seconds: Number(e.target.value) })}>
        {[...delays].map(([seconds, label]) => <option key={seconds} value={seconds}>{label}</option>)}
        {!delays.has(draft.delay_seconds) && <option value={draft.delay_seconds}>Текущая задержка · {draft.delay_seconds} сек</option>}
      </select>
    </label>}
    {(draft.trigger_mode === 'scroll' || draft.trigger_mode === 'either') && <label className={promoFieldClass}>
      <span>Глубина прокрутки</span>
      <select className={promoSelectClass} value={draft.scroll_percent}
        onChange={e => change({ scroll_percent: Number(e.target.value) })}>
        {[...depths].map(([percent, label]) => <option key={percent} value={percent}>{label}</option>)}
        {!depths.has(draft.scroll_percent) && <option value={draft.scroll_percent}>Текущая глубина · {draft.scroll_percent}%</option>}
      </select>
      <span className={promoHintClass}>Доля страницы, которую нужно прокрутить.</span>
    </label>}
    <label className={promoFieldClass}>
      <span>Приоритет</span>
      <select className={promoSelectClass} value={priority} onChange={e => change({ priority: Number(e.target.value) })}>
        <option value="1">Высокий</option><option value="0">Обычный</option><option value="-1">Низкий</option>
      </select>
      <span className={promoHintClass}>Определяет, какую кампанию показать, если посетителю подходят несколько предложений.</span>
    </label>
    <label className="flex items-start gap-2 self-center text-sm font-medium text-card-foreground">
      <input type="checkbox" className="mt-0.5 accent-primary" checked={draft.enabled}
        onChange={e => change({ enabled: e.target.checked })} /> Включить показ
    </label>
    <p className="rounded-md border border-border bg-muted p-3 text-sm text-foreground sm:col-span-2" aria-live="polite">
      {describePromoSchedule(draft)}
    </p>
  </div>;
}
