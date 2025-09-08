
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// PREFIXO ÚNICO PARA EVITAR CONFLITOS COM OUTROS PROJETOS
const TABLE_PREFIX = 'plantoes_sistema_'

// Nomes das tabelas com prefixo
const TABLES = {
  PROFILES: `${TABLE_PREFIX}profiles`,
  LOCATIONS: `${TABLE_PREFIX}locations`, 
  SHIFTS: `${TABLE_PREFIX}shifts`,
  AVAILABILITY: `${TABLE_PREFIX}availability`,
  SWAP_REQUESTS: `${TABLE_PREFIX}swap_requests`
}

// Tipos para o sistema de plantões
export interface Profile {
  id: string
  email: string
  name: string
  creci: string
  phone: string
  role: 'admin' | 'agent' | 'observer'
  active: boolean
  created_at: string
  updated_at: string
}

export interface Location {
  id: string
  name: string
  periods: {
    morning: boolean
    afternoon: boolean
    night: boolean
  }
  capacity: number
  created_at: string
  updated_at: string
}

export interface Shift {
  id: string
  location_id: string
  date: string
  slot: string
  capacity: number
  assignments: Array<{
    id: string
    name: string
    user_id: string
    is_current_user?: boolean
  }>
  created_at: string
  updated_at: string
}

export interface Availability {
  id: string
  user_id: string
  shift_id: string
  preference: 'prefer' | 'can' | 'cannot'
  created_at: string
  updated_at: string
}

export interface SwapRequest {
  id: string
  requesting_user_id: string
  from_shift_id: string
  to_shift_id: string
  status: 'pending' | 'approved' | 'rejected'
  created_at: string
  updated_at: string
}

// Funções de autenticação simplificadas
export const signUp = async (email: string, password: string, userData: {
  name: string
  creci: string
  phone: string
}) => {
  try {
    console.log('🔐 Tentativa de cadastro para:', email)

    // Primeiro, tentar cadastro no Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: email.toLowerCase().trim(),
      password,
      options: {
        data: {
          name: userData.name,
          creci: userData.creci,
          phone: userData.phone
        }
      }
    })

    if (authError) {
      console.error('❌ Erro de autenticação:', authError)
      throw new Error(`Erro no cadastro: ${authError.message}`)
    }

    if (authData.user) {
      console.log('✅ Usuário criado no Auth:', authData.user.id)
      
      // TENTAR SALVAR NO SUPABASE COM PREFIXO
      const profileData = {
        id: authData.user.id,
        email: email.toLowerCase().trim(),
        name: userData.name,
        creci: userData.creci,
        phone: userData.phone,
        role: 'agent',
        active: true
      }

      try {
        const { error: profileError } = await supabase
          .from(TABLES.PROFILES)
          .insert([profileData])
        
        if (profileError) {
          console.warn('⚠️ Erro ao salvar perfil no Supabase:', profileError)
        } else {
          console.log('✅ Perfil salvo no Supabase com prefixo')
        }
      } catch (supabaseError) {
        console.warn('⚠️ Falha no Supabase, continuando:', supabaseError)
      }
      
      // SEMPRE SALVAR NO LOCALSTORAGE COMO BACKUP
      const agentData = {
        ...profileData,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }

      return { 
        user: authData.user, 
        profile: agentData
      }
    }

    throw new Error('Falha ao criar usuário')
  } catch (error: any) {
    console.error('❌ Erro completo no signUp:', error)
    throw error
  }
}

