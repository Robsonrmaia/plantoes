
'use client';

import { useState, useEffect } from 'react';
import ThemeToggle from './ui/ThemeToggle';
import LoginModal from './LoginModal';
import ConfigModal from './ui/ConfigModal';
import { signOut, getCurrentUser } from '@/lib/supabase';

interface HeaderProps {
  theme: 'dark' | 'light';
  onThemeChange: (theme: 'dark' | 'light') => void;
  userRole: 'admin' | 'agent' | 'observer';
  userName: string;
  onUserRoleChange?: (role: 'admin' | 'agent' | 'observer', userId: string, name: string) => void;
  onLogout?: () => void;
  currentView?: string;
  onViewChange?: (view: string) => void;
  currentPeriod?: { month: number; year: number };
}

export default function Header({ 
  theme, 
  onThemeChange,
  userRole, 
  userName, 
  onUserRoleChange,
  onLogout,
  currentView = 'schedule',
  onViewChange,
  currentPeriod
}: HeaderProps) {
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleConfigSave = (config: any) => {
    setShowConfigModal(false);
  };

  const handleLogout = async () => {
    if (isLoggingOut) return;
    
    if (confirm('🚪 Tem certeza que deseja sair do sistema?')) {
      console.log('🔄 LOGOUT ULTRA SIMPLES INICIADO');
      setIsLoggingOut(true);
      
      try {
        // 1. CHAMAR CALLBACK PRIMEIRO
        if (onLogout) {
          onLogout();
        }
        
        // 2. LIMPEZA TOTAL IMEDIATA
        try {
          localStorage.clear();
          sessionStorage.clear();
          console.log('✅ Storage totalmente limpo');
        } catch (e) {
          console.warn('⚠️ Erro ao limpar storage (ignorado):', e);
        }
        
        // 3. LOGOUT SUPABASE SEM ESPERAR
        signOut().catch(e => console.warn('⚠️ Supabase logout falhou (ignorado):', e));
        
        // 4. RECARGA IMEDIATA SEM DELAY
        console.log('🔄 Recarregando página...');
        window.location.href = '/';
        
      } catch (error) {
        console.error('❌ Erro no logout (forçando recarga):', error);
        window.location.reload();
      }
    }
  };

  const handleLogin = (userData: { id: string; email: string; name: string; role: 'admin' | 'agent' | 'observer' }) => {
    console.log('🔄 Processando novo login...', userData);
    
    try {
      // Limpar dados da sessão anterior COMPLETAMENTE
      const keysToRemove = [
        'userSession',
        'currentUserId', 
        'currentUserName',
        'currentUserRole',
        'isLoggedIn'
      ];
      
      keysToRemove.forEach(key => {
        localStorage.removeItem(key);
        sessionStorage.removeItem(key);
      });
      
      // Definir nova sessão
      const newSession = {
        id: userData.id,
        email: userData.email,
        role: userData.role,
        name: userData.name,
        loginTime: new Date().toISOString()
      };
      
      localStorage.setItem('userSession', JSON.stringify(newSession));
      localStorage.setItem('currentUserId', userData.id);
      localStorage.setItem('currentUserName', userData.name);
      localStorage.setItem('currentUserRole', userData.role);
      localStorage.setItem('isLoggedIn', 'true');
      
      console.log('✅ Nova sessão salva:', newSession);
      
      // Atualizar componente pai
      if (onUserRoleChange) {
        onUserRoleChange(userData.role, userData.id, userData.name);
      }
      
      // Fechar modal
      setShowLoginModal(false);
      
      // Forçar atualização da página para garantir que tudo seja recarregado
      setTimeout(() => {
        window.location.reload();
      }, 100);
      
    } catch (error) {
      console.error('❌ Erro ao processar login:', error);
      alert('❌ Erro ao trocar usuário. Tente novamente.');
    }
  };

  const handleSwitchUser = () => {
    console.log('🔄 Iniciando troca de usuário...');
    
    // Limpar dados locais COMPLETAMENTE
    try {
      const keysToRemove = [
        'userSession',
        'currentUserId', 
        'currentUserName',
        'currentUserRole',
        'isLoggedIn'
      ];
      
      keysToRemove.forEach(key => {
        localStorage.removeItem(key);
        sessionStorage.removeItem(key);
      });
      
      console.log('✅ Dados locais limpos para troca de usuário');
      
      // Chamar callback do componente pai para limpar estado
      if (onLogout) {
        onLogout();
      }
      
      // Abrir modal de login
      setShowLoginModal(true);
      
    } catch (error) {
      console.error('❌ Erro ao preparar troca de usuário:', error);
      alert('❌ Erro ao trocar usuário. Tente novamente.');
    }
  };

  return (
    <>
      <header className={`border-b w-full ${
        theme === 'dark' 
          ? 'bg-gray-800 border-gray-700' 
          : 'bg-white border-gray-200'
      }`}>
        {/* Layout para mobile primeiro */}
        <div className="px-3 md:px-6 h-16 flex items-center justify-between">
          {/* Logo e título - ajustado para mobile */}
          <div className="flex items-center space-x-2 flex-shrink-0 min-w-0">
            <img 
              src="https://static.readdy.ai/image/7ea2e021b47bb80226742cc0b90b5fe7/b316883658ca56d25366a835166e1d7d.png" 
              alt="Imobtur"
              className="w-6 h-6 md:w-8 md:h-8 object-contain flex-shrink-0"
            />
            <div className="min-w-0">
              <h1 className={`text-sm md:text-xl font-bold truncate ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>
                <span className="hidden sm:inline">Sistema de Plantões</span>
                <span className="sm:hidden">Plantões</span>
              </h1>
              <p className={`text-xs hidden md:block ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>
                Imobtur - Gestão de Escalas
              </p>
            </div>
          </div>

          {/* Navegação e controles - layout mobile otimizado */}
          <div className="flex items-center space-x-1 md:space-x-4 flex-shrink-0">
            {/* Navegação principal - compacta para mobile */}
            <nav className="flex items-center space-x-1">
              <button
                onClick={() => onViewChange && onViewChange('schedule')}
                className={`flex items-center space-x-1 px-2 py-2 rounded-lg text-xs md:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  currentView === 'schedule'
                    ? theme === 'dark'
                      ? 'bg-blue-600 text-white'
                      : 'bg-blue-600 text-white'
                    : theme === 'dark'
                      ? 'text-gray-300 hover:text-white hover:bg-gray-700'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                }`}
                title="Visualizar escala de plantões"
              >
                <span className="w-4 h-4 flex items-center justify-center text-sm">📅</span>
                <span className="hidden lg:inline">Plantões</span>
              </button>

              <button
                onClick={() => onViewChange && onViewChange('notifications')}
                className={`flex items-center space-x-1 px-2 py-2 rounded-lg text-xs md:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  currentView === 'notifications'
                    ? theme === 'dark'
                      ? 'bg-blue-600 text-white'
                      : 'bg-blue-600 text-white'
                    : theme === 'dark'
                      ? 'text-gray-300 hover:text-white hover:bg-gray-700'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                }`}
                title="Ver notificações e solicitações"
              >
                <span className="w-4 h-4 flex items-center justify-center text-sm">🔔</span>
                <span className="hidden lg:inline">Notificações</span>
              </button>

              <button
                onClick={() => onViewChange && onViewChange('stats')}
                className={`flex items-center space-x-1 px-2 py-2 rounded-lg text-xs md:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  currentView === 'stats'
                    ? theme === 'dark'
                      ? 'bg-blue-600 text-white'
                      : 'bg-blue-600 text-white'
                    : theme === 'dark'
                      ? 'text-gray-300 hover:text-white hover:bg-gray-700'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                }`}
                title="Ver estatísticas do sistema"
              >
                <span className="w-4 h-4 flex items-center justify-center text-sm">📊</span>
                <span className="hidden lg:inline">Dashboard</span>
              </button>
            </nav>

            {/* Separador - oculto em mobile pequeno */}
            <div className="h-4 w-px bg-gray-300 dark:bg-gray-600 hidden sm:block"></div>

            {/* Info do usuário - compacta para mobile */}
            <div className="hidden md:flex items-center space-x-2">
              <span className={`text-xs md:text-sm ${
                theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
              }`}>
                <span className="hidden lg:inline">Logado como: </span>
                <span className="font-medium">{userName}</span>
              </span>
              <span className={`px-2 py-1 rounded-full text-xs ${
                userRole === 'admin'
                  ? theme === 'dark'
                    ? 'bg-blue-900 text-blue-300'
                    : 'bg-blue-100 text-blue-800'
                  : userRole === 'agent'
                    ? theme === 'dark'
                      ? 'bg-green-900 text-green-300'
                      : 'bg-green-100 text-green-800'
                    : theme === 'dark'
                      ? 'bg-gray-700 text-gray-300'
                      : 'bg-gray-200 text-gray-600'
              }`}>
                {userRole === 'admin' ? 'Admin' : userRole === 'agent' ? 'Corretor' : 'Observador'}
              </span>
            </div>

            {/* Controles principais - sempre visíveis mas compactos */}
            <div className="flex items-center space-x-1">
              {userRole === 'admin' && (
                <button
                  onClick={() => setShowConfigModal(true)}
                  className={`p-2 rounded-lg transition-colors cursor-pointer ${
                    theme === 'dark'
                      ? 'hover:bg-gray-700 text-gray-400 hover:text-white'
                      : 'hover:bg-gray-100 text-gray-600 hover:text-gray-900'
                  }`}
                  title="Configurações"
                >
                  <span className="w-4 h-4 flex items-center justify-center text-sm">⚙️</span>
                </button>
              )}

              <ThemeToggle theme={theme} onThemeChange={onThemeChange} />

              <button
                onClick={handleSwitchUser}
                disabled={isLoggingOut}
                className={`p-2 rounded-lg transition-colors cursor-pointer ${
                  theme === 'dark'
                    ? 'hover:bg-gray-700 text-gray-400 hover:text-white'
                    : 'hover:bg-gray-100 text-gray-600 hover:text-gray-900'
                } ${isLoggingOut ? 'opacity-50 cursor-not-allowed' : ''}`}
                title="Trocar usuário"
              >
                <span className="w-4 h-4 flex items-center justify-center text-sm">
                  {isLoggingOut ? '⏳' : '👤'}
                </span>
              </button>

              <button
                onClick={handleLogout}
                disabled={isLoggingOut}
                className={`p-2 rounded-lg transition-colors cursor-pointer ${
                  theme === 'dark'
                    ? 'hover:bg-gray-700 text-gray-400 hover:text-red-400'
                    : 'hover:bg-gray-100 text-gray-600 hover:text-red-600'
                } ${isLoggingOut ? 'opacity-50 cursor-not-allowed' : ''}`}
                title="Sair do sistema"
              >
                <span className="w-4 h-4 flex items-center justify-center text-sm">
                  {isLoggingOut ? '⏳' : '🚪'}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Info do usuário para mobile - linha separada */}
        <div className={`md:hidden px-3 pb-2 border-t ${
          theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
        }`}>
          <div className="flex items-center justify-between pt-2">
            <span className={`text-xs ${
              theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
            }`}>
              <span className="font-medium">{userName}</span>
            </span>
            <span className={`px-2 py-1 rounded-full text-xs ${
              userRole === 'admin'
                ? theme === 'dark'
                  ? 'bg-blue-900 text-blue-300'
                  : 'bg-blue-100 text-blue-800'
                : userRole === 'agent'
                  ? theme === 'dark'
                    ? 'bg-green-900 text-green-300'
                    : 'bg-green-100 text-green-800'
                  : theme === 'dark'
                    ? 'bg-gray-700 text-gray-300'
                    : 'bg-gray-200 text-gray-600'
            }`}>
              {userRole === 'admin' ? 'Admin' : userRole === 'agent' ? 'Corretor' : 'Observador'}
            </span>
          </div>
        </div>
      </header>

      {showLoginModal && (
        <LoginModal
          onClose={() => setShowLoginModal(false)}
          onLogin={handleLogin}
          theme={theme}
        />
      )}

      {showConfigModal && (
        <ConfigModal
          onClose={() => setShowConfigModal(false)}
          onSave={handleConfigSave}
          theme={theme}
        />
      )}
    </>
  );
}
