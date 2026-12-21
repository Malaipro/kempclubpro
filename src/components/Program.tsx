import React, { useState } from 'react';
import finalTrialsImage from '@/assets/final-trial-obstacle-course.jpg.asset.json';
import tacticalMedicineImage from '@/assets/tactical-medicine.jpg';
import tacticalMedicineImageWebp from '@/assets/tactical-medicine.jpg?format=webp';
import pyramidWorkImage from '@/assets/gallery/kamp-7.jpg';
import shootingRangeImage from '@/assets/shooting-range-training.jpg.asset.json';

interface ProgramDirection {
  id: number;
  title: string;
  /** Абзацы описания. */
  description: string[];
  /** Методическая последовательность или иная короткая строка под описанием. */
  sequence?: string;
  /** Выделенное примечание, например требования безопасности. */
  note?: { title: string; text: string };
  /** Фотография направления: чтобы заменить её, достаточно поменять это поле. */
  image: string;
  imageWebp?: string;
}

// Девять направлений 60-дневного интенсива. Без дат и расписания.
// Нужны оригинальные фотографии КЭМП: 04 (временный кадр занятия в аудитории),
// 05 (стоковое фото).
const programs: ProgramDirection[] = [
  {
    id: 1,
    title: 'Бразильское джиу-джитсу',
    description: [
      'Учимся сохранять спокойствие под давлением, работать в сложных положениях и принимать решения, когда сил недостаточно. Борьба развивает выдержку, технику и умение не сдаваться.',
    ],
    image: '/kemp-v2-assets/program/bjj.jpeg',
  },
  {
    id: 2,
    title: 'Кикбоксинг',
    description: [
      'Ударная техника, работа в парах, защита и контроль дистанции. Развиваем координацию, реакцию, уверенность и способность действовать собранно в условиях физического напряжения.',
    ],
    image: 'https://www.fit-l.com/images/14-812bfw7mtbdl-sl1407.jpg',
  },
  {
    id: 3,
    title: 'ОФП, выносливость и закаливание',
    description: [
      'Функциональные тренировки, развитие силы, выносливости и общей физической подготовки. Пробежки, утренний режим и практики закаливания помогают вырабатывать устойчивые привычки и дисциплину.',
    ],
    image: '/kemp-v2-assets/program/ofp.jpeg',
  },
  {
    id: 4,
    title: 'Пирамида КЭМП — ментальное развитие',
    description: [
      'Работаем с поведением, способностями, убеждениями, ценностями, идентичностью и миссией. Через упражнения, домашние задания и обратную связь учимся лучше понимать себя и переводить решения в конкретные действия.',
    ],
    sequence: 'Окружение → Поведение → Способности → Убеждения и ценности → Идентичность → Миссия',
    image: pyramidWorkImage,
  },
  {
    id: 5,
    title: 'Нутрициология и привычки',
    description: [
      'Разбираем основы питания, восстановления и режима. Учимся выстраивать рацион под собственные задачи, понимать потребности организма и закреплять привычки, которые помогают поддерживать здоровье и работоспособность.',
    ],
    image: 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1000&q=80',
  },
  {
    id: 6,
    title: 'Тактическая медицина и личная безопасность',
    description: [
      'Практические занятия по первой помощи, действиям в нештатных ситуациях и основам самообороны. Развиваем способность сохранять самообладание, оценивать риски и действовать ответственно.',
    ],
    image: tacticalMedicineImage,
    imageWebp: tacticalMedicineImageWebp,
  },
  {
    id: 7,
    title: 'Стрелковая подготовка',
    description: [
      'Практические занятия с несколькими видами настоящего огнестрельного оружия под руководством квалифицированного инструктора.',
      'Участники знакомятся с правилами безопасного обращения с оружием, развивают концентрацию, самоконтроль и ответственность.',
    ],
    note: {
      title: 'Безопасность — обязательное условие.',
      text: 'Занятия проводятся на оборудованном стрельбище, под контролем инструктора, с предварительным инструктажем, соблюдением установленных правил и использованием необходимых средств защиты.',
    },
    image: shootingRangeImage.url,
  },
  {
    id: 8,
    title: 'Командные испытания и выезды',
    description: [
      'Выходим из привычной обстановки: командные задачи, активные мероприятия, пейнтбол и испытания. Учимся взаимодействовать, брать ответственность и поддерживать товарищей в непривычных условиях.',
    ],
    image: '/kemp-v2-assets/program/team.jpeg',
  },
  {
    id: 9,
    title: 'Финальное испытание — «Гонка героев»',
    description: [
      'Завершающий вызов, где участники могут проверить физическую подготовку, выдержку и командную работу. Возможность увидеть собственный прогресс и оценить путь, который прошёл за время интенсива.',
    ],
    image: finalTrialsImage.url,
  },
];

