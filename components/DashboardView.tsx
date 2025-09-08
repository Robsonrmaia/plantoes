
'use client';

import { useState, useEffect } from 'react';
import QuickActions from './ui/QuickActions';
import RecentActivity from './ui/RecentActivity';
import StatsCard from './ui/StatsCard';
import AvailabilityModal from './ui/AvailabilityModal';
import CreatePeriodModal from './ui/CreatePeriodModal';
import AutoDistributeModal from './ui/AutoDistributeModal';
import SwapModal from './ui/SwapModal';

interface DashboardViewProps {
  userRole: 'admin' | 'agent' | 'observer';
  theme: 'dark' | 'light';
  currentPeriod: {
    month: number;
    year: number;
  };
}

export default function DashboardView({ userRole, theme, currentPeriod }: DashboardViewProps) {
  const [stats, setStats] = useState({
    totalShifts: 0,
    occupancyRate: 0,
    activeAgents: 0,
    pendingRequests: 0
  });

  const [showAvailabilityModal, setShowAvailabilityModal] = useState(false);
  const [showCreatePeriodModal, setShowCreatePeriodModal] = useState(false);
  const [showAutoDistributeModal, setShowAutoDistributeModal] = useState(false);
  const [showSwapModal, setShowSwapModal] = useState(false);
  const [shifts, setShifts] = useState<any[]>([]);
  const [currentUserId, setCurrentUserId] = useState('');

  useEffect(() => {
    calculateRealStats();
    loadCurrentUserData();
    loadShiftsForModals();
  }, [currentPeriod]);

  const loadCurrentUserData = () => {
    try {
      const savedSession = localStorage.getItem('userSession');
      if (savedSession) {
        const session = JSON.parse(savedSession);
        setCurrentUserId(session.id || '');
      }
    } catch (error) {
      console.error('Erro ao carregar dados do usuário:', error);
    }
  };

  const loadShiftsForModals = () => {
    try {
      // Carregar plantões para os modais COM FILTRO DE DATA
      const savedLocations = localStorage.getItem('plantoes_shiftLocations');
      if (savedLocations) {
        const locations = JSON.parse(savedLocations);
        const allShifts: any[] = [];
        
        // OBTER DATA ATUAL PARA FILTRO
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        locations.forEach((location: any) => {
          const shiftsKey = `plantoes_shifts_${location.id}_${currentPeriod.month}_${currentPeriod.year}`;
          const savedShifts = localStorage.getItem(shiftsKey);
          
          if (savedShifts) {
            const shifts = JSON.parse(savedShifts);
            Object.keys(shifts).forEach(shiftKey => {
              const [day, slot] = shiftKey.split('-');
              const date = new Date(currentPeriod.year, currentPeriod.month - 1, parseInt(day));
              date.setHours(0, 0, 0, 0);
              
              // FILTRO: Apenas datas futuras/presentes
              const isDateValid = date.getTime() >= today.getTime();
              
              if (isDateValid) {
                allShifts.push({
                  id: shiftKey,
                  date: date.toISOString().split('T')[0],
                  slot: slot,
                  capacity: shifts[shiftKey].capacity || location.capacity || 2,
                  assignments: shifts[shiftKey].assignments || [],
                  location: location.id
                });
              }
            });
          }
        });
        
        console.log(`📅 Plantões carregados para modais (apenas datas futuras): ${allShifts.length}`);
        setShifts(allShifts);
      }
    } catch (error) {
      console.error('Erro ao carregar plantões:', error);
      setShifts([]);
    }
  };

  const calculateRealStats = () => {
    try {
      console.log('📊 Calculando estatísticas com prefixos corretos...');
      
      // Calcular corretores ativos COM PREFIXO
      const savedAgents = localStorage.getItem('plantoes_shiftAgents');
      const agents = savedAgents ? JSON.parse(savedAgents) : [];
      const activeAgents = agents.filter((agent: any) => agent.active && agent.role === 'agent').length;
      console.log('👥 Corretores ativos encontrados:', activeAgents);

      // Calcular solicitações pendentes COM PREFIXO
      const savedSwapRequests = localStorage.getItem('plantoes_swapRequests');
      const swapRequests = savedSwapRequests ? JSON.parse(savedSwapRequests) : [];
      const pendingSwaps = swapRequests.filter((req: any) => req.status === 'pending').length;

      const savedRemovalRequests = localStorage.getItem('plantoes_removalRequests');
      const removalRequests = savedRemovalRequests ? JSON.parse(savedRemovalRequests) : [];
      const pendingRemovals = removalRequests.filter((req: any) => req.status === 'pending').length;

      const totalPendingRequests = pendingSwaps + pendingRemovals;
      console.log('📋 Solicitações pendentes:', totalPendingRequests);

      // Calcular plantões do período atual COM PREFIXO E FILTRO DE DATA
      const savedLocations = localStorage.getItem('plantoes_shiftLocations');
      const locations = savedLocations ? JSON.parse(savedLocations) : [];
      console.log('🏢 Locais encontrados:', locations.length);
      
      // OBTER DATA ATUAL PARA FILTRO
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      let totalShifts = 0;
      let occupiedShifts = 0;

      locations.forEach((location: any) => {
        const shiftsKey = `plantoes_shifts_${location.id}_${currentPeriod.month}_${currentPeriod.year}`;
        const savedShifts = localStorage.getItem(shiftsKey);
        
        if (savedShifts) {
          const shifts = JSON.parse(savedShifts);
          Object.keys(shifts).forEach(shiftKey => {
            const [day, slot] = shiftKey.split('-');
            const shiftDate = new Date(currentPeriod.year, currentPeriod.month - 1, parseInt(day));
            shiftDate.setHours(0, 0, 0, 0);
            
            // FILTRO: Contar apenas datas futuras/presentes nas estatísticas
            const isDateValid = shiftDate.getTime() >= today.getTime();
            
            if (isDateValid) {
              const shift = shifts[shiftKey];
              const capacity = shift.capacity || location.capacity || 2;
              totalShifts += capacity;
              occupiedShifts += (shift.assignments || []).length;
            }
          });
        }
      });

      const occupancyRate = totalShifts > 0 ? Math.round((occupiedShifts / totalShifts) * 100) : 0;
      console.log('📈 Taxa de ocupação calculada (apenas datas futuras):', occupancyRate + '%');

      setStats({
        totalShifts: occupiedShifts,
        occupancyRate,
        activeAgents,
        pendingRequests: totalPendingRequests
      });

      console.log('✅ Estatísticas atualizadas (filtradas por data):', {
        totalShifts: occupiedShifts,
        occupancyRate,
        activeAgents,
        pendingRequests: totalPendingRequests
      });

    } catch (error) {
      console.error('❌ Erro ao calcular estatísticas:', error);
      setStats({
        totalShifts: 0,
        occupancyRate: 0,
        activeAgents: 0,
        pendingRequests: 0
      });
    }
  };

  const handleSetAvailability = () => {
    setShowAvailabilityModal(true);
  };

  const handleCreatePeriod = () => {
    setShowCreatePeriodModal(true);
  };

  const handleAutoDistribute = () => {
    setShowAutoDistributeModal(true);
  };

  const handleRequestSwap = () => {
    setShowSwapModal(true);
  };

  const handleSaveAvailability = (availabilityData: Record<string, 'prefer' | 'can' | 'cannot'>) => {
    // Implementar salvamento da disponibilidade
    console.log('Salvando disponibilidade:', availabilityData);
    setShowAvailabilityModal(false);
    
    // Criar notificação para admin
    createNotification({
      type: 'availability_updated',
      title: 'Disponibilidade Atualizada',
      message: 'Um corretor atualizou sua disponibilidade de plantões',
      priority: 'low'
    });
    
    alert('✅ Disponibilidade salva com sucesso!');
  };

  const handleCreatePeriodSave = (periodData: any) => {
    console.log('Criando período:', periodData);
    setShowCreatePeriodModal(false);
    
    // Criar notificação
    createNotification({
      type: 'period_created',
      title: 'Novo Período Criado',
      message: `Período de ${periodData.month}/${periodData.year} foi criado`,
      priority: 'medium'
    });
    
    alert('✅ Período criado com sucesso!');
  };

  const handleAutoDistributeSave = (settings: any) => {
    console.log('Executando distribuição automática:', settings);
    setShowAutoDistributeModal(false);
    
    // Criar notificação
    createNotification({
      type: 'auto_distribution',
      title: 'Distribuição Automática Realizada',
      message: `Plantões foram distribuídos automaticamente em ${settings.selectedLocations?.length || 0} locais entre os corretores`,
      priority: 'high'
    });
    
    // Atualizar estatísticas e recarregar dados
    setTimeout(() => {
      calculateRealStats();
      loadShiftsForModals(); // Recarregar shifts com novos dados
    }, 1000);
    
    alert('✅ Distribuição automática realizada com sucesso!');
  };

  const handleCreateSwapRequest = (fromShiftId: string, toShiftId: string) => {
    try {
      // Buscar dados dos plantões
      const fromShift = shifts.find(s => s.id === fromShiftId);
      const toShift = shifts.find(s => s.id === toShiftId);
      
      if (!fromShift || !toShift) {
        throw new Error('Plantões não encontrados');
      }

      // Criar solicitação de troca
      const swapRequest = {
        id: `swap_${Date.now()}`,
        fromShiftId,
        toShiftId,
        agentId: currentUserId,
        agentName: 'Corretor', // Nome será obtido da sessão
        fromDate: fromShift.date,
        fromSlot: fromShift.slot,
        toDate: toShift.date,
        toSlot: toShift.slot,
        requestDate: new Date().toISOString(),
        status: 'pending'
      };

      // Salvar no localStorage
      const savedRequests = localStorage.getItem('plantoes_swapRequests') || '[]';
      const requests = JSON.parse(savedRequests);
      requests.push(swapRequest);
      localStorage.setItem('plantoes_swapRequests', JSON.stringify(requests));

      // Criar notificação para admin
      createNotification({
        type: 'swap_request',
        title: 'Nova Solicitação de Troca',
        message: `Solicitação de troca de plantão de ${new Date(fromShift.date).toLocaleDateString('pt-BR')} para ${new Date(toShift.date).toLocaleDateString('pt-BR')}`,
        priority: 'high'
      });

      setShowSwapModal(false);
      alert('✅ Solicitação de troca enviada com sucesso!');
      
      // Atualizar estatísticas
      calculateRealStats();
      
    } catch (error) {
      console.error('Erro ao criar solicitação de troca:', error);
      alert('❌ Erro ao enviar solicitação de troca. Tente novamente.');
    }
  };

  const createNotification = (notification: {
    type: string;
    title: string;
    message: string;
    priority: 'high' | 'medium' | 'low';
  }) => {
    try {
      // Salvar notificação no localStorage para que apareça no painel de notificações
      const savedNotifications = localStorage.getItem('plantoes_notifications') || '[]';
      const notifications = JSON.parse(savedNotifications);
      
      const newNotification = {
        id: `notification_${Date.now()}`,
        ...notification,
        time: new Date().toISOString(),
        read: false
      };
      
      notifications.unshift(newNotification);
      
      // Manter apenas as últimas 50 notificações
      if (notifications.length > 50) {
        notifications.splice(50);
      }
      
      localStorage.setItem('plantoes_notifications', JSON.stringify(notifications));
      
      // Disparar evento para atualizar painel de notificações
      window.dispatchEvent(new CustomEvent('notificationCreated', {
        detail: newNotification
      }));
      
      console.log('📢 Notificação criada:', newNotification);
      
    } catch (error) {
      console.error('❌ Erro ao criar notificação:', error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard
          title="Plantões Atribuídos"
          value={stats.totalShifts}
          icon="ri-calendar-line"
          color="blue"
          theme={theme}
        />
        <StatsCard
          title="Taxa de Ocupação"
          value={`${stats.occupancyRate}%`}
          icon="ri-dashboard-line"
          color="green"
          theme={theme}
        />
        <StatsCard
          title="Corretores Ativos"
          value={stats.activeAgents}
          icon="ri-user-line"
          color="purple"
          theme={theme}
        />
        <StatsCard
          title="Solicitações Pendentes"
          value={stats.pendingRequests}
          icon="ri-notification-line"
          color="yellow"
          theme={theme}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <QuickActions 
          userRole={userRole} 
          theme={theme}
          onSetAvailability={handleSetAvailability}
          onCreatePeriod={handleCreatePeriod}
          onAutoDistribute={handleAutoDistribute}
          onRequestSwap={handleRequestSwap}
        />
        <RecentActivity 
          userRole={userRole} 
          theme={theme} 
        />
      </div>

      {/* Modais */}
      {showAvailabilityModal && (
        <AvailabilityModal
          currentPeriod={currentPeriod}
          shifts={shifts}
          onClose={() => setShowAvailabilityModal(false)}
          onSave={handleSaveAvailability}
          theme={theme}
        />
      )}

      {showCreatePeriodModal && (
        <CreatePeriodModal
          onClose={() => setShowCreatePeriodModal(false)}
          onSave={handleCreatePeriodSave}
        />
      )}

      {showAutoDistributeModal && (
        <AutoDistributeModal
          currentPeriod={currentPeriod}
          onClose={() => setShowAutoDistributeModal(false)}
          onDistribute={handleAutoDistributeSave}
        />
      )}

      {showSwapModal && (
        <SwapModal
          shifts={shifts}
          currentUserId={currentUserId}
          onClose={() => setShowSwapModal(false)}
          onCreateSwapRequest={handleCreateSwapRequest}
          theme={theme}
        />
      )}
    </div>
  );
}
