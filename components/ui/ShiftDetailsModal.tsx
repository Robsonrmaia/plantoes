
'use client';

import { useState } from 'react';

interface Shift {
  id: string;
  date: string;
  slot: string;
  capacity: number;
  assignments: Array<{ id: string; name: string; isCurrentUser?: boolean }>;
  userAvailability?: 'prefer' | 'can' | 'cannot';
  location: string;
}

interface ShiftDetailsModalProps {
  shift: Shift;
  userRole: 'admin' | 'agent' | 'observer';
  theme: 'dark' | 'light';
  onClose: () => void;
  currentUserName: string;
  onCapacityChange?: (shiftId: string, newCapacity: number) => void;
  onAgentRemove?: (shiftId: string, agentId: string) => void;
}

export default function ShiftDetailsModal({ 
  shift, 
  userRole, 
  theme, 
  onClose, 
  currentUserName,
  onCapacityChange,
  onAgentRemove
}: ShiftDetailsModalProps) {
  const [editingCapacity, setEditingCapacity] = useState(false);
  const [newCapacity, setNewCapacity] = useState(shift.capacity);

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) {
        return 'Data inválida';
      }
      return date.toLocaleDateString('pt-BR', { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      });
    } catch (error) {
      console.error('Erro ao formatar data:', error);
      return 'Data inválida';
    }
  };

  const sendWhatsAppToAgent = (agentName: string) => {
    try {
      const date = new Date(shift.date);
      const formattedDate = date.toLocaleDateString('pt-BR');
      const dayName = date.toLocaleDateString('pt-BR', { weekday: 'long' });
      
      let message = `📅 *Lembrete de Plantão*\n\n`;
      message += `👨‍💼 *Corretor:* ${agentName}\n`;
      message += `📅 *Data:* ${formattedDate} (${dayName})\n`;
      message += `⏰ *Horário:* ${shift.slot}\n`;
      message += `📍 *Local:* ${shift.location}\n\n`;
      
      message += `ℹ️ *Informações importantes:*\n`;
      message += `• Chegue 15 minutos antes do horário\n`;
      message += `• Traga todos os materiais necessários\n`;
      message += `• Em caso de problemas, comunique imediatamente\n\n`;
      
      message += `💼 *Sistema de Gestão de Plantões - Imobtur*`;
      
      const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
      window.open(whatsappUrl, '_blank');
    } catch (error) {
      console.error('Erro ao enviar WhatsApp:', error);
      alert('❌ Erro ao abrir WhatsApp. Tente novamente.');
    }
  };

  const handleCapacityChange = () => {
    if (newCapacity < 1 || newCapacity > 10) {
      alert('❌ A capacidade deve estar entre 1 e 10 pessoas.');
      return;
    }

    if (newCapacity < shift.assignments.length) {
      const confirmMessage = `⚠️ **Reduzir Capacidade**\n\nA nova capacidade (${newCapacity}) é menor que o número atual de corretores atribuídos (${shift.assignments.length}).\n\n**Isso pode causar problemas na escala.**\n\nTem certeza que deseja continuar?`;
      
      if (!confirm(confirmMessage)) {
        setNewCapacity(shift.capacity);
        return;
      }
    }

    if (onCapacityChange) {
      onCapacityChange(shift.id, newCapacity);
    }
    
    setEditingCapacity(false);
    alert(`✅ **Capacidade Atualizada!**\n\n🏢 **Plantão:** ${shift.slot}\n📅 **Data:** ${formatDate(shift.date)}\n👥 **Nova Capacidade:** ${newCapacity} pessoas\n\n🔄 **Sistema atualizado com sucesso!**`);
  };

  const handleAgentRemove = (agentId: string, agentName: string) => {
    if (userRole !== 'admin') {
      alert('❌ Apenas administradores podem remover corretores.');
      return;
    }

    const confirmMessage = `🗑️ **Remover Corretor**\n\n👤 **Corretor:** ${agentName}\n📅 **Data:** ${formatDate(shift.date)}\n⏰ **Período:** ${shift.slot}\n\n⚠️ **Esta ação não pode ser desfeita.**\n\nTem certeza que deseja continuar?`;
    
    if (confirm(confirmMessage)) {
      if (onAgentRemove) {
        onAgentRemove(shift.id, agentId);
      }
      
      // Recarregar modal ou fechar após remoção
      setTimeout(() => {
        alert(`✅ **Corretor Removido!**\n\n👤 **${agentName}** foi removido do plantão.\n\n📋 O plantão agora está disponível para outro corretor.`);
      }, 100);
    }
  };

  const addAgentToShift = () => {
    if (userRole !== 'admin') {
      alert('❌ Apenas administradores podem adicionar corretores.');
      return;
    }

    if (shift.assignments.length >= shift.capacity) {
      alert('❌ Este plantão já está com capacidade máxima.');
      return;
    }

    alert('ℹ️ **Adicionar Corretor**\n\nPara adicionar um corretor a este plantão:\n\n1. Feche este modal\n2. Clique na área vaga do plantão\n3. Selecione o corretor desejado\n\n💡 **Ou use a distribuição automática para preencher vários plantões de uma vez.**');
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className={`rounded-xl border w-full max-w-lg max-h-[90vh] overflow-hidden ${
        theme === 'dark' 
          ? 'bg-gray-800 border-gray-700' 
          : 'bg-white border-gray-200'
      }`}>
        <div className={`p-4 md:p-6 border-b ${
          theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
        }`}>
          <div className="flex justify-between items-start">
            <div className="flex-1 min-w-0 pr-4">
              <h3 className={`text-lg font-bold truncate ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>
                Detalhes do Plantão
              </h3>
              <p className={`text-sm mt-1 ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>
                {formatDate(shift.date)} - {shift.slot}
              </p>
            </div>
            <button
              onClick={onClose}
              className={`flex-shrink-0 hover:opacity-75 cursor-pointer p-1 ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}
            >
              <i className="ri-close-line w-6 h-6 flex items-center justify-center"></i>
            </button>
          </div>
        </div>

        <div className="p-4 md:p-6 overflow-y-auto max-h-[calc(90vh-200px)]">
          <div className="space-y-4 md:space-y-6">
            {/* Informações do plantão - MOBILE OTIMIZADO */}
            <div className={`rounded-lg p-4 ${
              theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
            }`}>
              <h4 className={`font-semibold mb-3 ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>
                Informações
              </h4>
              <div className="space-y-3">
                {/* Capacidade - EDITÁVEL NO MOBILE */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-2 sm:space-y-0">
                  <span className={`text-sm ${
                    theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                  }`}>
                    Capacidade
                  </span>
                  
                  {editingCapacity && userRole === 'admin' ? (
                    <div className="flex items-center space-x-2">
                      <input
                        type="number"
                        min="1"
                        max="10"
                        value={newCapacity}
                        onChange={(e) => setNewCapacity(parseInt(e.target.value) || 1)}
                        className={`w-20 px-2 py-1 border rounded text-sm text-center ${
                          theme === 'dark'
                            ? 'bg-gray-600 border-gray-500 text-white'
                            : 'bg-white border-gray-300 text-gray-900'
                        }`}
                        autoFocus
                      />
                      <button
                        onClick={handleCapacityChange}
                        className="p-1 rounded text-green-600 hover:bg-green-100 cursor-pointer"
                        title="Salvar"
                      >
                        <i className="ri-check-line w-4 h-4 flex items-center justify-center"></i>
                      </button>
                      <button
                        onClick={() => {
                          setEditingCapacity(false);
                          setNewCapacity(shift.capacity);
                        }}
                        className="p-1 rounded text-red-600 hover:bg-red-100 cursor-pointer"
                        title="Cancelar"
                      >
                        <i className="ri-close-line w-4 h-4 flex items-center justify-center"></i>
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center space-x-2">
                      <span className={`font-medium ${
                        theme === 'dark' ? 'text-white' : 'text-gray-900'
                      }`}>
                        {shift.assignments.length}/{shift.capacity}
                      </span>
                      {userRole === 'admin' && (
                        <button
                          onClick={() => setEditingCapacity(true)}
                          className={`p-1 rounded hover:bg-gray-200 cursor-pointer ${
                            theme === 'dark' ? 'text-gray-400 hover:bg-gray-600' : 'text-gray-600'
                          }`}
                          title="Editar capacidade"
                        >
                          <i className="ri-edit-line w-4 h-4 flex items-center justify-center"></i>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Status */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-2 sm:space-y-0">
                  <span className={`text-sm ${
                    theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                  }`}>
                    Status
                  </span>
                  <span className={`font-medium text-sm ${
                    shift.assignments.length >= shift.capacity
                      ? 'text-green-500'
                      : shift.assignments.length > 0
                        ? 'text-yellow-500'
                        : 'text-red-500'
                  }`}>
                    {shift.assignments.length >= shift.capacity
                      ? 'Completo'
                      : shift.assignments.length > 0
                        ? 'Parcial'
                        : 'Vago'}
                  </span>
                </div>

                {/* Progresso visual */}
                <div className="w-full">
                  <div className={`w-full bg-gray-200 rounded-full h-2 ${
                    theme === 'dark' ? 'bg-gray-600' : 'bg-gray-200'
                  }`}>
                    <div 
                      className={`h-2 rounded-full transition-all duration-300 ${
                        shift.assignments.length >= shift.capacity
                          ? 'bg-green-500'
                          : shift.assignments.length > 0
                            ? 'bg-yellow-500'
                            : 'bg-red-500'
                      }`}
                      style={{ 
                        width: `${Math.max(10, (shift.assignments.length / shift.capacity) * 100)}%` 
                      }}
                    />
                  </div>
                  <div className={`text-xs mt-1 text-center ${
                    theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                  }`}>
                    {Math.round((shift.assignments.length / shift.capacity) * 100)}% preenchido
                  </div>
                </div>
              </div>
            </div>

            {/* Lista de corretores - MOBILE OTIMIZADO */}
            <div>
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-3 space-y-2 sm:space-y-0">
                <h4 className={`font-semibold ${
                  theme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>
                  Corretores Designados ({shift.assignments.length})
                </h4>
                {userRole === 'admin' && shift.assignments.length < shift.capacity && (
                  <button
                    onClick={addAgentToShift}
                    className={`px-3 py-2 rounded-lg text-sm transition-colors cursor-pointer flex items-center justify-center space-x-1 whitespace-nowrap ${
                      theme === 'dark'
                        ? 'bg-green-600 hover:bg-green-700 text-white'
                        : 'bg-green-500 hover:bg-green-600 text-white'
                    }`}
                  >
                    <i className="ri-add-line w-4 h-4 flex items-center justify-center"></i>
                    <span>Adicionar</span>
                  </button>
                )}
              </div>

              {shift.assignments.length === 0 ? (
                <div className={`text-center py-8 rounded-lg ${
                  theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
                }`}>
                  <i className="ri-user-line w-12 h-12 flex items-center justify-center mx-auto mb-3 opacity-50 text-gray-500"></i>
                  <p className={`text-sm ${
                    theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                  }`}>
                    Nenhum corretor designado
                  </p>
                  {userRole === 'admin' && (
                    <p className={`text-xs mt-2 ${
                      theme === 'dark' ? 'text-gray-500' : 'text-gray-400'
                    }`}>
                      Clique em "Adicionar" para designar corretores
                    </p>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {shift.assignments.map((assignment, index) => (
                    <div key={assignment.id} className={`rounded-lg p-4 border ${
                      assignment.isCurrentUser
                        ? theme === 'dark'
                          ? 'bg-blue-900/20 border-blue-700'
                          : 'bg-blue-50 border-blue-200'
                        : theme === 'dark'
                          ? 'bg-gray-700 border-gray-600'
                          : 'bg-gray-50 border-gray-200'
                    }`}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3 flex-1 min-w-0">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium flex-shrink-0 ${
                            assignment.isCurrentUser
                              ? 'bg-blue-500 text-white'
                              : theme === 'dark'
                                ? 'bg-gray-600 text-gray-300'
                                : 'bg-gray-300 text-gray-700'
                          }`}>
                            {assignment.name.charAt(0).toUpperCase()}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className={`font-medium truncate ${
                              theme === 'dark' ? 'text-white' : 'text-gray-900'
                            }`}>
                              {assignment.name}
                              {assignment.isCurrentUser && (
                                <span className={`ml-2 text-xs px-2 py-1 rounded-full ${
                                  theme === 'dark'
                                    ? 'bg-blue-700 text-blue-300'
                                    : 'bg-blue-100 text-blue-700'
                                }`}>
                                  Você
                                </span>
                              )}
                            </p>
                            <p className={`text-xs ${
                              theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                            }`}>
                              Corretor #{index + 1}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center space-x-2 flex-shrink-0">
                          <button
                            onClick={() => sendWhatsAppToAgent(assignment.name)}
                            className={`p-2 rounded-lg transition-colors cursor-pointer ${
                              theme === 'dark'
                                ? 'bg-green-600 hover:bg-green-700 text-white'
                                : 'bg-green-500 hover:bg-green-600 text-white'
                            }`}
                            title="Enviar por WhatsApp"
                          >
                            <i className="ri-whatsapp-line w-4 h-4 flex items-center justify-center"></i>
                          </button>

                          {userRole === 'admin' && (
                            <button
                              onClick={() => handleAgentRemove(assignment.id, assignment.name)}
                              className={`p-2 rounded-lg transition-colors cursor-pointer ${
                                theme === 'dark'
                                  ? 'bg-red-600 hover:bg-red-700 text-white'
                                  : 'bg-red-500 hover:bg-red-600 text-white'
                              }`}
                              title="Remover do plantão"
                            >
                              <i className="ri-delete-bin-line w-4 h-4 flex items-center justify-center"></i>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Disponibilidade do usuário (apenas para corretores) */}
            {userRole === 'agent' && shift.userAvailability && (
              <div className={`rounded-lg p-4 ${
                theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
              }`}>
                <h4 className={`font-semibold mb-3 ${
                  theme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>
                  Sua Disponibilidade
                </h4>
                <div className="flex items-center space-x-2">
                  <div className={`w-3 h-3 rounded-full ${
                    shift.userAvailability === 'prefer'
                      ? 'bg-green-500'
                      : shift.userAvailability === 'can'
                        ? 'bg-yellow-500'
                        : 'bg-red-500'
                  }`}></div>
                  <span className={`text-sm ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    {shift.userAvailability === 'prefer'
                      ? 'Prefiro este horário'
                      : shift.userAvailability === 'can'
                        ? 'Posso trabalhar neste horário'
                        : 'Não posso trabalhar neste horário'}
                  </span>
                </div>
              </div>
            )}

            {/* Dicas para mobile */}
            <div className={`rounded-lg p-4 md:hidden ${
              theme === 'dark' ? 'bg-gray-700 border border-gray-600' : 'bg-blue-50 border border-blue-200'
            }`}>
              <div className="flex items-start space-x-2">
                <i className={`ri-information-line w-5 h-5 flex items-center justify-center mt-0.5 ${
                  theme === 'dark' ? 'text-blue-400' : 'text-blue-500'
                }`}></i>
                <div>
                  <h5 className={`font-medium text-sm mb-1 ${
                    theme === 'dark' ? 'text-blue-400' : 'text-blue-700'
                  }`}>
                    Dicas de Uso
                  </h5>
                  <div className={`text-xs space-y-1 ${
                    theme === 'dark' ? 'text-blue-300' : 'text-blue-600'
                  }`}>
                    {userRole === 'admin' && (
                      <p>• Clique no ícone de edição para alterar a capacidade</p>
                    )}
                    <p>• Use WhatsApp para comunicar com os corretores</p>
                    <p>• O progresso mostra % de ocupação do plantão</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className={`p-4 md:p-6 border-t ${
          theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
        }`}>
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center space-y-3 sm:space-y-0">
            <div className="text-xs text-gray-500 order-2 sm:order-1">
              {shift.assignments.length > 0 && (
                <span>
                  {shift.assignments.length} de {shift.capacity} vagas preenchidas
                </span>
              )}
            </div>
            <button
              onClick={onClose}
              className={`px-6 py-2 rounded-lg transition-colors cursor-pointer order-1 sm:order-2 ${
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
    </div>
  );
}
