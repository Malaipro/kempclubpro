import { useState } from 'react';
import { Button } from '@/components/ui/button';

export type ResidentReferralSummary = {
  balance: number;
  code: string | null;
  enabled: boolean;
  invite_text: string | null;
  bonus_amount: number | null;
  total: number;
  confirmed: number;
  in_progress: number;
  training: number;
  referral: number;
  referral_net: number;
  other: number;
  training_debits: number;
  referral_debits: number;
  other_debits: number;
  spent: number;
};

export function WalletBreakdown({ wallet }: { wallet: ResidentReferralSummary }) {
  return <section className="space-y-2" aria-label="Источники коинов">
    <h2 className="text-sm font-semibold">Источники коинов</h2>
    <dl className="grid grid-cols-2 gap-2 text-xs">
      <div><dt>Тренировочные бонусы</dt><dd className="font-bold">{wallet.training}
        {wallet.training_debits > 0 && <span className="ml-1 font-normal text-muted-foreground">−{wallet.training_debits}</span>}
      </dd></div>
      <div><dt>Реферальные бонусы</dt><dd className="font-bold">{wallet.referral}
        {wallet.referral_debits > 0 && <span className="ml-1 font-normal text-muted-foreground">−{wallet.referral_debits}</span>}
      </dd></div>
      <div><dt>Прочие начисления</dt><dd className="font-bold">{wallet.other}
        {wallet.other_debits > 0 && <span className="ml-1 font-normal text-muted-foreground">−{wallet.other_debits}</span>}
      </dd></div>
      <div><dt>Списания и сторно</dt><dd className="font-bold">{wallet.spent}</dd></div>
    </dl>
  </section>;
}

export function ResidentInvitations({ wallet }: { wallet: ResidentReferralSummary }) {
  const [message, setMessage] = useState('');
  const url = wallet.code ? `https://kempclub.pro/join?ref=${encodeURIComponent(wallet.code)}` : null;
  const invite = async (share: boolean) => {
    if (!url) return;
    setMessage('');
    const text = wallet.invite_text || 'Приглашаю тебя в КЭМП.';
    try {
      if (share && navigator.share) await navigator.share({ title: 'Приглашение в КЭМП', text, url });
      else {
        await navigator.clipboard.writeText(`${text}\n${url}`);
        setMessage('Приглашение скопировано');
      }
    } catch (error) {
      if (!(error instanceof DOMException) || error.name !== 'AbortError') setMessage('Скопируйте ссылку из поля');
    }
  };

  return <section className="photo-glass space-y-3 rounded-lg border bg-card p-3" aria-label="Мои приглашения">
    <h2 className="text-sm font-bold">Мои приглашения</h2>
    <dl className="grid grid-cols-2 gap-2 text-xs">
      <div><dt>Заявок</dt><dd className="font-bold">{wallet.total}</dd></div>
      <div><dt>Подтверждена оплата</dt><dd className="font-bold">{wallet.confirmed}</dd></div>
      <div><dt>В работе</dt><dd className="font-bold">{wallet.in_progress}</dd></div>
      <div><dt>Коины за приглашения с учётом сторно</dt><dd className="font-bold">{wallet.referral_net}</dd></div>
    </dl>
    {wallet.enabled && url ? <>
      <input readOnly value={url} aria-label="Персональная реферальная ссылка" onFocus={event => event.currentTarget.select()}
        className="w-full rounded-md border border-border bg-transparent px-2 py-1 text-xs" />
      <div className="flex flex-wrap gap-2">
        <Button size="sm" type="button" variant="outline" onClick={() => void invite(false)}>Скопировать приглашение</Button>
        <Button size="sm" type="button" onClick={() => void invite(true)}>Поделиться</Button>
      </div>
      {message && <p role="status" className="text-xs text-muted-foreground">{message}</p>}
    </> : <p className="text-xs text-muted-foreground">{wallet.enabled ? 'Реферальная ссылка пока недоступна.' : 'Приглашения временно отключены.'}</p>}
  </section>;
}
