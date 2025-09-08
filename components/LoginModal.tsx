
'use client';

import { useState } from 'react';
import { signIn, signUp } from '@/lib/supabase';

interface LoginModalProps {
  onClose: () => void;  
  onLogin: (userData: { id: string; email: string; name: string; role: 'admin' | 'agent' | 'observer' }) => void;
  theme: 'dark' | 'light';
}

export default function LoginModal({ onClose, onLogin, theme }: LoginModalProps) {
  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  
  // Campos de cadastro
  const [registerData, setRegisterData] = useState({
    name: '',
    email: '',
    creci: '',
    phone: '',
    password: '',
    confirmPassword: ''
  });
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      console.log('🔐 Tentativa de login:', email);

      // Verificar credenciais especiais primeiro
      if (email === 'admin' && password === 'admin123') {
        console.log('✅ Login admin detectado');
        const adminData = {
          id: 'admin',
          email: 'admin@sistema.com',
          name: 'Administrador',
          role: 'admin' as const
        };
        onLogin(adminData);
        return;
      }
      
      if (email === 'observador' && password === 'observador') {
        console.log('✅ Login observador detectado');
        const observerData = {
          id: 'observer',
          email: 'observador@sistema.com',
          name: 'Observador',
          role: 'observer' as const
        };
        onLogin(observerData);
        return;
      }

      // Verificar se é corretor no localStorage COM PREFIXO
      const emailToCheck = email.toLowerCase().trim();
      console.log('🔍 Verificando corretor no localStorage:', emailToCheck);
      
      let agentProfile = null;
      try {
        const savedAgents = localStorage.getItem('plantoes_shiftAgents');
        if (savedAgents) {
          const agents = JSON.parse(savedAgents);
          console.log('👥 Agentes encontrados:', agents.length);
          
          agentProfile = agents.find((agent: any) => {
            const agentEmail = (agent.email || '').toLowerCase().trim();
            const passwordMatch = agent.password === password; // VERIFICAR SENHA TAMBÉM
            const match = agentEmail === emailToCheck && passwordMatch;
            console.log(`🔍 Comparando: "${agentEmail}" === "${emailToCheck}" && senha = ${passwordMatch} = ${match}`);
            return match;
          });
          
          if (agentProfile) {
            console.log('✅ Corretor encontrado no localStorage:', agentProfile.name);
          } else {
            console.log('❌ Corretor não encontrado ou senha incorreta no localStorage');
          }
        } else {
          console.log('❌ Nenhum agente salvo no localStorage');
        }
      } catch (localError) {
        console.error('❌ Erro ao buscar no localStorage:', localError);
      }

      if (agentProfile) {
        console.log('🎯 Fazendo login com corretor do localStorage');
        const agentData = {
          id: agentProfile.id,
          email: agentProfile.email,
          name: agentProfile.name,
          role: 'agent' as const
        };
        onLogin(agentData);
        return;
      }

      // Tentar login com Supabase
      console.log('🔄 Tentando login no Supabase...');
      try {
        const { user, profile } = await signIn(email, password);
        
        if (user && profile) {
          console.log('✅ Login Supabase bem-sucedido:', profile.name);
          const supabaseData = {
            id: user.id,
            email: profile.email,
            name: profile.name,
            role: profile.role as 'admin' | 'agent' | 'observer'
          };
          onLogin(supabaseData);
          return;
        }
      } catch (supabaseError: any) {
        console.error('❌ Erro no Supabase:', supabaseError);
      }
      
      // Se chegou até aqui, credenciais inválidas
      throw new Error('Email ou senha incorretos. Verifique suas credenciais.');
      
    } catch (error: any) {
      console.error('❌ Erro no login:', error);
      alert(`Erro no Login: ${error.message || 'Credenciais inválidas'}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      console.log('📝 INICIANDO CADASTRO SIMPLES E DIRETO:', registerData.email);

      // VALIDAÇÕES BÁSICAS
      if (!registerData.name.trim()) {
        throw new Error('Nome é obrigatório!');
      }
      if (!registerData.email.trim()) {
        throw new Error('Email é obrigatório!');
      }
      if (!registerData.creci.trim()) {
        throw new Error('CRECI é obrigatório!');
      }
      if (!registerData.phone.trim()) {
        throw new Error('Telefone é obrigatório!');
      }
      if (!registerData.password) {
        throw new Error('Senha é obrigatória!');
      }
      if (registerData.password.length < 6) {
        throw new Error('A senha deve ter pelo menos 6 caracteres!');
      }
      if (registerData.password !== registerData.confirmPassword) {
        throw new Error('As senhas não coincidem!');
      }

      const emailToCheck = registerData.email.toLowerCase().trim();
      
      // VERIFICAÇÃO ANTI-DUPLICATA SIMPLES
      let existingAgents = [];
      try {
        const savedData = localStorage.getItem('plantoes_shiftAgents');
        if (savedData && savedData.trim() !== '' && savedData !== '[]') {
          existingAgents = JSON.parse(savedData);
        }
      } catch (parseError) {
        console.warn('⚠️ Erro ao ler dados existentes, criando lista limpa:', parseError);
        existingAgents = [];
        localStorage.setItem('plantoes_shiftAgents', '[]');
      }

      // Verificar se email já existe
      const duplicateFound = existingAgents.find((agent: any) => 
        (agent.email || '').toLowerCase().trim() === emailToCheck
      );
      
      if (duplicateFound) {
        throw new Error(`Este email já está cadastrado!\n\nCorretor existente: ${duplicateFound.name}\n\nUse outro email ou faça login.`);
      }

      console.log('✅ Email verificado como único, criando perfil...');

      // CRIAR PERFIL SIMPLES
      const newProfile = {
        id: `plantoes_agent_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        email: emailToCheck,
        name: registerData.name.trim(),
        creci: registerData.creci.trim(),
        phone: registerData.phone.trim(),
        role: 'agent',
        active: true,
        password: registerData.password,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      console.log('👤 Perfil criado:', newProfile);

      // SALVAMENTO DIRETO NO LOCALSTORAGE
      try {
        const updatedAgents = [...existingAgents, newProfile];
        localStorage.setItem('plantoes_shiftAgents', JSON.stringify(updatedAgents));
        
        // VERIFICAÇÃO IMEDIATA
        const verification = localStorage.getItem('plantoes_shiftAgents');
        if (!verification) {
          throw new Error('ERRO: Dados não foram salvos');
        }
        
        const verificationData = JSON.parse(verification);
        const savedProfile = verificationData.find((agent: any) => agent.id === newProfile.id);
        
        if (!savedProfile) {
          throw new Error('ERRO: Perfil não encontrado após salvamento');
        }
        
        console.log('✅ PERFIL SALVO COM SUCESSO NO LOCALSTORAGE');
        console.log('📊 Total de agentes:', verificationData.length);
        
      } catch (localError) {
        console.error('❌ ERRO ao salvar no localStorage:', localError);
        throw new Error(`ERRO no salvamento: ${localError.message}`);
      }

      // TENTAR SUPABASE (OPCIONAL)
      let supabaseSuccess = false;
      try {
        console.log('🔄 Tentando cadastro no Supabase...');
        const { user, profile } = await signUp(registerData.email, registerData.password, {
          name: registerData.name.trim(),
          creci: registerData.creci.trim(),
          phone: registerData.phone.trim()
        });

        if (user && profile) {
          console.log('✅ Cadastro no Supabase também realizado');
          supabaseSuccess = true;
        }
      } catch (supabaseError: any) {
        console.warn('⚠️ Supabase falhou (continuando - NORMAL):', supabaseError.message);
      }

      // SUCESSO!
      const successMessage = `✅ **CADASTRO REALIZADO COM SUCESSO!**

👤 **Corretor Cadastrado:**
• Nome: ${newProfile.name}
• Email: ${newProfile.email}
• CRECI: ${newProfile.creci}
• Telefone: ${newProfile.phone}

🎯 **Status:**
${supabaseSuccess ? '✅ Salvo no Supabase e localmente' : '✅ Salvo localmente'}
✅ Disponível para login imediato
✅ Visível para administradores

🔑 **Próximos Passos:**
1. Clique em "Entrar"
2. Use seu email e senha para fazer login
3. Você já pode participar dos plantões!

**🎉 Seja bem-vindo ao sistema!**`;

      alert(successMessage);

      // LIMPAR FORMULÁRIO
      setRegisterData({
        name: '',
        email: '',
        creci: '',
        phone: '',
        password: '',
        confirmPassword: ''
      });
      
      // PRÉ-PREENCHER LOGIN
      setEmail(registerData.email);
      setActiveTab('login');
      
      console.log('🎉 CADASTRO CONCLUÍDO!');

    } catch (error: any) {
      console.error('❌ ERRO NO CADASTRO:', error);
      let errorMessage = 'Erro desconhecido no cadastro.';
      
      if (error.message) {
        errorMessage = error.message;
      }
      
      alert(`❌ **ERRO NO CADASTRO**\n\n${errorMessage}\n\n💡 **Dicas:**\n• Verifique se todos os campos estão preenchidos\n• Confirme se as senhas coincidem\n• Use um email válido\n• Tente novamente`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className={`rounded-xl border w-full max-w-md ${
        theme === 'dark' 
          ? 'bg-gray-800 border-gray-700' 
          : 'bg-white border-gray-200'
      }`}>
        <div className={`p-6 border-b ${
          theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
        }`}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <img 
                src="https://static.readdy.ai/image/7ea2e021b47bb80226742cc0b90b5fe7/b316883658ca56d25366a835166e1d7d.png" 
                alt="Imobtur"
                className="w-8 h-8 object-contain"
              />
              <h2 className={`text-xl font-bold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>
                Sistema de Plantões
              </h2>
            </div>
            <button
              onClick={onClose}
              className={`hover:opacity-75 cursor-pointer ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}
            >
              <i className="ri-close-line w-6 h-6 flex items-center justify-center"></i>
            </button>
          </div>

          {/* Tabs */}
          <div className={`flex space-x-1 rounded-lg p-1 ${
            theme === 'dark' ? 'bg-gray-700' : 'bg-gray-100'
          }`}>
            {[
              { id: 'login', label: 'Entrar' },
              { id: 'register', label: 'Cadastrar-se' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as 'login' | 'register')}
                className={`flex-1 px-3 py-2 rounded-md transition-colors whitespace-nowrap cursor-pointer text-sm ${
                  activeTab === tab.id 
                    ? theme === 'dark'
                      ? 'bg-blue-600 text-white'
                      : 'bg-blue-500 text-white'
                    : theme === 'dark'
                      ? 'text-gray-300 hover:text-white hover:bg-gray-600'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {activeTab === 'login' ? (
          <form onSubmit={handleLogin} className="p-6 space-y-4">
            <div>
              <label className={`block text-sm font-medium mb-2 ${
                theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
              }`}>
                E-mail ou Usuário
              </label>
              <input
                type="text"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={`w-full border rounded-lg px-3 py-2 ${
                  theme === 'dark'
                    ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                    : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
                }`}
                placeholder="Digite seu e-mail ou usuário"
                required
                disabled={isLoading}
              />
            </div>

            <div>
              <label className={`block text-sm font-medium mb-2 ${
                theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
              }`}>
                Senha
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`w-full border rounded-lg px-3 py-2 pr-10 ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                      : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
                  }`}
                  placeholder="Digite sua senha"
                  required
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className={`absolute right-3 top-1/2 transform -translate-y-1/2 ${
                    theme === 'dark' ? 'text-gray-400 hover:text-gray-300' : 'text-gray-500 hover:text-gray-700'
                  }`}
                  disabled={isLoading}
                >
                  <i className={`${showPassword ? 'ri-eye-off-line' : 'ri-eye-line'} w-4 h-4 flex items-center justify-center`}></i>
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className={`w-full py-2 px-4 rounded-lg font-medium transition-colors cursor-pointer disabled:opacity-50 ${
                theme === 'dark'
                  ? 'bg-blue-600 hover:bg-blue-700 text-white'
                  : 'bg-blue-500 hover:bg-blue-600 text-white'
              }`}
            >
              {isLoading ? (
                <div className="flex items-center justify-center space-x-2">
                  <i className="ri-loader-4-line w-4 h-4 flex items-center justify-center animate-spin"></i>
                  <span>Entrando...</span>
                </div>
              ) : (
                'Entrar'
              )}
            </button>

          </form>
        ) : (
          <form onSubmit={handleRegister} className="p-6 space-y-4">
            <div className="grid grid-cols-1 gap-4">
              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Nome Completo *
                </label>
                <input
                  type="text"
                  value={registerData.name}
                  onChange={(e) => setRegisterData({...registerData, name: e.target.value})}
                  className={`w-full border rounded-lg px-3 py-2 text-sm ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                      : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
                  }`}
                  placeholder="Seu nome completo"
                  required
                  disabled={isLoading}
                />
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  E-mail *
                </label>
                <input
                  type="email"
                  value={registerData.email}
                  onChange={(e) => setRegisterData({...registerData, email: e.target.value})}
                  className={`w-full border rounded-lg px-3 py-2 text-sm ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                      : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
                  }`}
                  placeholder="seu@email.com"
                  required
                  disabled={isLoading}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={`block text-sm font-medium mb-2 ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    CRECI *
                  </label>
                  <input
                    type="text"
                    value={registerData.creci}
                    onChange={(e) => setRegisterData({...registerData, creci: e.target.value})}
                    className={`w-full border rounded-lg px-3 py-2 text-sm ${
                      theme === 'dark'
                        ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                        : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
                    }`}
                    placeholder="12345-F"
                    required
                    disabled={isLoading}
                  />
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-2 ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    Telefone *
                  </label>
                  <input
                    type="tel"
                    value={registerData.phone}
                    onChange={(e) => setRegisterData({...registerData, phone: e.target.value})}
                    className={`w-full border rounded-lg px-3 py-2 text-sm ${
                      theme === 'dark'
                        ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                        : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
                    }`}
                    placeholder="(11) 99999-9999"
                    required
                    disabled={isLoading}
                  />
                </div>
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Senha * (mín. 6 caracteres)
                </label>
                <div className="relative">
                  <input
                    type={showRegisterPassword ? 'text' : 'password'}
                    value={registerData.password}
                    onChange={(e) => setRegisterData({...registerData, password: e.target.value})}
                    className={`w-full border rounded-lg px-3 py-2 pr-10 text-sm ${
                      theme === 'dark'
                        ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                        : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
                    }`}
                    placeholder="Sua senha"
                    required
                    minLength={6}
                    disabled={isLoading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegisterPassword(!showRegisterPassword)}
                    className={`absolute right-3 top-1/2 transform -translate-y-1/2 ${
                      theme === 'dark' ? 'text-gray-400 hover:text-gray-300' : 'text-gray-500 hover:text-gray-700'
                    }`}
                    disabled={isLoading}
                  >
                    <i className={`${showRegisterPassword ? 'ri-eye-off-line' : 'ri-eye-line'} w-4 h-4 flex items-center justify-center`}></i>
                  </button>
                </div>
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Confirmar Senha *
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={registerData.confirmPassword}
                    onChange={(e) => setRegisterData({...registerData, confirmPassword: e.target.value})}
                    className={`w-full border rounded-lg px-3 py-2 pr-10 text-sm ${
                      theme === 'dark'
                        ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                        : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
                    }`}
                    placeholder="Confirme sua senha"
                    required
                    disabled={isLoading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className={`absolute right-3 top-1/2 transform -translate-y-1/2 ${
                      theme === 'dark' ? 'text-gray-400 hover:text-gray-300' : 'text-gray-500 hover:text-gray-700'
                    }`}
                    disabled={isLoading}
                  >
                    <i className={`${showConfirmPassword ? 'ri-eye-off-line' : 'ri-eye-line'} w-4 h-4 flex items-center justify-center`}></i>
                  </button>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className={`w-full py-2 px-4 rounded-lg font-medium transition-colors cursor-pointer disabled:opacity-50 ${
                theme === 'dark'
                  ? 'bg-green-600 hover:bg-green-700 text-white'
                  : 'bg-green-500 hover:bg-green-600 text-white'
              }`}
            >
              {isLoading ? (
                <div className="flex items-center justify-center space-x-2">
                  <i className="ri-loader-4-line w-4 h-4 flex items-center justify-center animate-spin"></i>
                  <span>Cadastrando...</span>
                </div>
              ) : (
                'Criar Conta'
              )}
            </button>

            <div className={`text-xs text-center ${
              theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
            }`}>
              <p>Ao se cadastrar, você poderá participar dos plantões da empresa.</p>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
