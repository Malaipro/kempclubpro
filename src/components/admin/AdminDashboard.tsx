import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { User, Activity, Users, Layers, Zap, Calendar, Settings, MessageSquare, Camera, FileText, Target, Shield, UserCog, FileSignature, Share2, BookOpen, Gift, Send, Triangle, NotebookPen, Megaphone, Tag, Trophy } from 'lucide-react';
import { ChallengesManagement } from './ChallengesManagement';
import { TeamsManagement } from './TeamsManagement';
import { CaptainsRatingDashboard } from './CaptainsRatingDashboard';
import { CaptainDashboard } from './CaptainDashboard';
import { MastermindManagement } from './MastermindManagement';

import { TagsManagement } from './TagsManagement';
import { BroadcastManagement } from './BroadcastManagement';
import { JournalManagement } from './JournalManagement';
import { ApplicationsManagement } from './ApplicationsManagement';
import { PromoAdmin } from '@/components/promo/PromoAdmin';
import { Inbox } from 'lucide-react';
import { PyramidManagement } from './PyramidManagement';
import { TelegramLeadsManagement } from './TelegramLeadsManagement';
import { HomeworkManagement } from './HomeworkManagement';
import { RewardsManagement } from './RewardsManagement';
import { ContentManager } from '@/components/cms/ContentManager';
import { ActivityManagement } from './ActivityManagement';
import { AsceticManagement } from '@/components/kamp/AsceticManagement';
import { EnhancedCooperTest } from '@/components/cooper/EnhancedCooperTest';
import { EnhancedParticipantManagement } from '@/components/admin/EnhancedParticipantManagement';
import { ParticipantStatusManagement } from '@/components/admin/ParticipantStatusManagement';
import { EnhancedStreamManagement } from '@/components/admin/EnhancedStreamManagement';
import { IntensiveScheduleManagement } from '@/components/schedule/IntensiveScheduleManagement';
import { ClubScheduleManagement } from '@/components/schedule/ClubScheduleManagement';
import { TestimonialManagement } from './TestimonialManagement';
import { MomentsManagement } from './MomentsManagement';
import { ContentBlocksManagement } from './ContentBlocksManagement';
import { InstructionsManagement } from './InstructionsManagement';
import { SecurityEnhancements } from '@/components/security/SecurityEnhancements';
import { ContractManagement } from './ContractManagement';
import { ReferralsManagement } from './ReferralsManagement';
import { MaterialsManagement } from './MaterialsManagement';
import { KampSystem } from '@/components/kamp';
import { StreamDashboard } from './StreamDashboard';
import { BarChart3 } from 'lucide-react';

