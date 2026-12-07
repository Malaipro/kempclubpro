import outing from '@/assets/gallery/club-lake-outing.jpg.asset.json';
import sparring from '@/assets/gallery/club-gym-group.jpg.asset.json';

const directions = [
  {
    title: 'Бизнес и развитие',
    items: [
      'Мастермайнды',
      'Лекции приглашённых спикеров',
      'Бизнес-мероприятия',
      'Обмен опытом и поддержка предпринимателей',
    ],
  },
  {
    title: 'Мужские мероприятия',
    items: ['Пейнтбол', 'Стрельбище', 'Баня', 'Совместные выезды и испытания'],
  },
  {
    title: 'Семья и традиции',
    items: [
      'Семейные мероприятия и поездки',
      'Выезды за грибами и ягодами',
      'Путешествия с семьями: Юрьевские пещеры, Богатырская застава',
      'Семейные ценности — часть философии клуба',
    ],
  },
  {
    title: 'Спорт и окружение',
    items: ['Регулярные тренировки', 'Единоборства', 'Дисциплина и взаимная поддержка'],
  },
];

export function ClosedClub() {
  return (
    <section
      id="club"
      aria-labelledby="closed-club-title"
      className="kamp-section scroll-mt-20 border-t border-white/10 bg-[#121212]"
    >
      <div className="kamp-container">
        <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-kamp-accent">
          Закрытый мужской клуб
        </p>
        <h2 id="closed-club-title" className="max-w-3xl text-balance font-extrabold uppercase">
          60 дней заканчиваются. КЭМП — нет.
        </h2>
        <p className="mt-4 max-w-2xl">
          Интенсив помогает заложить фундамент. После его завершения можно продолжить тренировки,
          развитие и участие в жизни закрытого клуба.
        </p>

        <div className="mt-7 grid grid-cols-2 gap-3 md:gap-5">
          <img
            src={outing.url}
            alt="Участники КЭМП после бани на выезде у озера"
            width={960}
            height={1280}
            loading="lazy"
            decoding="async"
            className="aspect-[4/3] w-full rounded-md object-cover object-[center_66%] md:aspect-[16/7]"
          />
          <img
            src={sparring.url}
            alt="Участники КЭМП в зале единоборств после тренировки"
            width={1280}
            height={959}
            loading="lazy"
            decoding="async"
            className="aspect-[4/3] w-full rounded-md object-cover object-[center_74%] md:aspect-[16/7]"
          />
        </div>

        <h3 className="mt-9 text-base md:text-xl">Четыре направления клубной жизни</h3>
        <ol className="mt-5 grid gap-x-8 gap-y-7 sm:grid-cols-2 lg:grid-cols-4">
          {directions.map(({ title, items }, index) => (
            <li key={title} className="border-t-2 border-kamp-primary pt-4">
              <p aria-hidden="true" className="text-xs font-bold tabular-nums tracking-[0.2em] text-kamp-accent">
                {String(index + 1).padStart(2, '0')}
              </p>
              <h4 className="mt-1 text-base font-extrabold uppercase text-white md:text-lg">{title}</h4>
              <ul className="mt-3 space-y-2 text-sm text-gray-300 md:text-base">
                {items.map(item => (
                  <li key={item} className="flex gap-2">
                    <span aria-hidden="true" className="mt-[0.6em] h-1 w-1 flex-none rounded-full bg-kamp-primary" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>

        <a
          href="#contact-form"
          onClick={event => event.stopPropagation()}
          className="kamp-button-primary mt-7 inline-flex items-center justify-center bg-kamp-primary text-center hover:bg-kamp-primary/90"
        >
          Познакомиться с клубом
        </a>
      </div>
    </section>
  );
}
