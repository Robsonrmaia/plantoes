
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

interface SwapModalProps {
  shifts: Shift[];
  currentUserId: string;
  onClose: () => void;
  onCreateSwapRequest: (fromShiftId: string, toShiftId: string) => void;
  theme: 'dark' | 'light';
}

export default function SwapModal({ shifts, currentUserId, onClose, onCreateSwapRequest, theme }: SwapModalProps) {
  const [selectedFromShift, setSelectedFromShift] = useState<string>('');
  const [selectedToShift, setSelectedToShift] = useState<string>('');

  // Filtrar plantões onde o usuário está alocado
  const myShifts = shifts.filter(shift => 
    shift.assignments.some(assignment => assignment.isCurrentUser)
  );

  // Filtrar plantões disponíveis para troca (vagos ou com capacidade)
  const availableShifts = shifts.filter(shift => 
    shift.assignments.length < shift.capacity &&
    !shift.assignments.some(assignment => assignment.isCurrentUser)
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedFromShift || !selectedToShift) {
      alert('Selecione ambos os plantões para fazer a solicitação de troca.');
      return;
    }

    if (selectedFromShift === selectedToShift) {
      alert('Você não pode trocar um plantão por ele mesmo.');
      return;
    }

    onCreateSwapRequest(selectedFromShift, selectedToShift);
    onClose();
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const formatShiftDisplay = (shift: Shift) => {
    return `${formatDate(shift.date)} - ${shift.slot} (${shift.assignments.length}/${shift.capacity})`;
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className={`rounded-xl border w-full max-w-2xl ${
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
                Solicitar Troca de Plantão
              </h2>
              <p className={`text-sm mt-1 ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>
                Selecione o plantão que deseja trocar e para onde deseja ir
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

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div>
            <label className={`block text-sm font-medium mb-3 ${
              theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
            }`}>
              Plantão que você quer sair:
            </label>
            {myShifts.length === 0 ? (
              <p className={`text-sm p-4 rounded-lg ${
                theme === 'dark'
                  ? 'bg-gray-700 text-gray-400'
                  : 'bg-gray-100 text-gray-600'
              }`}>
                Você não possui plantões alocados no momento.
              </p>
            ) : (
              <div className="space-y-2">
                {myShifts.map(shift => (
                  <label key={shift.id} className="flex items-center space-x-3 cursor-pointer">
                    <input
                      type="radio"
                      name="fromShift"
                      value={shift.id}
                      checked={selectedFromShift === shift.id}
                      onChange={(e) => setSelectedFromShift(e.target.value)}
                      className={`w-4 h-4 ${
                        theme === 'dark'
                          ? 'text-blue-600 bg-gray-700 border-gray-600'
                          : 'text-blue-600 bg-white border-gray-300'
                      }`}
                    />
                    <span className={`text-sm ${
                      theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                    }`}>
                      {formatShiftDisplay(shift)}
                    </span>
                  </label>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className={`block text-sm font-medium mb-3 ${
              theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
            }`}>
              Plantão desejado (disponível):
            </label>
            {availableShifts.length === 0 ? (
              <p className={`text-sm p-4 rounded-lg ${
                theme === 'dark'
                  ? 'bg-gray-700 text-gray-400'
                  : 'bg-gray-100 text-gray-600'
              }`}>
                Não há plantões disponíveis para troca no momento.
              </p>
            ) : (
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {availableShifts.map(shift => (
                  <label key={shift.id} className="flex items-center space-x-3 cursor-pointer">
                    <input
                      type="radio"
                      name="toShift"
                      value={shift.id}
                      checked={selectedToShift === shift.id}
                      onChange={(e) => setSelectedToShift(e.target.value)}
                      className={`w-4 h-4 ${
                        theme === 'dark'
                          ? 'text-blue-600 bg-gray-700 border-gray-600'
                          : 'text-blue-600 bg-white border-gray-300'
                      }`}
                    />
                    <span className={`text-sm ${
                      theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                    }`}>
                      {formatShiftDisplay(shift)}
                    </span>
                  </label>
                ))}
              </div>
            )}
          </div>

          {selectedFromShift && selectedToShift && (
            <div className={`p-4 rounded-lg ${
              theme === 'dark'
                ? 'bg-blue-900/20 border border-blue-800'
                : 'bg-blue-50 border border-blue-200'
            }`}>
              <h4 className={`font-medium mb-2 ${
                theme === 'dark' ? 'text-blue-400' : 'text-blue-700'
              }`}>
                Resumo da Solicitação:
              </h4>
              <div className={`text-sm space-y-1 ${
                theme === 'dark' ? 'text-blue-300' : 'text-blue-600'
              }`}>
                <p>
                  <strong>Sair de:</strong> {formatShiftDisplay(myShifts.find(s => s.id === selectedFromShift)!)}
                </p>
                <p>
                  <strong>Ir para:</strong> {formatShiftDisplay(availableShifts.find(s => s.id === selectedToShift)!)}
                </p>
              </div>
            </div>
          )}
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
            disabled={!selectedFromShift || !selectedToShift || myShifts.length === 0 || availableShifts.length === 0}
            className={`px-6 py-2 rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              !selectedFromShift || !selectedToShift || myShifts.length === 0 || availableShifts.length === 0
                ? theme === 'dark'
                  ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                : theme === 'dark'
                  ? 'bg-orange-600 hover:bg-orange-700 text-white'
                  : 'bg-orange-500 hover:bg-orange-600 text-white'
            }`}
          >
            Enviar Solicitação
          </button>
        </div>
      </div>
    </div>
  );
}
