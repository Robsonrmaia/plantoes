
'use client';

import { useState } from 'react';

interface ThemeToggleProps {
  theme: 'dark' | 'light';
  onThemeChange: (theme: 'dark' | 'light') => void;
}

export default function ThemeToggle({ theme, onThemeChange }: ThemeToggleProps) {
  const [isAnimating, setIsAnimating] = useState(false);

  const toggleTheme = () => {
    console.log('🎨 Toggle tema atual:', theme);
    
    // Adicionar animação visual
    setIsAnimating(true);
    
    // Calcular novo tema
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    console.log('🎨 Novo tema:', newTheme);
    
    // Executar a mudança de tema
    onThemeChange(newTheme);

    // Resetar animação após um breve período
    setTimeout(() => {
      setIsAnimating(false);
    }, 300);

    // Feedback visual adicional
    const button = document.activeElement as HTMLElement;
    if (button) {
      button.blur(); // Remove o foco para evitar estados de hover persistentes
    }
  };

  return (
    <button
      onClick={toggleTheme}
      className={`flex items-center space-x-2 p-2 rounded-lg transition-all duration-200 cursor-pointer group relative overflow-hidden ${
        theme === 'dark' 
          ? 'text-gray-300 hover:text-white hover:bg-gray-700' 
          : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
      } ${isAnimating ? 'scale-95' : 'scale-100'}`}
      title={theme === 'dark' ? 'Mudar para Tema Claro' : 'Mudar para Tema Escuro'}
      aria-label={theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}
    >
      {/* Efeito de ripple ao clicar */}
      {isAnimating && (
        <div className={`absolute inset-0 rounded-lg animate-ping ${
          theme === 'dark' ? 'bg-white/10' : 'bg-gray-900/10'
        }`} />
      )}
      
      {/* Ícone com animação de rotação */}
      <span className={`w-5 h-5 flex items-center justify-center text-lg transition-transform duration-300 ${
        isAnimating ? 'rotate-180' : 'rotate-0'
      }`}>
        {theme === 'dark' ? '☀️' : '🌙'}
      </span>
      
      {/* Texto com indicação clara da ação */}
      <span className="hidden sm:inline text-sm font-medium whitespace-nowrap">
        {theme === 'dark' ? 'Claro' : 'Escuro'}
      </span>

      {/* Indicador de estado atual (pequeno ponto) */}
      <span className={`w-2 h-2 rounded-full transition-all duration-200 ${
        theme === 'dark' 
          ? 'bg-yellow-400 shadow-sm shadow-yellow-400/50' 
          : 'bg-blue-600 shadow-sm shadow-blue-600/50'
      }`} />
    </button>
  );
}
