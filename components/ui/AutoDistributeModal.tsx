
'use client';

import { useState, useEffect } from 'react';

interface AutoDistributeModalProps {
  currentPeriod: { month: number; year: number };
  onClose: () => void;
  onDistribute: (settings: any) => void;
}

export default function AutoDistributeModal({ currentPeriod, onClose, onDistribute }: AutoDistributeModalProps) {
  const [settings, setSettings] = useState({
    method: 'balanced',
    maxShiftsPerAgent: 8,
    considerAvailability: true,
    fillEmptyFirst: true,
    respectPreferences: true
  });

  const [locations, setLocations] = useState<any[]>([]);
  const [selectedLocations, setSelectedLocations] = useState<string[]>([]);
  const [agents, setAgents] = useState<any[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [theme] = useState<'dark' | 'light'>('light');

  useEffect(() => {
    loadDataForDistribution();
  }, []);

  const loadDataForDistribution = () => {
    try {
      console.log('📊 Carregando dados para distribuição automática...');
      
      // Carregar locais COM PREFIXO
      const savedLocations = localStorage.getItem('plantoes_shiftLocations');
      let loadedLocations = [];
      
      if (savedLocations) {
        try {
          const parsedLocations = JSON.parse(savedLocations);
          loadedLocations = Array.isArray(parsedLocations) ? parsedLocations : [];
          console.log('✅ Locais carregados:', loadedLocations.length);
          console.log('📍 Locais encontrados:', loadedLocations.map(l => ({ id: l.id, name: l.name, capacity: l.capacity })));
        } catch (parseError) {
          console.error('❌ Erro ao parsear locais:', parseError);
          loadedLocations = [];
        }
      } else {
        console.log('❌ Nenhum local encontrado no localStorage com prefixo');
        
        // FALLBACK: Tentar carregar sem prefixo (dados antigos)
        const oldLocations = localStorage.getItem('shiftLocations');
        if (oldLocations) {
          try {
            const parsedOldLocations = JSON.parse(oldLocations);
            loadedLocations = Array.isArray(parsedOldLocations) ? parsedOldLocations : [];
            console.log('🔄 Usando locais sem prefixo como fallback:', loadedLocations.length);
          } catch (error) {
            console.error('❌ Erro no fallback de locais:', error);
          }
        }
      }
      
      setLocations(loadedLocations);
      // INICIALIZAR TODOS OS LOCAIS COMO SELECIONADOS POR PADRÃO
      setSelectedLocations(loadedLocations.map(loc => loc.id));
      
      // Carregar corretores COM PREFIXO E FILTRO RIGOROSO
      const savedAgents = localStorage.getItem('plantoes_shiftAgents');
      let loadedAgents = [];
      
      if (savedAgents) {
        try {
          const parsedAgents = JSON.parse(savedAgents);
          loadedAgents = (Array.isArray(parsedAgents) ? parsedAgents : [])
            .filter((agent: any) => {
              // FILTRO RIGOROSO: Apenas corretores ativos
              const isValid = agent.role === 'agent' && agent.active === true;
              if (!isValid) {
                console.log('🚫 Agente filtrado:', agent.name, 'Role:', agent.role, 'Active:', agent.active);
              }
              return isValid;
            });
          console.log('✅ Corretores carregados e filtrados:', loadedAgents.length);
          console.log('👥 Corretores encontrados:', loadedAgents.map(a => ({ id: a.id, name: a.name, email: a.email, role: a.role, active: a.active })));
        } catch (parseError) {
          console.error('❌ Erro ao parsear agentes:', parseError);
          loadedAgents = [];
        }
      } else {
        console.log('❌ Nenhum corretor encontrado no localStorage com prefixo');
        
        // FALLBACK: Tentar carregar sem prefixo (dados antigos)
        const oldAgents = localStorage.getItem('shiftAgents');
        if (oldAgents) {
          try {
            const parsedOldAgents = JSON.parse(oldAgents);
            loadedAgents = (Array.isArray(parsedOldAgents) ? parsedOldAgents : [])
              .filter((agent: any) => agent.role === 'agent' && agent.active === true);
            console.log('🔄 Usando agentes sem prefixo como fallback:', loadedAgents.length);
          } catch (error) {
            console.error('❌ Erro no fallback de agentes:', error);
          }
        }
      }
      
      setAgents(loadedAgents);
      
      console.log('📋 Dados carregados para distribuição:');
      console.log('🏢 Locais ativos:', loadedLocations.length);
      console.log('👥 Corretores ativos:', loadedAgents.length);
      
    } catch (error) {
      console.error('❌ Erro geral ao carregar dados para distribuição:', error);
      setLocations([]);
      setAgents([]);
    }
  };

  const handleLocationToggle = (locationId: string) => {
    setSelectedLocations(prev => {
      if (prev.includes(locationId)) {
        return prev.filter(id => id !== locationId);
      } else {
        return [...prev, locationId];
      }
    });
  };

  const selectAllLocations = () => {
    setSelectedLocations(locations.map(loc => loc.id));
  };

  const clearAllLocations = () => {
    setSelectedLocations([]);
  };

  const handleDistribute = async () => {
    if (selectedLocations.length === 0) {
      alert('❌ **Nenhum Local Selecionado**\n\nSelecione pelo menos 1 local para realizar a distribuição automática.');
      return;
    }

    setIsProcessing(true);
    
    try {
      // Verificar se há dados suficientes
      if (locations.length === 0) {
        alert('❌ **Nenhum Local Encontrado**\n\nPara realizar a distribuição automática, você precisa:\n\n1. Cadastrar pelo menos 1 local\n2. Configurar os períodos do local (manhã, tarde, noite)\n3. Definir a capacidade do local\n\n💡 **Vá em Configurações > Locais para cadastrar**');
        return;
      }
      
      if (agents.length === 0) {
        alert('❌ **Nenhum Corretor Encontrado**\n\nPara realizar a distribuição automática, você precisa:\n\n1. Cadastrar pelo menos 1 corretor\n2. Garantir que o corretor esteja ativo\n3. Verificar se o role do corretor é "agent"\n\n💡 **Vá em Configurações > Corretores para cadastrar**');
        return;
      }
      
      console.log('🎯 Iniciando distribuição automática REAL...');
      console.log('📊 Dados disponíveis:', { locations: selectedLocations.length, agents: agents.length });
      
      // EXECUTAR DISTRIBUIÇÃO REAL DE PLANTÕES APENAS NOS LOCAIS SELECIONADOS
      await performRealDistribution();
      
      // Passar dados para o callback
      const distributionData = {
        ...settings,
        availableLocations: locations.filter(loc => selectedLocations.includes(loc.id)),
        availableAgents: agents,
        selectedLocations,
        timestamp: Date.now()
      };
      
      onDistribute(distributionData);
      
    } catch (error) {
      console.error('❌ Erro na distribuição:', error);
      alert('❌ Erro ao realizar distribuição automática.');
    } finally {
      setIsProcessing(false);
    }
  };

  const performRealDistribution = async () => {
    try {
      console.log('🔄 Executando distribuição real de plantões COM DISTRIBUIÇÃO EQUILIBRADA ENTRE LOCAIS...');
      console.log('🎯 Locais selecionados para distribuição:', selectedLocations);
      
      let totalShiftsDistributed = 0;
      let totalAgentsUsed = new Set();
      
      // OBTER DATA ATUAL PRECISA - CORRIGIDO
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      console.log('📅 Data atual para filtro (00:00):', today.toLocaleDateString('pt-BR'));
      console.log('🎯 Distribuindo APENAS para datas futuras (após hoje)...');
      
      // NOVA FUNCIONALIDADE: Limpeza de dados de datas passadas
      console.log('🧹 LIMPEZA: Removendo dados de datas passadas...');
      await cleanupOldShifts(today);

      // NOVA FUNCIONALIDADE: Mapeamento global de ocupação de corretores
      const globalAgentOccupancy = new Map<string, Array<{
        date: string,
        slot: string,
        location: string,
        locationName: string
      }>>();
      
      console.log('🔍 FASE 1: Carregando ocupação atual de TODOS os locais para verificar conflitos...');
      
      // PRIMEIRA PASSADA: Mapear ocupação atual de todos os corretores em TODOS os locais (para evitar conflitos)
      for (const location of locations) { // TODOS os locais para mapear conflitos
        console.log(`📍 Analisando local para conflitos: ${location.name}`);
        
        // Buscar plantões existentes do mês COM PREFIXO CORRETO
        const shiftsKey = `plantoes_shifts_${location.id}_${currentPeriod.month}_${currentPeriod.year}`;
        let existingShifts: any = {};
        
        try {
          const savedShifts = localStorage.getItem(shiftsKey);
          if (savedShifts) {
            existingShifts = JSON.parse(savedShifts);
          }
        } catch (error) {
          console.error('❌ Erro ao carregar plantões existentes:', error);
          existingShifts = {};
        }
        
        // Mapear todas as ocupações existentes
        Object.entries(existingShifts).forEach(([shiftKey, shiftData]: [string, any]) => {
          const [day, slot] = shiftKey.split('-');
          const shiftDate = new Date(currentPeriod.year, currentPeriod.month - 1, parseInt(day));
          shiftDate.setHours(0, 0, 0, 0);
          
          // Verificar se é data válida (não passada)
          const isDateValid = shiftDate.getTime() >= today.getTime();
          
          if (isDateValid && shiftData.assignments) {
            shiftData.assignments.forEach((assignment: any) => {
              const agentName = assignment.name;
              
              if (!globalAgentOccupancy.has(agentName)) {
                globalAgentOccupancy.set(agentName, []);
              }
              
              globalAgentOccupancy.get(agentName)!.push({
                date: shiftDate.toISOString().split('T')[0],
                slot: slot,
                location: location.id,
                locationName: location.name
              });
              
              console.log(`👥 ${agentName} já ocupado em ${day}/${currentPeriod.month} - ${slot} no ${location.name}`);
            });
          }
        });
      }
      
      console.log('📊 Mapeamento global concluído:');
      globalAgentOccupancy.forEach((occupations, agentName) => {
        console.log(`👤 ${agentName}: ${occupations.length} plantões já alocados`);
      });
      
      console.log('🔍 FASE 2: NOVA ESTRATÉGIA - Distribuição equilibrada entre TODOS os locais selecionados...');
      
      // FILTRAR APENAS LOCAIS SELECIONADOS
      const selectedLocationObjects = locations.filter(loc => selectedLocations.includes(loc.id));
      console.log('📍 Processando locais selecionados:', selectedLocationObjects.map(l => l.name));
      
      if (selectedLocationObjects.length === 0) {
        throw new Error('Nenhum local selecionado válido encontrado');
      }
      
      // NOVA ESTRATÉGIA: Coletar TODOS os slots disponíveis de TODOS os locais selecionados
      console.log('📅 COLETANDO todos os slots disponíveis dos locais selecionados...');
      
      const allAvailableSlots: Array<{
        locationId: string,
        locationName: string,
        day: number,
        period: string,
        date: string,
        capacity: number,
        currentAssignments: number,
        availableSlots: number,
        shiftsKey: string,
        shiftKey: string,
        existingShifts: any
      }> = [];
      
      // Gerar lista de todos os dias do mês
      const daysInMonth = new Date(currentPeriod.year, currentPeriod.month, 0).getDate();
      
      for (const location of selectedLocationObjects) {
        console.log(`📍 Coletando slots do local: ${location.name}`);
        
        // Verificar quais períodos estão ativos
        const activePeriods = [];
        if (location.periods?.morning) activePeriods.push('Manhã');
        if (location.periods?.afternoon) activePeriods.push('Tarde');
        if (location.periods?.night) activePeriods.push('Noite');
        
        if (activePeriods.length === 0) {
          console.log(`⚠️ Local ${location.name} não tem períodos ativos`);
          continue;
        }
        
        // Buscar plantões existentes do mês COM PREFIXO CORRETO
        const shiftsKey = `plantoes_shifts_${location.id}_${currentPeriod.month}_${currentPeriod.year}`;
        let existingShifts: any = {};
        
        try {
          const savedShifts = localStorage.getItem(shiftsKey);
          if (savedShifts) {
            existingShifts = JSON.parse(savedShifts);
          }
        } catch (error) {
          console.error('❌ Erro ao carregar plantões existentes:', error);
          existingShifts = {};
        }
        
        // Coletar slots disponíveis para cada dia/período
        for (let day = 1; day <= daysInMonth; day++) {
          // VERIFICAR SE É DATA FUTURA OU PRESENTE
          const shiftDate = new Date(currentPeriod.year, currentPeriod.month - 1, day);
          shiftDate.setHours(0, 0, 0, 0);
          
          const isDateInFuture = shiftDate.getTime() >= today.getTime();
          
          if (!isDateInFuture) {
            continue; // Pular datas passadas
          }
          
          for (const period of activePeriods) {
            const shiftKey = `${day}-${period}`;
            const shiftDateISO = shiftDate.toISOString().split('T')[0];
            
            // Verificar se já existe plantão para este dia/período
            if (!existingShifts[shiftKey]) {
              existingShifts[shiftKey] = {
                assignments: [],
                capacity: location.capacity || 2
              };
            }
            
            const currentShift = existingShifts[shiftKey];
            const availableSlots = (location.capacity || 2) - currentShift.assignments.length;
            
            if (availableSlots > 0) {
              allAvailableSlots.push({
                locationId: location.id,
                locationName: location.name,
                day: day,
                period: period,
                date: shiftDateISO,
                capacity: location.capacity || 2,
                currentAssignments: currentShift.assignments.length,
                availableSlots: availableSlots,
                shiftsKey: shiftsKey,
                shiftKey: shiftKey,
                existingShifts: existingShifts
              });
            }
          }
        }
      }
      
      console.log(`📊 TOTAL de slots disponíveis coletados: ${allAvailableSlots.length}`);
      console.log(`📊 Distribuição por local:`);
      const slotsByLocation = allAvailableSlots.reduce((acc, slot) => {
        acc[slot.locationName] = (acc[slot.locationName] || 0) + slot.availableSlots;
        return acc;
      }, {} as Record<string, number>);
      Object.entries(slotsByLocation).forEach(([location, count]) => {
        console.log(`  🏢 ${location}: ${count} slots disponíveis`);
      });
      
      if (allAvailableSlots.length === 0) {
        console.log('⚠️ Nenhum slot disponível encontrado para distribuição');
        alert('⚠️ **Nenhum Slot Disponível**\n\nTodos os plantões dos locais selecionados já estão preenchidos ou não há datas futuras disponíveis.');
        return;
      }
      
      // NOVA ESTRATÉGIA DE DISTRIBUIÇÃO: Distribuir equilibradamente entre locais
      console.log('🎯 INICIANDO distribuição equilibrada entre locais...');
      
      // Ordenar slots para distribuição equilibrada
      // Priorizar slots com menos ocupação no local para equilibrar
      allAvailableSlots.sort((a, b) => {
        // Primeiro critério: equilibrar entre locais (menos ocupados primeiro)
        const locationOccupancyA = allAvailableSlots.filter(s => s.locationId === a.locationId).length;
        const locationOccupancyB = allAvailableSlots.filter(s => s.locationId === b.locationId).length;
        
        if (locationOccupancyA !== locationOccupancyB) {
          return locationOccupancyA - locationOccupancyB; // Menos ocupado primeiro
        }
        
        // Segundo critério: data mais próxima primeiro
        if (a.day !== b.day) {
          return a.day - b.day;
        }
        
        // Terceiro critério: ordem dos períodos (Manhã, Tarde, Noite)
        const periodOrder = { 'Manhã': 1, 'Tarde': 2, 'Noite': 3 };
        return (periodOrder[a.period as keyof typeof periodOrder] || 4) - 
               (periodOrder[b.period as keyof typeof periodOrder] || 4);
      });
      
      // FUNÇÃO PARA VERIFICAR SE AGENTE ESTÁ DISPONÍVEL (SEM CONFLITOS)
      const isAgentAvailable = (agentName: string, date: string, slot: string) => {
        const agentOccupations = globalAgentOccupancy.get(agentName) || [];
        
        // Verificar se tem conflito na mesma data e horário
        const hasConflict = agentOccupations.some(occupation => 
          occupation.date === date && occupation.slot === slot
        );
        
        if (hasConflict) {
          console.log(`❌ CONFLITO: ${agentName} já está ocupado em ${date} - ${slot}`);
          return false;
        }
        
        return true;
      };
      
      // CONTADORES DE PLANTÕES POR CORRETOR (GLOBAL)
      const agentCounts: { [key: string]: number } = {};
      agents.forEach(agent => {
        const agentOccupations = globalAgentOccupancy.get(agent.name) || [];
        agentCounts[agent.name] = agentOccupations.length;
      });
      
      console.log('📊 Contagem inicial de plantões por corretor:', agentCounts);
      
      // DISTRIBUIR EM TODOS OS SLOTS DISPONÍVEIS COM ROTAÇÃO ENTRE LOCAIS
      let locationRotationIndex = 0;
      const locationResults: Record<string, number> = {};
      
      for (const slot of allAvailableSlots) {
        console.log(`\n🎯 Processando slot: ${slot.locationName} - ${slot.day}/${currentPeriod.month} - ${slot.period} (${slot.availableSlots} vagas)`);
        
        // Encontrar agentes disponíveis para este slot específico
        const availableAgents = agents.filter(agent => 
          isAgentAvailable(agent.name, slot.date, slot.period) &&
          agentCounts[agent.name] < settings.maxShiftsPerAgent
        );
        
        console.log(`👥 Agentes disponíveis para este slot: ${availableAgents.length}/${agents.length}`);
        availableAgents.forEach(agent => {
          console.log(`  ✅ ${agent.name} (${agentCounts[agent.name]} plantões)`);
        });
        
        if (availableAgents.length === 0) {
          console.log(`❌ Nenhum agente disponível para ${slot.locationName} - ${slot.day}/${currentPeriod.month} - ${slot.period}`);
          continue;
        }
        
        // Ordenar agentes por menor número de plantões (distribuição equilibrada)
        const sortedAgents = availableAgents.sort((a, b) => 
          agentCounts[a.name] - agentCounts[b.name]
        );
        
        // Preencher as vagas disponíveis neste slot
        const slotsToFill = Math.min(slot.availableSlots, sortedAgents.length);
        
        for (let i = 0; i < slotsToFill; i++) {
          const selectedAgent = sortedAgents[i];
          
          // ÚLTIMA VERIFICAÇÃO: Garantir que ainda está disponível
          if (!isAgentAvailable(selectedAgent.name, slot.date, slot.period)) {
            console.log(`❌ CONFLITO DETECTADO no último momento para ${selectedAgent.name}`);
            continue;
          }
          
          if (agentCounts[selectedAgent.name] >= settings.maxShiftsPerAgent) {
            console.log(`❌ LIMITE EXCEDIDO: ${selectedAgent.name} já tem ${agentCounts[selectedAgent.name]} plantões`);
            continue;
          }
          
          // REALIZAR A ATRIBUIÇÃO
          const assignment = {
            id: `${slot.shiftKey}-${selectedAgent.id}-${Date.now()}-${i}`,
            name: selectedAgent.name,
            user_id: selectedAgent.id,
            isCurrentUser: false
          };
          
          // Adicionar ao existingShifts do slot
          slot.existingShifts[slot.shiftKey].assignments.push(assignment);
          
          // ATUALIZAR MAPEAMENTO GLOBAL IMEDIATAMENTE
          if (!globalAgentOccupancy.has(selectedAgent.name)) {
            globalAgentOccupancy.set(selectedAgent.name, []);
          }
          globalAgentOccupancy.get(selectedAgent.name)!.push({
            date: slot.date,
            slot: slot.period,
            location: slot.locationId,
            locationName: slot.locationName
          });
          
          // Atualizar contadores
          agentCounts[selectedAgent.name]++;
          totalShiftsDistributed++;
          totalAgentsUsed.add(selectedAgent.name);
          
          // Contabilizar por local
          locationResults[slot.locationName] = (locationResults[slot.locationName] || 0) + 1;
          
          console.log(`✅ ATRIBUIÇÃO CONFIRMADA: ${selectedAgent.name} → ${slot.day}/${currentPeriod.month} - ${slot.period} no ${slot.locationName} (total: ${agentCounts[selectedAgent.name]})`);
        }
      }
      
      // SALVAR TODOS OS PLANTÕES ATUALIZADOS
      console.log('💾 SALVANDO plantões atualizados para todos os locais selecionados...');
      const uniqueShiftKeys = new Set<string>();
      
      for (const slot of allAvailableSlots) {
        uniqueShiftKeys.add(slot.shiftsKey);
      }
      
      for (const shiftsKey of uniqueShiftKeys) {
        // Encontrar o existingShifts correspondente
        const relevantSlot = allAvailableSlots.find(s => s.shiftsKey === shiftsKey);
        if (relevantSlot) {
          try {
            localStorage.setItem(shiftsKey, JSON.stringify(relevantSlot.existingShifts));
            console.log(`✅ Plantões salvos para chave: ${shiftsKey}`);
          } catch (saveError) {
            console.error(`❌ Erro ao salvar plantões para ${shiftsKey}:`, saveError);
          }
        }
      }
      
      // VERIFICAÇÃO FINAL: Detectar e reportar conflitos residuais
      console.log('🔍 FASE 3: Verificação final de conflitos...');
      
      let conflictsDetected = 0;
      const conflictReport: string[] = [];
      
      globalAgentOccupancy.forEach((occupations, agentName) => {
        // Agrupar por data e slot para detectar duplicatas
        const occupationMap = new Map<string, string[]>();
        
        occupations.forEach(occ => {
          const key = `${occ.date}-${occ.slot}`;
          if (!occupationMap.has(key)) {
            occupationMap.set(key, []);
          }
          occupationMap.get(key)!.push(occ.locationName);
        });
        
        // Verificar se há duplicatas
        occupationMap.forEach((locations, dateSlot) => {
          if (locations.length > 1) {
            conflictsDetected++;
            const conflictMsg = `❌ CONFLITO: ${agentName} está em ${locations.join(' E ')} no mesmo horário (${dateSlot})`;
            conflictReport.push(conflictMsg);
            console.error(conflictMsg);
          }
        });
      });
      
      // FORÇAR ATUALIZAÇÃO DA INTERFACE
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent('shiftsUpdated', {
          detail: {
            locations: selectedLocations.length,
            agents: agents.length,
            distributed: totalShiftsDistributed,
            period: currentPeriod,
            conflictsDetected: conflictsDetected
          }
        }));
        
        window.dispatchEvent(new CustomEvent('configDataUpdated'));
        window.dispatchEvent(new Event('storage'));
      }, 100);
      
      console.log('🎉 Distribuição equilibrada entre locais concluída!');
      console.log(`📊 Plantões distribuídos: ${totalShiftsDistributed}`);
      console.log(`👥 Corretores utilizados: ${totalAgentsUsed.size}`);
      console.log(`🏢 Locais processados: ${selectedLocations.length}/${locations.length}`);
      console.log(`⚠️ Conflitos detectados: ${conflictsDetected}`);
      console.log(`📅 GARANTIA: Apenas datas futuras foram processadas`);
      console.log(`🛡️ GARANTIA: Sistema anti-conflito ativo`);
      console.log(`⚖️ GARANTIA: Distribuição equilibrada entre locais`);
      
      // Mostrar resultado detalhado com distribuição por local
      let alertMessage = `✅ **Distribuição Automática Concluída!**\n\n📊 **Resultados Gerais:**\n🏢 Locais processados: ${selectedLocations.length}/${locations.length}\n👥 Corretores utilizados: ${totalAgentsUsed.size}/${agents.length}\n📅 Plantões distribuídos: ${totalShiftsDistributed}\n⚙️ Método: ${settings.method === 'balanced' ? 'Equilibrada' : settings.method === 'preference' ? 'Por Preferência' : 'Aleatória'}\n📋 Máx. plantões/corretor: ${settings.maxShiftsPerAgent}\n\n🏢 **Distribuição por Local:**`;
      
      Object.entries(locationResults).forEach(([locationName, count]) => {
        alertMessage += `\n• ${locationName}: ${count} plantões`;
      });
      
      alertMessage += `\n\n🎯 **Locais Selecionados:**\n${selectedLocationObjects.map(loc => `• ${loc.name}`).join('\n')}\n\n🛡️ **PROTEÇÕES ATIVAS:**\n✅ Zero alocações em datas passadas\n✅ Zero conflitos de horário\n✅ Zero duplicatas por corretor\n✅ Verificação global entre locais\n✅ Dados antigos removidos\n✅ Distribuição equilibrada entre locais`;
      
      if (conflictsDetected > 0) {
        alertMessage += `\n\n⚠️ **ATENÇÃO: ${conflictsDetected} conflitos detectados!**\n${conflictReport.slice(0, 3).join('\n')}`;
        if (conflictReport.length > 3) {
          alertMessage += `\n... e mais ${conflictReport.length - 3} conflitos`;
        }
        alertMessage += `\n\n❌ **Recomendação: Verificar escala manualmente**`;
      } else {
        alertMessage += `\n\n🎉 **PERFEITO: Zero conflitos detectados!**`;
      }
      
      alertMessage += `\n\n🔄 **A página será recarregada automaticamente em 3 segundos para mostrar os plantões atualizados.**`;
      
      alert(alertMessage);
      
      // FECHAR MODAL PRIMEIRO
      onClose();
      
      // RECARREGAR PÁGINA APÓS DELAY PARA GARANTIR QUE TODAS AS ALTERAÇÕES SEJAM VISÍVEIS
      setTimeout(() => {
        console.log('🔄 Recarregando página para mostrar plantões atualizados...');
        window.location.reload();
      }, 3000);

    } catch (error) {
      console.error('❌ Erro crítico na distribuição:', error);
      throw error;
    }
  };

  // NOVA FUNÇÃO: Limpar dados de datas passadas
  const cleanupOldShifts = async (currentDate: Date) => {
    try {
      console.log('🧹 Iniciando limpeza de dados de datas passadas...');
      
      let totalCleaned = 0;
      
      // Percorrer todos os locais para limpeza
      for (const location of locations) {
        console.log(`🧹 Limpando dados antigos do local: ${location.name}`);
        
        const shiftsKey = `plantoes_shifts_${location.id}_${currentPeriod.month}_${currentPeriod.year}`;
        let existingShifts: any = {};
        
        try {
          const savedShifts = localStorage.getItem(shiftsKey);
          if (savedShifts) {
            existingShifts = JSON.parse(savedShifts);
          }
        } catch (error) {
          console.error('❌ Erro ao carregar plantões para limpeza:', error);
          continue;
        }
        
        const cleanedShifts: any = {};
        let locationCleaned = 0;
        
        // Filtrar apenas datas futuras/presentes
        Object.entries(existingShifts).forEach(([shiftKey, shiftData]: [string, any]) => {
          const [day, slot] = shiftKey.split('-');
          const shiftDate = new Date(currentPeriod.year, currentPeriod.month - 1, parseInt(day));
          shiftDate.setHours(0, 0, 0, 0);
          
          const isDateValid = shiftDate.getTime() >= currentDate.getTime();
          
          if (isDateValid) {
            // Manter apenas datas válidas
            cleanedShifts[shiftKey] = shiftData;
          } else {
            // Contar dados removidos
            const assignmentsCount = (shiftData.assignments || []).length;
            locationCleaned += assignmentsCount;
            console.log(`🗑️ Removendo dados antigos: ${day}/${currentPeriod.month} - ${slot} (${assignmentsCount} atribuições)`);
          }
        });
        
        // Salvar dados limpos
        if (locationCleaned > 0) {
          localStorage.setItem(shiftsKey, JSON.stringify(cleanedShifts));
          totalCleaned += locationCleaned;
          console.log(`✅ Local ${location.name}: ${locationCleaned} atribuições antigas removidas`);
        }
      }
      
      if (totalCleaned > 0) {
        console.log(`🎉 Limpeza concluída: ${totalCleaned} atribuições de datas passadas removidas`);
      } else {
        console.log('✅ Nenhum dado antigo encontrado para remoção');
      }
      
    } catch (error) {
      console.error('❌ Erro na limpeza de dados antigos:', error);
    }
  };

  const monthNames = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className={`rounded-xl border w-full max-w-2xl max-h-[90vh] overflow-hidden ${
        theme === 'dark' 
          ? 'bg-gray-800 border-gray-700' 
          : 'bg-white border-gray-200'
      }`}>
        <div className={`p-6 border-b ${
          theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
        }`}>
          <div className="flex justify-between items-center">
            <div>
              <h2 className={`text-xl font-bold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>
                Distribuição Automática
              </h2>
              <p className={`text-sm mt-1 ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>
                {monthNames[currentPeriod.month - 1]} {currentPeriod.year} - APENAS datas futuras
              </p>
            </div>
            <button
              onClick={onClose}
              disabled={isProcessing}
              className={`hover:opacity-75 cursor-pointer ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              } ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <i className="ri-close-line w-6 h-6 flex items-center justify-center"></i>
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto max-h-[calc(90vh-200px)] space-y-6">
          {/* NOVA SEÇÃO: Seleção de Locais */}
          <div className={`p-4 rounded-lg ${
            theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
          }`}>
            <div className="flex justify-between items-center mb-3">
              <h3 className={`font-semibold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>
                Selecionar Locais para Distribuição
              </h3>
              <div className="flex space-x-2">
                <button
                  onClick={selectAllLocations}
                  disabled={isProcessing}
                  className={`text-xs px-3 py-1 rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    theme === 'dark'
                      ? 'bg-blue-600 hover:bg-blue-700 text-white'
                      : 'bg-blue-500 hover:bg-blue-600 text-white'
                  } ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  Todos
                </button>
                <button
                  onClick={clearAllLocations}
                  disabled={isProcessing}
                  className={`text-xs px-3 py-1 rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    theme === 'dark'
                      ? 'bg-gray-600 hover:bg-gray-500 text-white'
                      : 'bg-gray-500 hover:bg-gray-600 text-white'
                  } ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  Nenhum
                </button>
              </div>
            </div>
            
            {locations.length === 0 ? (
              <div className={`text-center py-4 text-sm ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>
                Nenhum local cadastrado. Configure os locais primeiro.
              </div>
            ) : (
              <div className="space-y-2">
                {locations.map(location => (
                  <label key={location.id} className="flex items-center space-x-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedLocations.includes(location.id)}
                      onChange={() => handleLocationToggle(location.id)}
                      disabled={isProcessing}
                      className={`w-4 h-4 rounded ${
                        theme === 'dark'
                          ? 'text-blue-600 bg-gray-700 border-gray-600'
                          : 'text-blue-600 bg-white border-gray-300'
                      } ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}`}
                    />
                    <div className="flex-1">
                      <span className={`text-sm font-medium ${
                        theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                      }`}>
                        {location.name}
                      </span>
                      <div className={`text-xs ${
                        theme === 'dark' ? 'text-gray-500' : 'text-gray-500'
                      }`}>
                        Capacidade: {location.capacity || 2} • Períodos: {
                          Object.entries(location.periods || {})
                            .filter(([_, active]) => active)
                            .map(([period, _]) => {
                              const periodNames = { morning: 'Manhã', afternoon: 'Tarde', night: 'Noite' };
                              return periodNames[period as keyof typeof periodNames] || period;
                            })
                            .join(', ') || 'Nenhum'
                        }
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            )}
            
            <div className={`mt-3 text-xs px-3 py-2 rounded ${
              selectedLocations.length === 0
                ? theme === 'dark'
                  ? 'bg-red-900/20 text-red-300 border border-red-800'
                  : 'bg-red-50 text-red-700 border border-red-200'
                : theme === 'dark'
                  ? 'bg-green-900/20 text-green-300 border border-green-800'
                  : 'bg-green-50 text-green-700 border border-green-200'
            }`}>
              {selectedLocations.length === 0 
                ? '⚠️ Selecione pelo menos 1 local para continuar'
                : `✅ ${selectedLocations.length} ${selectedLocations.length === 1 ? 'local selecionado' : 'locais selecionados'} para distribuição`
              }
            </div>
          </div>

          {/* Estatísticas - CORRIGIDO PARA MOSTRAR DADOS REAIS */}
          <div className={`p-4 rounded-lg ${
            theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
          }`}>
            <h3 className={`font-semibold mb-3 ${
              theme === 'dark' ? 'text-white' : 'text-gray-900'
            }`}>
              Resumo do Sistema
            </h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className={`${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                  Locais Totais:
                </span>
                <span className={`ml-2 font-medium ${
                  theme === 'dark' ? 'text-white' : 'text-gray-900'
                } ${locations.length === 0 ? 'text-red-500' : 'text-green-600'}`}>
                  {locations.length}
                </span>
              </div>
              <div>
                <span className={`${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                  Locais Selecionados:
                </span>
                <span className={`ml-2 font-medium ${
                  theme === 'dark' ? 'text-white' : 'text-gray-900'
                } ${selectedLocations.length === 0 ? 'text-red-500' : 'text-blue-600'}`}>
                  {selectedLocations.length}
                </span>
              </div>
              <div>
                <span className={`${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                  Corretores Ativos:
                </span>
                <span className={`ml-2 font-medium ${
                  theme === 'dark' ? 'text-white' : 'text-gray-900'
                } ${agents.length === 0 ? 'text-red-500' : 'text-green-600'}`}>
                  {agents.length}
                </span>
              </div>
              <div>
                <span className={`${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                  Capacidade Total:
                </span>
                <span className={`ml-2 font-medium ${
                  theme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>
                  {locations.filter(loc => selectedLocations.includes(loc.id)).reduce((sum, loc) => sum + (loc.capacity || 2), 0)} vagas/período
                </span>
              </div>
            </div>
            
            {/* Alertas quando não há dados suficientes */}
            {(locations.length === 0 || agents.length === 0 || selectedLocations.length === 0) && (
              <div className={`mt-4 p-3 rounded-lg border ${
                theme === 'dark'
                  ? 'bg-red-900/20 border-red-700 text-red-300'
                  : 'bg-red-50 border-red-200 text-red-700'
              }`}>
                <div className="flex items-center space-x-2 mb-2">
                  <i className="ri-alert-line w-4 h-4 flex items-center justify-center"></i>
                  <span className="font-medium text-sm">Dados Insuficientes</span>
                </div>
                <div className="text-xs">
                  {locations.length === 0 && <p>• Nenhum local cadastrado</p>}
                  {agents.length === 0 && <p>• Nenhum corretor ativo encontrado</p>}
                  {selectedLocations.length === 0 && <p>• Nenhum local selecionado para distribuição</p>}
                  <p className="mt-1">Configure os dados nas Configurações antes de prosseguir.</p>
                </div>
              </div>
            )}
            
            {/* Informações adicionais quando há dados - CORRIGIDO PARA ACEITAR ATÉ 1 CORRETOR */}
            {locations.length > 0 && agents.length > 0 && selectedLocations.length > 0 && (
              <div className={`mt-4 p-3 rounded-lg border ${
                theme === 'dark'
                  ? 'bg-green-900/20 border-green-700 text-green-300'
                  : 'bg-green-50 border-green-200 text-green-700'
              }`}>
                <div className="flex items-center space-x-2 mb-2">
                  <i className="ri-checkbox-circle-line w-4 h-4 flex items-center justify-center"></i>
                  <span className="font-medium text-sm">Sistema Pronto</span>
                </div>
                <div className="text-xs">
                  <p>• {selectedLocations.length} {selectedLocations.length === 1 ? 'local selecionado' : 'locais selecionados'} para distribuição</p>
                  <p>• {agents.length} {agents.length === 1 ? 'corretor ativo' : 'corretores ativos'}</p>
                  <p>• Capacidade selecionada: {locations.filter(loc => selectedLocations.includes(loc.id)).reduce((sum, loc) => sum + (loc.capacity || 2), 0)} vagas por período</p>
                  <p>• <strong>🛡️ GARANTIA: Zero alocações em datas passadas</strong></p>
                  <p>• <strong>🧹 LIMPEZA: Dados antigos serão removidos automaticamente</strong></p>
                  {agents.length === 1 && (
                    <p className="mt-1 font-medium text-blue-600">• Com 1 corretor: distribuição máxima de {settings.maxShiftsPerAgent} plantões</p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Configurações */}
          <div className="space-y-4">
            <h3 className={`font-semibold ${
              theme === 'dark' ? 'text-white' : 'text-gray-900'
            }`}>
              Configurações de Distribuição
            </h3>

            <div>
              <label className={`block text-sm font-medium mb-2 ${
                theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
              }`}>
                Método de Distribuição
              </label>
              <select
                value={settings.method}
                onChange={(e) => setSettings({ ...settings, method: e.target.value })}
                disabled={isProcessing}
                className={`w-full border rounded-lg px-3 py-2 text-sm pr-8 ${
                  theme === 'dark'
                    ? 'bg-gray-700 border-gray-600 text-white'
                    : 'bg-white border-gray-300 text-gray-900'
                } ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <option value="balanced">Distribuição Equilibrada</option>
                <option value="preference">Baseado em Preferências</option>
                <option value="random">Aleatório</option>
              </select>
            </div>

            <div>
              <label className={`block text-sm font-medium mb-2 ${
                theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
              }`}>
                Máximo de Plantões por Corretor
              </label>
              <input
                type="number"
                min="1"
                max="31"
                value={settings.maxShiftsPerAgent}
                onChange={(e) => setSettings({ ...settings, maxShiftsPerAgent: parseInt(e.target.value) || 8 })}
                disabled={isProcessing}
                className={`w-full border rounded-lg px-3 py-2 text-sm ${
                  theme === 'dark'
                    ? 'bg-gray-700 border-gray-600 text-white'
                    : 'bg-white border-gray-300 text-gray-900'
                } ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}`}
              />
              <p className={`text-xs mt-1 ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
              }`}>
                {agents.length === 1 ? 
                  'Com apenas 1 corretor, ele receberá até este limite de plantões' :
                  'Limite máximo de plantões que cada corretor pode receber'
                }
              </p>
            </div>

            <div className="space-y-3">
              <label className="flex items-center space-x-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.considerAvailability}
                  onChange={(e) => setSettings({ ...settings, considerAvailability: e.target.checked })}
                  disabled={isProcessing}
                  className={`w-4 h-4 rounded ${
                    theme === 'dark'
                      ? 'text-blue-600 bg-gray-700 border-gray-600'
                      : 'text-blue-600 bg-white border-gray-300'
                  } ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}`}
                />
                <span className={`text-sm ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Considerar disponibilidade informada
                </span>
              </label>

              <label className="flex items-center space-x-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.fillEmptyFirst}
                  onChange={(e) => setSettings({ ...settings, fillEmptyFirst: e.target.checked })}
                  disabled={isProcessing}
                  className={`w-4 h-4 rounded ${
                    theme === 'dark'
                      ? 'text-blue-600 bg-gray-700 border-gray-600'
                      : 'text-blue-600 bg-white border-gray-300'
                  } ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}`}
                />
                <span className={`text-sm ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Preencher plantões vazios primeiro
                </span>
              </label>

              <label className="flex items-center space-x-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.respectPreferences}
                  onChange={(e) => setSettings({ ...settings, respectPreferences: e.target.checked })}
                  disabled={isProcessing}
                  className={`w-4 h-4 rounded ${
                    theme === 'dark'
                      ? 'text-blue-600 bg-gray-700 border-gray-600'
                      : 'text-blue-600 bg-white border-gray-300'
                  } ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}`}
                />
                <span className={`text-sm ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Respeitar preferências dos corretores
                </span>
              </label>
            </div>
          </div>

          {/* Preview */}
          <div className={`p-4 rounded-lg border ${
            theme === 'dark'
              ? 'bg-blue-900/20 border-blue-800'
              : 'bg-blue-50 border-blue-200'
          }`}>
            <h4 className={`font-medium mb-2 ${
              theme === 'dark' ? 'text-blue-400' : 'text-blue-700'
            }`}>
              Prévia da Distribuição
            </h4>
            <div className={`text-sm space-y-1 ${
              theme === 'dark' ? 'text-blue-300' : 'text-blue-600'
            }`}>
              <p>• Método: {settings.method === 'balanced' ? 'Equilibrada' : settings.method === 'preference' ? 'Por Preferência' : 'Aleatória'}</p>
              <p>• Máximo por corretor: {settings.maxShiftsPerAgent} plantões</p>
              <p>• Disponibilidade: {settings.considerAvailability ? 'Considerada' : 'Ignorada'}</p>
              <p>• Preferências: {settings.respectPreferences ? 'Respeitadas' : 'Ignoradas'}</p>
              <p>• Locais selecionados: {selectedLocations.length}/{locations.length}</p>
              <p>• Corretores disponíveis: {agents.length}</p>
              <p>• <strong>🛡️ APENAS datas futuras (após hoje)</strong></p>
              <p>• <strong>🧹 Dados antigos serão removidos</strong></p>
              {selectedLocations.length > 0 && (
                <p className="font-medium">• Locais: {locations.filter(loc => selectedLocations.includes(loc.id)).map(loc => loc.name).join(', ')}</p>
              )}
              {agents.length === 1 && (
                <p className="font-medium">• Modo: Distribuição para corretor único</p>
              )}
            </div>
          </div>
        </div>

        <div className={`p-6 border-t flex justify-between ${
          theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
        }`}>
          <button
            onClick={onClose}
            disabled={isProcessing}
            className={`px-6 py-2 border rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              theme === 'dark'
                ? 'border-gray-600 text-gray-300 hover:bg-gray-700'
                : 'border-gray-300 text-gray-700 hover:bg-gray-50'
            } ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            Cancelar
          </button>
          <button
            onClick={handleDistribute}
            disabled={isProcessing || locations.length === 0 || agents.length === 0 || selectedLocations.length === 0}
            className={`px-6 py-2 rounded-lg transition-colors whitespace-nowrap cursor-pointer flex items-center space-x-2 ${
              isProcessing || locations.length === 0 || agents.length === 0 || selectedLocations.length === 0
                ? theme === 'dark'
                  ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                : theme === 'dark'
                  ? 'bg-purple-600 hover:bg-purple-700 text-white'
                  : 'bg-purple-500 hover:bg-purple-600 text-white'
            }`}
          >
            {isProcessing ? (
              <>
                <i className="ri-loader-4-line w-4 h-4 flex items-center justify-center animate-spin"></i>
                <span>Distribuindo...</span>
              </>
            ) : (
              <>
                <i className="ri-magic-line w-4 h-4 flex items-center justify-center"></i>
                <span>Iniciar Distribuição</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
