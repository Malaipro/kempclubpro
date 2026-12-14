import { useEffect, useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PromoScheduleFields, promoSelectClass, promoFieldClass, promoHintClass, type PromoDraft as Draft, type UpdatePromoDraft } from './PromoScheduleFields';
import { PromoCard, usePromoImage } from './PromoCard';
import { PROMO_BUCKET, UTM_RULE_KEYS, moscowInput, type PromoCampaign, type PromoKind, type PromoStats } from '@/lib/promo';

const empty: Draft = {
  name: '', title: '', subtitle: '', eyebrow: '', description: '', event_name: '', event_date: null,
  image_path: null, image_alt: '', primary_label: 'Познакомиться с клубом', primary_kind: 'club_intro',
  secondary_label: 'Записаться на бесплатную тренировку', secondary_kind: 'trial_training',
  trigger_mode: 'either', frequency_mode: 'interval', starts_at: null, ends_at: null, delay_seconds: 20, scroll_percent: 40, frequency_hours: 24,
  priority: 0, audience: 'all', utm_rules: {}, yclid_rule: null, enabled: false,
};
const limits = { name: 120, eyebrow: 100, title: 160, subtitle: 160, event_name: 120 } as const;
const textFields = { name: 'Внутреннее название', eyebrow: 'Надпись над изображением', title: 'Заголовок',
  subtitle: 'Акцентный подзаголовок', event_name: 'Название события' } as const;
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
  return photo ? <img src={photo} alt={campaign.image_alt.trim()} className="h-14 w-24 rounded object-cover" /> : null;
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

