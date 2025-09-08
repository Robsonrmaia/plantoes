
'use client';

import { useState, useEffect, Suspense } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import LoginModal from '@/components/LoginModal';
import ShiftGrid from '@/components/ui/ShiftGrid';
import DashboardView from '@/components/DashboardView'; 
import ConfigModal from '@/components/ui/ConfigModal';
import ChangePasswordModal from '@/components/ui/ChangePasswordModal';
import NotificationPanel from '@/components/NotificationPanel';
import PWAInstallPrompt from '@/components/PWAInstallPrompt';
import HelpModal from '@/components/ui/HelpModal';

// Componente wrapper para lidar com Suspense
function PageContent() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userRole, setUserRole] = useState<'admin' | 'agent' | 'observer'>('agent');
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [currentView, setCurrentView] = useState('schedule');
  const [currentPeriod, setCurrentPeriod] = useState({
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear()
  });
  const [theme, setTheme] = useState<'dark' | 'light'>('light');
  const [currentUser, setCurrentUser] = useState('');
  const [isInitialized, setIsInitialized] = useState(false);

  // INICIALIZAÇÃO ULTRA SIMPLIFICADA E GARANTIDA
  const initializeSystem = () => {
    console.log('🚀 INICIALIZAÇÃO ULTRA SIMPLES...');
    
    try {
      // 1. VERIFICAR BROWSER
      if (typeof window === 'undefined') {
        return;
      }
      
      // 2. GARANTIR LOCALSTORAGE BÁSICO
      try {
        localStorage.setItem('test', 'ok');
        localStorage.removeItem('test');
      } catch (storageError) {
        console.error('❌ localStorage não funciona');
        setIsInitialized(true);
        setShowLoginModal(true);
        return;
      }
      
      // 3. CARREGAR SESSÃO DIRETA
      const savedSession = localStorage.getItem('userSession');
      if (savedSession) {
        try {
          const session = JSON.parse(savedSession);
          if (session?.id && session?.email && session?.role) {
            setIsLoggedIn(true);
            setUserRole(session.role);
            setCurrentUser(session.name || session.email);
            console.log('✅ Login automático:', session.name);
          } else {
            localStorage.removeItem('userSession');
            setShowLoginModal(true);
          }
        } catch (sessionError) {
          localStorage.removeItem('userSession');
          setShowLoginModal(true);
        }
      } else {
        setShowLoginModal(true);
      }
      
      // 4. CARREGAR TEMA
      const savedTheme = localStorage.getItem('theme');
      if (savedTheme === 'dark' || savedTheme === 'light') {
        setTheme(savedTheme);
      }
      
      // 5. GARANTIR DADOS BÁSICOS EXISTEM
      if (!localStorage.getItem('plantoes_shiftLocations')) {
        const defaultLocations = [
          {
            id: 'loc_escritorio',
            name: 'Escritório Principal',
            periods: { morning: true, afternoon: true, night: false },
            capacity: 2
          },
          {
            id: 'loc_shopping',
            name: 'Plantão Shopping',
            periods: { morning: true, afternoon: true, night: true },
            capacity: 1
          }
        ];
        localStorage.setItem('plantoes_shiftLocations', JSON.stringify(defaultLocations));
        console.log('✅ Locais padrão criados');
      }
      
      if (!localStorage.getItem('plantoes_shiftAgents')) {
        localStorage.setItem('plantoes_shiftAgents', '[]');
        console.log('✅ Lista de agentes inicializada');
      }
      
      console.log('✅ INICIALIZAÇÃO CONCLUÍDA');
      
    } catch (error) {
      console.error('❌ Erro na inicialização:', error);
      setShowLoginModal(true);
    } finally {
      setIsInitialized(true);
    }
  };

  // EFFECT SIMPLES SEM LOOPS
  useEffect(() => {
    const timer = setTimeout(initializeSystem, 100);
    return () => clearTimeout(timer);
  }, []);

  // HANDLERS SIMPLIFICADOS
  const handleLogin = (userData: any) => {
    try {
      setIsLoggedIn(true);
      setUserRole(userData.role);
      setCurrentUser(userData.name || userData.email);
      setShowLoginModal(false);
      localStorage.setItem('userSession', JSON.stringify(userData));
      console.log('✅ Login realizado');
    } catch (error) {
      console.error('❌ Erro no login:', error);
      alert('Erro no login. Tente novamente.');
    }
  };

  const handleLogout = () => {
    try {
      setIsLoggedIn(false);
      setUserRole('agent');
      setCurrentUser('');
      setCurrentView('schedule');
      localStorage.removeItem('userSession');
      setShowLoginModal(true);
      console.log('✅ Logout realizado');
    } catch (error) {
      console.error('❌ Erro no logout:', error);
      setIsLoggedIn(false);
      setShowLoginModal(true);
    }
  };

  const handleThemeChange = (newTheme: 'dark' | 'light') => {
    setTheme(newTheme);
    try {
      localStorage.setItem('theme', newTheme);
    } catch (error) {
      console.error('❌ Erro ao salvar tema:', error);
    }
  };

  const handleUserRoleChange = (role: 'admin' | 'agent' | 'observer', userId: string, name: string) => {
    try {
      setUserRole(role);
      setCurrentUser(name);
      setIsLoggedIn(true);
      
      const newSession = {
        id: userId,
        email: `${userId}@sistema.com`,
        role: role,
        name: name,
        loginTime: new Date().toISOString()
      };
      
      localStorage.setItem('userSession', JSON.stringify(newSession));
      console.log('✅ Usuário trocado');
    } catch (error) {
      console.error('❌ Erro ao trocar usuário:', error);
      alert('Erro ao trocar usuário.');
    }
  };

  // LOADING SIMPLES
  if (!isInitialized) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
          <h2 className="text-xl font-semibold text-gray-900">Carregando Sistema</h2>
          <p className="text-gray-600">Inicializando...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen transition-colors ${
      theme === 'dark' 
        ? 'bg-gray-900 text-white' 
        : 'bg-gray-50 text-gray-900'
    }`}>
      <Header
        theme={theme}
        onThemeChange={handleThemeChange}
        userRole={userRole}
        userName={currentUser}
        onUserRoleChange={handleUserRoleChange}
        onLogout={handleLogout}
        currentView={currentView}
        onViewChange={setCurrentView}
        currentPeriod={currentPeriod}
      />

      <main className="container mx-auto px-4 py-6">
        {isLoggedIn ? (
          <>
            {currentView === 'schedule' ? (
              <ShiftGrid 
                currentPeriod={currentPeriod}
                onPeriodChange={setCurrentPeriod}
                userRole={userRole}
                theme={theme}
                currentUser={currentUser}
              />
            ) : currentView === 'stats' ? (
              <DashboardView 
                userRole={userRole} 
                theme={theme}
                currentPeriod={currentPeriod}
              />
            ) : currentView === 'notifications' ? (
              <NotificationPanel
                onClose={() => setCurrentView('schedule')}
                theme={theme}
              />
            ) : (
              <ShiftGrid 
                currentPeriod={currentPeriod}
                onPeriodChange={setCurrentPeriod}
                userRole={userRole}
                theme={theme}
                currentUser={currentUser}
              />
            )}
          </>
        ) : (
          <div className="flex items-center justify-center min-h-[60vh]">
            <div className="text-center space-y-6">
              <div className="w-16 h-16 bg-blue-500 rounded-full flex items-center justify-center mx-auto">
                <i className="ri-calendar-line w-8 h-8 flex items-center justify-center text-white"></i>
              </div>
              <div>
                <h1 className={`text-3xl font-bold mb-2 ${
                  theme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>
                  Sistema de Plantões
                </h1>
                <p className={`text-lg ${
                  theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                }`}>
                  Faça login para acessar sua escala
                </p>
              </div>
              <button
                onClick={() => setShowLoginModal(true)}
                className="px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors cursor-pointer"
              >
                Fazer Login
              </button>
            </div>
          </div>
        )}
      </main>

      <Footer theme={theme} />

      {/* Modais */}
      {showLoginModal && (
        <LoginModal
          onClose={() => setShowLoginModal(false)}
          onLogin={handleLogin}
          theme={theme}
        />
      )}

      {showConfigModal && userRole === 'admin' && (
        <ConfigModal
          onClose={() => setShowConfigModal(false)}
          onSave={() => {
            setShowConfigModal(false);
            setTimeout(() => window.location.reload(), 1000);
          }}
          theme={theme}
        />
      )}

      {showChangePasswordModal && (
        <ChangePasswordModal
          onClose={() => setShowChangePasswordModal(false)}
          onSave={() => setShowChangePasswordModal(false)}
          theme={theme}
        />
      )}

      {showHelpModal && (
        <HelpModal
          userRole={userRole}
          theme={theme}
          onClose={() => setShowHelpModal(false)}
        />
      )}

      <PWAInstallPrompt theme={theme} />
    </div>
  );
}

// Componente principal com Suspense
export default function HomePage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
          <h2 className="text-xl font-semibold text-gray-900">Sistema de Plantões</h2>
          <p className="text-gray-600">Carregando aplicação...</p>
        </div>
      </div>
    }>
      <PageContent />
    </Suspense>
  );
}