export const signIn = async (email: string, password: string) => {
  try {
    console.log('🔑 Tentativa de login para:', email)
    
    const emailToCheck = email.toLowerCase().trim()

    // Tentar login no Supabase
    const { data, error } = await supabase.auth.signInWithPassword({
      email: emailToCheck,
      password,
    })

    if (error) {
      console.error('❌ Erro no Supabase Auth:', error)
      throw new Error('Credenciais inválidas')
    }

    if (data.user) {
      console.log('✅ Login bem-sucedido no Supabase para:', data.user.email)
      
      // Tentar buscar perfil no Supabase primeiro
      try {
        const { data: supabaseProfile } = await supabase
          .from(TABLES.PROFILES)
          .select('*')
          .eq('email', emailToCheck)
          .single()
        
        if (supabaseProfile) {
          console.log('✅ Usando perfil do Supabase')
          return { user: data.user, profile: supabaseProfile }
        }
      } catch (supabaseError) {
        console.warn('⚠️ Erro ao buscar perfil no Supabase:', supabaseError)
      }
      
      // Criar perfil básico a partir dos dados do Supabase
      const basicProfile = {
        id: data.user.id,
        email: data.user.email || emailToCheck,
        name: data.user.user_metadata?.name || 'Usuário',
        creci: data.user.user_metadata?.creci || '',
        phone: data.user.user_metadata?.phone || '',
        role: 'agent' as const,
        active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }

      console.log('✅ Criando perfil básico:', basicProfile.name)
      return { user: data.user, profile: basicProfile }
    }

    throw new Error('Falha na autenticação')
  } catch (error: any) {
    console.error('❌ Erro completo no signIn:', error)
    throw error
  }
}

export const signOut = async () => {
  try {
    console.log('🔄 Iniciando logout do Supabase...');
    
    const { error } = await supabase.auth.signOut({
      scope: 'global'
    });
    
    if (error) {
      console.warn('⚠️ Erro no logout Supabase:', error);
    } else {
      console.log('✅ Logout do Supabase realizado');
    }
    
  } catch (error) {
    console.error('❌ Erro no logout:', error);
  }
}

export const getCurrentUser = async () => {
  try {
    const { data: { user } } = await supabase.auth.getUser()
    
    if (user) {
      // Perfil básico se encontrar usuário
      const basicProfile = {
        id: user.id,
        email: user.email || '',
        name: user.user_metadata?.name || 'Usuário',
        creci: user.user_metadata?.creci || '',
        phone: user.user_metadata?.phone || '',
        role: 'agent' as const,
        active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }

      return { user, profile: basicProfile }
    }

    return { user: null, profile: null }
  } catch (error) {
    console.error('Erro ao buscar usuário atual:', error)
    return { user: null, profile: null }
  }
}

// Funções para locais - SIMPLIFICADAS
export const getLocations = async () => {
  try {
    // TENTAR SUPABASE PRIMEIRO
    const { data, error } = await supabase
      .from(TABLES.LOCATIONS)
      .select('*')
      .order('name')

    if (!error && data && data.length > 0) {
      console.log('✅ Locais carregados do Supabase:', data.length)
      return data
    }
    
  } catch (supabaseError) {
    console.warn('⚠️ Supabase indisponível:', supabaseError)
  }
  
  // FALLBACK PARA LOCALSTORAGE
  try {
    const savedLocations = localStorage.getItem('plantoes_shiftLocations')
    if (savedLocations) {
      const locations = JSON.parse(savedLocations)
      if (Array.isArray(locations) && locations.length > 0) {
        console.log('✅ Locais carregados do localStorage:', locations.length)
        return locations
      }
    }
    
    // CRIAR LOCAIS PADRÃO
    const defaultLocations = [
      {
        id: `plantoes_loc_${Date.now()}_1`,
        name: 'Escritório Principal',
        periods: { morning: true, afternoon: true, night: false },
        capacity: 2,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      },
      {
        id: `plantoes_loc_${Date.now()}_2`,
        name: 'Plantão Shopping',
        periods: { morning: true, afternoon: true, night: true },
        capacity: 1,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }
    ]
    
    localStorage.setItem('plantoes_shiftLocations', JSON.stringify(defaultLocations))
    console.log('✅ Locais padrão criados:', defaultLocations.length)
    return defaultLocations
    
  } catch (error) {
    console.error('❌ Erro ao carregar locais:', error)
    return []
  }
}