function Editor({ draft, change, imageFile, setImage, save, busy, analytics }: {
  draft: Draft; change: UpdatePromoDraft; imageFile: File | null; setImage: (file: File | null) => void;
  save: (e: FormEvent) => void; busy: boolean; analytics: React.ReactNode;
}) {
  return <form onSubmit={save} className="space-y-4">
    <Tabs defaultValue="creative">
      <TabsList aria-label="Разделы редактора" className="grid h-auto w-full grid-cols-2 gap-1 sm:grid-cols-4">
        <TabsTrigger className="min-w-0 whitespace-normal" value="creative">Оформление</TabsTrigger>
        <TabsTrigger className="min-w-0 whitespace-normal" value="schedule">Расписание и показ</TabsTrigger>
        <TabsTrigger className="min-w-0 whitespace-normal" value="audience">Аудитория и реклама</TabsTrigger>
        <TabsTrigger className="min-w-0 whitespace-normal" value="analytics">Аналитика</TabsTrigger>
      </TabsList>
      <TabsContent value="creative" className="grid gap-4 pt-2 sm:grid-cols-2">
        {(Object.keys(textFields) as Array<keyof typeof textFields>).map(key => <label key={key} className={promoFieldClass}>
          <span>{textFields[key]}</span>
          <Input className="text-foreground" value={draft[key]} maxLength={limits[key]} onChange={e => change({ [key]: e.target.value })} />
        </label>)}
        <label className={promoFieldClass}>
          <span>Дата старта события</span>
          <Input className="text-foreground" type="date" value={draft.event_date || ''} onChange={e => change({ event_date: e.target.value || null })} />
          <span className={promoHintClass}>Дата, которую увидит посетитель в предложении.</span>
        </label>
        <label className={promoFieldClass}>
          <span>Изображение (JPEG, PNG или WebP, до 3 МиБ)</span>
          <Input className="text-foreground" type="file" accept="image/jpeg,image/png,image/webp" onChange={e => setImage(e.currentTarget.files?.[0] || null)} />
          {imageFile && <span className={promoHintClass}>{imageFile.name}</span>}
        </label>
        {(imageFile || draft.image_path) && <Button type="button" variant="outline" className="justify-self-start"
          onClick={() => { setImage(null); change({ image_path: null }); }}>Убрать изображение</Button>}
        <label className={promoFieldClass + ' sm:col-span-2'}>
          <span>Основной текст предложения</span>
          <span className={promoHintClass}>Отображается под заголовком и акцентным подзаголовком</span>
          <textarea className={promoSelectClass + ' min-h-24'} maxLength={1400}
            value={draft.description} onChange={e => change({ description: e.target.value })} />
        </label>
        {(['primary', 'secondary'] as const).map(cta => <fieldset className="grid min-w-0 gap-3 rounded-md border border-border p-3" key={cta}>
          <legend className="px-1 text-sm font-semibold">{cta === 'primary' ? 'Основная кнопка' : 'Дополнительная кнопка'}</legend>
          <label className={promoFieldClass}>
            <span>Действие</span>
            <select className={promoSelectClass} value={draft[`${cta}_kind`] || ''}
              onChange={e => change({ [`${cta}_kind`]: (e.target.value || null) as PromoKind | null })}>
              <option value="">Отключена</option><option value="club_intro">Знакомство с клубом</option>
              <option value="trial_training">Пробная тренировка</option>
            </select>
          </label>
          {draft[`${cta}_kind`] && <label className={promoFieldClass}>
            <span>Текст кнопки</span>
            <Input className="text-foreground" value={draft[`${cta}_label`]} maxLength={80} onChange={e => change({ [`${cta}_label`]: e.target.value })} />
          </label>}
        </fieldset>)}
        <details className="rounded-md border border-border p-3 sm:col-span-2">
          <summary className="cursor-pointer text-sm font-semibold">Дополнительные настройки</summary>
          <label className={promoFieldClass + ' mt-3'}>
            <span>Описание изображения (alt)</span>
            <Input className="text-foreground" value={draft.image_alt} maxLength={240}
              onChange={e => change({ image_alt: e.target.value })} />
            <span className={promoHintClass}>Укажите, если изображение добавляет смысл. Для декоративного фото оставьте поле пустым.</span>
          </label>
        </details>
      </TabsContent>
      <TabsContent value="schedule" className="pt-2"><PromoScheduleFields draft={draft} change={change} /></TabsContent>
      <TabsContent value="audience" className="space-y-4 pt-2">
        <label className={promoFieldClass}>
          <span>Аудитория</span>
          <select className={promoSelectClass} value={draft.audience}
            onChange={e => change({ audience: e.target.value as Draft['audience'] })}>
            <option value="all">Все посетители публичного сайта</option><option value="yandex">Яндекс Директ</option>
            <option value="unmarked">Без признаков рекламного трафика</option><option value="utm">Условия по UTM</option>
          </select>
        </label>
        {draft.audience === 'utm' && <details className="rounded-md border border-border p-3">
          <summary className="cursor-pointer text-sm font-semibold">Дополнительные настройки</summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {UTM_RULE_KEYS.map(key => <label key={key} className={promoFieldClass}>
              <span>{key} (значения через запятую)</span>
              <Input className="text-foreground" defaultValue={draft.utm_rules[key]?.join(', ') || ''} maxLength={650}
                onChange={e => {
                  const rules = { ...draft.utm_rules };
                  const values = e.target.value.split(',').map(x => x.trim()).filter(Boolean);
                  if (values.length) rules[key] = values; else delete rules[key];
                  change({ utm_rules: rules });
                }} />
            </label>)}
            <label className={promoFieldClass}>
              <span>Наличие YCLID</span>
              <select className={promoSelectClass} value={draft.yclid_rule === null ? '' : String(draft.yclid_rule)}
                onChange={e => change({ yclid_rule: e.target.value === '' ? null : e.target.value === 'true' })}>
                <option value="">Любое</option><option value="true">Есть</option><option value="false">Отсутствует</option>
              </select>
            </label>
          </div>
        </details>}
      </TabsContent>
      <TabsContent value="analytics" className="space-y-4 pt-2">{analytics}</TabsContent>
    </Tabs>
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
    const settings = { ...input, trigger_mode: input.trigger_mode ?? 'either', frequency_mode: input.frequency_mode ?? 'interval' };
    setDraft(duplicate ? { ...settings, name: (input.name + ' (копия)').slice(0, 120), enabled: false } : settings);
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
      const input = { ...draft, image_alt: draft.image_alt.trim() };
      if (!input.name.trim() || !input.title.trim()) throw new Error('На вкладке «Оформление» укажите внутреннее название и заголовок');
      if ((input.primary_kind && !input.primary_label.trim()) || (input.secondary_kind && !input.secondary_label.trim())) {
        throw new Error('На вкладке «Оформление» укажите текст включённых кнопок');
      }
      if (file) {
        const extension = extensions[file.type as keyof typeof extensions];
        if (!extension || !file.size || file.size > 3*1024*1024) throw new Error('Выберите JPEG, PNG или WebP размером до 3 МиБ');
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

  const counts = stats.data?.find(row => row.id === id);
  const analytics = <>
    <div className="flex flex-wrap gap-3">
      <label className={promoFieldClass}><span>Статистика с (МСК)</span>
        <Input className="text-foreground" type="date" value={start} onChange={e => setStart(e.target.value)} /></label>
      <label className={promoFieldClass}><span>По (включительно)</span>
        <Input className="text-foreground" type="date" value={end} onChange={e => setEnd(e.target.value)} /></label>
    </div>
    <p className={promoHintClass}>Конверсии рассчитаны по событиям, попавшим в выбранный период. Уникальность определяется по браузеру.</p>
    {(stats.isError || !start || !end || start > end) && <p role="alert">Статистика недоступна. Проверьте даты периода.</p>}
  </>;

  return <section aria-labelledby="promo-admin-heading" className="space-y-4 rounded-lg bg-background p-3 text-foreground sm:p-5">
    <h2 id="promo-admin-heading" className="text-xl font-bold text-foreground">Промокампании</h2>
    <Button onClick={() => edit()}>Создать</Button>
    {!draft && analytics}
    {campaigns.isError && <p role="alert">Список кампаний недоступен.</p>}
    {campaigns.isLoading && <p>Загрузка кампаний…</p>}
    {draft && <div className="min-w-0 space-y-4 rounded-lg border border-border bg-card p-3 text-card-foreground sm:p-5">
      <h3 className="font-bold text-card-foreground">{id ? 'Редактировать кампанию' : 'Новая кампания'}</h3>
      <Editor key={id ?? 'new'} draft={draft} change={patch => setDraft(old => old && ({ ...old, ...patch }))}
        imageFile={file} setImage={setFile} save={save} busy={busy} analytics={<>
          {id ? <>{analytics}{counts && <Statistics counts={counts} />}</> :
            <p className={promoHintClass}>После сохранения здесь появится статистика кампании.</p>}
        </>} />
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => setPreview(draft)}>Предпросмотр</Button>
        <Button variant="ghost" disabled={busy} onClick={() => { setDraft(null); setFile(null); }}>Отмена</Button>
      </div>
    </div>}
    {campaigns.data?.map(c => {
      const counts = stats.data?.find(row => row.id === c.id);
      return <article key={c.id} className="space-y-3 rounded-md border border-border bg-card p-4 text-card-foreground">
        <div className="flex flex-wrap items-center gap-3"><Thumbnail campaign={c} />
          <div><h3 className="font-bold text-card-foreground">{c.name}</h3><p className="text-card-foreground">{state(c)} · {dateText(c.starts_at)} – {dateText(c.ends_at)} МСК</p>
            <p className="text-sm text-muted-foreground">Изменена {dateText(c.updated_at)} МСК</p></div>
        </div>
        {counts && <Statistics counts={counts} />}
        <div className="flex flex-wrap gap-2">
          {!c.archived_at && <Button variant="outline" disabled={busy} onClick={() => edit(c)}>Редактировать</Button>}
          <Button variant="outline" onClick={() => setPreview(c)}>Предпросмотр</Button>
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
          <PromoCard offer={{ ...preview,id: 'preview' }} headingId="promo-editor-preview" mobilePreview={mobile} imageOverride={preview === draft ? fileUrl : undefined} />
        </div>
      </DialogContent>}
    </Dialog>
  </section>;
}
