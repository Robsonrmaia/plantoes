'use client';

import { useState } from 'react';

interface HelpModalProps {
  userRole: 'admin' | 'agent' | 'observer';
  theme: 'dark' | 'light';
  onClose: () => void;
}

export default function HelpModal({ userRole, theme, onClose }: HelpModalProps) {
  const [activeStep, setActiveStep] = useState(0);

  const getHelpSteps = () => {
    if (userRole === 'agent') {
      return [
        {
          title: 'Bem-vindo ao Sistema!',
          content: (
            <div className="space-y-4">
              <p>Olá! Este é o Sistema de Gestão de Plantões. Vou te ajudar a começar!</p>
              <div className={`p-4 rounded-lg ${
                theme === 'dark' ? 'bg-blue-900/20 border border-blue-700' : 'bg-blue-50 border border-blue-200'
              }`}>
                <h4 className="font-semibold mb-2">O que você pode fazer:</h4>
                <ul className="space-y-1 text-sm">
                  <li>• Ver seus plantões agendados</li>
                  <li>• Solicitar trocas de horário</li>
                  <li>• Definir sua disponibilidade</li>
                  <li>• Receber sua escala por WhatsApp</li>
                </ul>
              </div>
            </div>
          ),
          icon: 'ri-hand-heart-line'
        },
        {
          title: 'Visualizando Seus Plantões',
          content: (
            <div className="space-y-4">
              <p>Na tela principal, você vê apenas <strong>seus plantões</strong>. Outros corretores não aparecem para você.</p>
              <div className="space-y-3">
                <div className="flex items-center space-x-3">
                  <div className="w-6 h-6 bg-blue-500 rounded flex items-center justify-center text-white text-xs font-bold">
                    V
                  </div>
                  <span>Cards azuis = Seus plantões</span>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="w-6 h-6 border-2 border-dashed border-gray-400 rounded flex items-center justify-center text-xs font-bold">
                    V
                  </div>
                  <span>Pontilhado = Horários vagos</span>
                </div>
              </div>
              <p className="text-sm text-gray-500">Clique em qualquer card para ver mais detalhes!</p>
            </div>
          ),
          icon: 'ri-calendar-check-line'
        },
        {
          title: 'Solicitando Trocas',
          content: (
            <div className="space-y-4">
              <p>Precisa trocar um plantão? É fácil!</p>
              <div className={`p-4 rounded-lg ${
                theme === 'dark' ? 'bg-orange-900/20 border border-orange-700' : 'bg-orange-50 border border-orange-200'
              }`}>
                <h4 className="font-semibold mb-2">Como fazer:</h4>
                <ol className="space-y-2 text-sm">
                  <li>1. Arraste seu card azul para outro horário vago</li>
                  <li>2. Confirme a solicitação na tela que aparecer</li>
                  <li>3. Aguarde a aprovação do administrador</li>
                  <li>4. Você será notificado da resposta</li>
                </ol>
              </div>
              <p className="text-sm">💡 <strong>Dica:</strong> Use o botão "Solicitar Troca" para ver outras opções!</p>
            </div>
          ),
          icon: 'ri-exchange-line'
        },
        {
          title: 'Definindo Disponibilidade',
          content: (
            <div className="space-y-4">
              <p>Ajude o sistema a criar escalas melhores informando sua disponibilidade:</p>
              <div className="space-y-3">
                <div className="flex items-center space-x-3">
                  <div className="w-4 h-4 bg-green-500 rounded-full"></div>
                  <span><strong>Verde:</strong> Prefiro este horário</span>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="w-4 h-4 bg-yellow-500 rounded-full"></div>
                  <span><strong>Amarelo:</strong> Posso trabalhar</span>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="w-4 h-4 bg-red-500 rounded-full"></div>
                  <span><strong>Vermelho:</strong> Não posso</span>
                </div>
              </div>
              <button className={`w-full p-3 rounded-lg border-2 border-dashed transition-colors ${
                theme === 'dark' 
                  ? 'border-green-600 text-green-400 hover:bg-green-900/20' 
                  : 'border-green-500 text-green-600 hover:bg-green-50'
              }`}>
                <i className="ri-calendar-check-line w-5 h-5 flex items-center justify-center mx-auto mb-1"></i>
                Clique em "Disponibilidade" no menu
              </button>
            </div>
          ),
          icon: 'ri-calendar-todo-line'
        },
        {
          title: 'Recebendo sua Escala',
          content: (
            <div className="space-y-4">
              <p>Mantenha-se organizado recebendo sua escala no WhatsApp!</p>
              <div className={`p-4 rounded-lg ${
                theme === 'dark' ? 'bg-green-900/20 border border-green-700' : 'bg-green-50 border border-green-200'
              }`}>
                <h4 className="font-semibold mb-2">Sua escala inclui:</h4>
                <ul className="space-y-1 text-sm">
                  <li>• Todos os seus plantões do mês</li>
                  <li>• Datas e horários organizados</li>
                  <li>• Informações importantes</li>
                  <li>• Lembretes úteis</li>
                </ul>
              </div>
              <button className={`w-full p-3 rounded-lg transition-colors ${
                theme === 'dark'
                  ? 'bg-green-600 hover:bg-green-700 text-white'
                  : 'bg-green-500 hover:bg-green-600 text-white'
              }`}>
                <i className="ri-whatsapp-line w-5 h-5 flex items-center justify-center mx-auto mb-1"></i>
                Clique em "Minha Escala" no menu
              </button>
            </div>
          ),
          icon: 'ri-whatsapp-line'
        },
        {
          title: 'Pronto para Começar!',
          content: (
            <div className="space-y-4">
              <p>Agora você já sabe usar o sistema! Lembre-se:</p>
              <div className={`p-4 rounded-lg ${
                theme === 'dark' ? 'bg-purple-900/20 border border-purple-700' : 'bg-purple-50 border border-purple-200'
              }`}>
                <h4 className="font-semibold mb-2">Dicas importantes:</h4>
                <ul className="space-y-1 text-sm">
                  <li>• Chegue 15 minutos antes do plantão</li>
                  <li>• Comunique problemas imediatamente</li>
                  <li>• Use as trocas com responsabilidade</li>
                  <li>• Mantenha sua disponibilidade atualizada</li>
                </ul>
              </div>
              <p className="text-center">
                <strong>Precisa de ajuda?</strong><br />
                Clique no botão "Ajuda" no menu a qualquer momento!
              </p>
            </div>
          ),
          icon: 'ri-check-line'
        }
      ];
    } else {
      return [
        {
          title: 'Sistema de Ajuda',
          content: (
            <div className="space-y-4">
              <p>Bem-vindo ao sistema de ajuda!</p>
              {userRole === 'admin' ? (
                <div className={`p-4 rounded-lg ${
                  theme === 'dark' ? 'bg-blue-900/20 border border-blue-700' : 'bg-blue-50 border border-blue-200'
                }`}>
                  <h4 className="font-semibold mb-2">Como administrador, você pode:</h4>
                  <ul className="space-y-1 text-sm">
                    <li>• Gerenciar todos os plantões</li>
                    <li>• Aprovar solicitações de troca</li>
                    <li>• Configurar locais e corretores</li>
                    <li>• Distribuir plantões automaticamente</li>
                    <li>• Gerar relatórios e compartilhar</li>
                  </ul>
                </div>
              ) : (
                <div className={`p-4 rounded-lg ${
                  theme === 'dark' ? 'bg-gray-700 border border-gray-600' : 'bg-gray-50 border border-gray-200'
                }`}>
                  <h4 className="font-semibold mb-2">Como observador, você pode:</h4>
                  <ul className="space-y-1 text-sm">
                    <li>• Visualizar todas as escalas</li>
                    <li>• Ver estatísticas completas</li>
                    <li>• Acessar relatórios</li>
                    <li>• Monitorar ocupação</li>
                  </ul>
                </div>
              )}
            </div>
          ),
          icon: 'ri-information-line'
        }
      ];
    }
  };

  const steps = getHelpSteps();
  const isLastStep = activeStep === steps.length - 1;
  const isFirstStep = activeStep === 0;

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
            <div className="flex items-center space-x-3">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                theme === 'dark' ? 'bg-blue-600' : 'bg-blue-500'
              }`}>
                <i className={`${steps[activeStep].icon} w-5 h-5 flex items-center justify-center text-white`}></i>
              </div>
              <div>
                <h3 className={`text-lg font-bold ${
                  theme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>
                  {steps[activeStep].title}
                </h3>
                <p className={`text-sm ${
                  theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                }`}>
                  Passo {activeStep + 1} de {steps.length}
                </p>
              </div>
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
        </div>

        <div className="p-6 overflow-y-auto max-h-[calc(90vh-200px)]">
          <div className={`text-sm leading-relaxed ${
            theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
          }`}>
            {steps[activeStep].content}
          </div>
        </div>

        <div className={`p-6 border-t ${
          theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
        }`}>
          <div className="flex justify-between items-center">
            <div className="flex space-x-2">
              {steps.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setActiveStep(index)}
                  className={`w-2 h-2 rounded-full transition-colors cursor-pointer ${
                    index === activeStep
                      ? theme === 'dark' ? 'bg-blue-500' : 'bg-blue-600'
                      : theme === 'dark' ? 'bg-gray-600' : 'bg-gray-300'
                  }`}
                />
              ))}
            </div>

            <div className="flex space-x-3">
              {!isFirstStep && (
                <button
                  onClick={() => setActiveStep(activeStep - 1)}
                  className={`px-4 py-2 border rounded-lg transition-colors cursor-pointer ${
                    theme === 'dark'
                      ? 'border-gray-600 text-gray-300 hover:bg-gray-700'
                      : 'border-gray-300 text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  Anterior
                </button>
              )}
              
              {isLastStep ? (
                <button
                  onClick={onClose}
                  className={`px-6 py-2 rounded-lg transition-colors cursor-pointer ${
                    theme === 'dark'
                      ? 'bg-green-600 hover:bg-green-700 text-white'
                      : 'bg-green-500 hover:bg-green-600 text-white'
                  }`}
                >
                  Começar a Usar!
                </button>
              ) : (
                <button
                  onClick={() => setActiveStep(activeStep + 1)}
                  className={`px-6 py-2 rounded-lg transition-colors cursor-pointer ${
                    theme === 'dark'
                      ? 'bg-blue-600 hover:bg-blue-700 text-white'
                      : 'bg-blue-500 hover:bg-blue-600 text-white'
                  }`}
                >
                  Próximo
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}