import { useEffect, useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { PromoCard, usePromoImage } from './PromoCard';
import { PROMO_BUCKET, UTM_RULE_KEYS, fromMoscowInput, moscowInput, type PromoCampaign, type PromoKind, type PromoStats } from '@/lib/promo';

type Draft = Omit<PromoCampaign, 'id' | 'updated_at' | 'activated_at' | 'archived_at'>;
const empty: Draft = {
  name: '', title: '', subtitle: '', eyebrow: '', description: '', event_name: '', event_date: null,
  image_path: null, image_alt: '', primary_label: 'Познакомиться с клубом', primary_kind: 'club_intro',
  secondary_label: 'Записаться на бесплатную тренировку', secondary_kind: 'trial_training',
  starts_at: null, ends_at: null, delay_seconds: 20, scroll_percent: 40, frequency_hours: 24,
  priority: 0, audience: 'all', utm_rules: {}, yclid_rule: null, enabled: false,
};
const limits = { name: 120, eyebrow: 100, title: 160, subtitle: 160, event_name: 120, image_alt: 240 } as const;
const textFields = { name: 'Внутреннее название', eyebrow: 'Надпись над изображением', title: 'Заголовок',
  subtitle: 'Акцентный подзаголовок', event_name: 'Название события', image_alt: 'Описание изображения (alt)' } as const;
const numericFields = [
  ['delay_seconds', 'Задержка в секундах', 0, 3600], ['scroll_percent', 'Прокрутка в процентах', 1, 100],
  ['frequency_hours', 'Интервал между показами, часы', 1, 168], ['priority', 'Приоритет', -1000, 1000],
] as const;
const extensions = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' } as const;

function state(c: PromoCampaign) {
  if (c.archived_at) return 'Архивная';
  if (c.activated_at && c.ends_at && Date.parse(c.ends_at) <= Date.now()) return 'Завершена';
  if (!c.enabled) return c.activated_at ? 'Приостановлена' : 'Черновик';
  return c.starts_at && Date.parse(c.starts_at) > Date.now() ? 'Запланирована' : 'Активна';
}

function dateText(date: string | null) {
  return date ? new Intl.DateTimeFormat('ru-RU', {
    dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Moscow',
  }).format(new Date(date)) : '—';
}

function Thumbnail({ campaign }: { campaign: PromoCampaign }) {
  const photo = usePromoImage(campaign.image_path);
  return photo ? <img src={photo} alt={campaign.image_alt} className="h-14 w-24 rounded object-cover" /> : null;
}

function percent(a: number, b: number) {
  return b ? (100 * a / b).toLocaleString('ru-RU', { maximumFractionDigits: 1 }) + '%' : '—';
}

function Statistics({ counts }: { counts: PromoStats }) {
  const clicks = counts.primary_clicks + counts.secondary_clicks;
  return <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-sm sm:grid-cols-4">
    <dt>Показы</dt><dd>{counts.views}</dd><dt>Уникальные браузеры</dt><dd>{counts.unique_views}</dd>
    <dt>Закрытия</dt><dd>{counts.closes}</dd><dt>Открытия форм</dt><dd>{counts.form_opens}</dd>
    <dt>Клики по основной</dt><dd>{counts.primary_clicks}</dd><dt>Клики по дополнительной</dt><dd>{counts.secondary_clicks}</dd>
    <dt>Заявки</dt><dd>{counts.leads}</dd><dt>Знакомство / тренировка</dt><dd>{counts.club_intro} / {counts.trial_training}</dd>
    <dt>Из показа в заявку</dt><dd>{percent(counts.leads, counts.views)}</dd>
    <dt>Из клика в заявку</dt><dd>{percent(counts.leads, clicks)}</dd>
    {counts.sources.map(item => <div className="contents" key={item.source}><dt className="break-words">{item.source}</dt><dd>{item.leads}</dd></div>)}
  </dl>;
}

function Editor({ draft, update, imageFile, setImage, save, busy }: {
  draft: Draft; update: <K extends keyof Draft>(key: K, value: Draft[K]) => void;
  imageFile: File | null; setImage: (file: File | null) => void; save: (e: FormEvent) => void; busy: boolean;
}) {
  return <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
    {(Object.keys(textFields) as Array<keyof typeof textFields>).map(key => <label key={key} className="space-y-1">
      <span>{textFields[key]}</span>
      <Input value={draft[key]} required={key === 'name' || key === 'title'} maxLength={limits[key]}
        onChange={e => update(key, e.target.value)} />
    </label>)}
    <label className="space-y-1 sm:col-span-2">Описание
      <textarea className="block min-h-24 w-full rounded border bg-background p-2" maxLength={1400}
        value={draft.description} onChange={e => update('description', e.target.value)} />
    </label>
    <label>Изображение (JPEG, PNG или WebP, до 3 МиБ)
      <Input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => setImage(e.currentTarget.files?.[0] || null)} />
    </label>
    {(imageFile || draft.image_path) && <Button type="button" variant="outline"
      onClick={() => { setImage(null); update('image_path', null); }}>Убрать изображение</Button>}
    <label>Дата старта события
      <Input type="date" value={draft.event_date || ''} onChange={e => update('event_date', e.target.value || null)} />
    </label>
    {(['starts_at', 'ends_at'] as const).map(key => <label key={key}>
      {key === 'starts_at' ? 'Начало показа (МСК)' : 'Конец показа (МСК)'}
      <Input type="datetime-local" value={moscowInput(draft[key])} onChange={e => update(key, fromMoscowInput(e.target.value))} />
    </label>)}
    {numericFields.map(([key,label,min,max]) => <label key={key}>{label}
      <Input type="number" min={min} max={max} value={draft[key]} required onChange={e => update(key, Number(e.target.value))} />
    </label>)}
    {(['primary', 'secondary'] as const).map(cta => <fieldset className="grid gap-2 rounded border p-3" key={cta}>
      <legend>{cta === 'primary' ? 'Основная кнопка' : 'Дополнительная кнопка'}</legend>
      <label>Действие
        <select className="block w-full rounded border bg-background p-2" value={draft[`${cta}_kind`] || ''}
          onChange={e => update(`${cta}_kind`, (e.target.value || null) as PromoKind | null)}>
          <option value="">Отключена</option><option value="club_intro">Знакомство с клубом</option>
          <option value="trial_training">Пробная тренировка</option>
        </select>
      </label>
      <label>Текст кнопки
        <Input value={draft[`${cta}_label`]} required={!!draft[`${cta}_kind`]} maxLength={80}
          onChange={e => update(`${cta}_label`, e.target.value)} />
      </label>
    </fieldset>)}
    <label>Аудитория
      <select className="block w-full rounded border bg-background p-2" value={draft.audience}
        onChange={e => update('audience', e.target.value as Draft['audience'])}>
        <option value="all">Все посетители</option><option value="yandex">Яндекс Директ</option>
        <option value="unmarked">Без признаков рекламного трафика</option><option value="utm">Условия по UTM</option>
      </select>
    </label>
    {draft.audience === 'utm' && <>
      {UTM_RULE_KEYS.map(key => <label key={key}>{key} (значения через запятую)
        <Input key={key} defaultValue={draft.utm_rules[key]?.join(', ') || ''} maxLength={650}
          onChange={e => {
            const rules = { ...draft.utm_rules };
            const values = e.target.value.split(',').map(x => x.trim()).filter(Boolean);
            if (values.length) rules[key] = values; else delete rules[key];
            update('utm_rules', rules);
          }} />
      </label>)}
      <label>Наличие YCLID
        <select className="block w-full rounded border bg-background p-2" value={draft.yclid_rule === null ? '' : String(draft.yclid_rule)}
          onChange={e => update('yclid_rule', e.target.value === '' ? null : e.target.value === 'true')}>
          <option value="">Любое</option><option value="true">Есть</option><option value="false">Отсутствует</option>
        </select>
      </label>
    </>}
    <label className="flex items-center gap-2"><input type="checkbox" checked={draft.enabled}
      onChange={e => update('enabled', e.target.checked)} /> Включить показ</label>
    <Button type="submit" disabled={busy}>Сохранить кампанию</Button>
  </form>;
}

