import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar, Plus, Edit, Trash2, CalendarIcon, CalendarPlus, Users as UsersIcon, Eye, Search, UserPlus, X } from 'lucide-react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { toast as sonnerToast } from 'sonner';
import { mskToUtcISO, formatMskDate, formatMskTime, formatMskTimeSec, mskDayOfWeek } from '@/lib/mskTime';

import { FounderAttendancePanel } from './FounderAttendancePanel';
import { PaidBookingsPanel } from './PaidBookingsPanel';
import { PaidEventSettingsFields } from './PaidEventSettingsFields';
import { ClubRecurrenceFields } from './ClubRecurrenceFields';
import {
  clubRecurrencePlan,
  clubTrainingKind,
  parseClubRecurrencePreview,
  recurrencePlan,
  type ClubRecurrenceFrequency,
  type ClubRecurrencePlan,
  type ClubRecurrencePreview,
  type ClubSchedulePreviewApi,
} from './clubRecurrence';
import { PAID_BOOKINGS_ENABLED, emptyPaidSettings, eventSaveRoute, validatePaidSettings, type PaidLoadState, type PaidSettingsInput } from '@/components/web-app/paidBooking';

const paidRpc = supabase.rpc.bind(supabase) as unknown as (fn: string, args: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message: string } | null }>;
const recurrenceRpc = supabase.rpc.bind(supabase) as unknown as (fn: string, args: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message: string } | null }>;

const MASTERMIND_ACTIVITY = 'Мастермайнд';

interface ScheduleItem {
  id: string;
  date: string;
  dayOfWeek: string;
  time: string;
  activity: string;
  instructor: string;
  instructor_id?: string | null;
  color?: string;
  location?: string;
  theme?: string;
  description?: string;
  participants_count?: number;
  mastermind_group_id?: string | null;
}

interface Trainer {
  id: string;
  name: string;
}

interface MastermindGroup {
  id: string;
  name: string;
}

interface ProfileOption {
  user_id: string;
  display_name: string | null;
  first_name: string | null;
  last_name: string | null;
}

interface Participant {
  id: string;
  user_id: string;
  registered_at: string;
  profiles: {
    display_name: string | null;
    first_name: string | null;
    last_name: string | null;
  } | null;
}

const emptyForm = {
  date: undefined as Date | undefined,
  start_time: '19:00',
  end_time: '21:00',
  activity: '',
  instructor_id: '',
  location: '',
  theme: '',
  description: '',
  stream_id: '',
  color: '#10b981',
  mastermind_group_id: '',
};