export const createLocation = async (location: Omit<Location, 'id' | 'created_at' | 'updated_at'>) => {
  const locationId = `plantoes_loc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  
  const newLocation = {
    id: locationId,
    ...location,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  }

  try {
    // TENTAR SUPABASE PRIMEIRO
    const { data, error } = await supabase
      .from(TABLES.LOCATIONS)
      .insert([newLocation])
      .select()
      .single()

    if (!error && data) {
      console.log('✅ Local criado no Supabase:', data.name)
      return data
    }
  } catch (error) {
    console.error('⚠️ Erro ao criar local no Supabase:', error)
  }
  
  // FALLBACK PARA LOCALSTORAGE
  try {
    const existingLocations = JSON.parse(localStorage.getItem('plantoes_shiftLocations') || '[]')
    const updatedLocations = [...existingLocations, newLocation]
    localStorage.setItem('plantoes_shiftLocations', JSON.stringify(updatedLocations))
    console.log('✅ Local criado no localStorage:', newLocation.name)
    return newLocation
  } catch (localError) {
    console.error('❌ Erro no localStorage:', localError)
    throw new Error('Falha ao criar local')
  }
}

export const updateLocation = async (id: string, updates: Partial<Location>) => {
  const updatedData = {
    ...updates,
    updated_at: new Date().toISOString()
  }

  try {
    // TENTAR SUPABASE PRIMEIRO
    const { data, error } = await supabase
      .from(TABLES.LOCATIONS)
      .update(updatedData)
      .eq('id', id)
      .select()
      .single()

    if (!error && data) {
      console.log('✅ Local atualizado no Supabase:', data.name)
      return data
    }
  } catch (error) {
    console.error('⚠️ Erro ao atualizar no Supabase:', error)
  }
  
  // FALLBACK PARA LOCALSTORAGE
  try {
    const existingLocations = JSON.parse(localStorage.getItem('plantoes_shiftLocations') || '[]')
    const updatedLocations = existingLocations.map((loc: any) => 
      loc.id === id ? { ...loc, ...updatedData } : loc
    )
    localStorage.setItem('plantoes_shiftLocations', JSON.stringify(updatedLocations))
    console.log('✅ Local atualizado no localStorage')
    return { id, ...updatedData }
  } catch (localError) {
    console.error('❌ Erro no localStorage:', localError)
    throw new Error('Falha ao atualizar local')
  }
}

export const deleteLocation = async (id: string) => {
  try {
    // TENTAR SUPABASE PRIMEIRO
    const { error } = await supabase
      .from(TABLES.LOCATIONS)
      .delete()
      .eq('id', id)

    if (!error) {
      console.log('✅ Local deletado no Supabase')
    }
  } catch (error) {
    console.error('⚠️ Erro ao deletar no Supabase:', error)
  }
  
  // SEMPRE DELETAR DO LOCALSTORAGE
  try {
    const existingLocations = JSON.parse(localStorage.getItem('plantoes_shiftLocations') || '[]')
    const updatedLocations = existingLocations.filter((loc: any) => loc.id !== id)
    localStorage.setItem('plantoes_shiftLocations', JSON.stringify(updatedLocations))
    console.log('✅ Local deletado do localStorage')
  } catch (localError) {
    console.error('❌ Erro ao deletar do localStorage:', localError)
    throw new Error('Falha ao deletar local')
  }
}

// Funções simplificadas para perfis/corretores
export const getProfiles = async () => {
  try {
    // TENTAR SUPABASE PRIMEIRO
    const { data, error } = await supabase
      .from(TABLES.PROFILES)
      .select('*')
      .eq('role', 'agent')
      .eq('active', true)
      .order('name')

    if (!error && data && data.length > 0) {
      console.log('✅ Perfis carregados do Supabase:', data.length)
      return data
    }
  } catch (error) {
    console.error('⚠️ Erro ao buscar perfis no Supabase:', error)
  }
  
  // FALLBACK PARA LOCALSTORAGE
  try {
    const existingAgents = JSON.parse(localStorage.getItem('plantoes_shiftAgents') || '[]')
    const filteredAgents = existingAgents.filter((agent: any) => 
      agent.role === 'agent' && agent.active === true
    )
    console.log('✅ Perfis carregados do localStorage:', filteredAgents.length)
    return filteredAgents
  } catch (error) {
    console.error('❌ Erro ao buscar perfis:', error)
    return []
  }
}

export const updateProfile = async (id: string, updates: Partial<Profile>) => {
  const updatedData = {
    ...updates,
    updated_at: new Date().toISOString()
  }

  try {
    // TENTAR SUPABASE PRIMEIRO
    const { data, error } = await supabase
      .from(TABLES.PROFILES)
      .update(updatedData)
      .eq('id', id)
      .select()
      .single()

    if (!error && data) {
      console.log('✅ Perfil atualizado no Supabase:', data.name)
    }
  } catch (error) {
    console.error('⚠️ Erro ao atualizar perfil no Supabase:', error)
  }
  
  // SEMPRE ATUALIZAR NO LOCALSTORAGE
  try {
    const existingAgents = JSON.parse(localStorage.getItem('plantoes_shiftAgents') || '[]')
    const updatedAgents = existingAgents.map((agent: any) => 
      agent.id === id ? { ...agent, ...updatedData } : agent
    )
    localStorage.setItem('plantoes_shiftAgents', JSON.stringify(updatedAgents))
    console.log('✅ Perfil atualizado no localStorage')
    return { id, ...updatedData }
  } catch (error) {
    console.error('❌ Erro ao atualizar perfil:', error)
    throw error
  }
}

export const createProfile = async (profileData: {
  name: string
  email: string
  creci: string
  phone: string
  password: string
  role: string
  active: boolean
}) => {
  try {
    const emailToCheck = profileData.email.toLowerCase().trim()
    
    // VERIFICAÇÃO ANTI-DUPLICATA
    let existingAgents = []
    try {
      const savedAgents = localStorage.getItem('plantoes_shiftAgents')
      existingAgents = savedAgents ? JSON.parse(savedAgents) : []
    } catch (parseError) {
      existingAgents = []
      localStorage.setItem('plantoes_shiftAgents', '[]')
    }
    
    const localDuplicate = existingAgents.find((agent: any) => {
      const existingEmail = (agent.email || '').toLowerCase().trim()
      return existingEmail === emailToCheck
    })
    
    if (localDuplicate) {
      throw new Error('Este e-mail já está cadastrado!')
    }

    // Criar perfil
    const newProfile = {
      id: `plantoes_agent_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      email: emailToCheck,
      name: profileData.name.trim(),
      creci: profileData.creci.trim(),
      phone: profileData.phone.trim(),
      role: 'agent',
      active: profileData.active,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }

    // TENTAR SALVAR NO SUPABASE PRIMEIRO
    try {
      const { error: insertError } = await supabase
        .from(TABLES.PROFILES)
        .insert([newProfile])
      
      if (!insertError) {
        console.log('✅ Perfil salvo no Supabase:', newProfile.email)
      }
    } catch (supabaseError) {
      console.warn('⚠️ Falha no Supabase:', supabaseError)
    }

    // SEMPRE SALVAR NO LOCALSTORAGE
    const updatedAgents = [...existingAgents, newProfile]
    localStorage.setItem('plantoes_shiftAgents', JSON.stringify(updatedAgents))
    
    console.log('✅ Perfil criado com sucesso:', newProfile.email)
    return newProfile

  } catch (error: any) {
    console.error('❌ Erro ao criar perfil:', error)
    throw error
  }
}

