
'use client';

import { useState } from 'react';

interface QuickActionsProps {
  userRole: 'admin' | 'agent' | 'observer';
  theme: 'dark' | 'light';
  onSetAvailability: () => void;
  onCreatePeriod: () => void;
  onAutoDistribute: () => void;
  onRequestSwap: () => void;
}

export default function QuickActions({ 
  userRole, 
  theme, 
  onSetAvailability, 
  onCreatePeriod, 
  onAutoDistribute, 
  onRequestSwap 
}: QuickActionsProps) {
  const [showConfigModal, setShowConfigModal] = useState(false);

  const handleAddCorretor = () => {
    // Abrir modal de configurações na aba de corretores
    window.dispatchEvent(new CustomEvent('openConfig', { detail: { tab: 'agents' } }));
  };

  const actions = [
    {
      id: 'add-corretor',
      icon: 'ri-user-add-line',
      label: 'Adicionar Corretor',
      color: 'green',
      onClick: handleAddCorretor,
      roles: ['admin']
    },
    {
      id: 'auto-distribute',
      icon: 'ri-magic-line',
      label: 'Distribuição Automática',
      color: 'purple',
      onClick: onAutoDistribute,
      roles: ['admin']
    },
    {
      id: 'create-period',
      icon: 'ri-calendar-add-line',
      label: 'Criar Período',
      color: 'blue',
      onClick: onCreatePeriod,
      roles: ['admin']
    },
    {
      id: 'swap-request',
      icon: 'ri-swap-line',
      label: 'Solicitar Troca',
      color: 'orange',
      onClick: onRequestSwap,
      roles: ['agent']
    },
    {
      id: 'set-availability',
      icon: 'ri-calendar-check-line',
      label: 'Definir Disponibilidade',
      color: 'green',
      onClick: onSetAvailability,
      roles: ['agent']
    }
  ];

  const userActions = actions.filter(action => action.roles.includes(userRole));

  return (
    <div className={`rounded-xl p-6 ${
      theme === 'dark' ? 'bg-gray-800' : 'bg-white'
    }`}>
      <h3 className={`text-lg font-semibold mb-4 ${
        theme === 'dark' ? 'text-white' : 'text-gray-900'
      }`}>
        Ações Rápidas
      </h3>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {userActions.map(action => (
          <button
            key={action.id}
            onClick={action.onClick}
            className={`w-full px-4 py-3 rounded-lg text-sm transition-colors whitespace-nowrap cursor-pointer flex items-center space-x-3 ${
              action.color === 'green'
                ? 'bg-green-600 hover:bg-green-700 text-white'
                : action.color === 'purple'
                ? 'bg-purple-600 hover:bg-purple-700 text-white'
                : action.color === 'blue'
                ? 'bg-blue-600 hover:bg-blue-700 text-white'
                : 'bg-orange-600 hover:bg-orange-700 text-white'
            }`}
          >
            <i className={`${action.icon} w-5 h-5 flex items-center justify-center`}></i>
            <span>{action.label}</span>
          </button>
        ))}
        
        {userActions.length === 0 && (
          <div className={`col-span-2 text-center py-8 ${
            theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
          }`}>
            <i className="ri-lock-line w-8 h-8 flex items-center justify-center mx-auto mb-2"></i>
            <p className="text-sm">
              {userRole === 'observer' 
                ? 'Observadores têm acesso apenas para visualização'
                : 'Nenhuma ação disponível para seu perfil'
              }
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
