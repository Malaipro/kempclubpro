import { useRef, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { emptyV2LeadFields, formatV2Phone, validateV2Lead, V2_DEMO_STATUS, type V2LeadFields, type V2LeadErrors, type V2LeadIntent } from './v2LeadTypes';

// The demo has no transport callback and cannot switch to a live submission mode.
export function V2DemoForm({ intent }: { intent: V2LeadIntent }) {
  const [fields, setFields] = useState(emptyV2LeadFields);
  const [errors, setErrors] = useState<V2LeadErrors>({});
  const [demonstrated, setDemonstrated] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const club = intent === 'club_intro';
  const prefix = `v2-${intent}`;

  function change(key: keyof V2LeadFields, value: string) {
    setFields(previous => ({ ...previous, [key]: key === 'phone' ? formatV2Phone(value) : value }));
    setErrors(previous => ({ ...previous, [key]: undefined }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    event.stopPropagation();
    const nextErrors = validateV2Lead(intent, fields);
    setErrors(nextErrors);
    const firstKey = Object.keys(nextErrors)[0];
    if (firstKey) {
      form.current?.querySelector<HTMLElement>(`[id="${prefix}-${firstKey}"]`)?.focus();
      return;
    }
    setFields(emptyV2LeadFields());
    setDemonstrated(true);
  }

  if (demonstrated) return (
    <div className="v2-demo-result" role="status" aria-live="polite" tabIndex={-1} ref={element => element?.focus()}>
      <p className="v2-display">{V2_DEMO_STATUS}</p>
      <p>Отправка заявок пока не подключена.</p>
    </div>
  );

  const fieldProps = (key: keyof V2LeadFields) => ({
    id: `${prefix}-${key}`,
    value: fields[key],
    className: 'v2-lead-input ym-disable-keys ym-hide-content',
    autoComplete: 'off',
    'data-private': 'true',
    'aria-invalid': Boolean(errors[key]),
    'aria-describedby': errors[key] ? `${prefix}-${key}-error` : undefined,
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => change(key, event.target.value),
  });
  const error = (key: keyof V2LeadFields) => errors[key] && <p id={`${prefix}-${key}-error`} className="v2-lead-error" role="alert">{errors[key]}</p>;

  return (
    <form ref={form} className="v2-lead-form ym-hide-content ym-disable-keys" onSubmit={submit} noValidate autoComplete="off"
      onInput={event => event.stopPropagation()} onChange={event => event.stopPropagation()}
      onKeyUp={event => event.stopPropagation()}>
      <div className="v2-lead-field">
        <label htmlFor={`${prefix}-name`}>Имя <span aria-hidden="true">*</span></label>
        <input {...fieldProps('name')} type="text" required minLength={2} maxLength={100} placeholder="Ваше имя" />
        {error('name')}
      </div>
      <div className="v2-lead-field">
        <label htmlFor={`${prefix}-phone`}>Телефон <span aria-hidden="true">*</span></label>
        <input {...fieldProps('phone')} type="tel" inputMode="tel" required maxLength={18} placeholder="+7 (___) ___-__-__" />
        {error('phone')}
      </div>
      {club && <>
        <div className="v2-lead-field">
          <label htmlFor={`${prefix}-telegram`}>Telegram <span className="v2-lead-optional">необязательно</span></label>
          <input {...fieldProps('telegram')} type="text" maxLength={33} placeholder="@username" spellCheck={false} />
          {error('telegram')}
        </div>
        <div className="v2-lead-field">
          <label htmlFor={`${prefix}-question`}>Вопрос <span className="v2-lead-optional">необязательно</span></label>
          <textarea {...fieldProps('question')} rows={3} maxLength={500} placeholder="Что хотите узнать о клубе?" />
          <span className="v2-lead-counter" aria-hidden="true">{fields.question.length} / 500</span>
          {error('question')}
        </div>
      </>}
      <div className="v2-lead-trap" aria-hidden="true">
        <label htmlFor={`${prefix}-website`}>Сайт</label>
        <input {...fieldProps('website')} type="text" tabIndex={-1} maxLength={100} />
      </div>
      {errors.website && <p className="v2-lead-error" role="alert">{errors.website}</p>}
      <p className="v2-lead-demo-note">Демонстрационная форма · без отправки данных</p>
      <Button type="submit" className="v2-btn v2-btn-primary v2-lead-submit">
        {club ? 'Отправить заявку' : 'Записаться на тренировку'}
      </Button>
    </form>
  );
}

const V2TrialForm = () => <V2DemoForm intent="trial_training" />;
export default V2TrialForm;