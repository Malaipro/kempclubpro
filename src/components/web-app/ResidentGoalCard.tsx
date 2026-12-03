import { useState } from 'react';
import { ArrowUpRight, CheckCircle2, Gift, RefreshCw, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { goalProgress, type GoalReward } from './residentGoal';
import { proxyStorageUrl } from '@/lib/storageUrl';

export function ResidentGoalCard({ balance, reward, catalog, onSelect, onShop, preview = false, busy = false, unavailable = false }: {
  balance: number; reward: GoalReward | null; catalog: GoalReward[];
  onSelect: (reward: GoalReward | null) => void; onShop: () => void;
  preview?: boolean; busy?: boolean; unavailable?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const progress = reward ? goalProgress(balance, reward) : null;
  return <section className="photo-glass rounded-lg border bg-card p-3" aria-label="Моя цель">
    <div className="flex items-center justify-between gap-2">
      <h2 className="flex items-center gap-2 text-sm font-bold"><Gift className="h-4 w-4" />Моя цель</h2>
      {reward && <div className="flex gap-1">
        <Button variant="ghost" size="icon" className="h-8 w-8" title="Сменить цель" aria-label="Сменить цель" disabled={busy} onClick={() => setOpen(true)}><RefreshCw className="h-4 w-4" /></Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" title="Убрать цель" aria-label="Убрать цель" disabled={busy} onClick={() => onSelect(null)}><X className="h-4 w-4" /></Button>
      </div>}
    </div>
    {reward && progress ? <>
      {reward.imageUrl && <img src={proxyStorageUrl(reward.imageUrl)} alt="" className="mt-2 h-24 w-full rounded-md object-contain" />}
      <p className="mt-1 text-sm font-semibold">{reward.title}</p>
      <p className="text-xs text-muted-foreground">Стоимость: {reward.cost} коинов</p>
      {progress.enough ? <p className="mt-2 flex items-center gap-2 text-sm font-semibold"><CheckCircle2 className="h-4 w-4" />Коинов хватает</p>
        : <p className="mt-1 text-xs">{balance} из {reward.cost} коинов · осталось {progress.remaining}</p>}
      <progress className="resident-goal-progress mt-2 block h-2 w-full accent-primary" value={reward.cost === 0 ? 1 : progress.current} max={Math.max(1, reward.cost)} aria-label={`Прогресс цели: ${progress.current} из ${reward.cost}`} />
      {reward.condition && <p className="mt-2 whitespace-pre-wrap text-xs text-muted-foreground">{reward.condition}</p>}
      {progress.enough && <p className="mt-1 text-xs text-muted-foreground">Условия получения проверяются отдельно при заказе.</p>}
    </> : <>
      {unavailable && <p className="mt-2 text-xs text-muted-foreground">Выбранная награда сейчас недоступна.</p>}
      <Button variant="outline" disabled={busy || catalog.length === 0} className="mt-3 h-9 w-full gap-2 border-border bg-transparent text-foreground" onClick={() => setOpen(true)}><Gift className="h-4 w-4" />Выбрать награду</Button>
      {!catalog.length && <p className="mt-2 text-xs text-muted-foreground">Доступных наград пока нет.</p>}
    </>}
    <Button variant="link" onClick={onShop} className="mt-1 h-8 px-0 text-foreground">Открыть магазин<ArrowUpRight className="ml-1 h-4 w-4" /></Button>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="web-home-theme max-h-[85dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-lg bg-background text-foreground">
        <DialogTitle className="tracking-normal">Выбрать награду</DialogTitle>
        <DialogDescription>{preview ? 'Тестовые награды · ' : ''}Выбор цели не оформляет заказ и не списывает коины.</DialogDescription>
        <div className="divide-y divide-border">{catalog.map(item => <Button key={item.id} variant="ghost" disabled={busy} className="h-auto w-full justify-between gap-3 rounded-none px-0 py-4 text-left whitespace-normal" onClick={() => { onSelect(item); setOpen(false); }}>
          <span className="min-w-0"><span className="block font-semibold">{item.title}</span>{item.condition && <span className="mt-1 block text-xs text-muted-foreground">{item.condition}</span>}</span>
          <span className="shrink-0 text-sm">{item.cost} коинов</span>
        </Button>)}</div>
      </DialogContent>
    </Dialog>
  </section>;
}
