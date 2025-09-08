
'use client';

import { useState, useEffect } from 'react';
import { 
  getLocations, 
  createLocation, 
  updateLocation, 
  deleteLocation,
  getProfiles,
  updateProfile,
  createProfile,
  cleanupOrphanedData
} from '@/lib/supabase';

interface Location {
  id: string;
  name: string;
  periods: {
    morning: boolean;
    afternoon: boolean;
    night: boolean;
  };
  capacity: number;
}

interface Agent {
  id: string;
  name: string;
  email: string;
  creci: string;
  phone: string;
  role: string;
  active: boolean;
}

interface ConfigModalProps {
  onClose: () => void;
  onSave: (config: any) => void;
  theme: 'dark' | 'light';
}

export default function ConfigModal({ onClose, onSave, theme }: ConfigModalProps) {
  const [activeTab, setActiveTab] = useState('locations');
  const [locations, setLocations] = useState<Location[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [newLocation, setNewLocation] = useState({
    name: '',
    periods: { morning: true, afternoon: true, night: true },
    capacity: 2
  });
  const [newAgent, setNewAgent] = useState({
    name: '',
    email: '',
    creci: '',
    phone: '',
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    loadDataWithCleanup();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadDataWithCleanup = async () => {
    try {
      setIsLoading(true);
      setIsSyncing(true);
      
      console.log('🧹 Iniciando limpeza de dados órfãos...');
      
      // PRIMEIRO: Limpar dados órfãos e chaves antigas
      await cleanupOrphanedData();
      
      // SEGUNDO: Migrar dados antigos para nova estrutura com prefixos
      await migrateOldData();
      
      // TERCEIRO: Carregar dados com nova estrutura
      await loadData();
      
    } finally {
      setIsLoading(false);
      setIsSyncing(false);
    }
  };

  const migrateOldData = async () => {
    try {
      console.log('🔄 Verificando se há dados antigos para migrar...');
      
      // Migrar locais antigos
      const oldLocations = localStorage.getItem('shiftLocations');
      const newLocations = localStorage.getItem('plantoes_shiftLocations');
      
      if (oldLocations && !newLocations) {
        console.log('📦 Migrando locais antigos...');
        try {
          const parsedOldLocations = JSON.parse(oldLocations);
          if (Array.isArray(parsedOldLocations) && parsedOldLocations.length > 0) {
            // Adicionar prefixos aos IDs
            const migratedLocations = parsedOldLocations.map(loc => ({
              ...loc,
              id: loc.id.startsWith('plantoes_') ? loc.id : `plantoes_${loc.id}`
            }));
            
            localStorage.setItem('plantoes_shiftLocations', JSON.stringify(migratedLocations));
            localStorage.removeItem('shiftLocations'); // Remover dados antigos
            console.log('✅ Locais migrados:', migratedLocations.length);
          }
        } catch (error) {
          console.error('❌ Erro na migração de locais:', error);
        }
      }
      
      // Migrar corretores antigos
      const oldAgents = localStorage.getItem('shiftAgents');
      const newAgents = localStorage.getItem('plantoes_shiftAgents');
      
      if (oldAgents && !newAgents) {
        console.log('👥 Migrando corretoores antigos...');
        try {
          const parsedOldAgents = JSON.parse(oldAgents);
          if (Array.isArray(parsedOldAgents) && parsedOldAgents.length > 0) {
            // Filtrar apenas corretores e adicionar prefixos
            const migratedAgents = parsedOldAgents
              .filter(agent => agent.role === 'agent') // APENAS CORRETORES
              .map(agent => ({
                ...agent,
                id: agent.id.startsWith('plantoes_') ? agent.id : `plantoes_${agent.id}`
              }));
            
            localStorage.setItem('plantoes_shiftAgents', JSON.stringify(migratedAgents));
            localStorage.removeItem('shiftAgents'); // Remover dados antigos
            console.log('✅ Corretores migrados:', migratedAgents.length);
          }
        } catch (error) {
          console.error('❌ Erro na migração de corretores:', error);
        }
      }
      
      // Migrar plantões antigos (todas as chaves que começam com 'shifts_')
      console.log('📅 Migrando plantões antigos...');
      const allKeys = Object.keys(localStorage);
      const oldShiftKeys = allKeys.filter(key => key.startsWith('shifts_') && !key.startsWith('plantoes_shifts_'));
      
      oldShiftKeys.forEach(oldKey => {
        try {
          const data = localStorage.getItem(oldKey);
          if (data) {
            const newKey = `plantoes_${oldKey}`;
            localStorage.setItem(newKey, data);
            localStorage.removeItem(oldKey);
            console.log(`✅ Plantão migrado: ${oldKey} → ${newKey}`);
          }
        } catch (error) {
          console.error(`❌ Erro ao migrar ${oldKey}:`, error);
        }
      });
      
      console.log('✅ Migração de dados concluída');
      
    } catch (error) {
      console.error('❌ Erro geral na migração:', error);
    }
  };

  const loadData = async () => {
    try {
      // Timeout para evitar loading infinito
      const loadTimeout = setTimeout(() => {
        console.warn('⚠️ Timeout na sincronização, usando dados locais');
        setIsLoading(false);
        setIsSyncing(false);
        
        // Carregar dados do localStorage como fallback
        loadLocalData();
      }, 15000); // 15 segundos timeout
      
      try {
        console.log('🔄 Carregando dados do Supabase...');
        
        // Carregar locais do Supabase
        const locationsData = await getLocations();
        const safeLocations = (locationsData || []).map(location => ({
          ...location,
          periods: location.periods || { morning: true, afternoon: true, night: true }
        }));
        setLocations(safeLocations);
        console.log('✅ Locais carregados do Supabase:', safeLocations.length);
        
        // Carregar perfis/corretores do Supabase (APENAS AGENTS)
        const profilesData = await getProfiles();
        const agentsData = profilesData?.filter(profile => 
          profile.role === 'agent' && profile.active === true
        ) || [];
        setAgents(agentsData);
        console.log('✅ Corretores carregados do Supabase:', agentsData.length);
        
        clearTimeout(loadTimeout);
        console.log('✅ Dados carregados com sucesso do Supabase');
        
      } catch (error) {
        clearTimeout(loadTimeout);
        console.error('⚠️ Erro ao carregar dados do Supabase, usando localStorage:', error);
        loadLocalData();
      }
      
    } catch (error) {
      console.error('❌ Erro geral no carregamento:', error);
      loadLocalData();
    }
  };

  const loadLocalData = () => {
    try {
      console.log('📂 Carregando dados do localStorage...');
      
      // Carregar locais do localStorage COM PREFIXO
      const savedLocations = localStorage.getItem('plantoes_shiftLocations');
      if (savedLocations) {
        const parsedLocations = JSON.parse(savedLocations);
        const safeLocations = (Array.isArray(parsedLocations) ? parsedLocations : []).map(location => ({
          ...location,
          periods: location.periods || { morning: true, afternoon: true, night: true }
        }));
        setLocations(safeLocations);
        console.log('✅ Locais carregados do localStorage COM PREFIXO:', safeLocations.length);
        console.log('📍 Locais encontrados:', safeLocations.map(l => ({ id: l.id, name: l.name })));
      } else {
        console.log('❌ Nenhum local encontrado no localStorage com prefixo');
        setLocations([]);
      }
      
      // Carregar corretores do localStorage (FILTRO RIGOROSO) COM PREFIXO
      const savedAgents = localStorage.getItem('plantoes_shiftAgents');
      if (savedAgents) {
        const parsedAgents = JSON.parse(savedAgents);
        const agentsData = (Array.isArray(parsedAgents) ? parsedAgents : [])
          .filter(profile => 
            profile.role === 'agent' && // APENAS CORRETORES
            profile.active === true     // APENAS ATIVOS
          );
        setAgents(agentsData);
        console.log('✅ Corretores filtrados do localStorage COM PREFIXO:', agentsData.length);
        console.log('👥 Corretores encontrados:', agentsData.map(a => ({ id: a.id, name: a.name, email: a.email })));
      } else {
        console.log('❌ Nenhum corretor encontrado no localStorage com prefixo');
        setAgents([]);
      }
      
    } catch (localError) {
      console.error('❌ Erro ao carregar dados locais:', localError);
      setLocations([]);
      setAgents([]);
    }
  };

  const addLocation = async () => {
    if (!newLocation.name.trim() || locations.length >= 5) return;
    
    try {
      console.log('🏢 Iniciando criação de novo local:', newLocation.name);
      
      const locationData = {
        name: newLocation.name.trim(),
        periods: { ...newLocation.periods },
        capacity: newLocation.capacity
      };
      
      let createdLocation = null;
      
      // TENTAR SUPABASE PRIMEIRO
      try {
        createdLocation = await createLocation(locationData);
        console.log('✅ Local criado no Supabase:', createdLocation);
      } catch (supabaseError) {
        console.warn('⚠️ Erro no Supabase, criando localmente:', supabaseError);
        
        // FALLBACK: CRIAR LOCALMENTE COM PREFIXO
        createdLocation = {
          id: `plantoes_loc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          ...locationData,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };
        console.log('🔧 Local criado localmente:', createdLocation);
      }
      
      if (createdLocation) {
        // GARANTIR QUE PERIODS EXISTE
        const safeLocation = {
          ...createdLocation,
          periods: createdLocation.periods || { morning: true, afternoon: true, night: true }
        };
        
        // ATUALIZAR ESTADO IMEDIATAMENTE - CORREÇÃO AQUI
        const updatedLocations = [...locations, safeLocation];
        console.log('📋 Atualizando estado de locais...');
        console.log('📊 Estado anterior:', locations.length, 'locais');
        console.log('📊 Estado novo:', updatedLocations.length, 'locais');
        
        // FORÇAR ATUALIZAÇÃO DO ESTADO REACT
        setLocations(updatedLocations);
        
        console.log('✅ Estado do React atualizado!');
        
        // SALVAMENTO FORÇADO NO LOCALSTORAGE COM RETRY E PREFIXO
        let saveSuccess = false;
        for (let attempt = 1; attempt <= 5; attempt++) {
          try {
            console.log(`💾 Tentativa ${attempt}/5 de salvamento...`);
            
            // LIMPAR CACHE PRIMEIRO
            localStorage.removeItem('plantoes_shiftLocations');
            
            // AGUARDAR UM POUCO
            await new Promise(resolve => setTimeout(resolve, 100));
            
            // FORÇAR SALVAMENTO
            localStorage.setItem('plantoes_shiftLocations', JSON.stringify(updatedLocations));
            
            // AGUARDAR MAIS UM POUCO
            await new Promise(resolve => setTimeout(resolve, 100));
            
            // VERIFICAR SE SALVOU
            const saved = localStorage.getItem('plantoes_shiftLocations');
            if (!saved) throw new Error('localStorage retornou null');
            
            const parsed = JSON.parse(saved);
            if (!Array.isArray(parsed)) throw new Error('Dados não são array');
            
            if (parsed.length !== updatedLocations.length) {
              throw new Error(`Contagem incorreta: esperado ${updatedLocations.length}, salvo ${parsed.length}`);
            }
            
            // VERIFICAR SE O NOVO LOCAL ESTÁ LÁ
            const foundNew = parsed.find(loc => loc.id === safeLocation.id);
            if (!foundNew) throw new Error('Novo local não encontrado nos dados salvos');
            
            console.log(`✅ Salvamento bem-sucedido na tentativa ${attempt}!`);
            console.log(`📊 Total de locais salvos: ${parsed.length}`);
            saveSuccess = true;
            break;
            
          } catch (saveError) {
            console.error(`❌ Erro na tentativa ${attempt}:`, saveError);
            if (attempt < 5) {
              // AGUARDAR UM POUCO ANTES DA PRÓXIMA TENTATIVA
              await new Promise(resolve => setTimeout(resolve, attempt * 200));
            }
          }
        }
        
        if (!saveSuccess) {
          console.error('❌ FALHA CRÍTICA: Não foi possível salvar após 5 tentativas');
          alert('⚠️ Local criado mas pode não aparecer até recarregar a página.\n\nRecomendamos recarregar a página agora.');
        } else {
          console.log('🎉 Local adicionado e salvo com sucesso!');
        }
        
        // DISPARAR MÚLTIPLOS EVENTOS PARA GARANTIR ATUALIZAÇÃO
        console.log('📡 Disparando eventos de atualização...');
        window.dispatchEvent(new CustomEvent('configDataUpdated', {
          detail: { 
            locations: updatedLocations, 
            type: 'location_added',
            timestamp: Date.now()
          }
        }));
        
        window.dispatchEvent(new StorageEvent('storage', {
          key: 'plantoes_shiftLocations',
          newValue: JSON.stringify(updatedLocations),
          url: window.location.href
        }));
        
        // FORÇAR RE-RENDER FORÇANDO ATUALIZAÇÃO DO ESTADO MAIS UMA VEZ
        setTimeout(() => {
          console.log('🔄 Forçando re-render adicional...');
          setLocations([...updatedLocations]); // Cria nova referência para forçar re-render
        }, 200);
        
        // LIMPAR FORMULÁRIO
        setNewLocation({
          name: '',
          periods: { morning: true, afternoon: true, night: true },
          capacity: 2
        });
        
        alert(`✅ **Local Adicionado com Sucesso!**\n\n🏢 **Nome:** ${safeLocation.name}\n👥 **Capacidade:** ${safeLocation.capacity} pessoas\n⏰ **Períodos:** ${Object.entries(safeLocation.periods).filter(([_, active]) => active).map(([period, _]) => {
          const periodNames = { morning: 'Manhã', afternoon: 'Tarde', night: 'Noite' };
          return periodNames[period as keyof typeof periodNames];
        }).join(', ')}\n\n📊 **Total de locais:** ${updatedLocations.length}/5\n\n✅ **Dados salvos com prefixos únicos!**`);
      }
      
    } catch (error) {
      console.error('❌ Erro crítico ao adicionar local:', error);
      alert(`❌ **Erro ao Adicionar Local**\n\n${error.message || 'Erro desconhecido'}\n\nTente novamente ou recarregue a página.`);
    }
  };

  const addAgent = async () => {
    if (!newAgent.name.trim() || !newAgent.email.trim() || !newAgent.creci.trim() || !newAgent.phone.trim() || !newAgent.password.trim()) {
      alert('❌ Por favor, preencha todos os campos obrigatórios.');
      return;
    }

    if (newAgent.password.length < 6) {
      alert('❌ A senha deve ter pelo menos 6 caracteres.');
      return;
    }

    const emailToCheck = newAgent.email.toLowerCase().trim();

    // VERIFICAÇÃO MELHORADA CONTRA DUPLICATAS COM PREFIXO
    const existingAgent = agents.find(agent => 
      agent.email.toLowerCase().trim() === emailToCheck
    );
    
    if (existingAgent) {
      alert(`❌ Este email já está cadastrado!\n\n👤 Corretor existente: ${existingAgent.name}\n📧 Email: ${existingAgent.email}\n\n⚠️ Não é possível cadastrar o mesmo email duas vezes.`);
      return;
    }

    // Verificação adicional no localStorage para garantir
    try {
      const localAgents = JSON.parse(localStorage.getItem('plantoes_shiftAgents') || '[]');
      const localDuplicate = localAgents.find((agent: any) => 
        (agent.email || '').toLowerCase().trim() === emailToCheck
      );
      
      if (localDuplicate) {
        alert(`❌ Este email já existe no sistema!\n\n👤 Corretoror: ${localDuplicate.name}\n📧 Email: ${localDuplicate.email}\n\n🔄 Recarregue a página se não visualiza este corretor na lista.`);
        return;
      }
    } catch (localError) {
      console.error('Erro na verificação local:', localError);
    }

    try {
      setIsSyncing(true);
      
      const agentData = {
        name: newAgent.name.trim(),
        email: emailToCheck,
        creci: newAgent.creci.trim(),
        phone: newAgent.phone.trim(),
        password: newAgent.password,
        role: 'agent', // FORÇAR SEMPRE COMO AGENT
        active: true
      };
      
      let createdAgent = null;
      
      // TENTAR SUPABASE PRIMEIRO
      try {
        createdAgent = await createProfile(agentData);
        console.log('✅ Corretor criado no Supabase:', createdAgent);
      } catch (supabaseError) {
        console.warn('⚠️ Erro no Supabase, criando localmente:', supabaseError);
        
        // FALLBACK: CRIAR LOCALMENTE COM PREFIXO
        createdAgent = {
          id: `plantoes_agent_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          ...agentData,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };
      }
      
      if (createdAgent) {
        // GARANTIR QUE É AGENT
        createdAgent.role = 'agent';
        
        // ATUALIZAR ESTADO IMEDIATAMENTE - CORREÇÃO AQUI TAMBÉM
        const updatedAgents = [...agents, createdAgent];
        console.log('👥 Atualizando estado de corretores...');
        console.log('📊 Estado anterior:', agents.length, 'agentes');
        console.log('📊 Estado novo:', updatedAgents.length, 'agentes');
        
        // FORÇAR ATUALIZAÇÃO DO ESTADO REACT
        setAgents(updatedAgents);
        
        console.log('✅ Estado de agentes do React atualizado!');
        
        // SALVAR NO LOCALSTORAGE COM FORÇAA E PREFIXO
        try {
          localStorage.setItem('plantoes_shiftAgents', JSON.stringify(updatedAgents));
          
          // VERIFICAR SE SALVOU
          const saved = localStorage.getItem('plantoes_shiftAgents');
          const parsed = saved ? JSON.parse(saved) : [];
          const found = parsed.find((a: any) => a.id === createdAgent.id);
          
          if (!found) {
            throw new Error('Falha ao salvar no localStorage');
          }
          
          console.log('✅ Corretor salvo no localStorage com prefixo');
        } catch (localError) {
          console.error('❌ Erro ao salvar no localStorage:', localError);
          alert('⚠️ Corretor criado mas pode não aparecer até recarregar a página.');
        }
        
        // DISPARAR EVENTO
        window.dispatchEvent(new CustomEvent('configDataUpdated', {
          detail: { agents: updatedAgents, type: 'agent_added' }
        }));
        
        // FORÇAR RE-RENDER ADICIONAL PARA AGENTES TAMBÉM
        setTimeout(() => {
          console.log('🔄 Forçando re-render adicional para agentes...');
          setAgents([...updatedAgents]); // Cria nova referência para forçar re-render
        }, 200);
        
        // LIMPAR FORMULÁRIO
        setNewAgent({
          name: '',
          email: '',
          creci: '',
          phone: '',
          password: ''
        });
        setShowPassword(false);
        
        alert(`✅ **Corretor Adicionado com Sucesso!**\n\n👤 **Nome:** ${createdAgent.name}\n📧 **Email:** ${createdAgent.email}\n🏠 **CRECI:** ${createdAgent.creci}\n\n🔑 **O corretor pode fazer login com o email e senha definidos.**\n\n✅ **Dados salvos com identificação única!**`);
      }
    } catch (error: any) {
      console.error('Erro ao adicionar corretor:', error);
      alert(`❌ Erro ao adicionar corretor: ${error.message || 'Erro desconhecido'}`);
    } finally {
      setIsSyncing(false);
    }
  };

  const removeLocation = async (id: string) => {
    const location = locations.find(loc => loc.id === id);
    if (!location) return;
    
    const confirmMessage = `🗑️ **Remover Local**\n\nTem certeza que deseja remover "${location.name}"?\n\n⚠️ Esta ação irá:\n• Remover o local do sistema\n• Remover todos os plantões associados\n• Não pode ser desfeita\n\n**Confirma a remoção?**`;
    
    if (confirm(confirmMessage)) {
      try {
        // Tentar remover do Supabase primeiro
        try {
          await deleteLocation(id);
        } catch (supabaseError) {
          console.warn('Erro no Supabase ao remover local:', supabaseError);
        }
        
        // Sempre remover do localStorage e estado local
        const updatedLocations = locations.filter(loc => loc.id !== id);
        setLocations(updatedLocations);
        localStorage.setItem('plantoes_shiftLocations', JSON.stringify(updatedLocations));
        
        // Disparar evento para atualizar outros componentes
        window.dispatchEvent(new CustomEvent('configDataUpdated'));
        
        alert('✅ Local removido com sucesso!');
      } catch (error) {
        console.error('Erro ao remover local:', error);
        alert('❌ Erro ao remover local. Tente novamente.');
      }
    }
  };

  const updateLocationPeriods = async (id: string, periods: Location['periods']) => {
    try {
      const safePeriods = periods || { morning: true, afternoon: true, night: true };
      
      // Tentar atualizar no Supabase primeiro
      try {
        await updateLocation(id, { periods: safePeriods });
      } catch (supabaseError) {
        console.warn('Erro no Supabase ao atualizar períodos:', supabaseError);
      }
      
      // Sempre atualizar no localStorage e estado local
      const updatedLocations = locations.map(loc => 
        loc.id === id ? { ...loc, periods: safePeriods } : loc
      );
      setLocations(updatedLocations);
      localStorage.setItem('plantoes_shiftLocations', JSON.stringify(updatedLocations));
      
      // Disparar evento para atualizar outros componentes
      window.dispatchEvent(new CustomEvent('configDataUpdated'));
      
    } catch (error) {
      console.error('Erro ao atualizar períodos:', error);
      alert('❌ Erro ao atualizar períodos. Tente novamente.');
    }
  };

  const updateLocationCapacity = async (id: string, capacity: number) => {
    try {
      // Tentar atualizar no Supabase primeiro
      try {
        await updateLocation(id, { capacity });
      } catch (supabaseError) {
        console.warn('Erro no Supabase ao atualizar capacidade:', supabaseError);
      }
      
      // Sempre atualizar no localStorage e estado local
      const updatedLocations = locations.map(loc => 
        loc.id === id ? { ...loc, capacity } : loc
      );
      setLocations(updatedLocations);
      localStorage.setItem('plantoes_shiftLocations', JSON.stringify(updatedLocations));
      
      // Disparar evento para atualizar outros componentes
      window.dispatchEvent(new CustomEvent('configDataUpdated'));
      
    } catch (error) {
      console.error('Erro ao atualizar capacidade:', error);
      alert('❌ Erro ao atualizar capacidade. Tente novamente.');
    }
  };

  const toggleAgentStatus = async (id: string) => {
    try {
      const agent = agents.find(a => a.id === id);
      if (!agent) return;
      
      const newStatus = !agent.active;
      await updateProfile(id, { active: newStatus });
      
      setAgents(prev => prev.map(agent => 
        agent.id === id ? { ...agent, active: newStatus } : agent
      ));
      
      alert(`✅ Status do corretor ${newStatus ? 'ativado' : 'desativado'} com sucesso!`);
    } catch (error) {
      console.error('Erro ao alterar status:', error);
      alert('❌ Erro ao alterar status. Tente novamente.');
    }
  };

  // NOVA FUNÇÃO: Excluir corretor
  const deleteAgent = async (id: string) => {
    try {
      const agent = agents.find(a => a.id === id);
      if (!agent) return;
      
      const confirmMessage = `🗑️ **EXCLUIR CORRETOR PERMANENTEMENTE**\n\n👤 **Corretor:** ${agent.name}\n📧 **Email:** ${agent.email}\n🏠 **CRECI:** ${agent.creci}\n\n⚠️ **ATENÇÃO: ESTA AÇÃO É IRREVERSÍVEL!**\n\n🔥 **O que será removido:**\n• ✅ Perfil do corretor\n• ✅ Todos os plantões atribuídos\n• ✅ Solicitações de troca pendentes\n• ✅ Dados de disponibilidade\n• ✅ Histórico no sistema\n• ⚠️ Dados do Supabase Auth (requer ação manual)\n\n💀 **Não será possível recuperar esses dados!**\n\n**Digite "EXCLUIR" para confirmar:**`;
      
      const confirmation = prompt(confirmMessage);
      
      if (confirmation === 'EXCLUIR') {
        setIsSyncing(true);
        
        // Importar função de exclusão do supabase
        const { deleteProfile } = await import('@/lib/supabase');
        
        const deletedAgent = await deleteProfile(id);
        
        // Atualizar estado local
        setAgents(prev => prev.filter(agent => agent.id !== id));
        
        // Recarregar dados para garantir consistência
        await loadData();
        
        alert(`🗑️ **Corretoror Excluído com Sucesso!**\n\n👤 **${deletedAgent.name}** foi completamente removido do sistema.\n\n✅ **Removido:**\n• Perfil do corretor\n• Todos os plantões\n• Solicitações pendentes\n• Dados de disponibilidade\n\n⚠️ **Importante:** Se o corretor fez login pelo Supabase, remova manualmente no painel admin do Supabase.\n\n🔄 **Sistema atualizado!**`);
        
      } else if (confirmation !== null) {
        alert('❌ **Exclusão Cancelada**\n\nVocê deve digitar exatamente "EXCLUIR" para confirmar.\n\nNenhuma alteração foi feita.');
      }
      
    } catch (error: any) {
      console.error('Erro ao excluir corretor:', error);
      alert(`❌ **Erro ao Excluir Corretor**\n\n${error.message || 'Erro desconhecido'}\n\nTente novamente ou contate o suporte.`);
    } finally {
      setIsSyncing(false);
    }
  };

  const sendWhatsAppSchedule = (agent: Agent) => {
    const message = `📅 *Sua Escala de Plantões*\n\nOlá ${agent.name}!\n\nSua escala de plantões foi atualizada no sistema.\n\n📋 Acesse o sistema para visualizar seus plantões:\n- E-mail: ${agent.email}\n\n📞 Dúvidas? Entre em contato conosco!\n\n*Sistema de Gestão de Plantões - Imobtur*`;
    
    const phoneNumber = agent.phone.replace(/\D/g, '');
    const whatsappUrl = `https://wa.me/55${phoneNumber}?text=${encodeURIComponent(message)}`;
    
    window.open(whatsappUrl, '_blank');
  };

  const handleSave = () => {
    try {
      console.log('💾 Iniciando salvamento das configurações com prefixos...');
      console.log('📊 Dados a salvar:', { locations: locations.length, agents: agents.length });
      
      const config = {
        locations,
        agents
      };
      
      // FUNÇÃO DE SALVAMENTO COM RETRY MELHORADA E PREFIXOS
      const saveWithRetry = async (key: string, data: any, maxRetries: number = 5) => {
        console.log(`🔄 Salvando ${key} com ${data.length} itens...`);
        
        for (let i = 0; i < maxRetries; i++) {
          try {
            console.log(`💾 ${key} - Tentativa ${i + 1}/${maxRetries}`);
            
            // LIMPAR CACHE PRIMEIRO (incluindo versões antigas)
            const oldKey = key.replace('plantoes_', '');
            localStorage.removeItem(key);
            localStorage.removeItem(oldKey);
            sessionStorage.removeItem(key);
            sessionStorage.removeItem(oldKey);
            
            // AGUARDAR UM POUCO
            await new Promise(resolve => setTimeout(resolve, 150));
            
            // FORÇAR SALVAMENTO
            localStorage.setItem(key, JSON.stringify(data));
            
            // AGUARDAR MAIS UM POUCO
            await new Promise(resolve => setTimeout(resolve, 150));
            
            // VERIFICAÇÃO TRIPLA
            const saved = localStorage.getItem(key);
            if (!saved) throw new Error('localStorage retornou null');
            
            const parsed = JSON.parse(saved);
            if (!parsed || !Array.isArray(parsed)) throw new Error('Dados corrompidos');
            
            if (parsed.length !== data.length) {
              throw new Error(`Contagem incorreta: esperado ${data.length}, salvo ${parsed.length}`);
            }
            
            // VERIFICAÇÃO DE INTEGRIDADE DOS DADOS
            if (key === 'plantoes_shiftLocations') {
              const hasInvalidLocation = parsed.some(loc => !loc.id || !loc.name);
              if (hasInvalidLocation) throw new Error('Locais inválidos detectados');
              
              // Verificar se todos os IDs têm prefixo
              const hasUnprefixedId = parsed.some(loc => !loc.id.startsWith('plantoes_'));
              if (hasUnprefixedId) {
                console.warn('⚠️ Locais sem prefixo detectados, adicionando...');
                const prefixedData = parsed.map(loc => ({
                  ...loc,
                  id: loc.id.startsWith('plantoes_') ? loc.id : `plantoes_${loc.id}`
                }));
                localStorage.setItem(key, JSON.stringify(prefixedData));
              }
            }
            
            if (key === 'plantoes_shiftAgents') {
              const hasInvalidAgent = parsed.some(agent => !agent.id || !agent.name || !agent.email);
              if (hasInvalidAgent) throw new Error('Agentes inválidos detectados');
              
              // FILTRO RIGOROSO: Apenas corretores ativos
              const filteredAgents = parsed.filter(agent => 
                agent.role === 'agent' && agent.active === true
              );
              
              if (filteredAgents.length !== parsed.length) {
                console.warn('⚠️ Agentes não-corretores detectados, filtrando...');
                localStorage.setItem(key, JSON.stringify(filteredAgents));
              }
              
              // Verificar se todos os IDs têm prefixo
              const hasUnprefixedId = filteredAgents.some(agent => !agent.id.startsWith('plantoes_'));
              if (hasUnprefixedId) {
                console.warn('⚠️ Agentes sem prefixo detectados, adicionando...');
                const prefixedData = filteredAgents.map(agent => ({
                  ...agent,
                  id: agent.id.startsWith('plantoes_') ? agent.id : `plantoes_${agent.id}`
                }));
                localStorage.setItem(key, JSON.stringify(prefixedData));
              }
            }
            
            console.log(`✅ ${key} salvo com sucesso na tentativa ${i + 1} - ${parsed.length} itens válidos`);
            return { success: true, count: parsed.length };
            
          } catch (error) {
            console.error(`❌ Erro na tentativa ${i + 1} para ${key}:`, error);
            if (i < maxRetries - 1) {
              // AGUARDAR PROGRESSIVAMENTE MAIS TEMPO
              const delay = (i + 1) * 300;
              console.log(`⏳ Aguardando ${delay}ms antes da próxima tentativa...`);
              await new Promise(resolve => setTimeout(resolve, delay));
            }
          }
        }
        return { success: false, count: 0 };
      };
      
      // EXECUTAR SALVAMENTO SEQUENCIAL COM RETRY
      const performSave = async () => {
        try {
          setIsSyncing(true);
          
          console.log('🏢 Salvando locais com prefixos...');
          const locationsResult = await saveWithRetry('plantoes_shiftLocations', locations);
          
          console.log('👥 Salvando agentes com prefixos...');
          const agentsResult = await saveWithRetry('plantoes_shiftAgents', agents);
          
          if (!locationsResult.success) {
            throw new Error(`Falha ao salvar ${locations.length} locais após múltiplas tentativas`);
          }
          
          if (!agentsResult.success) {
            throw new Error(`Falha ao salvar ${agents.length} agentes após múltiplas tentativas`);
          }
          
          // VERIFICAÇÃO FINAL TRIPLA
          console.log('🔍 Verificação final...');
          const finalLocations = JSON.parse(localStorage.getItem('plantoes_shiftLocations') || '[]');
          const finalAgents = JSON.parse(localStorage.getItem('plantoes_shiftAgents') || '[]');
          
          console.log(`📊 Verificação: ${finalLocations.length} locais, ${finalAgents.length} agentes`);
          
          if (finalLocations.length !== locations.length) {
            throw new Error(`Locais: esperado ${locations.length}, encontrado ${finalLocations.length}`);
          }
          
          if (finalAgents.length !== agents.length) {
            throw new Error(`Agentes: esperado ${agents.length}, encontrado ${finalAgents.length}`);
          }
          
          // FORÇAR MÚLTIPLOS EVENTOS DE ATUALIZAÇÃO
          console.log('📡 Disparando eventos globais...');
          
          // Evento customizado principal
          window.dispatchEvent(new CustomEvent('configDataUpdated', { 
            detail: { 
              locations: finalLocations, 
              agents: finalAgents, 
              timestamp: Date.now(),
              forced: true,
              verified: true,
              prefixed: true
            }
          }));
          
          // Eventos de storage para cada tipo
          window.dispatchEvent(new StorageEvent('storage', {
            key: 'plantoes_shiftLocations',
            newValue: JSON.stringify(finalLocations),
            url: window.location.href
          }));
          
          window.dispatchEvent(new StorageEvent('storage', {
            key: 'plantoes_shiftAgents', 
            newValue: JSON.stringify(finalAgents),
            url: window.location.href
          }));
          
          // Evento de atualização geral
          window.dispatchEvent(new Event('storage'));
          
          // Chamar callback do parent
          onSave(config);
          
          console.log('🎉 Salvamento completo e verificado com prefixos!');
          
          alert(`✅ **CONFIGURAÇÕES SALVAS COM SUCESSO!**\n\n📊 **Salvamento Verificado:**\n🏢 Locais: ${finalLocations.length}\n👥 Corretores: ${finalAgents.length} (${finalAgents.filter((a: any) => a.active).length} ativos)\n\n🔒 **Dados isolados com identificação única**\n✅ **Administradores não aparecem na escala**\n🛡️ **Sistema protegido contra conflitos**\n\n🔄 **A página será recarregada em 3 segundos para garantir que todas as alterações sejam aplicadas...**`);
          
          // RELOAD FORÇADO APÓS DELAY
          setTimeout(() => {
            console.log('🔄 Recarregando página para aplicar alterações...');
            window.location.reload();
          }, 3000);
          
        } catch (error) {
          console.error('❌ Erro crítico no salvamento:', error);
          alert(`❌ **ERRO CRÍTICO NO SALVAMENTO**\n\n${error}\n\n🔄 **Ações recomendadas:**\n1. Recarregue a página\n2. Tente novamente\n3. Verifique se há espaço de armazenamento\n\n⚠️ **Algumas alterações podem não ter sido salvas.**`);
        } finally {
          setIsSyncing(false);
        }
      };
      
      // EXECUTAR SALVAMENTO ASSÍNCRONO
      performSave();
      
    } catch (error) {
      console.error('❌ Erro ao iniciar salvamento:', error);
      alert(`❌ **ERRO AO INICIAR SALVAMENTO**\n\n${error}\n\n🔄 **Tente novamente.**`);
      setIsSyncing(false);
    }
  };

  const tabs = [
    { id: 'locations', label: 'Locais', shortLabel: 'Locais', icon: 'ri-map-pin-line' },
    { id: 'agents', label: 'Corretores', shortLabel: 'Corretores', icon: 'ri-user-line' },
    { id: 'system', label: 'Sistema', shortLabel: 'Sistema', icon: 'ri-settings-line' },
  ];

  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <div className={`rounded-xl border w-full max-w-md p-8 text-center ${
          theme === 'dark' 
            ? 'bg-gray-800 border-gray-700' 
            : 'bg-white border-gray-200'
        }`}>
          <div className="flex flex-col items-center space-y-4">
            {isSyncing ? (
              <>
                <i className="ri-refresh-line w-12 h-12 flex items-center justify-center text-blue-500 mx-auto animate-spin"></i>
                <div className="space-y-2">
                  <h3 className={`text-lg font-semibold ${
                    theme === 'dark' ? 'text-white' : 'text-gray-900'
                  }`}>
                    Sincronizando configurações...
                  </h3>
                  <p className={`text-sm ${
                    theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                  }`}>
                    Carregando dados do sistema
                  </p>
                  <div className={`text-xs px-3 py-1 rounded-full inline-block ${
                    theme === 'dark' ? 'bg-blue-900 text-blue-300' : 'bg-blue-100 text-blue-700'
                  }`}>
                    Máximo 10 segundos
                  </div>
                </div>
              </>
            ) : (
              <>
                <i className="ri-loader-4-line w-12 h-12 flex items-center justify-center text-gray-500 mx-auto animate-spin"></i>
                <h3 className={`text-lg font-semibold ${
                  theme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>
                  Carregando configurações...
                </h3>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-2 md:p-4">
      {/* Loading overlay durante operações */}
      {isSyncing && (
        <div className="absolute inset-0 bg-black/30 flex items-center justify-center z-10">
          <div className={`rounded-lg p-4 ${
            theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
          } border`}>
            <div className="flex items-center space-x-3">
              <i className="ri-refresh-line w-5 h-5 flex items-center justify-center text-blue-500 animate-spin"></i>
              <span className={`text-sm ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>
                Processando...
              </span>
            </div>
          </div>
        </div>
      )}
      
      <div className={`rounded-xl border w-full max-w-4xl max-h-[95vh] md:max-h-[85vh] overflow-hidden ${
        theme === 'dark' 
          ? 'bg-gray-800 border-gray-700' 
          : 'bg-white border-gray-200'
      }`}>
        <div className={`p-4 md:p-6 border-b ${
          theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
        }`}>
          <div className="flex justify-between items-center">
            <h2 className={`text-lg md:text-xl font-bold ${
              theme === 'dark' ? 'text-white' : 'text-gray-900'
            }`}>
              <span className="hidden md:inline">Configurações do Sistema</span>
              <span className="md:hidden">Configurações</span>
            </h2>
            <button
              onClick={onClose}
              className={`hover:opacity-75 cursor-pointer ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}
              disabled={isSyncing}
            >
              <i className="ri-close-line w-6 h-6 flex items-center justify-center"></i>
            </button>
          </div>
          
          <div className={`flex space-x-1 mt-4 rounded-lg p-1 ${
            theme === 'dark' ? 'bg-gray-700' : 'bg-gray-100'
          }`}>
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                disabled={isSyncing}
                className={`flex items-center space-x-2 px-3 py-2 rounded-md transition-colors whitespace-nowrap cursor-pointer text-sm ${
                  activeTab === tab.id 
                    ? theme === 'dark'
                      ? 'bg-blue-600 text-white'
                      : 'bg-blue-500 text-white'
                    : theme === 'dark'
                      ? 'text-gray-300 hover:text-white hover:bg-gray-600'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200'
                } ${isSyncing ? 'opacity-50 cursor-wait' : ''}`}
              >
                <i className={`${tab.icon} w-4 h-4 flex items-center justify-center`}></i>
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="sm:hidden">{tab.shortLabel}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="p-4 md:p-6 overflow-y-auto max-h-[calc(95vh-140px)] md:max-h-[calc(85vh-200px)]">
          {activeTab === 'locations' && (
            <div className="space-y-4 md:space-y-6">
              <div className={`rounded-lg p-4 ${
                theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
              }`}>
                <h3 className={`font-semibold mb-4 text-sm md:text-base ${
                  theme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>
                  Adicionar Novo Local
                </h3>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className={`block text-sm font-medium mb-2 ${
                        theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                      }`}>
                        Nome do Local *
                      </label>
                      <input
                        type="text"
                        value={newLocation.name}
                        onChange={(e) => setNewLocation({ ...newLocation, name: e.target.value })}
                        placeholder="Ex: Centro, Praia, Shopping..."
                        className={`w-full border rounded-lg px-3 py-2 text-sm ${
                          theme === 'dark'
                            ? 'bg-gray-600 border-gray-500 text-white placeholder-gray-400'
                            : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
                        }`}
                        maxLength={50}
                      />
                    </div>
                    
                    <div>
                      <label className={`block text-sm font-medium mb-2 ${
                        theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                      }`}>
                        Capacidade *
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="10"
                        value={newLocation.capacity}
                        onChange={(e) => setNewLocation({ ...newLocation, capacity: parseInt(e.target.value) || 2 })}
                        className={`w-full border rounded-lg px-3 py-2 text-sm ${
                          theme === 'dark'
                            ? 'bg-gray-600 border-gray-500 text-white'
                            : 'bg-white border-gray-300 text-gray-900'
                        }`}
                      />
                    </div>
                  </div>
                  
                  <div>
                    <div>
                      <label className={`block text-sm font-medium mb-2 ${
                        theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                      }`}>
                        Períodos Disponíveis
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { key: 'morning', label: 'Manhã' },
                          { key: 'afternoon', label: 'Tarde' },
                          { key: 'night', label: 'Noite' }
                        ].map(period => (
                          <label key={period.key} className="flex items-center space-x-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={newLocation.periods?.[period.key as keyof typeof newLocation.periods] || false}
                              onChange={(e) => setNewLocation({
                                ...newLocation,
                                periods: {
                                  ...newLocation.periods,
                                  [period.key]: e.target.checked
                                }
                              })}
                              className={`w-4 h-4 rounded ${
                                theme === 'dark'
                                  ? 'text-blue-600 bg-gray-600 border-gray-500'
                                  : 'text-blue-600 bg-white border-gray-300'
                              }`}
                            />
                            <span className={`text-sm ${
                              theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                            }`}>
                              {period.label}
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>
                  
                  <button
                    onClick={addLocation}
                    disabled={!newLocation.name.trim() || locations.length >= 5}
                    className={`w-full md:w-auto px-4 py-2 rounded-lg text-sm transition-colors whitespace-nowrap cursor-pointer flex items-center justify-center space-x-2 ${
                      !newLocation.name.trim() || locations.length >= 5
                        ? theme === 'dark'
                          ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                          : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                        : theme === 'dark'
                          ? 'bg-blue-600 hover:bg-blue-700 text-white'
                          : 'bg-blue-500 hover:bg-blue-600 text-white'
                    }`}
                  >
                    <i className="ri-add-line w-4 h-4 flex items-center justify-center"></i>
                    <span>Adicionar Local ({locations.length}/5)</span>
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className={`font-semibold text-sm md:text-base ${
                  theme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>
                  Locais Cadastrados
                </h3>
                {locations.length === 0 ? (
                  <p className={`text-center py-8 text-sm ${
                    theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                  }`}>
                    Nenhum local cadastrado ainda
                  </p>
                ) : (
                  locations.map(location => (
                    <div key={location.id} className={`rounded-lg p-4 ${
                      theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
                    }`}>
                      <div className="flex justify-between items-start">
                        <div className="flex-1 mr-4">
                          <div className="flex items-center space-x-3 mb-2">
                            <h4 className={`font-medium text-sm md:text-base ${
                              theme === 'dark' ? 'text-white' : 'text-gray-900'
                            }`}>
                              {location.name}
                            </h4>
                            <div className="flex items-center space-x-2">
                              <span className={`text-xs px-2 py-1 rounded ${
                                theme === 'dark' ? 'bg-blue-900 text-blue-300' : 'bg-blue-100 text-blue-800'
                              }`}>
                                Cap: {location.capacity}
                              </span>
                              <input
                                type="number"
                                min="1"
                                max="10"
                                value={location.capacity}
                                onChange={(e) => updateLocationCapacity(location.id, parseInt(e.target.value) || 2)}
                                className={`w-16 px-2 py-1 rounded text-xs ${
                                  theme === 'dark'
                                    ? 'bg-gray-600 border-gray-500 text-white'
                                    : 'bg-white border-gray-300 text-gray-900'
                                }`}
                              />
                            </div>
                          </div>
                          <div className="grid grid-cols-3 gap-2 mt-2">
                            {[
                              { key: 'morning', label: 'Manhã' },
                              { key: 'afternoon', label: 'Tarde' },
                              { key: 'night', label: 'Noite' }
                            ].map(period => (
                              <label key={period.key} className="flex items-center space-x-2 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={location.periods?.[period.key as keyof typeof location.periods] || false}
                                  onChange={(e) => updateLocationPeriods(location.id, {
                                    ...location.periods,
                                    [period.key]: e.target.checked
                                  })}
                                  className={`w-4 h-4 rounded ${
                                    theme === 'dark'
                                      ? 'text-blue-600 bg-gray-600 border-gray-500'
                                      : 'text-blue-600 bg-white border-gray-300'
                                  }`}
                                />
                                <span className={`text-xs md:text-sm ${
                                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                                }`}>
                                  {period.label}
                                </span>
                              </label>
                            ))}
                          </div>
                        </div>
                        <button
                          onClick={() => removeLocation(location.id)}
                          className={`hover:opacity-75 cursor-pointer ${
                            theme === 'dark' ? 'text-red-400' : 'text-red-500'
                          }`}
                        >
                          <i className="ri-delete-bin-line w-5 h-5 flex items-center justify-center"></i>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === 'agents' && (
            <div className="space-y-4 md:space-y-6">
              {/* Formulário para adicionar corretor */}
              <div className={`rounded-lg p-4 ${
                theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
              }`}>
                <h3 className={`font-semibold mb-4 text-sm md:text-base ${
                  theme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>
                  Adicionar Novo Corretor
                </h3>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className={`block text-sm font-medium mb-2 ${
                        theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                      }`}>
                        Nome Completo *
                      </label>
                      <input
                        type="text"
                        value={newAgent.name}
                        onChange={(e) => setNewAgent({ ...newAgent, name: e.target.value })}
                        placeholder="Nome do corretor..."
                        className={`w-full border rounded-lg px-3 py-2 text-sm ${
                          theme === 'dark'
                            ? 'bg-gray-600 border-gray-500 text-white placeholder-gray-400'
                            : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
                        }`}
                        maxLength={100}
                      />
                    </div>
                    
                    <div>
                      <label className={`block text-sm font-medium mb-2 ${
                        theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                      }`}>
                        Email *
                      </label>
                      <input
                        type="email"
                        value={newAgent.email}
                        onChange={(e) => setNewAgent({ ...newAgent, email: e.target.value })}
                        placeholder="email@exemplo.com"
                        className={`w-full border rounded-lg px-3 py-2 text-sm ${
                          theme === 'dark'
                            ? 'bg-gray-600 border-gray-500 text-white placeholder-gray-400'
                            : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
                        }`}
                        maxLength={100}
                      />
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className={`block text-sm font-medium mb-2 ${
                        theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                      }`}>
                        CRECI *
                      </label>
                      <input
                        type="text"
                        value={newAgent.creci}
                        onChange={(e) => setNewAgent({ ...newAgent, creci: e.target.value })}
                        placeholder="Ex: 12345-F"
                        className={`w-full border rounded-lg px-3 py-2 text-sm ${
                          theme === 'dark'
                            ? 'bg-gray-600 border-gray-500 text-white placeholder-gray-400'
                            : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
                        }`}
                        maxLength={20}
                      />
                    </div>
                    
                    <div>
                      <label className={`block text-sm font-medium mb-2 ${
                        theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                      }`}>
                        Telefone/WhatsApp *
                      </label>
                      <input
                        type="tel"
                        value={newAgent.phone}
                        onChange={(e) => setNewAgent({ ...newAgent, phone: e.target.value })}
                        placeholder="(11) 99999-F999"
                        className={`w-full border rounded-lg px-3 py-2 text-sm ${
                          theme === 'dark'
                            ? 'bg-gray-600 border-gray-500 text-white placeholder-gray-400'
                            : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
                        }`}
                        maxLength={20}
                      />
                    </div>
                  </div>
                  
                  <div>
                    <label className={`block text-sm font-medium mb-2 ${
                      theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                    }`}>
                      Senha de Acesso *
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={newAgent.password}
                        onChange={(e) => setNewAgent({ ...newAgent, password: e.target.value })}
                        placeholder="Mínimo 6 caracteres..."
                        className={`w-full border rounded-lg px-3 py-2 pr-10 text-sm ${
                          theme === 'dark'
                            ? 'bg-gray-600 border-gray-500 text-white placeholder-gray-400'
                            : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
                        }`}
                        maxLength={50}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className={`absolute right-2 top-1/2 transform -translate-y-1/2 cursor-pointer ${
                          theme === 'dark' ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-700'
                        }`}
                      >
                        <i className={`${showPassword ? 'ri-eye-off-line' : 'ri-eye-line'} w-4 h-4 flex items-center justify-center`}></i>
                      </button>
                    </div>
                  </div>
                  
                  <button
                    onClick={addAgent}
                    disabled={!newAgent.name.trim() || !newAgent.email.trim() || !newAgent.creci.trim() || !newAgent.phone.trim() || !newAgent.password.trim()}
                    className={`w-full md:w-auto px-4 py-2 rounded-lg text-sm transition-colors whitespace-nowrap cursor-pointer flex items-center justify-center space-x-2 ${
                      !newAgent.name.trim() || !newAgent.email.trim() || !newAgent.creci.trim() || !newAgent.phone.trim() || !newAgent.password.trim()
                        ? theme === 'dark'
                          ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                          : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                        : theme === 'dark'
                          ? 'bg-green-600 hover:bg-green-700 text-white'
                          : 'bg-green-500 hover:bg-green-600 text-white'
                    }`}
                  >
                    <i className="ri-user-add-line w-4 h-4 flex items-center justify-center"></i>
                    <span>Adicionar Corretoror</span>
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <h3 className={`font-semibold text-sm md:text-base ${
                    theme === 'dark' ? 'text-white' : 'text-gray-f00'
                  }`}>
                    Corretores Cadastrados
                  </h3>
                  {agents.length > 0 && (
                    <div className={`text-xs px-2 py-1 rounded ${
                      theme === 'dark' ? 'bg-blue-900 text-blue-300' : 'bg-blue-100 text-blue-800'
                    }`}>
                      Total: {agents.length} ({agents.filter(a => a.active).length} ativos)
                    </div>
                  )}
                </div>
                
                {agents.length === 0 ? (
                  <div className={`text-center py-12 rounded-lg ${
                    theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
                  }`}>
                    <i className="ri-user-add-line w-12 h-12 flex items-center justify-center text-gray-500 mx-auto mb-4"></i>
                    <h3 className={`text-lg font-semibold mb-2 ${
                      theme === 'dark' ? 'text-white' : 'text-gray-900'
                    }`}>
                      Nenhum corretor cadastrado
                    </h3>
                    <p className={`text-sm mb-4 ${
                      theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                    }`}>
                      Use o formulário acima para adicionar novos corretores ou permitt que eles se cadastrem na tela de login.
                    </p>
                    <p className={`text-xs ${
                      theme === 'dark' ? 'text-gray-500' : 'text-gray-500'
                    }`}>
                      Corretores cadastrados pelo admin podem fazer login imediatamente.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {agents.map(agent => (
                      <div key={agent.id} className={`rounded-lg p-4 ${
                        theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
                      }`}>
                        <div className="space-y-3">
                          <div className="flex justify-between items-start">
                            <div className="flex-1 mr-4">
                              <div className="flex flex-col md:flex-row md:items-center md:space-x-3 space-y-2 md:space-y-0">
                                <h4 className={`font-medium text-sm md:text-base ${
                                  theme === 'dark' ? 'text-white' : 'text-gray-900'
                                }`}>
                                  {agent.name}
                                </h4>
                                <span className={`px-2 py-1 rounded-full text-xs w-fit ${
                                  agent.active 
                                    ? theme === 'dark'
                                      ? 'bg-green-900 text-green-300'
                                      : 'bg-green-100 text-green-800'
                                    : theme === 'dark'
                                      ? 'bg-red-900 text-red-300'
                                      : 'bg-red-100 text-red-800'
                                }`}>
                                  {agent.active ? 'Ativo' : 'Inativo'}
                                </span>
                              </div>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-2">
                                <p className={`text-xs md:text-sm ${
                                  theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                                }`}>
                                  📧 {agent.email}
                                </p>
                                <p className={`text-xs md:text-sm ${
                                  theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                                }`}>
                                  📱 {agent.phone}
                                </p>
                                <p className={`text-xs md:text-sm ${
                                  theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                                }`}>
                                  🏠 CRECI: {agent.creci}
                                </p>
                              </div>
                            </div>
                            
                            <div className="flex flex-col md:flex-row items-end md:items-center space-y-2 md:space-y-0 md:space-x-2">
                              <button
                                onClick={() => sendWhatsAppSchedule(agent)}
                                className={`px-3 py-1 rounded-lg text-xs transition-colors whitespace-nowrap cursor-pointer flex items-center space-x-1 ${
                                  theme === 'dark'
                                    ? 'bg-green-600 hover:bg-green-700 text-white'
                                    : 'bg-green-500 hover:bg-green-600 text-white'
                                }`}
                                title="Enviar escala por WhatsApp"
                              >
                                <i className="ri-whatsapp-line w-3 h-3 flex items-center justify-center"></i>
                                <span className="hidden md:inline">WhatsApp</span>
                              </button>
                              <button
                                onClick={() => toggleAgentStatus(agent.id)}
                                disabled={isSyncing}
                                className={`px-3 py-1 rounded-lg text-xs transition-colors whitespace-nowrap cursor-pointer ${
                                  agent.active
                                    ? theme === 'dark'
                                      ? 'bg-orange-600 hover:bg-orange-700 text-white'
                                      : 'bg-orange-500 hover:bg-orange-600 text-white'
                                    : theme === 'dark'
                                      ? 'bg-green-600 hover:bg-green-700 text-white'
                                      : 'bg-green-500 hover:bg-green-600 text-white'
                                } ${isSyncing ? 'opacity-50 cursor-not-allowed' : ''}`}
                              >
                                {agent.active ? 'Desativar' : 'Ativar'}
                              </button>
                              <button
                                onClick={() => deleteAgent(agent.id)}
                                disabled={isSyncing}
                                className={`px-3 py-1 rounded-lg text-xs transition-colors whitespace-nowrap cursor-pointer ${
                                  theme === 'dark'
                                    ? 'bg-red-700 hover:bg-red-800 text-white'
                                    : 'bg-red-600 hover:bg-red-700 text-white'
                                } ${isSyncing ? 'opacity-50 cursor-not-allowed' : ''}`}
                                title="Excluir corretor permanentemente"
                              >
                                <i className="ri-delete-bin-line w-3 h-3 flex items-center justify-center"></i>
                                <span className="hidden md:inline">Excluir</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'system' && (
            <div className="space-y-6">
              <div className={`rounded-lg p-6 ${
                theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
              }`}>
                <h3 className={`font-semibold mb-4 text-lg ${
                  theme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>
                  Informações do Sistema
                </h3>
                
                <div className="space-y-4">
                  <div className={`border rounded-lg p-4 ${
                    theme === 'dark' 
                      ? 'border-blue-600 bg-blue-900/20' 
                      : 'border-blue-300 bg-blue-50'
                  }`}>
                    <div className="flex items-start space-x-3">
                      <i className={`ri-information-line w-6 h-6 flex items-center justify-center mt-1 ${
                        theme === 'dark' ? 'text-blue-400' : 'text-blue-500'
                      }`}></i>
                      <div className="flex-1">
                        <h4 className={`font-semibold mb-2 ${
                          theme === 'dark' ? 'text-blue-400' : 'text-blue-700'
                        }`}>
                          Status do Sistema
                        </h4>
                        <div className="space-y-2 text-sm">
                          <p className={theme === 'dark' ? 'text-blue-300' : 'text-blue-600'}>
                            <strong>Versão:</strong> 2.1.0 (Supabase Integrado)
                          </p>
                          <p className={theme === 'dark' ? 'text-blue-300' : 'text-blue-600'}>
                            <strong>Banco de Dados:</strong> Supabase (Ativo)
                          </p>
                          <p className={theme === 'dark' ? 'text-blue-300' : 'text-blue-600'}>
                            <strong>Autenticação:</strong> Habilitada
                          </p>
                          <p className={theme === 'dark' ? 'text-blue-300' : 'text-blue-600'}>
                            <strong>Locais cadastrados:</strong> {locations.length}
                          </p>
                          <p className={theme === 'dark' ? 'text-blue-300' : 'text-blue-600'}>
                            <strong>Corretores ativos:</strong> {agents.filter(a => a.active).length}
                          </p>
                          <p className={theme === 'dark' ? 'text-blue-300' : 'text-blue-600'}>
                            <strong>Total de corretores:</strong> {agents.length}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className={`border rounded-lg p-4 ${
                    theme === 'dark' 
                      ? 'border-green-600 bg-green-900/20' 
                      : 'border-green-300 bg-green-50'
                  }`}>
                    <div className="flex items-start space-x-3">
                      <i className={`ri-shield-check-line w-6 h-6 flex items-center justify-center mt-1 ${
                        theme === 'dark' ? 'text-green-400' : 'text-green-500'
                      }`}></i>
                      <div className="flex-1">
                        <h4 className={`font-semibold mb-2 ${
                          theme === 'dark' ? 'text-green-400' : 'text-green-700'
                        }`}>
                          Recursos Ativos
                        </h4>
                        <div className="space-y-2 text-sm">
                          <p className={theme === 'dark' ? 'text-green-300' : 'text-green-600'}>
                            ✅ <strong>Cadastro Direto de Corretores:</strong> Admins podem cadastrar corretores
                          </p>
                          <p className={theme === 'dark' ? 'text-green-300' : 'text-green-600'}>
                            ✅ <strong>Auto-cadastro:</strong> Corretores podem se cadastrar na tela de login
                          </p>
                          <p className={theme === 'dark' ? 'text-green-300' : 'text-green-600'}>
                            ✅ <strong>Segurança RLS:</strong> Políticas de segurança habilitadas 
                          </p>
                          <p className={theme === 'dark' ? 'text-green-300' : 'text-green-600'}>
                            ✅ <strong>Sincronização:</strong> Dados sincronizados em tempo real
                          </p>
                          <p className={theme === 'dark' ? 'text-green-300' : 'text-green-600'}>
                            ✅ <strong>Backup Automático:</strong> Dados protegido no Supabase
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className={`p-4 md:p-6 border-t flex flex-col md:flex-row justify-between space-y-2 md:space-y-0 ${
          theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
        }`}>
          <button
            onClick={onClose}
            className={`px-6 py-2 border rounded-lg transition-colors whitespace-nowrap cursor-pointer text-sm ${
              theme === 'dark'
                ? 'border-gray-600 text-gray-300 hover:bg-gray-700'
                : 'border-gray-300 text-gray-700 hover:bg-gray-50'
            }`}
          >
            Fechar
          </button>
          <button
            onClick={handleSave}
            className={`px-6 py-2 rounded-lg transition-colors whitespace-nowrap cursor-pointer text-sm ${
              theme === 'dark'
                ? 'bg-blue-600 hover:bg-blue-700 text-white'
                : 'bg-blue-500 hover:bg-blue-600 text-white'
            }`}
          >
            Salvar Configurações
          </button>
        </div>
      </div>
    </div>
  );
}
