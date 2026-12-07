import React, { useState } from 'react';
import V2Pyramid from './pyramid/V2Pyramid';
import { Button } from './ui/button';
import { Users, Book, Dumbbell, Award } from 'lucide-react';
export const AboutUs: React.FC = () => {
  const [practiceOpen, setPracticeOpen] = useState(false);
  const practiceSteps = [{
    title: 'Находим уровень',
    description: 'Разбираем запрос участника и определяем, на каком уровне Пирамиды он находится: окружение, поведение, способности, убеждения и ценности, идентичность или миссия.'
  }, {
    title: 'Переводим в действие',
    description: 'Для выбранного уровня формулируем конкретные шаги: что делать на тренировках, в привычках и в ежедневных решениях.'
  }, {
    title: 'Закрепляем в окружении',
    description: 'Команда и наставники помогают держать договорённости. Когда уровень закреплён, переходим к следующему — от основания к вершине.'
  }];
  const features = [{
    icon: <Users className="w-5 h-5 md:w-6 md:h-6 text-kamp-primary" />,
    title: "Окружение",
    description: "Мужчины, которые разделяют твои ценности и стремление к развитию. Здесь поддерживают, делятся опытом и помогают двигаться вперёд."
  }, {
    icon: <Book className="w-5 h-5 md:w-6 md:h-6 text-kamp-primary" />,
    title: "Развитие",
    description: "Системная работа над телом, мышлением и привычками. Каждый новый этап помогает закреплять достигнутое и ставить более высокие цели."
  }, {
    icon: <Dumbbell className="w-5 h-5 md:w-6 md:h-6 text-kamp-primary" />,
    title: "Испытания",
    description: "Выход за привычные границы через физические и интеллектуальные вызовы. Возможность проверить свои решения, выдержку и готовность действовать."
  }, {
    icon: <Award className="w-5 h-5 md:w-6 md:h-6 text-kamp-primary" />,
    title: "Лидерство",
    description: "Умение брать ответственность за себя и команду. Возможность проявлять инициативу, поддерживать товарищей и становиться опорой для других."
  }];

  return <section id="about" className="kamp-section bg-kamp-light border-t-4 border-kamp-primary">
      <div className="kamp-container">
        <div className="section-heading reveal-on-scroll max-w-3xl mx-auto">
          <span className="inline-block text-kamp-accent font-semibold mb-2 uppercase tracking-wider">О клубе</span>
          <h2 className="text-white mb-4">Больше, чем тренировки</h2>
          <p className="text-balance text-gray-300 max-w-2xl mx-auto">
            КЭМП — закрытое мужское сообщество. Здесь формируются дисциплина, 
            сильное окружение и привычка развиваться постоянно.
          </p>
        </div>

        <div className="mt-8 md:mt-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-8 reveal-on-scroll">
          {features.map((feature, index) => <div key={index} className="bg-[#222226] border border-gray-700/50 p-4 md:p-6 rounded-lg hover:border-kamp-primary/50 transition-all duration-300 flex flex-col h-full">
              <div className="flex flex-col items-center mb-4">
                <div className="flex-shrink-0 mb-2">
                  {feature.icon}
                </div>
                <h3 className="text-white font-semibold text-center w-full truncate px-2 text-sm md:text-base">{feature.title}</h3>
              </div>
              <p className="text-gray-400 text-xs md:text-sm flex-grow text-center">{feature.description}</p>
            </div>)}
        </div>

        <V2Pyramid />
        <div className="mt-8 border-t border-white/15 pt-6 text-left md:mt-10">
          <h3 className="text-base font-bold text-white md:text-xl">Как мы работаем с Пирамидой на практике</h3>
          <p className="mt-2 max-w-3xl text-sm text-gray-300 md:text-base">
            Пирамида — рабочий инструмент интенсива, а не схема на стене. С её помощью участник видит,
            что именно мешает ему расти, и получает понятный следующий шаг.
          </p>
          <Button
            type="button"
            onClick={() => setPracticeOpen(open => !open)}
            aria-expanded={practiceOpen}
            aria-controls="pyramid-practice"
            className="mt-5 bg-kamp-primary text-white hover:bg-kamp-primary/90"
          >
            {practiceOpen ? 'Свернуть' : 'Узнать больше'}
          </Button>
          <ol id="pyramid-practice" className={practiceOpen ? 'mt-6 grid gap-5 md:grid-cols-3 md:gap-8' : 'hidden'}>
            {practiceSteps.map(({ title, description }, index) => (
              <li key={title} className="border-t-2 border-kamp-primary pt-4">
                <p aria-hidden="true" className="text-xs font-bold tabular-nums tracking-[0.2em] text-kamp-accent">
                  Шаг {index + 1}
                </p>
                <h4 className="mt-1 text-base font-bold text-white">{title}</h4>
                <p className="mt-2 text-sm text-gray-300">{description}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>;
};
