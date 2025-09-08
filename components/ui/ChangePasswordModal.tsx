
'use client';

import { useState } from 'react';

interface ChangePasswordModalProps {
  onClose: () => void;
  onSave: (passwordData: { currentPassword: string; newPassword: string; confirmPassword: string }) => void;
  theme: 'dark' | 'light';
}

export default function ChangePasswordModal({ onClose, onSave, theme }: ChangePasswordModalProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const validateForm = () => {
    const newErrors: string[] = [];

    if (!currentPassword.trim()) {
      newErrors.push('Senha atual é obrigatória');
    }

    if (!newPassword.trim()) {
      newErrors.push('Nova senha é obrigatória');
    } else if (newPassword.length < 6) {
      newErrors.push('Nova senha deve ter pelo menos 6 caracteres');
    }

    if (!confirmPassword.trim()) {
      newErrors.push('Confirmação de senha é obrigatória');
    } else if (newPassword !== confirmPassword) {
      newErrors.push('Nova senha e confirmação não coincidem');
    }

    if (currentPassword === newPassword) {
      newErrors.push('A nova senha deve ser diferente da atual');
    }

    setErrors(newErrors);
    return newErrors.length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (validateForm()) {
      onSave({
        currentPassword,
        newPassword,
        confirmPassword
      });
      
      // Limpar formulário
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setErrors([]);
    }
  };

  const generateRandomPassword = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
    let password = '';
    for (let i = 0; i < 12; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setNewPassword(password);
    setConfirmPassword(password);
    setErrors([]);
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
          <div className="flex justify-between items-center">
            <div>
              <h2 className={`text-xl font-bold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>
                Alterar Senha
              </h2>
              <p className={`text-sm mt-1 ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>
                Mantenha sua conta segura
              </p>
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

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {errors.length > 0 && (
            <div className={`p-3 rounded-lg border ${
              theme === 'dark'
                ? 'bg-red-900/20 border-red-800 text-red-400'
                : 'bg-red-50 border-red-200 text-red-600'
            }`}>
              <div className="flex items-start space-x-2">
                <i className="ri-error-warning-line w-4 h-4 flex items-center justify-center mt-0.5"></i>
                <div className="text-sm">
                  <ul className="list-disc list-inside space-y-1">
                    {errors.map((error, index) => (
                      <li key={index}>{error}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          <div>
            <label className={`block text-sm font-medium mb-2 ${
              theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
            }`}>
              Senha Atual *
            </label>
            <div className="relative">
              <input
                type={showCurrentPassword ? 'text' : 'password'}
                value={currentPassword}
                onChange={(e) => {
                  setCurrentPassword(e.target.value);
                  setErrors([]);
                }}
                placeholder="Digite sua senha atual"
                className={`w-full border rounded-lg px-3 py-2 pr-10 text-sm ${
                  theme === 'dark'
                    ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                    : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
                }`}
                required
              />
              <button
                type="button"
                onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                className={`absolute right-3 top-1/2 transform -translate-y-1/2 ${
                  theme === 'dark' ? 'text-gray-400 hover:text-gray-300' : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                <i className={`${showCurrentPassword ? 'ri-eye-off-line' : 'ri-eye-line'} w-4 h-4 flex items-center justify-center`}></i>
              </button>
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-2">
              <label className={`text-sm font-medium ${
                theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
              }`}>
                Nova Senha *
              </label>
              <button
                type="button"
                onClick={generateRandomPassword}
                className={`text-xs px-2 py-1 rounded transition-colors cursor-pointer ${
                  theme === 'dark'
                    ? 'text-blue-400 hover:text-blue-300 hover:bg-gray-700'
                    : 'text-blue-600 hover:text-blue-700 hover:bg-gray-100'
                }`}
              >
                Gerar Aleatória
              </button>
            </div>
            <div className="relative">
              <input
                type={showNewPassword ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  setErrors([]);
                }}
                placeholder="Digite a nova senha (mín. 6 caracteres)"
                className={`w-full border rounded-lg px-3 py-2 pr-10 text-sm ${
                  theme === 'dark'
                    ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                    : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
                }`}
                required
                minLength={6}
              />
              <button
                type="button"
                onClick={() => setShowNewPassword(!showNewPassword)}
                className={`absolute right-3 top-1/2 transform -translate-y-1/2 ${
                  theme === 'dark' ? 'text-gray-400 hover:text-gray-300' : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                <i className={`${showNewPassword ? 'ri-eye-off-line' : 'ri-eye-line'} w-4 h-4 flex items-center justify-center`}></i>
              </button>
            </div>
          </div>

          <div>
            <label className={`block text-sm font-medium mb-2 ${
              theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
            }`}>
              Confirmar Nova Senha *
            </label>
            <div className="relative">
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  setErrors([]);
                }}
                placeholder="Digite novamente a nova senha"
                className={`w-full border rounded-lg px-3 py-2 pr-10 text-sm ${
                  theme === 'dark'
                    ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                    : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
                }`}
                required
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className={`absolute right-3 top-1/2 transform -translate-y-1/2 ${
                  theme === 'dark' ? 'text-gray-400 hover:text-gray-300' : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                <i className={`${showConfirmPassword ? 'ri-eye-off-line' : 'ri-eye-line'} w-4 h-4 flex items-center justify-center`}></i>
              </button>
            </div>
          </div>

          <div className={`p-3 rounded-lg ${
            theme === 'dark'
              ? 'bg-blue-900/20 border border-blue-800'
              : 'bg-blue-50 border border-blue-200'
          }`}>
            <div className="flex items-center space-x-2 mb-2">
              <i className={`ri-shield-check-line w-4 h-4 flex items-center justify-center ${
                theme === 'dark' ? 'text-blue-400' : 'text-blue-600'
              }`}></i>
              <span className={`text-sm font-medium ${
                theme === 'dark' ? 'text-blue-400' : 'text-blue-700'
              }`}>
                Dicas de Segurança:
              </span>
            </div>
            <ul className={`text-xs space-y-1 ${
              theme === 'dark' ? 'text-blue-300' : 'text-blue-600'
            }`}>
              <li>• Use pelo menos 6 caracteres</li>
              <li>• Combine letras, números e símbolos</li>
              <li>• Evite informações pessoais</li>
              <li>• Não compartilhe sua senha</li>
            </ul>
          </div>
        </form>

        <div className={`p-6 border-t flex justify-between ${
          theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
        }`}>
          <button
            onClick={onClose}
            className={`px-6 py-2 border rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              theme === 'dark'
                ? 'border-gray-600 text-gray-300 hover:bg-gray-700'
                : 'border-gray-300 text-gray-700 hover:bg-gray-50'
            }`}
          >
            Cancelar
          </button>
          <button
            onClick={handleSubmit}
            disabled={!currentPassword.trim() || !newPassword.trim() || !confirmPassword.trim()}
            className={`px-6 py-2 rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              !currentPassword.trim() || !newPassword.trim() || !confirmPassword.trim()
                ? theme === 'dark'
                  ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                : theme === 'dark'
                  ? 'bg-green-600 hover:bg-green-700 text-white'
                  : 'bg-green-500 hover:bg-green-600 text-white'
            }`}
          >
            Alterar Senha
          </button>
        </div>
      </div>
    </div>
  );
}
