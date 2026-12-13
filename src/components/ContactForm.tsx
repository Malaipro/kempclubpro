import { normalizeApplicationPhone } from '../../supabase/functions/_shared/applicationPhone';
import { ApplicationPhoneError } from './contact/ApplicationPhoneError';
import { isPromoDuplicate, type PromoChoice } from '@/lib/promo';
import React, { useEffect, useRef, useState } from 'react';
import { AskQuestion } from './contact/AskQuestion';
import { CourseInfo } from './contact/CourseInfo';
import { useIsMobile } from '@/hooks/use-mobile';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { captureRefFromUrl, getStoredRefCode } from '@/lib/refCapture';
import { captureUtmFromUrl, getStoredUtm, type UtmData } from '@/lib/utmCapture';
import { Loader2, Send, CheckCircle2 } from 'lucide-react';

const SUBMIT_URL = 'https://wfjvjvbjjxcgkaolkgdq.supabase.co/functions/v1/submit-application';

export const ContactForm: React.FC<{ promo?: PromoChoice; onSaved?: (promo?: PromoChoice, fresh?: boolean) => void }> = ({ promo, onSaved }) => {
  const inFlight = useRef(false);
  useEffect(() => {
    if (promo) document.querySelector<HTMLInputElement>('#contact-form form input')?.focus({ preventScroll: true });
  }, [promo]);
  const isMobile = useIsMobile();
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [phoneInvalid, setPhoneInvalid] = useState(false);
  const [social, setSocial] = useState('');
  const [message, setMessage] = useState('');
  const [hpField, setHpField] = useState(''); // honeypot
  const [refCode, setRefCode] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [utmData, setUtmData] = useState<UtmData | null>(null);

  useEffect(() => {
    // Порядок важен: сначала фиксируем метки из URL, затем читаем сохранённые
    captureRefFromUrl();
    captureUtmFromUrl();
    setRefCode(getStoredRefCode());
    setUtmData(getStoredUtm());
  }, []);


  useEffect(() => {
    const fetchActiveStream = async () => {
      try {
        const { data, error } = await supabase
          .from('streams')
          .select('start_date, is_active')
          .order('is_active', { ascending: false })
          .order('start_date', { ascending: true })
          .limit(1)
          .maybeSingle();
        if (data && !error) setStartDate(new Date(data.start_date));
        else setStartDate(new Date('2026-11-02T00:00:00'));
      } catch (e) {
        console.error('Error fetching active stream:', e);
      }
    };
    fetchActiveStream();
    const channel = supabase
      .channel('streams-contactform')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'streams' }, () => fetchActiveStream())
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    if (window.location.hash !== '#contact-form') return;

    const scroll = () => {
      if (window.location.hash !== '#contact-form') return;
      document.getElementById('contact-form')
        ?.scrollIntoView({ block: 'start', behavior: 'instant' });
    };

    const frame = requestAnimationFrame(scroll);
    const delayed = window.setTimeout(scroll, 900);

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(delayed);
    };
  }, []);

  const scrollToContactForm = () => {
    document.getElementById('contact-form')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (inFlight.current) return;

    const trimmedName = name.trim();
    const normalizedPhone = normalizeApplicationPhone(phone);
    if (trimmedName.length < 2) {
      toast.error('Введите имя');
      return;
    }
    if (!normalizedPhone) {
      setPhoneInvalid(true);
      return;
    }

    inFlight.current = true;
    setSubmitting(true);
    try {
      // Перечитываем метки прямо перед отправкой — на случай, если пользователь
      // зашёл по ссылке с UTM уже после монтирования компонента
      const attribution = getStoredUtm() || utmData || undefined;

      const res = await fetch(SUBMIT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: trimmedName,
          phone: normalizedPhone,
          social: social.trim() || undefined,
          message: message.trim() || undefined,
          ref_code: refCode || undefined,
          utm_data: attribution,
          hp_field: hpField, // honeypot
          source: 'contact',
          promo: promo?.view_id ? { view_id: promo.view_id, cta: promo.cta } : undefined,
        }),
      });

      if (res.status === 429) {
        toast.error('Слишком много попыток. Попробуйте позже или напишите нам напрямую: t.me/Dmitriy116');
        return;
      }

      const body = await res.json().catch(() => ({} as { id?: string; error?: string }));

      // Успех только при res.ok && наличии id созданной заявки
      if (!res.ok || !body?.id) {
        if (body?.error === 'invalid_phone') {
          setPhoneInvalid(true);
          return;
        }
        toast.error(
          body?.error === 'name_and_phone_required'
            ? 'Заполните имя и телефон'
            : 'Заявка не сохранилась. Напишите нам напрямую: t.me/Dmitriy116'
        );
        return;
      }

      setSuccess(true);
      setName(''); setPhone(''); setSocial(''); setMessage('');
      toast.success('Заявка принята. Свяжемся в ближайшее время.');

      const fresh = !isPromoDuplicate(body);
      onSaved?.(promo, fresh);
      if (!fresh) return;

      // Цель Яндекс.Метрики — только после подтверждённой записи в БД
      try {
        (window as unknown as { ym?: (id: number, action: string, goal: string) => void })
          .ym?.(105195673, 'reachGoal', 'kemp_application_success');
      } catch { /* noop */ }
    } catch (err) {
      console.error(err);
      toast.error('Ошибка сети. Проверьте соединение или напишите нам: t.me/Dmitriy116');
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  };


  return (
    <section id="contact" className="kamp-section bg-black text-white py-6 md:py-16">
      <div className="kamp-container">
        <div className="section-heading reveal-on-scroll">
          <span className="inline-block text-kamp-primary font-semibold mb-2">Записаться в клуб</span>
          <h2 className="text-white">Готов проверить себя?</h2>
          <p className="text-gray-300">
            Твой путь в КЭМП начинается с первого шага — 60-дневного интенсива. Пройди его, стань частью мужского сообщества и продолжай развитие на следующих уровнях.
          </p>
        </div>

        <div className="mt-6 md:mt-16 grid grid-cols-1 gap-6 md:gap-12">
          <div className="reveal-on-scroll order-2 md:order-1">
            <div id="contact-form" className={`bg-[#111] rounded-xl shadow-soft ${isMobile ? 'p-4' : 'p-8'} border border-gray-800`}>
              <h3 className={`${isMobile ? 'text-lg' : 'text-xl'} font-bold text-white mb-4 md:mb-6`}>Оставить заявку</h3>

              {success ? (
                <div className="text-center py-10">
                  <CheckCircle2 className="w-14 h-14 text-kamp-accent mx-auto mb-4" />
                  <h4 className="text-xl font-semibold text-white mb-2">Заявка принята</h4>
                  <p className="text-gray-300 mb-6">Свяжемся с тобой в ближайшее время.</p>
                  <button
                    type="button"
                    onClick={() => setSuccess(false)}
                    className="text-kamp-accent hover:text-kamp-primary text-sm underline"
                  >
                    Отправить ещё одну заявку
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">Имя *</label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      maxLength={100}
                      required
                      className="w-full px-3 py-2.5 bg-black border border-gray-700 rounded-md text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-kamp-primary focus:border-transparent"
                      placeholder="Как к тебе обращаться"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-application-phone" className="block text-sm font-medium text-gray-300 mb-1">Телефон *</label>
                    <input
                      type="tel"
                      id="contact-application-phone"
                      value={phone}
                      onChange={(e) => { setPhone(e.target.value); setPhoneInvalid(false); }}
                      aria-invalid={phoneInvalid}
                      aria-describedby={phoneInvalid ? 'contact-application-phone-error' : undefined}
                      inputMode="tel"
                      aria-required="true"
                      className="w-full px-3 py-2.5 bg-black border border-gray-700 rounded-md text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-kamp-primary focus:border-transparent"
                      placeholder="+7 (___) ___-__-__"
                    />
                    {phoneInvalid && <ApplicationPhoneError id="contact-application-phone-error" />}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">Telegram или другой контакт</label>
                    <input
                      type="text"
                      value={social}
                      onChange={(e) => setSocial(e.target.value)}
                      maxLength={200}
                      className="w-full px-3 py-2.5 bg-black border border-gray-700 rounded-md text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-kamp-primary focus:border-transparent"
                      placeholder="@username, Instagram, VK"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">Комментарий</label>
                    <textarea
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      rows={3}
                      maxLength={1000}
                      className="w-full px-3 py-2.5 bg-black border border-gray-700 rounded-md text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-kamp-primary focus:border-transparent resize-none"
                      placeholder="Расскажи о себе или задай вопрос"
                    />
                  </div>

                  {/* honeypot: нейтральное имя, скрыто от людей и автозаполнения */}
                  <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', width: '1px', height: '1px', overflow: 'hidden' }}>
                    <input
                      type="text"
                      name="hp_field"
                      id="hp_field"
                      tabIndex={-1}
                      aria-hidden="true"
                      autoComplete="off"
                      value={hpField}
                      onChange={(e) => setHpField(e.target.value)}
                    />
                  </div>


                  {refCode && (
                    <p className="text-xs text-kamp-accent">Заявка отправлена по приглашению · код: {refCode}</p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full bg-kamp-primary hover:bg-kamp-primary/90 disabled:opacity-60 text-white font-semibold py-3 px-4 rounded-md transition-colors flex items-center justify-center gap-2"
                  >
                    {submitting ? (
                      <><Loader2 className="w-4 h-4 animate-spin" /> Отправка…</>
                    ) : (
                      <><Send className="w-4 h-4" /> Отправить заявку</>
                    )}
                  </button>
                  <p className="text-xs text-gray-500 text-center">
                    Отправляя форму, вы соглашаетесь с обработкой персональных данных.
                  </p>
                </form>
              )}
            </div>

            {!isMobile && <AskQuestion />}
          </div>

          <div className="reveal-on-scroll order-1 md:order-2">
            <div className="bg-gradient-to-r from-kamp-accent to-kamp-primary text-white rounded-xl overflow-hidden shadow-lg h-full flex flex-col">
              <div className={`flex-grow ${isMobile ? 'p-4' : 'p-8'}`}>
                <h3 className={`${isMobile ? 'text-lg mb-3' : 'text-xl mb-6'} font-bold`}>Новый интенсив</h3>
                {isMobile ? (
                  <p className="text-white/80 mb-4 text-sm whitespace-pre-line">
                    Идёт запись на следующий интенсив. Оставь заявку, чтобы узнать дату старта и условия участия.
                  </p>
                ) : (
                  <p className="text-white/80 mb-8 whitespace-pre-line">
                    Идёт запись на следующий 60-дневный интенсив. Оставь заявку, чтобы узнать дату старта, программу и условия участия.
                  </p>
                )}
                {!isMobile && <CourseInfo />}
              </div>
              <div className={`${isMobile ? 'p-4' : 'p-6'} bg-black/20 backdrop-blur-sm border-t border-white/10`}>
                <div className="flex items-center">
                  <div className="flex-grow">
                    <div className={`${isMobile ? 'text-base' : 'text-xl'} font-bold`}>Ограниченный набор</div>
                    <div className="text-white/70 text-xs md:text-sm">Запишись прямо сейчас</div>
                  </div>
                  <button onClick={scrollToContactForm} className={`kamp-button text-kamp-primary bg-white hover:bg-white/90 ${isMobile ? 'text-xs px-3 py-2' : 'px-4 py-2.5'}`}>
                    Записаться
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
