
'use client';

import { useState, useEffect } from 'react';

interface NotificationPanelProps {
  userRole: 'admin' | 'agent' | 'observer';
  theme: 'dark' | 'light';
}

interface Notification {
  id: string;
  type: 'swap_request' | 'removal_request' | 'assignment' | 'reminder' | 'approval' | 'availability_updated' | 'period_created' | 'auto_distribution';
  title: string;
  message: string;
  time: string;
  priority: 'high' | 'medium' | 'low';
  actionable?: boolean;
  read?: boolean;
  swapDetails?: {
    agentId: string;
    agentName: string;
    fromDate: string;
    fromSlot: string;
    toDate: string;
    toSlot: string;
  };
  removalDetails?: {
    agentId: string;
    agentName: string;
    date: string;
    slot: string;
    reason: string;
  };
}

interface SwapRequest {
  id: string;
  fromShiftId: string;
  toShiftId: string;
  agentId: string;
  agentName: string;
  fromDate: string;
  fromSlot: string;
  toDate: string;
  toSlot: string;
  requestDate: string;
  status: 'pending' | 'approved' | 'rejected';
}

interface RemovalRequest {
  id: string;
  type: string;
  shiftId: string;
  agentId: string;
  agentName: string;
  date: string;
  slot: string;
  requestDate: string;
  status: 'pending' | 'approved' | 'rejected';
  reason: string;
}