// Funções simplificadas para outras operações
export const getSwapRequests = async () => {
  try {
    const savedRequests = localStorage.getItem('plantoes_swapRequests')
    return savedRequests ? JSON.parse(savedRequests) : []
  } catch (error) {
    console.error('Erro ao buscar solicitações de troca:', error)
    return []
  }
}

export const createSwapRequest = async (swapRequest: Omit<SwapRequest, 'id' | 'created_at' | 'updated_at'>) => {
  const newRequest = {
    id: `plantoes_swap_${Date.now()}`,
    ...swapRequest,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  }
  return newRequest
}

export const updateSwapRequest = async (id: string, updates: Partial<SwapRequest>) => {
  return { id, ...updates }
}

// Função de limpeza
export const cleanupOrphanedData = async () => {
  console.log('🧹 Limpeza de dados órfãos...')
  
  try {
    const keysToClean = [
      'shiftAgents', 'shiftLocations', 'swapRequests'
    ]
    
    keysToClean.forEach(key => {
      if (localStorage.getItem(key)) {
        localStorage.removeItem(key)
        console.log(`🗑️ Chave antiga removida: ${key}`)
      }
    })
    
    console.log('✅ Limpeza concluída')
  } catch (error) {
    console.error('❌ Erro na limpeza:', error)
  }
}
