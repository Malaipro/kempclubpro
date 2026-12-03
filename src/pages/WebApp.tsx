import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Loader2 } from 'lucide-react';
import { WebAppShell } from '@/components/web-app/WebAppShell';

const WebApp: React.FC = () => {
  const [account, setAccount] = useState<string | false | null>(null);

  useEffect(() => {
    let mounted = true;

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted) setAccount(session?.user.id ?? false);
    });

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      // Вход без «Запомнить меня»: сессия живёт только до закрытия вкладки.
      // При новом визите (флаг sessionStorage пуст) завершаем её.
      if (data.session && localStorage.getItem('kamp_session_temporary') === '1') {
        if (!sessionStorage.getItem('kamp_tab_active')) {
          localStorage.removeItem('kamp_session_temporary');
          supabase.auth.signOut().then(() => {
            if (mounted) setAccount(false);
          });
          return;
        }
      }
      if (data.session) sessionStorage.setItem('kamp_tab_active', '1');
      setAccount(data.session?.user.id ?? false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  if (account === null) {
    return (
      <div className="web-app-theme min-h-screen flex items-center justify-center bg-background text-foreground">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!account) return <Navigate to="/app/login" replace />;

  return <WebAppShell key={account} account={account} />;
};

export default WebApp;
