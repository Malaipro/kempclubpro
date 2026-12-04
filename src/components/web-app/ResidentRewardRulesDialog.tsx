import { useRef } from 'react';
import { Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

const rewardRules = [
  { activity: 'Тренировка', points: '10', coins: '0' },
  { activity: 'Полная неделя 3/3', points: '+10', coins: '70' },
  { activity: 'Встреча клуба, баня, спортивное мероприятие, визит к резиденту', points: '10', coins: '15' },
  { activity: 'Лекция', points: '10', coins: '0' },
  { activity: 'Мастермайнд', points: '5', coins: '0' },
  { activity: 'Краш-тест', points: '20', coins: '30' },
  { activity: 'Приглашение участника после полной оплаты интенсива', points: '0', coins: '5 000' },
] as const;

export function ResidentRewardRulesDialog() {
  const titleRef = useRef<HTMLHeadingElement>(null);

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="link"
          size="sm"
          className="h-auto min-h-9 w-fit max-w-full justify-start gap-1.5 whitespace-normal px-0 py-1 text-left text-xs text-muted-foreground"
        >
          <Info aria-hidden="true" className="size-4 shrink-0" />
          Как начисляются баллы и коины?
        </Button>
      </DialogTrigger>
      <DialogContent
        className="web-app-theme app-glass-dialog rounded-lg p-4 sm:p-6"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          titleRef.current?.focus({ preventScroll: true });
        }}
      >
        <DialogHeader className="text-left">
          <DialogTitle ref={titleRef} tabIndex={-1}>Как начисляются баллы и коины?</DialogTitle>
          <DialogDescription>
            Баллы влияют на место в клубном рейтинге. Коины можно потратить на награды в магазине.
          </DialogDescription>
        </DialogHeader>

        <table className="w-full border-collapse text-sm">
          <thead className="border-b border-border text-xs text-muted-foreground">
            <tr>
              <th scope="col" className="py-2 pr-2 text-left font-medium">Активность</th>
              <th scope="col" className="px-1 py-2 text-right font-medium">Баллы</th>
              <th scope="col" className="py-2 pl-1 text-right font-medium">Коины</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rewardRules.map(({ activity, points, coins }) => (
              <tr key={activity}>
                <th scope="row" className="py-2 pr-2 text-left font-normal">{activity}</th>
                <td className="whitespace-nowrap px-1 py-2 text-right tabular-nums">{points}</td>
                <td className="whitespace-nowrap py-2 pl-1 text-right tabular-nums">{coins}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="space-y-2 text-sm text-muted-foreground">
          <p>Посещение засчитывается после подтверждения основателем. Для бонуса 3/3 в одной зачётной неделе нужны БЖЖ, ОФП и кикбоксинг.</p>
          <p>Коины за приглашение начисляются один раз после того, как администратор подтвердит полную оплату 60-дневного интенсива приглашённым участником.</p>
        </div>

        <DialogClose asChild>
          <Button type="button" variant="outline" className="justify-self-end">Закрыть</Button>
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}
