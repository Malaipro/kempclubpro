import { useRef } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import V2TrialForm from './V2TrialForm';
import V2ClubIntroForm from './V2ClubIntroForm';
import { getV2LeadAttribution, type V2LeadIntent } from './v2LeadTypes';

export default function V2LeadModal({ intent, onClose, returnFocus }: {
  intent: V2LeadIntent;
  onClose: () => void;
  returnFocus: HTMLElement | null;
}) {
  // Prepared for a separately reviewed integration. Never sent or persisted.
  const attribution = useRef(getV2LeadAttribution(intent));
  const content = useRef<HTMLDivElement>(null);
  const trial = attribution.current.lead_intent === 'trial_training';
  return (
    <DialogPrimitive.Root open onOpenChange={open => { if (!open) onClose(); }}>
      <DialogPrimitive.Portal>
        <div className="v2-site-theme v2-modal-theme">
          <DialogPrimitive.Overlay className="v2-lead-overlay" />
          <DialogPrimitive.Content ref={content} className="v2-lead-modal ym-hide-content ym-disable-keys"
            onOpenAutoFocus={event => { event.preventDefault(); content.current?.querySelector<HTMLInputElement>('input[required]')?.focus(); }}
            onCloseAutoFocus={event => { event.preventDefault(); returnFocus?.focus({ preventScroll: true }); }}>
            <header className="v2-lead-modal-head">
              <p className="v2-eyebrow">КЭМП · Казань</p>
              <DialogPrimitive.Title className="v2-display v2-lead-modal-title">
                {trial ? 'Бесплатная тренировка' : 'Знакомство с клубом'}
              </DialogPrimitive.Title>
              <DialogPrimitive.Description className="v2-lead-modal-description">
                {trial ? 'Первый шаг в мужское окружение КЭМП.' : 'Узнайте больше о закрытом мужском клубе.'}
              </DialogPrimitive.Description>
            </header>
            <DialogPrimitive.Close asChild>
              <Button type="button" variant="ghost" size="icon" className="v2-lead-close" aria-label="Закрыть форму" title="Закрыть форму"><X aria-hidden="true" /></Button>
            </DialogPrimitive.Close>
            {trial ? <V2TrialForm /> : <V2ClubIntroForm />}
          </DialogPrimitive.Content>
        </div>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}