export const ClubScheduleManagement: React.FC<{ previewApi?: ClubSchedulePreviewApi }> = ({ previewApi }) => {
  const local = import.meta.env.DEV ? previewApi : undefined;
  const savingLock = useRef(false);
  const saveKey = useRef(crypto.randomUUID());
  const [scheduleItems, setScheduleItems] = useState<ScheduleItem[]>([]);
  const [trainers, setTrainers] = useState<Trainer[]>([]);
  const [mastermindGroups, setMastermindGroups] = useState<MastermindGroup[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewingParticipants, setViewingParticipants] = useState<string | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [viewingDetails, setViewingDetails] = useState<ScheduleItem | null>(null);
  const [profileSearch, setProfileSearch] = useState('');
  const [profileResults, setProfileResults] = useState<ProfileOption[]>([]);
  const [searchingProfiles, setSearchingProfiles] = useState(false);
  const [addingUserId, setAddingUserId] = useState<string | null>(null);
  const [formData, setFormData] = useState(emptyForm);
  const [paidSettings, setPaidSettings] = useState<PaidSettingsInput>(emptyPaidSettings);
  const [paidLoad, setPaidLoad] = useState<PaidLoadState>('ready');
  const [wasPaid, setWasPaid] = useState(false);
  const paidEnabled = !!local || PAID_BOOKINGS_ENABLED;
  const saveRoute = eventSaveRoute(paidEnabled, paidSettings.mode, wasPaid, paidLoad);
  const [recurring, setRecurring] = useState(false);
  const [recurrenceFrequency, setRecurrenceFrequency] = useState<ClubRecurrenceFrequency>('weekly');
  const [recurrenceUntil, setRecurrenceUntil] = useState('');
  const [recurrencePreview, setRecurrencePreview] = useState<ClubRecurrencePreview | null>(null);
  const [recurrencePreviewLoading, setRecurrencePreviewLoading] = useState(false);
  const [recurrencePreviewError, setRecurrencePreviewError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();
  const firstDate = formData.date ? format(formData.date, 'yyyy-MM-dd') : '';
  const recurrenceAllowed = !editingId && paidSettings.mode === 'free' && clubTrainingKind(formData.activity) !== null;
  const localRecurrencePlan = useMemo(
    () => clubRecurrencePlan(firstDate, recurrenceUntil, recurrenceFrequency, formData.start_time, formData.end_time),
    [firstDate, recurrenceUntil, recurrenceFrequency, formData.start_time, formData.end_time],
  );
  const recurrenceArgs = useMemo(() => ({
    p_title: formData.activity,
    p_start_date: firstDate,
    p_until_date: recurrenceUntil,
    p_frequency: recurrenceFrequency,
    p_start_time: formData.start_time,
    p_end_time: formData.end_time,
    p_location: formData.location.trim() || null,
  }), [formData.activity, formData.end_time, formData.location, formData.start_time, firstDate, recurrenceFrequency, recurrenceUntil]);

  useEffect(() => {
    if (!local) { fetchTrainers(); fetchMastermindGroups(); }
    fetchSchedules();
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (local || !recurring || !recurrenceAllowed || localRecurrencePlan.error || localRecurrencePlan.dates.length === 0) {
      setRecurrencePreview(null);
      setRecurrencePreviewLoading(false);
      setRecurrencePreviewError(null);
      return;
    }

    setRecurrencePreview(null);
    setRecurrencePreviewLoading(true);
    setRecurrencePreviewError(null);
    const timer = window.setTimeout(() => {
      void recurrenceRpc('club_recurring_series_preview', recurrenceArgs).then(({ data, error }) => {
        if (cancelled) return;
        const preview = parseClubRecurrencePreview(data);
        if (error || !preview) {
          setRecurrencePreviewError(error?.message || 'Не удалось сверить серию с календарём');
          setRecurrencePreviewLoading(false);
          return;
        }
        setRecurrencePreview(preview);
        setRecurrencePreviewLoading(false);
      });
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [recurring, recurrenceAllowed, localRecurrencePlan, recurrenceArgs]);

  const fetchMastermindGroups = async () => {
    try {
      const { data, error } = await supabase
        .from('mastermind_groups')
        .select('id, name')
        .order('name');
      if (error) throw error;
      setMastermindGroups(data || []);
    } catch (error) {
      console.error('Error fetching mastermind groups:', error);
    }
  };

  const fetchSchedules = async () => {
    if (local) {
      setScheduleItems(local.list().filter(e => e.is_active).map(e => ({ id: e.id, date: formatMskDate(e.start_time), dayOfWeek: mskDayOfWeek(e.start_time), time: `${formatMskTime(e.start_time)}-${formatMskTime(e.end_time)}`, activity: e.title, instructor: '-', location: e.location ?? '-', theme: (e.description ?? '').split('|||')[0], participants_count: 0 })));
      return;
    }
    
    try {
      const { data, error } = await supabase
        .from('schedules')
        .select('*')
        .eq('is_active', true)
        .eq('schedule_type', 'club')
        .order('start_time', { ascending: true });

      if (error) throw error;

      const { data: trainersData } = await supabase
        .from('trainers')
        .select('id, name')
        .eq('is_active', true);

      const trainersMap = new Map((trainersData || []).map(t => [t.id, t.name]));

      // Fetch participants count for each schedule
      const schedulesWithCounts = await Promise.all(
        (data || []).map(async (schedule) => {
          const { count } = await supabase
            .from("schedule_participants")
            .select("*", { count: "exact", head: true })
            .eq("schedule_id", schedule.id);
          
          return { ...schedule, participants_count: count || 0 };
        })
      );

      const formattedItems: ScheduleItem[] = schedulesWithCounts.map(schedule => {
        const startDate = new Date(schedule.start_time);
        const endDate = new Date(schedule.end_time);
        
        // Parse theme and description from description field (format: "theme|||description")
        const [theme = '', fullDescription = ''] = (schedule.description || '').split('|||');
        
        return {
          id: schedule.id,
          date: formatMskDate(schedule.start_time),
          dayOfWeek: mskDayOfWeek(schedule.start_time),
          time: `${formatMskTime(schedule.start_time)}-${formatMskTime(schedule.end_time)}`,
          activity: schedule.title,
          instructor: schedule.instructor_id ? (trainersMap.get(schedule.instructor_id) || '-') : '-',
          instructor_id: schedule.instructor_id,
          location: schedule.location || '-',
          theme: theme,
          description: fullDescription,
          color: schedule.color || '#10b981',
          participants_count: schedule.participants_count,
          mastermind_group_id: schedule.mastermind_group_id ?? null,
        };
      });

      setScheduleItems(formattedItems);
    } catch (error) {
      console.error('Error fetching schedules:', error);
      toast({
        title: 'Ошибка',
        description: 'Не удалось загрузить расписание',
        variant: 'destructive',
      });
    }
  };

  const fetchTrainers = async () => {
    try {
      const { data, error } = await supabase
        .from('trainers')
        .select('id, name')
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      setTrainers(data || []);
    } catch (error) {
      console.error('Error fetching trainers:', error);
    }
  };

  const getDayOfWeek = (date: Date) => {
    const days = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'];
    return days[date.getDay()];
  };

  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingLock.current) return;
    
    if (!formData.date || !formData.activity) {
      toast({
        title: 'Ошибка',
        description: 'Заполните обязательные поля',
        variant: 'destructive',
      });
      return;
    }

    const toISO = (date: Date, time: string) => mskToUtcISO(date, time);
    const paidCheck = paidEnabled ? validatePaidSettings(paidSettings) : null;
    if (paidCheck && 'error' in paidCheck) {
      toast({ title: 'Ошибка', description: paidCheck.error, variant: 'destructive' });
      return;
    }
    if (saveRoute === 'blocked') {
      toast({ title: 'Подождите', description: paidLoad === 'error' ? 'Не удалось загрузить настройки оплаты — сохранение заблокировано' : 'Загружаем настройки оплаты', variant: 'destructive' });
      return;
    }

    if (recurring && local && (plan.error || !plan.dates.length)) { toast({ title: 'Ошибка', description: plan.error ?? 'Нет дат', variant: 'destructive' }); return; }
    if (recurring && !local && (!recurrenceAllowed || localRecurrencePlan.error || !recurrencePreview || recurrencePreviewLoading || recurrencePreviewError)) {
      toast({
        title: 'Не удалось сохранить серию',
        description: localRecurrencePlan.error || recurrencePreviewError || 'Дождитесь сверки с календарём',
        variant: 'destructive',
      });
      return;
    }

    savingLock.current = true;
    setSaving(true);
    try {
      // Combine theme and description with separator
      const combinedDescription = formData.theme && formData.description 
        ? `${formData.theme}|||${formData.description}`
        : formData.theme || formData.description || null;

      const mastermindGroupId =
        formData.activity === MASTERMIND_ACTIVITY && formData.mastermind_group_id
          ? formData.mastermind_group_id
          : null;

      if (local) {
        const single = recurrencePlan(format(formData.date, 'yyyy-MM-dd'), format(formData.date, 'yyyy-MM-dd'), 'weekly', formData.start_time, formData.end_time, formData.activity, local.list());
        if (single.error) throw new Error(single.error);
        local.save({ id: editingId, title: formData.activity, description: combinedDescription, location: formData.location || null,
          occurrences: recurring ? plan.dates : single.dates, paid: paidSettings, key: saveKey.current });
        toast({ title: 'Сохранено', description: 'Тестовый календарь обновлён' });
      } else if (recurring) {
        const { data, error } = await recurrenceRpc('club_recurring_series_save', {
          ...recurrenceArgs,
          p_description: combinedDescription,
          p_color: formData.color,
        });
        const result = data as { ok?: boolean; error?: string; created?: number; existing?: number; occupied?: number } | null;
        if (error || !result?.ok) throw new Error(error?.message || result?.error || 'Серия не сохранена');
        toast({
          title: 'Серия сохранена',
          description: `Создано: ${result.created ?? 0} · Уже было: ${result.existing ?? 0}${(result.occupied ?? 0) > 0 ? ` · Занято переносом: ${result.occupied}` : ''}`,
        });
      } else if (saveRoute === 'atomic' && paidCheck?.ok) {
        // Одна серверная транзакция: событие и оплата сохраняются вместе или не сохраняются вовсе
        // Вид и неделя бесплатной тренировки назначаются на schedules и здесь, и в обычном пути.
        const v = paidCheck.value;
        const paid = v.mode === 'paid' ? v : null;
        const { data, error } = await paidRpc('paid_event_save', {
          p_schedule_id: editingId, p_title: formData.activity, p_description: combinedDescription,
          p_start: toISO(formData.date, formData.start_time), p_end: toISO(formData.date, formData.end_time),
          p_location: formData.location || null, p_color: formData.color, p_mastermind_group_id: mastermindGroupId, p_mode: v.mode,
          p_price_total_rub: paid?.price_total_rub ?? null, p_prepay_rub: paid?.prepay_rub ?? null, p_cash_rub: paid?.cash_rub ?? null,
          p_max_participants: paid?.max_participants ?? null, p_payment_window_minutes: paid?.payment_window_minutes ?? null,
          p_cancellation_terms: paid?.cancellation_terms ?? null, p_payment_qr_url: paid?.payment_qr_url ?? null, p_payment_link: paid?.payment_link ?? null,
        });
        const r = data as { ok?: boolean; error?: string } | null;
        if (error || !r?.ok) throw new Error(`Оплата не сохранена: ${error?.message ?? r?.error}`);
        toast({ title: 'Успех', description: editingId ? 'Мероприятие обновлено' : 'Мероприятие добавлено' });
      } else if (editingId) {
        const { error } = await supabase
          .from('schedules')
          .update({
            title: formData.activity,
            description: combinedDescription,
            start_time: toISO(formData.date, formData.start_time),
            end_time: toISO(formData.date, formData.end_time),
            activity_type: formData.activity,
            instructor_id: null,
            location: formData.location || null,
            stream_id: null,
            color: formData.color,
            schedule_type: 'club',
            mastermind_group_id: mastermindGroupId,
          })
          .eq('id', editingId);

        if (error) throw error;
        toast({ title: 'Успех', description: 'Мероприятие обновлено' });
      } else {
        const { error } = await supabase.from('schedules').insert({
          title: formData.activity,
          description: combinedDescription,
          start_time: toISO(formData.date, formData.start_time),
          end_time: toISO(formData.date, formData.end_time),
          location: formData.location || null,
          activity_type: formData.activity,
          max_participants: null,
          is_active: true,
          instructor_id: null,
          color: formData.color,
          schedule_type: 'club',
          mastermind_group_id: mastermindGroupId,
        });

        if (error) throw error;
        toast({ title: 'Успех', description: 'Мероприятие добавлено' });
      }

      await fetchSchedules();
      setDialogOpen(false);
      setEditingId(null);
      setFormData(emptyForm);
      setPaidSettings(emptyPaidSettings);
      setWasPaid(false);
      setRecurring(false);
      setRecurrenceUntil('');
      setRecurrenceFrequency('weekly');
      setRecurrencePreview(null);
    } catch (err) {
      console.error('Error saving schedule:', err);
      const message = err && typeof err === 'object' && 'message' in err ? String(err.message) : 'Не удалось сохранить мероприятие';
      toast({
        title: 'Ошибка',
        description: /event_has_confirmed_attendance|event_kind_mismatch/.test(message)
          ? 'У тренировки есть подтверждённая история. Вид и исходную неделю зачёта менять нельзя.'
          : message.includes('resident_activity_confirmed_event_cannot_cross_period')
            ? 'Подтверждённую тренировку нельзя перенести через дату начала клубного зачёта.'
            : message,
        variant: 'destructive',
      });
    } finally {
      savingLock.current = false;
      setSaving(false);
    }
  };

  const plan = recurrencePlan(firstDate, recurrenceUntil, recurrenceFrequency, formData.start_time, formData.end_time, formData.activity, local?.list() ?? []);
  const fixturePlan: ClubRecurrencePlan = {
    dates: plan.dates.map(d => ({ date: d.date, start: d.start, end: d.end, week: d.week, status: d.exists ? 'existing' : 'new', schedule_id: null })),
    skipped: plan.skipped,
    error: plan.error,
  };
  const fixturePreview: ClubRecurrencePreview = {
    ok: true,
    total: plan.dates.length,
    existing: plan.dates.filter(d => d.exists).length,
    occupied: 0,
    create: plan.dates.filter(d => !d.exists).length,
    occurrences: fixturePlan.dates,
    skipped: plan.skipped,
  };

  const handleEdit = (item: ScheduleItem) => {
    const [startTime, endTime] = item.time.split('-');
    const [day, month, year] = item.date.split('.');
    const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
    
    setRecurring(false);
    setEditingId(item.id);
    setFormData({
      date: date,
      start_time: startTime,
      end_time: endTime,
      activity: item.activity,
      instructor_id: '',
      location: item.location === '-' ? '' : item.location || '',
      theme: item.theme || '',
      description: item.description || '',
      stream_id: '',
      color: item.color || '#10b981',
      mastermind_group_id: item.mastermind_group_id || '',
    });
    setPaidSettings(emptyPaidSettings);
    setWasPaid(false);
    if (local) {
      const event = local.list().find(e => e.id === item.id);
      setPaidSettings(event?.paid ?? emptyPaidSettings); setWasPaid(event?.booking_mode === 'paid'); setPaidLoad('ready');
    } else if (PAID_BOOKINGS_ENABLED) {
      setPaidLoad('loading');
      void (supabase.from('schedules') as unknown as { select: (c: string) => { eq: (k: string, v: string) => { maybeSingle: () => Promise<{ data: Record<string, unknown> | null; error?: unknown }> } } })
        .select('booking_mode,price_total_rub,prepay_rub,max_participants,payment_window_minutes,cancellation_terms,payment_qr_url,payment_link')
        .eq('id', item.id).maybeSingle().then(({ data, error }: { data: Record<string, unknown> | null; error?: unknown }) => {
          if (error || !data || (data.booking_mode !== 'paid' && data.booking_mode !== 'free')) { setPaidLoad('error'); return; }
          setPaidLoad('ready');
          if (data.booking_mode !== 'paid') return;
          setWasPaid(true);
          const str = (v: unknown) => (v === null || v === undefined ? '' : String(v));
          setPaidSettings({ mode: 'paid', price_total_rub: str(data.price_total_rub), prepay_rub: str(data.prepay_rub), max_participants: str(data.max_participants),
            payment_window_minutes: str(data.payment_window_minutes) || '120', cancellation_terms: str(data.cancellation_terms), payment_qr_url: str(data.payment_qr_url), payment_link: str(data.payment_link) });
        }, () => setPaidLoad('error'));
    }
    setDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Вы уверены, что хотите удалить это мероприятие?')) return;

    if (local) { local.cancel(id); await fetchSchedules(); return; }
    try {
      // Безопасная отмена: событие с историей посещений/броней деактивируется
      // (is_active=false, история и награды сохраняются), без истории — удаляется.
      const { data, error } = await recurrenceRpc('founder_cancel_event_web', { p_schedule_id: id });
      const res = data as { ok?: boolean; action?: string; error?: string } | null;
      if (error || !res?.ok) throw new Error(error?.message ?? res?.error ?? 'error');
      toast({
        title: 'Успех',
        description: res.action === 'deactivated'
          ? 'Мероприятие отменено, история посещений сохранена'
          : 'Мероприятие удалено',
      });
      await fetchSchedules();
    } catch (err) {
      // Прямого удаления нет намеренно: при недоступности серверной функции
      // событие сохраняется, чтобы не потерять историю посещений и броней.
      console.error('Error cancelling schedule:', err);
      toast({
        title: 'Ошибка',
        description: 'Отмена недоступна: серверная функция не установлена. Мероприятие сохранено.',
        variant: 'destructive',
      });
    }
  };

  const handleSubscribeCalendar = () => {
    const calendarUrl = `https://wfjvjvbjjxcgkaolkgdq.supabase.co/functions/v1/calendar-feed?type=club`;
    navigator.clipboard.writeText(calendarUrl);
    sonnerToast.success("Ссылка на календарь скопирована!", {
      description: "Добавьте её в ваше календарное приложение",
    });
  };

  const fetchParticipants = async (scheduleId: string) => {
    try {
      const { data: participantsData, error: participantsError } = await supabase
        .from("schedule_participants")
        .select("id, user_id, registered_at")
        .eq("schedule_id", scheduleId)
        .order("registered_at", { ascending: false });

      if (participantsError) throw participantsError;

      // Fetch profiles for each participant
      const participantsWithProfiles = await Promise.all(
        (participantsData || []).map(async (participant) => {
          const { data: profile } = await supabase
            .from("profiles")
            .select("display_name, first_name, last_name")
            .eq("user_id", participant.user_id)
            .single();

          return {
            ...participant,
            profiles: profile || null,
          };
        })
      );

      setParticipants(participantsWithProfiles);
    } catch (error) {
      console.error("Error fetching participants:", error);
      toast({
        title: "Ошибка",
        description: "Не удалось загрузить список участников",
        variant: "destructive",
      });
    }
  };

  const handleViewParticipants = async (scheduleId: string) => {
    if (local) { setParticipants([]); return; }
    setViewingParticipants(scheduleId);
    setProfileSearch('');
    setProfileResults([]);
    await fetchParticipants(scheduleId);
  };

  const handleSearchProfiles = async () => {
    const term = profileSearch.trim();
    if (term.length < 2) {
      toast({ title: 'Введите минимум 2 символа', variant: 'destructive' });
      return;
    }
    setSearchingProfiles(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('user_id, display_name, first_name, last_name')
        .or(
          `display_name.ilike.%${term}%,first_name.ilike.%${term}%,last_name.ilike.%${term}%`
        )
        .limit(20);

      if (error) throw error;
      setProfileResults((data || []) as ProfileOption[]);
    } catch (error) {
      console.error('Error searching profiles:', error);
      toast({
        title: 'Ошибка',
        description: 'Не удалось выполнить поиск',
        variant: 'destructive',
      });
    } finally {
      setSearchingProfiles(false);
    }
  };

  const getProfileName = (p: ProfileOption) =>
    p.display_name ||
    [p.first_name, p.last_name].filter(Boolean).join(' ') ||
    'Без имени';

  const handleAddParticipant = async (scheduleId: string, userId: string) => {
    if (participants.some(p => p.user_id === userId)) {
      toast({ title: 'Участник уже записан', variant: 'destructive' });
      return;
    }
    setAddingUserId(userId);
    try {
      const { error } = await supabase
        .from('schedule_participants')
        .insert({ schedule_id: scheduleId, user_id: userId });

      if (error) throw error;

      // Зеркальное добавление в мастермайнд-группу, если событие к ней привязано
      const scheduleItem = scheduleItems.find(s => s.id === scheduleId);
      if (scheduleItem?.mastermind_group_id) {
        const { error: mmError } = await supabase
          .from('mastermind_members')
          .upsert(
            {
              user_id: userId,
              group_id: scheduleItem.mastermind_group_id,
              is_active: true,
            },
            { onConflict: 'user_id,group_id' }
          );
        if (mmError) {
          console.error('Error upserting mastermind member:', mmError);
          toast({
            title: 'Внимание',
            description: 'Участник записан, но не добавлен в мастермайнд-группу',
            variant: 'destructive',
          });
        }
      }

      toast({ title: 'Успех', description: 'Участник добавлен' });
      await fetchParticipants(scheduleId);
      await fetchSchedules();
    } catch (error) {
      console.error('Error adding participant:', error);
      toast({
        title: 'Ошибка',
        description: 'Не удалось добавить участника',
        variant: 'destructive',
      });
    } finally {
      setAddingUserId(null);
    }
  };

  const handleRemoveParticipant = async (scheduleId: string, participantId: string) => {
    if (!confirm('Удалить участника из мероприятия?')) return;
    try {
      const { error } = await supabase
        .from('schedule_participants')
        .delete()
        .eq('id', participantId);

      if (error) throw error;
      toast({ title: 'Успех', description: 'Участник удалён из мероприятия' });
      await fetchParticipants(scheduleId);
      await fetchSchedules();
    } catch (error) {
      console.error('Error removing participant:', error);
      toast({
        title: 'Ошибка',
        description: 'Не удалось удалить участника',
        variant: 'destructive',
      });
    }
  };

  const getActivityBadgeColor = (activity: string) => {
    if (activity.includes('BJJ')) return 'bg-blue-100 text-blue-800';
    if (activity.includes('ОФП')) return 'bg-purple-100 text-purple-800';
    if (activity.includes('Кикбоксинг')) return 'bg-red-100 text-red-800';
    if (activity.includes('Встреча')) return 'bg-green-100 text-green-800';
    if (activity.includes('Баня')) return 'bg-orange-100 text-orange-800';
    if (activity.includes('Мастермайнд')) return 'bg-indigo-100 text-indigo-800';
    return 'bg-gray-100 text-gray-800';
  };

  const getParticipantName = (participant: Participant) => {
    if (participant.profiles?.display_name) {
      return participant.profiles.display_name;
    }
    if (participant.profiles?.first_name && participant.profiles?.last_name) {
      return `${participant.profiles.first_name} ${participant.profiles.last_name}`;
    }
    if (participant.profiles?.first_name) {
      return participant.profiles.first_name;
    }
    return "Неизвестный участник";
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <UsersIcon className="w-6 h-6 text-green-600" />
            Расписание мужского клуба
          </h1>
          <p className="text-muted-foreground">Управление расписанием клубных мероприятий</p>
        </div>
        <div className="flex gap-2">
          {!local && <Button onClick={handleSubscribeCalendar} variant="outline" size="sm">
            <CalendarPlus className="w-4 h-4 mr-2" />
            Подписка на календарь
          </Button>}
          <Dialog open={dialogOpen} onOpenChange={(open) => {
            setDialogOpen(open);
            if (open && !editingId) saveKey.current = crypto.randomUUID();
            if (!open) {
              setEditingId(null);
              setFormData(emptyForm);
              setPaidSettings(emptyPaidSettings);
              setWasPaid(false);
              setPaidLoad('ready');
              setRecurring(false);
              setRecurrenceUntil('');
              setRecurrenceFrequency('weekly');
              setRecurrencePreview(null);
            }
          }}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                Добавить мероприятие
              </Button>
            </DialogTrigger>
            
            <DialogContent className={cn("max-w-2xl bg-background text-foreground border-border max-h-[90vh] overflow-y-auto", local && "web-app-theme app-glass-dialog")}>
              <DialogHeader>
                <DialogTitle className="text-foreground">
                  {editingId ? 'Редактировать мероприятие' : 'Добавить мероприятие'}
                </DialogTitle>
              </DialogHeader>
              
              <form onSubmit={handleAddEvent} className="space-y-4">
                <div>
                  <Label className="text-foreground">Дата мероприятия *</Label>
                  {local ? <Input aria-label="Дата мероприятия" type="date" value={firstDate} onChange={e => { const [y,m,d] = e.target.value.split('-').map(Number); setFormData(prev => ({ ...prev, date: y && m && d ? new Date(y,m-1,d) : undefined })); }} /> : <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal bg-background text-foreground",
                          !formData.date && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {formData.date ? format(formData.date, "dd.MM.yyyy") : "Выберите дату"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0 bg-white border border-gray-300 shadow-lg z-[9999]" align="start">
                      <CalendarComponent
                        mode="single"
                        selected={formData.date}
                        onSelect={(date) => setFormData(prev => ({ ...prev, date }))}
                        initialFocus
                        className="bg-white pointer-events-auto"
                      />
                    </PopoverContent>
                  </Popover>}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-foreground">Время начала</Label>
                    <Input
                      type="time"
                      value={formData.start_time}
                      onChange={(e) => setFormData(prev => ({ ...prev, start_time: e.target.value }))}
                      className="bg-background text-foreground"
                    />
                  </div>
                  <div>
                    <Label className="text-foreground">Время окончания</Label>
                    <Input
                      type="time"
                      value={formData.end_time}
                      onChange={(e) => setFormData(prev => ({ ...prev, end_time: e.target.value }))}
                      className="bg-background text-foreground"
                    />
                  </div>
                </div>

                <div>
                  <Label className="text-foreground">Мероприятие *</Label>
                  <Select value={formData.activity} onValueChange={(value) => {
                    setFormData(prev => ({ ...prev, activity: value }));
                    if (!clubTrainingKind(value)) setRecurring(false);
                  }}>
                    <SelectTrigger className="bg-background text-foreground">
                      <SelectValue placeholder="Выберите тип мероприятия" />
                    </SelectTrigger>
                    <SelectContent className="bg-popover text-popover-foreground border-border shadow-lg z-50">
                      <SelectItem value="BJJ">БЖЖ</SelectItem>
                      <SelectItem value="Кикбоксинг">Кикбоксинг</SelectItem>
                      <SelectItem value="ОФП">ОФП</SelectItem>
                      <SelectItem value="Встреча клуба">Встреча клуба</SelectItem>
                      <SelectItem value="Баня">Баня</SelectItem>
                      <SelectItem value="Совместный ужин">Совместный ужин</SelectItem>
                      <SelectItem value="Мастер-класс">Мастер-класс</SelectItem>
                      <SelectItem value="Мастермайнд">Мастермайнд</SelectItem>
                      <SelectItem value="Выезд на природу">Выезд на природу</SelectItem>
                      <SelectItem value="Семейное мероприятие">Семейное мероприятие</SelectItem>
                      <SelectItem value="Выездное мероприятие">Выездное мероприятие</SelectItem>
                      <SelectItem value="Лекции">Лекции</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {formData.activity === MASTERMIND_ACTIVITY && (
                  <div>
                    <Label className="text-foreground">Группа мастермайнда</Label>
                    <Select
                      value={formData.mastermind_group_id}
                      onValueChange={(value) => setFormData(prev => ({ ...prev, mastermind_group_id: value }))}
                    >
                      <SelectTrigger className="bg-background text-foreground">
                        <SelectValue placeholder="Выберите группу" />
                      </SelectTrigger>
                      <SelectContent className="bg-popover text-popover-foreground border-border shadow-lg z-50">
                        {mastermindGroups.map(group => (
                          <SelectItem key={group.id} value={group.id}>{group.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-gray-400 mt-1">
                      При записи участника на это мероприятие он автоматически добавится в выбранную группу.
                    </p>
                  </div>
                )}

                <div>
                  <Label className="text-foreground">Тема мероприятия</Label>
                  <Input
                    value={formData.theme}
                    onChange={(e) => setFormData(prev => ({ ...prev, theme: e.target.value }))}
                    placeholder="Краткая тема мероприятия"
                    className="bg-background text-foreground"
                  />
                </div>

                <div>
                  <Label className="text-foreground">Описание мероприятия</Label>
                  <Textarea
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Подробное описание мероприятия..."
                    className="bg-white text-black min-h-[100px]"
                  />
                </div>

                <div>
                  <Label className="text-foreground">Место проведения</Label>
                  <Input
                    value={formData.location}
                    onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
                    placeholder="Укажите место"
                    className="bg-background text-foreground"
                  />
                </div>

                <div>
                  <Label className="text-foreground">Цвет мероприятия</Label>
                  <Select value={formData.color} onValueChange={(value) => setFormData(prev => ({ ...prev, color: value }))}>
                    <SelectTrigger className="bg-background text-foreground">
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 rounded" style={{ backgroundColor: formData.color }}></div>
                        <SelectValue placeholder="Выберите цвет" />
                      </div>
                    </SelectTrigger>
                    <SelectContent className="bg-popover text-popover-foreground border-border shadow-lg z-50">
                      <SelectItem value="#6366f1">
                        <div className="flex items-center gap-2">
                          <div className="w-4 h-4 rounded bg-[#6366f1]"></div>
                          <span>Индиго</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="#ef4444">
                        <div className="flex items-center gap-2">
                          <div className="w-4 h-4 rounded bg-[#ef4444]"></div>
                          <span>Красный</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="#3b82f6">
                        <div className="flex items-center gap-2">
                          <div className="w-4 h-4 rounded bg-[#3b82f6]"></div>
                          <span>Синий</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="#10b981">
                        <div className="flex items-center gap-2">
                          <div className="w-4 h-4 rounded bg-[#10b981]"></div>
                          <span>Зелёный</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="#f59e0b">
                        <div className="flex items-center gap-2">
                          <div className="w-4 h-4 rounded bg-[#f59e0b]"></div>
                          <span>Оранжевый</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="#8b5cf6">
                        <div className="flex items-center gap-2">
                          <div className="w-4 h-4 rounded bg-[#8b5cf6]"></div>
                          <span>Фиолетовый</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="#ec4899">
                        <div className="flex items-center gap-2">
                          <div className="w-4 h-4 rounded bg-[#ec4899]"></div>
                          <span>Розовый</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="#14b8a6">
                        <div className="flex items-center gap-2">
                          <div className="w-4 h-4 rounded bg-[#14b8a6]"></div>
                          <span>Бирюзовый</span>
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {paidEnabled && <PaidEventSettingsFields value={paidSettings} onChange={(value) => {
                  setPaidSettings(value);
                  if (value.mode === 'paid') setRecurring(false);
                }} />}

                {!editingId && (local || (paidSettings.mode === 'free' && clubTrainingKind(formData.activity))) && (
                  <ClubRecurrenceFields
                    enabled={recurring}
                    onEnabled={(value) => {
                      setRecurring(value);
                      if (value && !recurrenceUntil && firstDate) setRecurrenceUntil(firstDate);
                    }}
                    frequency={recurrenceFrequency}
                    onFrequency={setRecurrenceFrequency}
                    until={recurrenceUntil}
                    onUntil={setRecurrenceUntil}
                    localPlan={local ? fixturePlan : localRecurrencePlan}
                    preview={local ? fixturePreview : recurrencePreview}
                    loading={local ? false : recurrencePreviewLoading}
                    serverError={local ? null : recurrencePreviewError}
                  />
                )}

                <div className="flex justify-end gap-2 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setDialogOpen(false);
                      setEditingId(null);
                    }}
                  >
                    Отмена
                  </Button>
                  <Button
                    type="submit"
                    disabled={saving || saveRoute === 'blocked' || (recurring && (local ? !!plan.error : (recurrencePreviewLoading || !recurrencePreview || !!recurrencePreviewError || !!localRecurrencePlan.error)))}
                  >
                    {saving ? 'Сохраняем…' : editingId ? 'Сохранить' : 'Добавить'}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {local ? <section aria-label="Тестовый календарь" className="divide-y divide-border border-y border-border">
        {scheduleItems.map(item => <div key={item.id} data-testid="club-session" className="flex items-center justify-between gap-3 py-4">
          <div className="min-w-0"><h2 className="font-semibold">{item.activity === 'BJJ' ? 'БЖЖ' : item.activity}</h2><p className="text-sm">{item.date} · {item.time} МСК</p><p className="text-xs text-muted-foreground">{item.location} · {local.list().find(e => e.id === item.id)?.club_kind ? 'Клубная тренировка' : 'Отдельное мероприятие'}</p></div>
          <div className="flex shrink-0 gap-1"><Button size="icon" variant="ghost" aria-label={`Редактировать ${item.activity} ${item.date}`} onClick={() => handleEdit(item)}><Edit className="h-4 w-4" /></Button><Button size="icon" variant="ghost" aria-label={`Отменить ${item.activity} ${item.date}`} onClick={() => handleDelete(item.id)}><Trash2 className="h-4 w-4" /></Button></div>
        </div>)}
      </section> : <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="min-w-[100px]">Дата</TableHead>
                  <TableHead className="min-w-[100px]">День недели</TableHead>
                  <TableHead className="min-w-[100px]">Время</TableHead>
                  <TableHead className="min-w-[150px]">Мероприятие</TableHead>
                  <TableHead className="min-w-[120px]">Место</TableHead>
                  <TableHead className="min-w-[200px]">Тема</TableHead>
                  <TableHead className="min-w-[100px]">Участники</TableHead>
                  <TableHead className="w-[100px]">Действия</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {scheduleItems.map((item) => (
                  <TableRow 
                    key={item.id}
                    style={{ 
                      backgroundColor: `${item.color || '#10b981'}15`
                    }}
                  >
                    <TableCell>{item.date}</TableCell>
                    <TableCell>{item.dayOfWeek}</TableCell>
                    <TableCell className="font-mono text-sm">{item.time}</TableCell>
                    <TableCell>
                      <Badge 
                        style={{ 
                          color: item.color || '#10b981',
                          borderColor: item.color || '#10b981',
                          backgroundColor: 'transparent'
                        }}
                        className="border font-semibold cursor-pointer hover:opacity-80"
                        onClick={() => setViewingDetails(item)}
                      >
                        {item.activity}
                      </Badge>
                    </TableCell>
                    <TableCell>{item.location}</TableCell>
                    <TableCell 
                      className="text-sm cursor-pointer hover:text-primary"
                      onClick={() => setViewingDetails(item)}
                    >
                      {item.theme || '-'}
                    </TableCell>
                    <TableCell>
                      {!local && <Sheet open={viewingParticipants === item.id} onOpenChange={(open) => !open && setViewingParticipants(null)}>
                        <SheetTrigger asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleViewParticipants(item.id)}
                          >
                            <Eye className="w-4 h-4 mr-2" />
                            {item.participants_count || 0}
                          </Button>
                        </SheetTrigger>
                        <SheetContent className="w-full sm:max-w-md overflow-y-auto">
                          <SheetHeader>
                            <SheetTitle>Список участников</SheetTitle>
                          </SheetHeader>

                          <div className="mt-6 space-y-3">
                            <Label className="text-sm font-medium flex items-center gap-2">
                              <UserPlus className="w-4 h-4" />
                              Добавить участника
                            </Label>
                            <div className="flex gap-2">
                              <Input
                                value={profileSearch}
                                onChange={(e) => setProfileSearch(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleSearchProfiles();
                                  }
                                }}
                                placeholder="Имя или фамилия"
                              />
                              <Button
                                type="button"
                                variant="outline"
                                onClick={handleSearchProfiles}
                                disabled={searchingProfiles}
                              >
                                <Search className="w-4 h-4" />
                              </Button>
                            </div>
                            {profileResults.length > 0 && (
                              <div className="space-y-1 max-h-56 overflow-y-auto border rounded-md p-2">
                                {profileResults.map(profile => {
                                  const already = participants.some(p => p.user_id === profile.user_id);
                                  return (
                                    <div
                                      key={profile.user_id}
                                      className="flex items-center justify-between gap-2 text-sm py-1"
                                    >
                                      <span className="truncate">{getProfileName(profile)}</span>
                                      <Button
                                        type="button"
                                        size="sm"
                                        variant="ghost"
                                        disabled={already || addingUserId === profile.user_id}
                                        onClick={() => handleAddParticipant(item.id, profile.user_id)}
                                      >
                                        {already ? 'Записан' : <Plus className="w-4 h-4" />}
                                      </Button>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>

                          {PAID_BOOKINGS_ENABLED && <div className="mt-6"><PaidBookingsPanel scheduleId={item.id} /></div>}

                          <div className="mt-6">
                            <FounderAttendancePanel scheduleId={item.id} />
                          </div>

                          <div className="mt-6 space-y-4">
                            {participants.length === 0 ? (
                              <p className="text-center text-muted-foreground py-8">
                                Нет записавшихся участников
                              </p>
                            ) : (
                              <div className="space-y-2">
                                {participants.map((participant, index) => (
                                  <Card key={participant.id}>
                                    <CardContent className="p-4">
                                      <div className="flex items-center justify-between gap-2">
                                        <div>
                                          <p className="font-medium">
                                            {index + 1}. {getParticipantName(participant)}
                                          </p>
                                          <p className="text-xs text-muted-foreground">
                                            Записался: {format(new Date(participant.registered_at), 'dd.MM.yyyy HH:mm')}
                                          </p>
                                        </div>
                                        <Button
                                          type="button"
                                          variant="ghost"
                                          size="sm"
                                          className="text-destructive hover:text-destructive"
                                          onClick={() => handleRemoveParticipant(item.id, participant.id)}
                                        >
                                          <X className="w-4 h-4" />
                                        </Button>
                                      </div>
                                    </CardContent>
                                  </Card>
                                ))}
                              </div>
                            )}
                          </div>
                        </SheetContent>
                      </Sheet>}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`Редактировать ${item.activity} ${item.date}`}
                          onClick={() => handleEdit(item)}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`Отменить ${item.activity} ${item.date}`}
                          onClick={() => handleDelete(item.id)}
                          className="text-destructive hover:text-destructive"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>}

      {/* Details Dialog */}
      <Dialog open={!!viewingDetails} onOpenChange={(open) => !open && setViewingDetails(null)}>
        <DialogContent className="max-w-2xl bg-gray-900 border-gray-700">
          <DialogHeader>
            <DialogTitle className="text-white text-2xl">Детали мероприятия</DialogTitle>
          </DialogHeader>
          {viewingDetails && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-medium text-gray-400 mb-1">Мероприятие</h3>
                <Badge 
                  style={{ 
                    color: viewingDetails.color || '#10b981',
                    borderColor: viewingDetails.color || '#10b981',
                    backgroundColor: 'transparent'
                  }}
                  className="border font-semibold text-lg px-4 py-2"
                >
                  {viewingDetails.activity}
                </Badge>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h3 className="text-sm font-medium text-gray-400 mb-1">Дата</h3>
                  <p className="text-foreground">{viewingDetails.date}, {viewingDetails.dayOfWeek}</p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-400 mb-1">Время</h3>
                  <p className="text-white font-mono">{viewingDetails.time}</p>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-medium text-gray-400 mb-1">Место проведения</h3>
                <p className="text-foreground">{viewingDetails.location}</p>
              </div>

              {viewingDetails.theme && (
                <div>
                  <h3 className="text-sm font-medium text-gray-400 mb-1">Тема</h3>
                  <p className="text-white font-medium">{viewingDetails.theme}</p>
                </div>
              )}

              {viewingDetails.description && (
                <div>
                  <h3 className="text-sm font-medium text-gray-400 mb-1">Описание</h3>
                  <p className="text-white whitespace-pre-wrap">{viewingDetails.description}</p>
                </div>
              )}

              <div>
                <h3 className="text-sm font-medium text-gray-400 mb-1">Участники</h3>
                <p className="text-foreground">{viewingDetails.participants_count || 0} человек записано</p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