export function PromoAdmin() {
  const qc = useQueryClient();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [id, setId] = useState<string>();
  const [file, setFile] = useState<File | null>(null);
  const [fileUrl, setFileUrl] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<Draft | null>(null);
  const [mobile, setMobile] = useState(true);
  const [start, setStart] = useState(() => moscowInput(new Date(Date.now()-29*86400000).toISOString()).slice(0,10));
  const [end, setEnd] = useState(() => moscowInput(new Date().toISOString()).slice(0,10));
  useEffect(() => {
    if (!file) { setFileUrl(undefined); return; }
    const url = URL.createObjectURL(file);
    setFileUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  const campaigns = useQuery({
    queryKey: ['promo_campaigns'], queryFn: async () => {
      const { data, error } = await supabase.from('promo_campaigns').select('*').order('updated_at', { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });
  const stats = useQuery({
    queryKey: ['promo_stats', start, end], enabled: Boolean(start && end && start <= end),
    queryFn: async () => {
      const exclusiveEnd = new Date(Date.parse(end+'T00:00:00+03:00') + 86400000).toISOString();
      const { data, error } = await supabase.rpc('promo_stats', { p_start: start+'T00:00:00+03:00', p_end: exclusiveEnd });
      if (error) throw error;
      return data || [];
    },
  });
  function edit(c?: PromoCampaign, duplicate = false) {
    setId(c && !duplicate ? c.id : undefined);
    setFile(null);
    if (!c) { setDraft({ ...empty }); return; }
    const { id: _id, updated_at: _updated, activated_at: _activated, archived_at: _archived, ...input } = c;
    setDraft(duplicate ? { ...input, name: (input.name + ' (копия)').slice(0, 120), enabled: false } : input);
  }
  async function change(c: PromoCampaign, action: 'toggle' | 'archive') {
    if (busy) return;
    setBusy(true);
    try {
      const changes = action === 'archive' ? { enabled: false, archived_at: new Date().toISOString() } : { enabled: !c.enabled };
      const { error } = await supabase.from('promo_campaigns').update(changes).eq('id', c.id).select('id').single();
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ['promo_campaigns'] });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Проверьте период показа и активные кнопки');
    } finally { setBusy(false); }
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    if (!draft || busy) return;
    setBusy(true);
    try {
      const input = { ...draft };
      if (file) {
        const extension = extensions[file.type as keyof typeof extensions];
        if (!extension || !file.size || file.size > 3*1024*1024) throw new Error('Выберите JPEG, PNG или WebP размером до 3 МиБ');
        if (!input.image_alt.trim()) throw new Error('Введите описание изображения');
        const decoded = await createImageBitmap(file);
        decoded.close();
        const name = crypto.randomUUID() + '.' + extension;
        const { error } = await supabase.storage.from(PROMO_BUCKET).upload(name, file, { upsert: false });
        if (error) throw error;
        input.image_path = name;
        setDraft(input);
        setFile(null);
      }
      const query = id ? supabase.from('promo_campaigns').update(input).eq('id', id) : supabase.from('promo_campaigns').insert(input);
      const { error } = await query.select('id').single();
      if (error) throw error;
      await Promise.all([qc.invalidateQueries({ queryKey: ['promo_campaigns'] }),
        qc.invalidateQueries({ queryKey: ['promo_campaign_names'] })]);
      setDraft(null);
      toast.success('Кампания сохранена');
    } catch (error) {
      const message = (error as { message?: string } | null)?.message;
      toast.error(message || 'Кампания не сохранена');
    } finally { setBusy(false); }
  }

  return <section aria-labelledby="promo-admin-heading" className="space-y-4">
    <h2 id="promo-admin-heading" className="text-xl font-bold">Промокампании</h2>
    <div className="flex flex-wrap items-end gap-3">
      <Button onClick={() => edit()}>Создать</Button>
      <label>Статистика с (МСК)<Input type="date" value={start} onChange={e => setStart(e.target.value)} /></label>
      <label>По (включительно)<Input type="date" value={end} onChange={e => setEnd(e.target.value)} /></label>
    </div>
    <p className="text-sm text-muted-foreground">Конверсии рассчитаны по событиям, попавшим в выбранный период. Уникальность определяется по браузеру.</p>
    {campaigns.isError && <p role="alert">Список кампаний недоступен.</p>}
    {campaigns.isLoading && <p>Загрузка кампаний…</p>}
    {(stats.isError || !start || !end || start > end) && <p role="alert">Статистика недоступна. Проверьте даты периода.</p>}
    {draft && <div className="space-y-3 rounded border p-4">
      <h3 className="font-bold">{id ? 'Редактировать кампанию' : 'Новая кампания'}</h3>
      <Editor key={id ?? 'new'} draft={draft} update={(key,value) => setDraft(old => old && ({ ...old, [key]: value }))}
        imageFile={file} setImage={setFile} save={save} busy={busy} />
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => setPreview(draft)}>Предпросмотр</Button>
        <Button variant="ghost" disabled={busy} onClick={() => { setDraft(null); setFile(null); }}>Отмена</Button>
      </div>
    </div>}
    {campaigns.data?.map(c => {
      const counts = stats.data?.find(row => row.id === c.id);
      return <article key={c.id} className="space-y-3 rounded border p-4">
        <div className="flex flex-wrap items-center gap-3"><Thumbnail campaign={c} />
          <div><h3 className="font-bold">{c.name}</h3><p>{state(c)} · {dateText(c.starts_at)} – {dateText(c.ends_at)} МСК</p>
            <p className="text-sm text-muted-foreground">Изменена {dateText(c.updated_at)} МСК</p></div>
        </div>
        {counts && <Statistics counts={counts} />}
        <div className="flex flex-wrap gap-2">
          {!c.archived_at && <Button variant="outline" disabled={busy} onClick={() => edit(c)}>Редактировать</Button>}
          <Button variant="outline" onClick={() => { setFile(null); setPreview(c); }}>Предпросмотр</Button>
          <Button variant="outline" disabled={busy} onClick={() => edit(c, true)}>Дублировать</Button>
          {!c.archived_at && <>
            <Button variant="outline" disabled={busy} onClick={() => void change(c,'toggle')}>{c.enabled ? 'Отключить' : 'Включить'}</Button>
            <Button variant="outline" disabled={busy} onClick={() => void change(c,'archive')}>Архивировать</Button>
          </>}
        </div>
      </article>;
    })}
    <Dialog open={!!preview} onOpenChange={open => { if (!open) setPreview(null); }}>
      {preview && <DialogContent aria-describedby={undefined} className="max-h-[90dvh] w-[calc(100%-1rem)] max-w-3xl overflow-y-auto">
        <DialogTitle>Предпросмотр кампании</DialogTitle>
        <div className="flex gap-2"><Button type="button" variant={mobile ? 'default' : 'outline'} onClick={() => setMobile(true)}>Мобильный</Button>
          <Button type="button" variant={mobile ? 'outline' : 'default'} onClick={() => setMobile(false)}>Десктоп</Button></div>
        <div className={mobile ? 'mx-auto w-full max-w-[390px]' : 'w-full'}>
          <PromoCard offer={{ ...preview,id: 'preview' }} headingId="promo-editor-preview" imageOverride={fileUrl} />
        </div>
      </DialogContent>}
    </Dialog>
  </section>;
}
