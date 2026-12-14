import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { PROMO_BUCKET, type PromoCTA, type PromoKind, type PromoOffer } from '@/lib/promo';

export function usePromoImage(path: string | null) {
  const [image, setImage] = useState<{ path: string; url: string } | null>(null);
  useEffect(() => {
    if (!path) return;
    let cancelled = false;
    let url: string | undefined;
    void supabase.storage.from(PROMO_BUCKET).download(path).then(({ data }) => {
      if (!cancelled && data && /^image\/(jpeg|png|webp)$/.test(data.type)) {
        url = URL.createObjectURL(data);
        setImage({ path, url });
      }
    }).catch(() => { /* Text remains usable if the image is unavailable. */ });
    return () => { cancelled = true; if (url) URL.revokeObjectURL(url); };
  }, [path]);
  return image?.path === path ? image.url : undefined;
}

export function PromoCard({ offer, choose, headingId, imageOverride, mobilePreview = false }: {
  offer: PromoOffer; choose?: (cta: PromoCTA, kind: PromoKind) => void; headingId: string; imageOverride?: string; mobilePreview?: boolean;
}) {
  const storedImage = usePromoImage(imageOverride ? null : offer.image_path);
  const image = imageOverride || storedImage;
  const date = offer.event_date && new Intl.DateTimeFormat('ru-RU', {
    dateStyle: 'long', timeZone: 'Europe/Moscow',
  }).format(new Date(offer.event_date + 'T12:00:00Z'));

  return (
    <article className="min-w-0 bg-[#151515] text-white">
      {offer.eyebrow && <p className="px-4 pt-4 text-xs font-bold uppercase tracking-wider text-[#ff5757]">{offer.eyebrow}</p>}
      {image && <img src={image} alt={offer.image_alt.trim()} className="mt-3 aspect-[16/8] w-full object-cover" />}
      <div className="space-y-3 break-words p-4 sm:p-6">
        <h2 id={headingId} className="font-display text-xl font-extrabold sm:text-3xl">{offer.title || 'Заголовок кампании'}</h2>
        {offer.subtitle && <p className="font-display font-extrabold text-[#ff5757]">{offer.subtitle}</p>}
        {offer.description && <p className="whitespace-pre-line">{offer.description}</p>}
        {(offer.event_name || date) && <p className="font-semibold">{[offer.event_name, date].filter(Boolean).join(' · ')}</p>}
        <div className={cn('grid grid-cols-1 gap-2 [&>button]:w-full',
          !mobilePreview && 'sm:flex sm:flex-wrap sm:[&>button]:w-auto')}>
          {offer.primary_kind && <Button type="button" className="h-auto min-h-11 whitespace-normal bg-[#E60000] text-white hover:bg-[#bd0000] focus-visible:ring-white/80 disabled:opacity-100"
            disabled={!choose} onClick={() => choose?.('primary', offer.primary_kind!)}>{offer.primary_label}</Button>}
          {offer.secondary_kind && <Button type="button" variant="outline" className="h-auto min-h-11 whitespace-normal border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white focus-visible:ring-white/80 disabled:opacity-100"
            disabled={!choose} onClick={() => choose?.('secondary', offer.secondary_kind!)}>{offer.secondary_label}</Button>}
        </div>
      </div>
    </article>
  );
}