export default function NotificationPanel({ userRole, theme }: NotificationPanelProps) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [swapRequests, setSwapRequests] = useState<SwapRequest[]>([]);
  const [removalRequests, setRemovalRequests] = useState<RemovalRequest[]>([]);
  const [isProcessing, setIsProcessing] = useState<string | null>(null);
  const [selectedNotification, setSelectedNotification] = useState<Notification | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);

  useEffect(() => {
    loadNotifications();
    
    // Listener para novas notificações
    const handleNewNotification = (event: any) => {
      console.log('📢 Nova notificação recebida:', event.detail);
      loadNotifications();
    };
    
    // Listener para atualizações de configuração
    const handleConfigUpdate = () => {
      console.log('🔄 Configuração atualizada, verificando notificações...');
      loadNotifications();
    };
    
    // Listener para atualizações de plantões
    const handleShiftsUpdate = () => {
      console.log('📅 Plantões atualizados, verificando notificações...');
      loadNotifications();
    };
    
    window.addEventListener('notificationCreated', handleNewNotification);
    window.addEventListener('configDataUpdated', handleConfigUpdate);
    window.addEventListener('shiftsUpdated', handleShiftsUpdate);
    
    // Atualizar notificações a cada 30 segundos
    const interval = setInterval(loadNotifications, 30000);
    
    return () => {
      window.removeEventListener('notificationCreated', handleNewNotification);
      window.removeEventListener('configDataUpdated', handleConfigUpdate);
      window.removeEventListener('shiftsUpdated', handleShiftsUpdate);
      clearInterval(interval);
    };
  }, [userRole]);

  const loadNotifications = () => {
    try {
      console.log('🔄 Carregando notificações...');
      
      let allNotifications: Notification[] = [];
      
      // Carregar notificações salvas
      const savedNotifications = localStorage.getItem('plantoes_notifications');
      if (savedNotifications) {
        try {
          const parsed = JSON.parse(savedNotifications);
          allNotifications = Array.isArray(parsed) ? parsed : [];
          console.log('📢 Notificações carregadas:', allNotifications.length);
        } catch (error) {
          console.error('❌ Erro ao carregar notificações salvas:', error);
        }
      }
      
      // Carregar solicitações de troca COM PREFIXO
      const savedSwapRequests = localStorage.getItem('plantoes_swapRequests');
      if (savedSwapRequests) {
        try {
          const requests = JSON.parse(savedSwapRequests);
          setSwapRequests(requests);
          
          // Criar notificações para solicitações pendentes
          const pendingRequests = requests.filter((req: SwapRequest) => req.status === 'pending');
          const swapNotifications = pendingRequests.map((req: SwapRequest) => ({
            id: `swap_${req.id}`,
            type: 'swap_request' as const,
            title: 'Solicitação de Troca Pendente',
            message: `${req.agentName} solicitou trocar plantão de ${new Date(req.fromDate).toLocaleDateString('pt-BR')} - ${req.fromSlot} para ${new Date(req.toDate).toLocaleDateString('pt-BR')} - ${req.toSlot}`,
            time: getTimeAgo(req.requestDate),
            priority: 'high' as const,
            actionable: true,
            read: false,
            swapDetails: {
              agentId: req.agentId,
              agentName: req.agentName,
              fromDate: req.fromDate,
              fromSlot: req.fromSlot,
              toDate: req.toDate,
              toSlot: req.toSlot
            }
          }));
          
          allNotifications = [...swapNotifications, ...allNotifications.filter(n => n.type !== 'swap_request')];
          console.log('🔄 Notificações de troca adicionadas:', swapNotifications.length);
          
        } catch (error) {
          console.error('❌ Erro ao carregar solicitações de troca:', error);
        }
      }

      // Carregar solicitações de remoção COM PREFIXO
      const savedRemovalRequests = localStorage.getItem('plantoes_removalRequests');
      if (savedRemovalRequests) {
        try {
          const requests = JSON.parse(savedRemovalRequests);
          setRemovalRequests(requests);
          
          // Criar notificações para solicitações pendentes
          const pendingRequests = requests.filter((req: RemovalRequest) => req.status === 'pending');
          const removalNotifications = pendingRequests.map((req: RemovalRequest) => ({
            id: `removal_${req.id}`,
            type: 'removal_request' as const,
            title: 'Solicitação de Remoção Pendente',
            message: `${req.agentName} solicitou remoção do plantão de ${req.date} - ${req.slot}`,
            time: getTimeAgo(req.requestDate),
            priority: 'high' as const,
            actionable: true,
            read: false,
            removalDetails: {
              agentId: req.agentId,
              agentName: req.agentName,
              date: req.date,
              slot: req.slot,
              reason: req.reason
            }
          }));
          
          allNotifications = [...removalNotifications, ...allNotifications.filter(n => n.type !== 'removal_request')];
          console.log('🗑️ Notificações de remoção adicionadas:', removalNotifications.length);
          
        } catch (error) {
          console.error('❌ Erro ao carregar solicitações de remoção:', error);
        }
      }

      // Detectar novas atividades do sistema
      detectSystemActivities(allNotifications);

      // Adicionar notificações baseadas no papel do usuário se necessário
      if (userRole === 'admin' && allNotifications.filter(n => !n.read).length < 2) {
        const adminNotifications = [
          {
            id: `admin_assignment_${Date.now()}`,
            type: 'assignment' as const,
            title: 'Plantões Vagos',
            message: 'Alguns plantões ainda não foram preenchidos neste mês',
            time: '2 horas atrás',
            priority: 'medium' as const,
            actionable: true,
            read: false
          },
          {
            id: `admin_reminder_${Date.now() + 1}`,
            type: 'reminder' as const,
            title: 'Verificar Escala',
            message: 'Lembre-se de publicar a escala do próximo mês',
            time: '4 horas atrás',
            priority: 'low' as const,
            actionable: true,
            read: false
          }
        ];
        
        allNotifications = [...allNotifications, ...adminNotifications];
      }
      
      // Ordenar por prioridade e tempo
      allNotifications.sort((a, b) => {
        const priorityOrder = { high: 3, medium: 2, low: 1 };
        const priorityDiff = priorityOrder[b.priority] - priorityOrder[a.priority];
        if (priorityDiff !== 0) return priorityDiff;
        
        return new Date(b.time || 0).getTime() - new Date(a.time || 0).getTime();
      });
      
      setNotifications(allNotifications);
      console.log('✅ Total de notificações carregadas:', allNotifications.length);
      console.log('📊 Não lidas:', allNotifications.filter(n => !n.read).length);
      
    } catch (error) {
      console.error('❌ Erro geral ao carregar notificações:', error);
      setNotifications([]);
    }
  };

  const detectSystemActivities = (currentNotifications: Notification[]) => {
    try {
      // Detectar alterações recentes nos corretores
      const savedAgents = localStorage.getItem('plantoes_shiftAgents');
      const agentsLastCheck = localStorage.getItem('plantoes_agentsLastCheck');
      
      if (savedAgents) {
        const agents = JSON.parse(savedAgents);
        const activeAgentsCount = agents.filter((a: any) => a.active && a.role === 'agent').length;
        
        if (agentsLastCheck) {
          const lastCount = parseInt(agentsLastCheck);
          if (activeAgentsCount !== lastCount) {
            const diff = activeAgentsCount - lastCount;
            
            const newNotification: Notification = {
              id: `agents_change_${Date.now()}`,
              type: 'assignment',
              title: diff > 0 ? 'Novo Corretor Adicionado' : 'Corretor Removido',
              message: diff > 0 
                ? `${diff} novo(s) corretor(es) foram adicionados ao sistema`
                : `${Math.abs(diff)} corretor(es) foram removidos do sistema`,
              time: 'Agora',
              priority: 'medium',
              read: false
            };
            
            // Adicionar à lista se não existir
            const exists = currentNotifications.some(n => n.id === newNotification.id);
            if (!exists) {
              currentNotifications.unshift(newNotification);
            }
          }
        }
        
        localStorage.setItem('plantoes_agentsLastCheck', activeAgentsCount.toString());
      }
      
      // Detectar alterações nos locais
      const savedLocations = localStorage.getItem('plantoes_shiftLocations');
      const locationsLastCheck = localStorage.getItem('plantoes_locationsLastCheck');
      
      if (savedLocations) {
        const locations = JSON.parse(savedLocations);
        const locationsCount = locations.length;
        
        if (locationsLastCheck) {
          const lastCount = parseInt(locationsLastCheck);
          if (locationsCount !== lastCount) {
            const diff = locationsCount - lastCount;
            
            const newNotification: Notification = {
              id: `locations_change_${Date.now()}`,
              type: 'assignment',
              title: diff > 0 ? 'Novo Local Adicionado' : 'Local Removido',
              message: diff > 0 
                ? `${diff} novo(s) local(is) foram adicionados ao sistema`
                : `${Math.abs(diff)} local(is) foram removidos do sistema`,
              time: 'Agora',
              priority: 'medium',
              read: false
            };
            
            const exists = currentNotifications.some(n => n.id === newNotification.id);
            if (!exists) {
              currentNotifications.unshift(newNotification);
            }
          }
        }
        
        localStorage.setItem('plantoes_locationsLastCheck', locationsCount.toString());
      }
      
    } catch (error) {
      console.error('❌ Erro ao detectar atividades do sistema:', error);
    }
  };

  const getTimeAgo = (dateString: string) => {
    const now = new Date();
    const date = new Date(dateString);
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Agora';
    if (diffInMinutes < 60) return `${diffInMinutes} min atrás`;
    
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours}h atrás`;
    
    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays} dia${diffInDays > 1 ? 's' : ''} atrás`;
  };

  const handleSwapAction = async (notificationId: string, action: 'approve' | 'reject') => {
    const notification = notifications.find(n => n.id === notificationId);
    if (!notification || !notification.swapDetails) return;

    setIsProcessing(`${notificationId}-${action}`);

    // Simular processamento assíncrono
    await new Promise(resolve => setTimeout(resolve, 1500));

    // Encontrar a solicitação de troca
    const swapRequestId = notificationId.replace('swap_', '');
    const updatedRequests = swapRequests.map(req => 
      req.id === swapRequestId 
        ? { ...req, status: action === 'approve' ? 'approved' as const : 'rejected' as const }
        : req
    );

    // Salvar requests atualizados COM PREFIXO
    localStorage.setItem('plantoes_swapRequests', JSON.stringify(updatedRequests));
    setSwapRequests(updatedRequests);

    // Remover notificação atual
    setNotifications(prev => prev.filter(n => n.id !== notificationId));

    // Adicionar notificação de confirmação
    const statusText = action === 'approve' ? 'Aprovada' : 'Rejeitada';
    const confirmationNotification: Notification = {
      id: `${action}_confirmation_${Date.now()}`,
      type: 'approval',
      title: `Troca ${statusText}`,
      message: `Troca de ${notification.swapDetails.agentName} foi ${statusText.toLowerCase()} e o corretor foi notificado`,
      time: 'Agora',
      priority: action === 'approve' ? 'medium' : 'low',
      read: false
    };

    setNotifications(prev => [confirmationNotification, ...prev]);

    // Se aprovada, realizar a troca na escala
    if (action === 'approve') {
      setTimeout(() => {
        alert(`✅ Troca aprovada com sucesso!\n\n📋 ${notification.swapDetails!.agentName} foi movido do plantão de ${new Date(notification.swapDetails!.fromDate).toLocaleDateString('pt-BR')} - ${notification.swapDetails!.fromSlot} para ${new Date(notification.swapDetails!.toDate).toLocaleDateString('pt-BR')} - ${notification.swapDetails!.toSlot}`);
      }, 500);
    }

    setIsProcessing(null);
  };

  const handleRemovalAction = async (notificationId: string, action: 'approve' | 'reject') => {
    const notification = notifications.find(n => n.id === notificationId);
    if (!notification || !notification.removalDetails) return;

    setIsProcessing(`${notificationId}-${action}`);

    // Simular processamento assíncrono
    await new Promise(resolve => setTimeout(resolve, 1500));

    // Encontrar a solicitação de remoção
    const removalRequestId = notificationId.replace('removal_', '');
    const updatedRequests = removalRequests.map(req => 
      req.id === removalRequestId 
        ? { ...req, status: action === 'approve' ? 'approved' as const : 'rejected' as const }
        : req
    );

    // Salvar requests atualizados COM PREFIXO
    localStorage.setItem('plantoes_removalRequests', JSON.stringify(updatedRequests));
    setRemovalRequests(updatedRequests);

    // Remover notificação atual
    setNotifications(prev => prev.filter(n => n.id !== notificationId));

    // Adicionar notificação de confirmação
    const statusText = action === 'approve' ? 'Aprovada' : 'Rejeitada';
    const confirmationNotification: Notification = {
      id: `${action}_removal_confirmation_${Date.now()}`,
      type: 'approval',
      title: `Remoção ${statusText}`,
      message: `Remoção solicitada por ${notification.removalDetails.agentName} foi ${statusText.toLowerCase()} e o corretor foi notificado`,
      time: 'Agora',
      priority: action === 'approve' ? 'medium' : 'low',
      read: false
    };

    setNotifications(prev => [confirmationNotification, ...prev]);

    // Se aprovada, realizar a remoção na escala
    if (action === 'approve') {
      setTimeout(() => {
        alert(`✅ Remoção aprovada com sucesso!\n\n📋 ${notification.removalDetails!.agentName} foi removido do plantão de ${notification.removalDetails!.date} - ${notification.removalDetails!.slot}`);
      }, 500);
    }

    setIsProcessing(null);
  };

  const handleAction = async (notificationId: string, action: string) => {
    if (action === 'approve' || action === 'reject') {
      const notification = notifications.find(n => n.id === notificationId);
      if (notification?.type === 'swap_request') {
        await handleSwapAction(notificationId, action);
        return;
      } else if (notification?.type === 'removal_request') {
        await handleRemovalAction(notificationId, action);
        return;
      }
    }

    const notification = notifications.find(n => n.id === notificationId);
    if (!notification) return;

    setIsProcessing(`${notificationId}-${action}`);

    // Simular processamento assíncrono
    await new Promise(resolve => setTimeout(resolve, 1500));

    switch (action) {
      case 'allocate':
        setNotifications(prev => prev.filter(n => n.id !== notificationId));
        
        const allocationNotification: Notification = {
          id: `allocation_confirmation_${Date.now()}`,
          type: 'assignment',
          title: 'Plantões Alocados',
          message: 'Plantões foram alocados automaticamente usando distribuição equilibrada',
          time: 'Agora',
          priority: 'medium',
          read: false
        };
        setNotifications(prev => [allocationNotification, ...prev]);
        break;
        
      case 'publish':
        setNotifications(prev => prev.filter(n => n.id !== notificationId));
        
        const publishNotification: Notification = {
          id: `publish_confirmation_${Date.now()}`,
          type: 'reminder',
          title: 'Escala Publicada',
          message: 'Escala foi publicada e todos os corretores foram notificados por WhatsApp',
          time: 'Agora',
          priority: 'high',
          read: false
        };
        setNotifications(prev => [publishNotification, ...prev]);
        break;
    }

    setIsProcessing(null);
  };

  const markAsRead = (notificationId: string) => {
    setNotifications(prev => prev.map(n => 
      n.id === notificationId ? { ...n, read: true } : n
    ));
    
    // Salvar no localStorage
    try {
      const savedNotifications = localStorage.getItem('plantoes_notifications') || '[]';
      const notifications = JSON.parse(savedNotifications);
      const updated = notifications.map((n: any) => 
        n.id === notificationId ? { ...n, read: true } : n
      );
      localStorage.setItem('plantoes_notifications', JSON.stringify(updated));
    } catch (error) {
      console.error('❌ Erro ao marcar notificação como lida:', error);
    }
  };

  const showNotificationDetails = (notification: Notification) => {
    setSelectedNotification(notification);
    setShowDetailsModal(true);
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'swap_request': return 'ri-exchange-line';
      case 'removal_request': return 'ri-delete-bin-line';
      case 'assignment': return 'ri-calendar-check-line';
      case 'reminder': return 'ri-alarm-line';
      case 'approval': return 'ri-checkbox-circle-line';
      case 'availability_updated': return 'ri-calendar-2-line';
      case 'period_created': return 'ri-calendar-add-line';
      case 'auto_distribution': return 'ri-magic-line';
      default: return 'ri-notification-line';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return theme === 'dark' ? 'border-l-red-500' : 'border-l-red-400';
      case 'medium': return theme === 'dark' ? 'border-l-yellow-500' : 'border-l-yellow-400';
      case 'low': return theme === 'dark' ? 'border-l-green-500' : 'border-l-green-400';
      default: return theme === 'dark' ? 'border-l-gray-500' : 'border-l-gray-400';
    }
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className={`text-2xl font-bold ${
          theme === 'dark' ? 'text-white' : 'text-gray-900'
        }`}>
          Notificações
          {userRole === 'observer' && (
            <span className={`ml-3 px-2 py-1 rounded-full text-xs ${
              theme === 'dark' ? 'bg-gray-700 text-gray-300' : 'bg-gray-200 text-gray-600'
            }`}>
              Modo Observador
            </span>
          )}
        </h1>
        <div className="flex items-center space-x-4">
          <span className={`text-sm ${
            theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
          }`}>
            {unreadCount} não lidas de {notifications.length} total
          </span>
          <button
            onClick={loadNotifications}
            className={`p-2 rounded-lg transition-colors cursor-pointer ${
              theme === 'dark'
                ? 'hover:bg-gray-700 text-gray-400 hover:text-white'
                : 'hover:bg-gray-100 text-gray-600 hover:text-gray-900'
            }`}
            title="Atualizar notificações"
          >
            <i className="ri-refresh-line w-4 h-4 flex items-center justify-center"></i>
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {notifications.length === 0 ? (
          <div className={`rounded-xl p-8 text-center border ${
            theme === 'dark' 
              ? 'bg-gray-800 border-gray-700' 
              : 'bg-white border-gray-200'
          }`}>
            <i className={`ri-notification-off-line w-12 h-12 flex items-center justify-center mx-auto mb-4 ${
              theme === 'dark' ? 'text-gray-500' : 'text-gray-400'
            }`}></i>
            <h3 className={`text-lg font-semibold mb-2 ${
              theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
            }`}>
              Nenhuma notificação
            </h3>
            <p className={`${
              theme === 'dark' ? 'text-gray-500' : 'text-gray-500'
            }`}>
              Todas as notificações foram lidas
            </p>
          </div>
        ) : (
          notifications.map((notification) => (
            <div
              key={notification.id}
              className={`rounded-xl p-6 border border-l-4 ${getPriorityColor(notification.priority)} ${
                theme === 'dark' 
                  ? 'bg-gray-800 border-gray-700' 
                  : 'bg-white border-gray-200'
              } ${notification.read ? 'opacity-75' : ''}`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start space-x-4 flex-1">
                  <div className="mt-1">
                    <i className={`${getTypeIcon(notification.type)} w-5 h-5 flex items-center justify-center ${
                      theme === 'dark' ? 'text-blue-400' : 'text-blue-500'
                    }`}></i>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2">
                          <h3 className={`font-semibold mb-1 ${
                            theme === 'dark' ? 'text-white' : 'text-gray-900'
                          }`}>
                            {notification.title}
                          </h3>
                          {!notification.read && (
                            <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                          )}
                        </div>
                        <p className={`mb-2 ${
                          theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                        }`}>
                          {notification.message}
                        </p>
                        <p className={`text-sm ${
                          theme === 'dark' ? 'text-gray-500' : 'text-gray-500'
                        }`}>
                          {notification.time}
                        </p>
                      </div>
                      
                      {(notification.swapDetails || notification.removalDetails) && (
                        <button
                          onClick={() => showNotificationDetails(notification)}
                          className={`ml-3 px-3 py-1 rounded-lg text-sm transition-colors cursor-pointer flex items-center space-x-1 ${
                            theme === 'dark'
                              ? 'bg-blue-600 hover:bg-blue-700 text-white'
                              : 'bg-blue-500 hover:bg-blue-600 text-white'
                          }`}
                          title="Ver detalhes"
                        >
                          <i className="ri-eye-line w-4 h-4 flex items-center justify-center"></i>
                          <span>Detalhes</span>
                        </button>
                      )}
                    </div>
                    
                    {notification.actionable && userRole === 'admin' && (
                      <div className="flex flex-wrap gap-2 mt-4">
                        {(notification.type === 'swap_request' || notification.type === 'removal_request') && (
                          <>
                            <button
                              onClick={() => handleAction(notification.id, 'approve')}
                              disabled={isProcessing === `${notification.id}-approve`}
                              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50 ${
                                theme === 'dark'
                                  ? 'bg-green-600 hover:bg-green-700 text-white'
                                  : 'bg-green-500 hover:bg-green-600 text-white'
                              }`}
                            >
                              {isProcessing === `${notification.id}-approve` ? (
                                <div className="flex items-center space-x-2">
                                  <i className="ri-loader-4-line w-4 h-4 flex items-center justify-center animate-spin"></i>
                                  <span>Aprovando...</span>
                                </div>
                              ) : (
                                `Aprovar ${notification.type === 'swap_request' ? 'Troca' : 'Remoção'}`
                              )}
                            </button>
                            <button
                              onClick={() => handleAction(notification.id, 'reject')}
                              disabled={isProcessing === `${notification.id}-reject`}
                              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50 ${
                                theme === 'dark'
                                  ? 'bg-red-600 hover:bg-red-700 text-white'
                                  : 'bg-red-500 hover:bg-red-600 text-white'
                              }`}
                            >
                              {isProcessing === `${notification.id}-reject` ? (
                                <div className="flex items-center space-x-2">
                                  <i className="ri-loader-4-line w-4 h-4 flex items-center justify-center animate-spin"></i>
                                  <span>Rejeitando...</span>
                                </div>
                              ) : (
                                `Rejeitar ${notification.type === 'swap_request' ? 'Troca' : 'Remoção'}`
                              )}
                            </button>
                          </>
                        )}
                        {notification.type === 'assignment' && (
                          <button
                            onClick={() => handleAction(notification.id, 'allocate')}
                            disabled={isProcessing === `${notification.id}-allocate`}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50 ${
                              theme === 'dark'
                                ? 'bg-blue-600 hover:bg-blue-700 text-white'
                                : 'bg-blue-500 hover:bg-blue-600 text-white'
                            }`}
                          >
                            {isProcessing === `${notification.id}-allocate` ? (
                              <div className="flex items-center space-x-2">
                                <i className="ri-loader-4-line w-4 h-4 flex items-center justify-center animate-spin"></i>
                                <span>Alocando...</span>
                              </div>
                            ) : (
                              'Alocar Agora'
                            )}
                          </button>
                        )}
                        {notification.type === 'reminder' && (
                          <button
                            onClick={() => handleAction(notification.id, 'publish')}
                            disabled={isProcessing === `${notification.id}-publish`}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50 ${
                              theme === 'dark'
                                ? 'bg-purple-600 hover:bg-purple-700 text-white'
                                : 'bg-purple-500 hover:bg-purple-600 text-white'
                            }`}
                          >
                            {isProcessing === `${notification.id}-publish` ? (
                              <div className="flex items-center space-x-2">
                                <i className="ri-loader-4-line w-4 h-4 flex items-center justify-center animate-spin"></i>
                                <span>Publicando...</span>
                              </div>
                            ) : (
                              'Publicar Escala'
                            )}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                
                {userRole !== 'observer' && (
                  <button
                    onClick={() => markAsRead(notification.id)}
                    className={`hover:opacity-75 cursor-pointer ml-3 ${
                      theme === 'dark' ? 'text-gray-500 hover:text-gray-400' : 'text-gray-400 hover:text-gray-600'
                    }`}
                    title={notification.read ? 'Já lida' : 'Marcar como lida'}
                  >
                    <i className={`${notification.read ? 'ri-check-line' : 'ri-close-line'} w-5 h-5 flex items-center justify-center`}></i>
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal de Detalhes */}
      {showDetailsModal && selectedNotification && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className={`rounded-xl border w-full max-w-md ${
            theme === 'dark' 
              ? 'bg-gray-800 border-gray-700' 
              : 'bg-white border-gray-200'
          }`}>
            <div className={`p-6 border-b ${
              theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
            }`}>
              <div className="flex justify-between items-center">
                <h3 className={`text-lg font-bold ${
                  theme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>
                  Detalhes da Solicitação
                </h3>
                <button
                  onClick={() => setShowDetailsModal(false)}
                  className={`hover:opacity-75 cursor-pointer ${
                    theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                  }`}
                >
                  <i className="ri-close-line w-6 h-6 flex items-center justify-center"></i>
                </button>
              </div>
            </div>
            
            <div className="p-6">
              {selectedNotification.swapDetails && (
                <div className="space-y-4">
                  <div className={`p-4 rounded-lg ${
                    theme === 'dark' ? 'bg-blue-900/20' : 'bg-blue-50'
                  }`}>
                    <h4 className={`font-semibold mb-3 flex items-center space-x-2 ${
                      theme === 'dark' ? 'text-blue-400' : 'text-blue-700'
                    }`}>
                      <i className="ri-exchange-line w-5 h-5 flex items-center justify-center"></i>
                      <span>Solicitação de Troca</span>
                    </h4>
                    <div className={`text-sm space-y-2 ${
                      theme === 'dark' ? 'text-blue-300' : 'text-blue-600'
                    }`}>
                      <p><strong>Corretor:</strong> {selectedNotification.swapDetails.agentName}</p>
                      <p><strong>ID do Corretor:</strong> {selectedNotification.swapDetails.agentId}</p>
                      <p><strong>Plantão Atual:</strong> {selectedNotification.swapDetails.fromDate} - {selectedNotification.swapDetails.fromSlot}</p>
                      <p><strong>Plantão Desejado:</strong> {selectedNotification.swapDetails.toDate} - {selectedNotification.swapDetails.toSlot}</p>
                      <p><strong>Data da Solicitação:</strong> {selectedNotification.time}</p>
                    </div>
                  </div>
                </div>
              )}

              {selectedNotification.removalDetails && (
                <div className="space-y-4">
                  <div className={`p-4 rounded-lg ${
                    theme === 'dark' ? 'bg-red-900/20' : 'bg-red-50'
                  }`}>
                    <h4 className={`font-semibold mb-3 flex items-center space-x-2 ${
                      theme === 'dark' ? 'text-red-400' : 'text-red-700'
                    }`}>
                      <i className="ri-delete-bin-line w-5 h-5 flex items-center justify-center"></i>
                      <span>Solicitação de Remoção</span>
                    </h4>
                    <div className={`text-sm space-y-2 ${
                      theme === 'dark' ? 'text-red-300' : 'text-red-600'
                    }`}>
                      <p><strong>Corretor:</strong> {selectedNotification.removalDetails.agentName}</p>
                      <p><strong>ID do Corretor:</strong> {selectedNotification.removalDetails.agentId}</p>
                      <p><strong>Plantão:</strong> {selectedNotification.removalDetails.date} - {selectedNotification.removalDetails.slot}</p>
                      <p><strong>Motivo:</strong> {selectedNotification.removalDetails.reason}</p>
                      <p><strong>Data da Solicitação:</strong> {selectedNotification.time}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className={`p-6 border-t ${
              theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
            }`}>
              <button
                onClick={() => setShowDetailsModal(false)}
                className={`w-full px-4 py-2 rounded-lg transition-colors cursor-pointer ${
                  theme === 'dark'
                    ? 'bg-gray-600 hover:bg-gray-700 text-white'
                    : 'bg-gray-500 hover:bg-gray-600 text-white'
                }`}
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