export const AdminDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState('applications');
  return <div className="w-full">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        {/* Navigation Tabs */}
        <div className="mb-6 overflow-x-auto">
          <TabsList className="flex w-max min-w-full h-auto p-1 gap-1 bg-muted/50">
            <TabsTrigger value="applications" className="flex flex-col items-center gap-1 text-xs px-4 py-3 min-w-[70px] flex-shrink-0 text-gray-300 hover:text-white data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-colors">
              <Inbox className="w-4 h-4" />
              <span className="whitespace-nowrap">Заявки</span>
            </TabsTrigger>

            <TabsTrigger value="promo" className="px-4 py-3 text-xs">Промокампании</TabsTrigger>

            <TabsTrigger value="kamp" className="flex flex-col items-center gap-1 text-xs px-4 py-3 min-w-[70px] flex-shrink-0 text-gray-300 hover:text-white data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-colors">
              <User className="w-4 h-4" />
              <span className="whitespace-nowrap">КЭМП</span>
            </TabsTrigger>
            
            <TabsTrigger value="ascetics" className="flex flex-col items-center gap-1 text-xs px-4 py-3 min-w-[70px] flex-shrink-0 text-gray-300 hover:text-white data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-colors">
              <Target className="w-4 h-4" />
              <span className="whitespace-nowrap">Аскезы</span>
            </TabsTrigger>
            
            <TabsTrigger value="activities" className="flex flex-col items-center gap-1 text-xs px-4 py-3 min-w-[70px] flex-shrink-0 text-gray-300 hover:text-white data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-colors">
              <Activity className="w-4 h-4" />
              <span className="whitespace-nowrap">Актив.</span>
            </TabsTrigger>
            
            <TabsTrigger value="participants" className="flex flex-col items-center gap-1 text-xs px-4 py-3 min-w-[70px] flex-shrink-0 text-gray-300 hover:text-white data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-colors">
              <Users className="w-4 h-4" />
              <span className="whitespace-nowrap">Участн.</span>
            </TabsTrigger>
            
            <TabsTrigger value="statuses" className="flex flex-col items-center gap-1 text-xs px-4 py-3 min-w-[70px] flex-shrink-0 text-gray-300 hover:text-white data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-colors">
              <UserCog className="w-4 h-4" />
              <span className="whitespace-nowrap">Статусы</span>
            </TabsTrigger>
            
            <TabsTrigger value="streams" className="flex flex-col items-center gap-1 text-xs px-4 py-3 min-w-[70px] flex-shrink-0 text-gray-300 hover:text-white data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-colors">
              <Layers className="w-4 h-4" />
              <span className="whitespace-nowrap">Потоки</span>
            </TabsTrigger>
            
            <TabsTrigger value="cooper" className="flex flex-col items-center gap-1 text-xs px-4 py-3 min-w-[70px] flex-shrink-0 text-gray-300 hover:text-white data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-colors">
              <Zap className="w-4 h-4" />
              <span className="whitespace-nowrap">Купер</span>
            </TabsTrigger>
            
            <TabsTrigger value="homework" className="flex flex-col items-center gap-1 text-xs px-4 py-3 min-w-[70px] flex-shrink-0 text-gray-300 hover:text-white data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-colors">
              <BookOpen className="w-4 h-4" />
              <span className="whitespace-nowrap">ДЗ</span>
            </TabsTrigger>
            
            <TabsTrigger value="rewards" className="flex flex-col items-center gap-1 text-xs px-4 py-3 min-w-[70px] flex-shrink-0 text-gray-300 hover:text-white data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-colors">
              <Gift className="w-4 h-4" />
              <span className="whitespace-nowrap">Награды</span>
            </TabsTrigger>
            
            <TabsTrigger value="intensive-schedule" className="flex flex-col items-center gap-1 text-xs px-4 py-3 min-w-[70px] flex-shrink-0 text-gray-300 hover:text-white data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-colors">
              <Calendar className="w-4 h-4" />
              <span className="whitespace-nowrap">Интенсив</span>
            </TabsTrigger>
            
            <TabsTrigger value="club-schedule" className="flex flex-col items-center gap-1 text-xs px-4 py-3 min-w-[70px] flex-shrink-0 text-gray-300 hover:text-white data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-colors">
              <Calendar className="w-4 h-4" />
              <span className="whitespace-nowrap">Клуб</span>
            </TabsTrigger>
            
            <TabsTrigger value="testimonials" className="flex flex-col items-center gap-1 text-xs px-4 py-3 min-w-[70px] flex-shrink-0 text-gray-300 hover:text-white data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-colors">
              <MessageSquare className="w-4 h-4" />
              <span className="whitespace-nowrap">Отзывы</span>
            </TabsTrigger>
            
            <TabsTrigger value="moments" className="flex flex-col items-center gap-1 text-xs px-4 py-3 min-w-[70px] flex-shrink-0 text-gray-300 hover:text-white data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-colors">
              <Camera className="w-4 h-4" />
              <span className="whitespace-nowrap">Моменты</span>
            </TabsTrigger>
            
            <TabsTrigger value="instructions" className="flex flex-col items-center gap-1 text-xs px-4 py-3 min-w-[70px] flex-shrink-0 text-gray-300 hover:text-white data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-colors">
              <FileText className="w-4 h-4" />
              <span className="whitespace-nowrap">Инструкц.</span>
            </TabsTrigger>
            
            <TabsTrigger value="content" className="flex flex-col items-center gap-1 text-xs px-4 py-3 min-w-[70px] flex-shrink-0 text-gray-300 hover:text-white data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-colors">
              <FileText className="w-4 h-4" />
              <span className="whitespace-nowrap">Контент</span>
            </TabsTrigger>

            <TabsTrigger value="materials" className="flex flex-col items-center gap-1 text-xs px-4 py-3 min-w-[70px] flex-shrink-0 text-gray-300 hover:text-white data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-colors">
              <BookOpen className="w-4 h-4" />
              <span className="whitespace-nowrap">Материалы</span>
            </TabsTrigger>
            
            <TabsTrigger value="contracts" className="flex flex-col items-center gap-1 text-xs px-4 py-3 min-w-[70px] flex-shrink-0 text-gray-300 hover:text-white data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-colors">
              <FileSignature className="w-4 h-4" />
              <span className="whitespace-nowrap">Договоры</span>
            </TabsTrigger>

            <TabsTrigger value="referrals" className="flex flex-col items-center gap-1 text-xs px-4 py-3 min-w-[70px] flex-shrink-0 text-gray-300 hover:text-white data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-colors">
              <Share2 className="w-4 h-4" />
              <span className="whitespace-nowrap">Рефералы</span>
            </TabsTrigger>
            
            <TabsTrigger value="security" className="flex flex-col items-center gap-1 text-xs px-4 py-3 min-w-[70px] flex-shrink-0 text-gray-300 hover:text-white data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-colors">
              <Shield className="w-4 h-4" />
              <span className="whitespace-nowrap">Безопасн.</span>
            </TabsTrigger>

            <TabsTrigger value="telegram-leads" className="flex flex-col items-center gap-1 text-xs px-4 py-3 min-w-[70px] flex-shrink-0 text-gray-300 hover:text-white data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-colors">
              <Send className="w-4 h-4" />
              <span className="whitespace-nowrap">TG-заявки</span>
            </TabsTrigger>

            <TabsTrigger value="pyramid" className="flex flex-col items-center gap-1 text-xs px-4 py-3 min-w-[70px] flex-shrink-0 text-gray-300 hover:text-white data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-colors">
              <Triangle className="w-4 h-4" />
              <span className="whitespace-nowrap">Пирамида</span>
            </TabsTrigger>

            <TabsTrigger value="journal" className="flex flex-col items-center gap-1 text-xs px-4 py-3 min-w-[70px] flex-shrink-0 text-gray-300 hover:text-white data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-colors">
              <NotebookPen className="w-4 h-4" />
              <span className="whitespace-nowrap">Ежедневник</span>
            </TabsTrigger>

            <TabsTrigger value="broadcasts" className="flex flex-col items-center gap-1 text-xs px-4 py-3 min-w-[70px] flex-shrink-0 text-gray-300 hover:text-white data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-colors">
              <Megaphone className="w-4 h-4" />
              <span className="whitespace-nowrap">Рассылки</span>
            </TabsTrigger>

            <TabsTrigger value="challenges" className="flex flex-col items-center gap-1 text-xs px-4 py-3 min-w-[70px] flex-shrink-0 text-gray-300 hover:text-white data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-colors">
              <Trophy className="w-4 h-4" />
              <span className="whitespace-nowrap">Челленджи</span>
            </TabsTrigger>

            <TabsTrigger value="mastermind" className="flex flex-col items-center gap-1 text-xs px-4 py-3 min-w-[70px] flex-shrink-0 text-gray-300 hover:text-white data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-colors">
              <Users className="w-4 h-4" />
              <span className="whitespace-nowrap">Мастермайнд</span>
            </TabsTrigger>

            <TabsTrigger value="tags" className="flex flex-col items-center gap-1 text-xs px-4 py-3 min-w-[70px] flex-shrink-0 text-gray-300 hover:text-white data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-colors">
              <Tag className="w-4 h-4" />
              <span className="whitespace-nowrap">Теги</span>
            </TabsTrigger>

            <TabsTrigger value="stream-dashboard" className="flex flex-col items-center gap-1 text-xs px-4 py-3 min-w-[70px] flex-shrink-0 text-gray-300 hover:text-white data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-colors">
              <BarChart3 className="w-4 h-4" />
              <span className="whitespace-nowrap">Дашборд Поток</span>
            </TabsTrigger>

            <TabsTrigger value="teams" className="flex flex-col items-center gap-1 text-xs px-4 py-3 min-w-[70px] flex-shrink-0 text-gray-300 hover:text-white data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-colors">
              <Users className="w-4 h-4" />
              <span className="whitespace-nowrap">Команды</span>
            </TabsTrigger>

            <TabsTrigger value="captains-rating" className="flex flex-col items-center gap-1 text-xs px-4 py-3 min-w-[70px] flex-shrink-0 text-gray-300 hover:text-white data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-colors">
              <Trophy className="w-4 h-4" />
              <span className="whitespace-nowrap">Рейтинг капитанов</span>
            </TabsTrigger>

            <TabsTrigger value="captain-dashboard" className="flex flex-col items-center gap-1 text-xs px-4 py-3 min-w-[70px] flex-shrink-0 text-gray-300 hover:text-white data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-colors">
              <Shield className="w-4 h-4" />
              <span className="whitespace-nowrap">ЛК Капитана</span>
            </TabsTrigger>




          </TabsList>
        </div>

        {/* Tab Content */}
        <TabsContent value="promo"><PromoAdmin /></TabsContent>
        <TabsContent value="applications" className="mt-0">
          <ApplicationsManagement />
        </TabsContent>

        <TabsContent value="kamp" className="mt-0">
          <KampSystem />
        </TabsContent>
        
        <TabsContent value="ascetics" className="mt-0">
          <AsceticManagement />
        </TabsContent>
        
        <TabsContent value="activities" className="mt-0">
          <ActivityManagement />
        </TabsContent>
        
        <TabsContent value="participants" className="mt-0">
          <EnhancedParticipantManagement />
        </TabsContent>
        
        <TabsContent value="statuses" className="mt-0">
          <ParticipantStatusManagement />
        </TabsContent>
        
        <TabsContent value="streams" className="mt-0">
          <EnhancedStreamManagement />
        </TabsContent>
        
        <TabsContent value="cooper" className="mt-0">
          <EnhancedCooperTest />
        </TabsContent>

        <TabsContent value="homework" className="mt-0">
          <HomeworkManagement />
        </TabsContent>

        <TabsContent value="rewards" className="mt-0">
          <RewardsManagement />
        </TabsContent>
        
        <TabsContent value="intensive-schedule" className="mt-0">
          <IntensiveScheduleManagement />
        </TabsContent>
        
        <TabsContent value="club-schedule" className="mt-0">
          <ClubScheduleManagement />
        </TabsContent>
        
        <TabsContent value="testimonials" className="mt-0">
          <TestimonialManagement />
        </TabsContent>
        
        <TabsContent value="moments" className="mt-0">
          <MomentsManagement />
        </TabsContent>
        
        <TabsContent value="instructions" className="mt-0">
          <InstructionsManagement />
        </TabsContent>
        
        <TabsContent value="content" className="mt-0">
          <ContentBlocksManagement />
        </TabsContent>

        <TabsContent value="materials" className="mt-0">
          <MaterialsManagement />
        </TabsContent>
        
        <TabsContent value="cms" className="mt-0">
          <ContentManager />
        </TabsContent>
        
        <TabsContent value="contracts" className="mt-0">
          <ContractManagement />
        </TabsContent>

        <TabsContent value="referrals" className="mt-0">
          <ReferralsManagement />
        </TabsContent>
        
        <TabsContent value="security" className="mt-0">
          <SecurityEnhancements />
        </TabsContent>

        <TabsContent value="telegram-leads" className="mt-0">
          <TelegramLeadsManagement />
        </TabsContent>

        <TabsContent value="pyramid" className="mt-0">
          <PyramidManagement />
        </TabsContent>

        <TabsContent value="journal" className="mt-0">
          <JournalManagement />
        </TabsContent>

        <TabsContent value="broadcasts" className="mt-0">
          <BroadcastManagement />
        </TabsContent>

        <TabsContent value="challenges" className="mt-0">
          <ChallengesManagement />
        </TabsContent>

        <TabsContent value="mastermind" className="mt-0">
          <MastermindManagement />
        </TabsContent>


        <TabsContent value="tags" className="mt-0">
          <TagsManagement />
        </TabsContent>

        <TabsContent value="stream-dashboard" className="mt-0">
          <StreamDashboard />
        </TabsContent>

        <TabsContent value="teams" className="mt-0">
          <TeamsManagement />
        </TabsContent>

        <TabsContent value="captains-rating" className="mt-0">
          <CaptainsRatingDashboard />
        </TabsContent>

        <TabsContent value="captain-dashboard" className="mt-0">
          <CaptainDashboard />
        </TabsContent>


      </Tabs>
    </div>;
};