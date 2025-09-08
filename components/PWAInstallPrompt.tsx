'use client';

import { useState, useEffect } from 'react';

interface PWAInstallPromptProps {
  theme: 'dark' | 'light';
}

export default function PWAInstallPrompt({ theme }: PWAInstallPromptProps) {
  const [showInstallPrompt, setShowInstallPrompt] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    // Verificar se já está instalado
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || 
                         (window.navigator as any).standalone === true;
    
    if (isStandalone) {
      setIsInstalled(true);
      return;
    }

    // Verificar se já foi negado
    const installDismissed = localStorage.getItem('pwa-install-dismissed');
    if (installDismissed) {
      return;
    }

    // Listener para o evento beforeinstallprompt
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      
      // Mostrar o prompt após um pequeno delay
      setTimeout(() => {
        setShowInstallPrompt(true);
      }, 3000);
    };

    // Listener para detectar quando o app foi instalado
    const handleAppInstalled = () => {
      setIsInstalled(true);
      setShowInstallPrompt(false);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;

    try {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      
      if (outcome === 'accepted') {
        console.log('PWA instalado com sucesso!');
      } else {
        console.log('Instalação PWA cancelada');
        localStorage.setItem('pwa-install-dismissed', 'true');
      }
      
      setDeferredPrompt(null);
      setShowInstallPrompt(false);
    } catch (error) {
      console.error('Erro ao instalar PWA:', error);
    }
  };

  const handleDismiss = () => {
    setShowInstallPrompt(false);
    localStorage.setItem('pwa-install-dismissed', 'true');
  };

  if (isInstalled || !showInstallPrompt || !deferredPrompt) {
    return null;
  }

  return (
    <div className="fixed bottom-4 left-4 right-4 z-50 max-w-sm mx-auto">
      <div className={`rounded-xl border p-4 shadow-lg ${
        theme === 'dark' 
          ? 'bg-gray-800 border-gray-700' 
          : 'bg-white border-gray-200'
      }`}>
        <div className="flex items-start space-x-3">
          <img 
            src="https://static.readdy.ai/image/7ea2e021b47bb80226742cc0b90b5fe7/b316883658ca56d25366a835166e1d7d.png" 
            alt="Imobtur"
            className="w-10 h-10 object-contain rounded-lg flex-shrink-0"
          />
          <div className="flex-1 min-w-0">
            <div className="flex justify-between items-start">
              <div>
                <h3 className={`font-semibold text-sm ${
                  theme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>
                  Instalar App
                </h3>
                <p className={`text-xs mt-1 ${
                  theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                }`}>
                  Instale o Sistema de Plantões como aplicativo no seu dispositivo
                </p>
              </div>
              <button
                onClick={handleDismiss}
                className={`ml-2 ${
                  theme === 'dark' ? 'text-gray-500 hover:text-gray-400' : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                <i className="ri-close-line w-4 h-4 flex items-center justify-center"></i>
              </button>
            </div>
            
            <div className="flex space-x-2 mt-3">
              <button
                onClick={handleInstallClick}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap ${
                  theme === 'dark'
                    ? 'bg-blue-600 hover:bg-blue-700 text-white'
                    : 'bg-blue-500 hover:bg-blue-600 text-white'
                }`}
              >
                <i className="ri-download-line w-3 h-3 flex items-center justify-center inline mr-1"></i>
                Instalar
              </button>
              <button
                onClick={handleDismiss}
                className={`px-3 py-1.5 rounded-lg text-xs cursor-pointer whitespace-nowrap ${
                  theme === 'dark'
                    ? 'text-gray-400 hover:text-gray-300'
                    : 'text-gray-600 hover:text-gray-800'
                }`}
              >
                Agora não
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}