const directionNumber = (id: number) => String(id).padStart(2, '0');

// Из чего состоит интенсив. Без дат и расписания: состав потока уточняется отдельно.
const focusAreas = [
  {
    title: 'Физическое развитие',
    description: 'Кикбоксинг, джиу-джитсу, пробежки и закаливание: сила, выносливость, координация и скорость реакции.',
  },
  {
    title: 'Работа с Пирамидой',
    description: 'Шесть уровней — от окружения до миссии. Разбираем, что в поведении и мышлении мешает расти, и переводим это в действия.',
  },
  {
    title: 'Стрелковая подготовка',
    description: 'Практические занятия с настоящим огнестрельным оружием разных типов под руководством опытного инструктора. Участники знакомятся с правилами безопасного обращения с оружием, развивают концентрацию, самоконтроль и ответственность. Безопасность — обязательное условие. Занятия проводятся на оборудованном стрельбище под контролем инструктора, с соблюдением установленных правил безопасности и использованием необходимых средств защиты.',
  },
  {
    title: 'Нутрициология',
    description: 'Основы мужского питания, рацион под цель, витамины и гидратация, разбор мифов и вредных привычек.',
  },
  {
    title: 'Безопасность',
    description: 'Тактическая медицина и первая помощь, самооборона разрешёнными средствами и её правовые границы.',
  },
  {
    title: 'Командные испытания',
    description: 'Выезды, челленджи и финальные испытания: проверка характера и умения действовать вместе.',
  },
];

interface ProgramImageProps {
  src: string;
  webp?: string;
  alt: string;
  className?: string;
}

const ProgramImage: React.FC<ProgramImageProps> = ({ src, webp, alt, className }) => (
  <picture>
    {webp && <source srcSet={webp} type="image/webp" />}
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      className={className}
    />
  </picture>
);


