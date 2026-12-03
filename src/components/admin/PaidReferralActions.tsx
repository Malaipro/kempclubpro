import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

type Candidate = { user_id: string; display_name: string; stream_name: string };
type PaymentContext = { candidates: Candidate[]; can_reverse: boolean; reversed: boolean };
const rpc = supabase.rpc.bind(supabase) as unknown as (
  name: string, args: Record<string, string>
) => PromiseLike<{ data: unknown; error: { message: string } | null }>;

const errors: Record<string, string> = {
  referral_participant_already_rewarded: 'За этого участника уже зарегистрировано начисление, возможно по другой заявке.',
  referral_participant_already_linked: 'Этот участник привязан к другой реферальной заявке.',
  legacy_referral_requires_review: 'У участника обнаружены старые реферальные начисления. Проверьте журнал перед подтверждением.',
  referral_program_disabled_or_invalid_amount: 'Проверьте активность и сумму в настройках реферальной программы.',
  referral_lead_rejected: 'Заявка отклонена.',
};

export function PaidReferralActions({ id, rewarded, rejected, onChanged }: {
  id: string;
  rewarded: boolean;
  rejected: boolean;
  onChanged: () => void;
}) {
  const { toast } = useToast();
  const [details, setDetails] = useState<PaymentContext | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const candidate = details?.candidates.length === 1 ? details.candidates[0] : null;

  const open = async () => {
    setBusy(true);
    try {
      const { data, error } = await rpc('admin_get_paid_intensive_referral_candidate', { p_lead_id: id });
      if (error) throw error;
      setReason('');
      setDetails(data as PaymentContext);
    } catch {
      toast({ title: 'Не удалось проверить реферальную заявку', variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    if (!details || (rewarded ? !details.can_reverse || reason.trim().length < 3 : !candidate || details.reversed)) return;
    setBusy(true);
    try {
      const { data, error } = await (rewarded
        ? rpc('admin_reverse_paid_intensive_referral', { p_lead_id: id, p_reason: reason.trim() })
        : rpc('admin_confirm_paid_intensive_referral', { p_lead_id: id, p_participant_user_id: candidate!.user_id }));
      if (error) throw error;
      const result = data as { duplicate?: boolean; awarded?: boolean; reversed?: boolean; amount?: number };
      toast({ title: result.duplicate ? 'Решение уже обработано'
        : result.reversed ? `Сторнировано ${Math.abs(result.amount ?? 0)} коинов`
          : `Начислено ${result.amount} коинов` });
      setDetails(null);
      onChanged();
    } catch (e) {
      const message = (e as { message?: string })?.message ?? '';
      toast({ title: 'Решение не сохранено', description: errors[message] ?? 'Проверьте заявку и участника интенсива.',
        variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  };

  if (rejected && !rewarded) return null;
  return <>
    <Button size="sm" variant="outline" disabled={busy} onClick={() => void open()}>
      {rewarded ? 'Сторнировать' : 'Подтвердить оплату'}
    </Button>
    <Dialog open={!!details} onOpenChange={open => { if (!open && !busy) setDetails(null); }}>
      <DialogContent>
        <DialogTitle>{rewarded ? 'Сторнирование реферального начисления' : 'Полная оплата 60-дневного интенсива'}</DialogTitle>
        <DialogDescription>
          {rewarded ? 'Используйте для исправления ошибочного подтверждения. В кошельке появится компенсирующая запись.'
            : 'Сверьте участника и подтверждение полной оплаты. Зачисление в поток само по себе не подтверждает оплату.'}
        </DialogDescription>
        {rewarded && details?.can_reverse ? <>
          <Label htmlFor={`referral-reason-${id}`}>Причина исправления</Label>
          <Textarea id={`referral-reason-${id}`} value={reason} onChange={event => setReason(event.target.value)} maxLength={500} />
          <Button variant="destructive" disabled={busy || reason.trim().length < 3} onClick={() => void submit()}>Сторнировать начисление</Button>
        </> : rewarded ? <p>Для старого начисления нужна отдельная сверка журнала.</p>
          : details?.reversed ? <p>Это начисление уже сторнировано.</p>
          : candidate ? <>
            <p>{candidate.display_name} · {candidate.stream_name}</p>
            <Button disabled={busy} onClick={() => void submit()}>Подтверждаю полную оплату</Button>
          </> : <p>{details?.candidates.length ? 'Найдено несколько участников. Уточните привязку заявки.'
            : 'Участник интенсива не найден. Сначала сверьте телефон и зачисление в поток.'}</p>}
      </DialogContent>
    </Dialog>
  </>;
}
