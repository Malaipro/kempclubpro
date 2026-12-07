import React from 'react';
import V2Pyramid from './pyramid/V2Pyramid';
import { Button } from './ui/button';
import { useIsMobile } from '@/hooks/use-mobile';
import { Users, Book, Dumbbell, Award } from 'lucide-react';
export const AboutUs: React.FC = () => {
  const isMobile = useIsMobile();
  const scrollToProgram = () => {
    const programSection = document.getElementById('program');
    if (programSection) {
      programSection.scrollIntoView({
        behavior: 'smooth'
      });
    }
  };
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
        {!isMobile && (
          <Button onClick={scrollToProgram} className="mt-6 bg-kamp-primary text-white hover:bg-kamp-primary/90">
            Узнать больше
          </Button>
        )}
      </div>
    </section>;
};