export const Program: React.FC = () => {
  const [activeProgram, setActiveProgram] = useState(programs[0]);

  return (
    <section id="program" className="kamp-section bg-gray-50 py-10 md:py-16">
      <div className="kamp-container">
        <div className="section-heading reveal-on-scroll mb-6 md:mb-8">
          <span className="inline-block text-kamp-primary font-semibold mb-1 md:mb-2 text-sm md:text-base uppercase tracking-[0.2em]">Уровень 01 · 60 дней</span>
          <h2 className="text-black text-2xl md:text-3xl lg:text-4xl mb-2">Программа КЭМП</h2>
          <p className="text-sm md:text-base">
            Тело, мышление, дисциплина и характер — через системную работу и реальные испытания.
          </p>
        </div>

        <div className="mt-6 md:mt-10">
          <h3 className="text-black text-base md:text-xl font-bold">Что входит в 60 дней</h3>
          <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 md:gap-4">
            {focusAreas.map(({ title, description }, index) => (
              <li key={title} className="rounded-lg border-l-4 border-kamp-primary bg-white p-4 shadow-soft md:p-5">
                <p aria-hidden="true" className="text-xs font-bold tabular-nums tracking-[0.2em] text-kamp-primary">
                  {String(index + 1).padStart(2, '0')}
                </p>
                <h4 className="mt-1 text-sm font-bold text-black md:text-base">{title}</h4>
                <p className="mt-2 text-sm text-gray-700">{description}</p>
              </li>
            ))}
          </ol>
        </div>

        <div className="mt-8 md:mt-12 reveal-on-scroll">
          <h3 className="text-black text-lg md:text-2xl font-bold uppercase tracking-wide">Направления программы</h3>
          <p className="mt-2 max-w-3xl text-sm md:text-base text-gray-700">
            60 дней физического и ментального развития. Единоборства, работа над собой, практические навыки и испытания.
            Каждый элемент программы помогает формировать дисциплину, характер и способность действовать.
          </p>

          <div className="mt-5 grid min-w-0 gap-4 md:grid-cols-[minmax(0,19rem)_minmax(0,1fr)] md:items-start md:gap-6">
            <div
              role="group"
              aria-label="Направления программы"
              className="-mx-1 flex min-w-0 gap-2 overflow-x-auto px-1 pb-2 md:mx-0 md:flex-col md:gap-1.5 md:overflow-visible md:px-0 md:pb-0"
            >
              {programs.map((program) => {
                const active = activeProgram.id === program.id;
                return (
                  <button
                    key={program.id}
                    type="button"
                    aria-controls={`program-direction-${program.id}`}
                    id={`program-tab-${program.id}`}
                    aria-pressed={active}
                    onClick={() => setActiveProgram(program)}
                    className={`flex w-40 shrink-0 items-start gap-2 rounded-lg border-l-4 px-3 py-2.5 text-left transition-colors duration-200 md:w-full md:items-center md:gap-3 ${
                      active
                        ? 'border-kamp-primary bg-white shadow-soft'
                        : 'border-transparent bg-white/60 hover:bg-white hover:shadow-soft'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`text-xs font-bold tabular-nums tracking-[0.15em] ${active ? 'text-kamp-primary' : 'text-gray-400'}`}
                    >
                      {directionNumber(program.id)}
                    </span>
                    <span className={`text-sm font-bold leading-snug ${active ? 'text-kamp-primary' : 'text-gray-700'}`}>
                      {program.title}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="min-w-0">
              {programs.map((program) => {
                const active = activeProgram.id === program.id;
                return (
                  <article
                    key={program.id}
                    id={`program-direction-${program.id}`}
                    aria-labelledby={`program-tab-${program.id}`}
                    hidden={!active}
                    className="min-w-0 overflow-hidden rounded-xl bg-white shadow-soft"
                  >
                    <div className="relative aspect-[16/9] max-h-80 w-full overflow-hidden bg-gray-200">
                      <ProgramImage
                        src={program.image}
                        webp={program.imageWebp}
                        alt={program.title}
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent"></div>
                      <div className="absolute bottom-0 left-0 p-4 text-white md:p-6">
                        <p aria-hidden="true" className="text-xs font-bold tabular-nums tracking-[0.2em] text-white/80">
                          {directionNumber(program.id)} / {directionNumber(programs.length)}
                        </p>
                        <h4 className="mt-1 text-lg font-bold md:text-2xl">{program.title}</h4>
                      </div>
                    </div>
                    <div className="space-y-3 p-4 text-sm text-gray-700 md:p-6 md:text-base">
                      {program.description.map((paragraph) => (
                        <p key={paragraph} className="text-gray-700">{paragraph}</p>
                      ))}
                      {program.sequence && (
                        <p className="border-l-4 border-kamp-primary pl-3 text-sm font-semibold text-black">
                          {program.sequence}
                        </p>
                      )}
                      {program.note && (
                        <p className="rounded-lg border-l-4 border-kamp-primary bg-gray-50 p-3 text-sm text-gray-700">
                          <strong className="text-black">{program.note.title}</strong> {program.note.text}
                        </p>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
