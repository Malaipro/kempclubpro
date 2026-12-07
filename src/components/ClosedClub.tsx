import outing from '@/assets/gallery/kamp-2.jpg';
import sparring from '@/assets/gallery/kamp-10.jpg';

const pillars = [
  {
    title: 'Мужское окружение',
    description: 'Мужчины, на которых можно опереться. Здесь общаются, делятся опытом и поддерживают друг друга.',
  },
  {
    title: 'Система развития',
    description: 'Регулярные тренировки, совместные мероприятия и новые задачи помогают сохранять дисциплину после интенсива.',
  },
  {
    title: 'Принадлежность к клубу',
    description: 'Внутренняя культура, традиции и совместные испытания. Быть частью КЭМП — значит участвовать в жизни клуба.',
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
            src={outing}
            alt="Участники КЭМП на командном выезде"
            width={1280}
            height={960}
            loading="lazy"
            decoding="async"
            className="aspect-[4/3] w-full rounded-md object-cover md:aspect-[16/7]"
          />
          <img
            src={sparring}
            alt="Участники КЭМП тренируются в спарринге под наблюдением тренера"
            width={1600}
            height={1200}
            loading="lazy"
            decoding="async"
            className="aspect-[4/3] w-full rounded-md object-cover md:aspect-[16/7]"
          />
        </div>

        <ul className="mt-7 grid gap-5 md:grid-cols-3">
          {pillars.map(({ title, description }) => (
            <li key={title} className="border-t border-white/15 pt-4">
              <h3 className="text-base md:text-xl">{title}</h3>
              <p className="mt-2">{description}</p>
            </li>
          ))}
        </ul>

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
