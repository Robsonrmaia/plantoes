
'use client';

import { useState, useEffect } from 'react';

interface RecentActivityProps {
  userRole: 'admin' | 'agent' | 'observer';
  theme: 'dark' | 'light';
}

interface Activity {
  type: string;
  message: string;
  time: string;
  icon: string;
  color: string;
}

export default function RecentActivity({ userRole, theme }: RecentActivityProps) {
  const [activities, setActivities] = useState<Activity[]>([]);

  useEffect(() => {
    loadRecentActivities();
    
    // Escutar atualizações de dados
    const handleDataUpdate = () => {
      loadRecentActivities();
    };
    
    window.addEventListener('configDataUpdated', handleDataUpdate);
    window.addEventListener('shiftsUpdated', handleDataUpdate);
    
    return () => {
      window.removeEventListener('configDataUpdated', handleDataUpdate);
      window.removeEventListener('shiftsUpdated', handleDataUpdate);
    };
  }, [userRole]);

  const loadRecentActivities = () => {
    try {
      const recentActivities: Activity[] = [];

      if (userRole === 'admin') {
        // Verificar solicitações de troca recentes
        const savedSwapRequests = localStorage.getItem('swapRequests');
        if (savedSwapRequests) {
          const swapRequests = JSON.parse(savedSwapRequests);
          const recentSwaps = swapRequests
            .filter((req: any) => req.status === 'pending')
            .slice(0, 2)
            .map((req: any) => ({
              type: 'swap',
              message: `${req.agentName} solicitou troca de plantão`,
              time: getTimeAgo(req.requestDate),
              icon: 'ri-exchange-line',
              color: 'text-orange-400'
            }));
          recentActivities.push(...recentSwaps);
        }

        // Verificar solicitações de remoção recentes
        const savedRemovalRequests = localStorage.getItem('removalRequests');
        if (savedRemovalRequests) {
          const removalRequests = JSON.parse(savedRemovalRequests);
          const recentRemovals = removalRequests
            .filter((req: any) => req.status === 'pending')
            .slice(0, 2)
            .map((req: any) => ({
              type: 'removal',
              message: `${req.agentName} solicitou remoção de plantão`,
              time: getTimeAgo(req.requestDate),
              icon: 'ri-delete-bin-line',
              color: 'text-red-400'
            }));
          recentActivities.push(...recentRemovals);
        }

        // Verificar corretores cadastrados recentemente
        const savedAgents = localStorage.getItem('shiftAgents');
        if (savedAgents) {
          const agents = JSON.parse(savedAgents);
          const recentAgents = agents
            .filter((agent: any) => agent.role === 'agent')
            .sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
            .slice(0, 1)
            .map((agent: any) => ({
              type: 'agent',
              message: `Novo corretor cadastrado: ${agent.name}`,
              time: getTimeAgo(agent.created_at),
              icon: 'ri-user-add-line',
              color: 'text-green-400'
            }));
          recentActivities.push(...recentAgents);
        }

      } else if (userRole === 'agent') {
        // Para agentes, mostrar atividades pessoais
        const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
        
        if (currentUser.profile) {
          // Verificar solicitações próprias
          const savedSwapRequests = localStorage.getItem('swapRequests');
          if (savedSwapRequests) {
            const swapRequests = JSON.parse(savedSwapRequests);
            const myRequests = swapRequests
              .filter((req: any) => req.agentId === currentUser.profile.id)
              .slice(0, 2)
              .map((req: any) => ({
                type: 'my_swap',
                message: `Sua solicitação de troca está ${req.status === 'pending' ? 'pendente' : req.status === 'approved' ? 'aprovada' : 'rejeitada'}`,
                time: getTimeAgo(req.requestDate),
                icon: 'ri-exchange-line',
                color: req.status === 'approved' ? 'text-green-400' : req.status === 'rejected' ? 'text-red-400' : 'text-orange-400'
              }));
            recentActivities.push(...myRequests);
          }

          // Verificar plantões atribuídos recentemente
          const currentMonth = new Date().getMonth() + 1;
          const currentYear = new Date().getFullYear();
          const savedLocations = localStorage.getItem('shiftLocations');
          
          if (savedLocations) {
            const locations = JSON.parse(savedLocations);
            let recentAssignments = 0;

            locations.forEach((location: any) => {
              const shiftsKey = `shifts_${location.id}_${currentMonth}_${currentYear}`;
              const savedShifts = localStorage.getItem(shiftsKey);
              
              if (savedShifts) {
                const shifts = JSON.parse(savedShifts);
                Object.keys(shifts).forEach(shiftKey => {
                  const shift = shifts[shiftKey];
                  const assignments = shift.assignments || [];
                  const hasMyAssignment = assignments.some((assignment: any) => 
                    assignment.user_id === currentUser.profile.id
                  );
                  if (hasMyAssignment) recentAssignments++;
                });
              }
            });

            if (recentAssignments > 0) {
              recentActivities.push({
                type: 'assignment',
                message: `Você tem ${recentAssignments} plantões atribuídos este mês`,
                time: 'Período atual',
                icon: 'ri-calendar-check-line',
                color: 'text-blue-400'
              });
            }
          }
        }
      }

      // Se não há atividades, mostrar mensagem padrão
      if (recentActivities.length === 0) {
        recentActivities.push({
          type: 'empty',
          message: userRole === 'admin' 
            ? 'Nenhuma atividade administrativa recente' 
            : 'Nenhuma atividade pessoal recente',
          time: '',
          icon: 'ri-time-line',
          color: 'text-gray-400'
        });
      }

      // Limitar a 4 atividades mais recentes
      setActivities(recentActivities.slice(0, 4));

    } catch (error) {
      console.error('Erro ao carregar atividades recentes:', error);
      setActivities([{
        type: 'error',
        message: 'Erro ao carregar atividades',
        time: '',
        icon: 'ri-error-warning-line',
        color: 'text-red-400'
      }]);
    }
  };

  const getTimeAgo = (dateString: string) => {
    if (!dateString) return '';
    
    try {
      const now = new Date();
      const date = new Date(dateString);
      const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
      
      if (diffInMinutes < 1) return 'Agora';
      if (diffInMinutes < 60) return `${diffInMinutes} min atrás`;
      
      const diffInHours = Math.floor(diffInMinutes / 60);
      if (diffInHours < 24) return `${diffInHours}h atrás`;
      
      const diffInDays = Math.floor(diffInHours / 24);
      return `${diffInDays} dia${diffInDays > 1 ? 's' : ''} atrás`;
    } catch (error) {
      return 'Data inválida';
    }
  };

  return (
    <div className={`rounded-xl p-6 border transition-colors ${
      theme === 'dark' 
        ? 'bg-gray-800 border-gray-700' 
        : 'bg-white border-gray-200 shadow-sm'
    }`}>
      <h3 className={`text-lg font-semibold mb-4 ${
        theme === 'dark' ? 'text-white' : 'text-gray-900'
      }`}>
        Atividade Recente
      </h3>
      
      <div className="space-y-4">
        {activities.length === 0 ? (
          <div className="text-center py-8">
            <i className="ri-time-line w-12 h-12 flex items-center justify-center text-gray-400 mx-auto mb-2"></i>
            <p className={`text-sm ${
              theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
            }`}>
              Nenhuma atividade recente
            </p>
          </div>
        ) : (
          activities.map((activity, index) => (
            <div key={index} className="flex items-start space-x-3">
              <div className={`p-2 rounded-lg ${
                theme === 'dark' ? 'bg-gray-700' : 'bg-gray-100'
              }`}>
                <i className={`${activity.icon} ${activity.color} w-4 h-4 flex items-center justify-center`}></i>
              </div>
              <div className="flex-1">
                <p className={`text-sm ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  {activity.message}
                </p>
                {activity.time && (
                  <p className={`text-xs mt-1 ${
                    theme === 'dark' ? 'text-gray-500' : 'text-gray-500'
                  }`}>
                    {activity.time}
                  </p>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
