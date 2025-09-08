
'use client';

import { useState, useEffect } from 'react';

interface Shift {
  id: string;
  date: string;
  slot: string;
  capacity: number;
  assignments: any[];
  userAvailability?: 'prefer' | 'can' | 'cannot';
}

interface AvailabilityModalProps {
  currentPeriod: { month: number; year: number };
  shifts?: Shift[];
  onClose: () => void;
  onSave: (availabilityData: Record<string, 'prefer' | 'can' | 'cannot'>) => void;
  theme?: 'dark' | 'light';
}

export default function AvailabilityModal({
  currentPeriod,
  shifts = [],
  onClose,
  onSave,
  theme = 'dark',
}: AvailabilityModalProps) {
  const [availability, setAvailability] = useState<
    Record<string, 'prefer' | 'can' | 'cannot'>
  >({});
  const [bulkAction, setBulkAction] = useState<'prefer' | 'can' | 'cannot'>('can');

  /**
   * Initialise the availability map based on the incoming shifts.
   * If a shift already contains a `userAvailability`, we keep it,
   * otherwise we default to 'can'.
   */
  useEffect(() => {
    if (!shifts || shifts.length === 0) return;

    const initialAvailability: Record<string, 'prefer' | 'can' | 'cannot'> = {};
    shifts.forEach((shift) => {
      try {
        // Guard against unexpected values
        const value = shift.userAvailability;
        initialAvailability[shift.id] =
          value === 'prefer' || value === 'cannot' ? value : 'can';
      } catch {
        // In case shift data is malformed, fallback to 'can'
        initialAvailability[shift.id] = 'can';
      }
    });
    setAvailability(initialAvailability);
  }, [shifts]);

  const handleSave = () => {
    onSave(availability);
  };

  const applyBulkAction = () => {
    const newAvailability = { ...availability };
    Object.keys(newAvailability).forEach((key) => {
      newAvailability[key] = bulkAction;
    });
    setAvailability(newAvailability);
  };

  const monthNames = [
    'Janeiro',
    'Fevereiro',
    'Março',
    'Abril',
    'Maio',
    'Junho',
    'Julho',
    'Agosto',
    'Setembro',
    'Outubro',
    'Novembro',
    'Dezembro',
  ];

  const dayNames = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

  // Proteção contra shifts undefined ou vazio
  const safeShifts = shifts ?? [];
  const groupedShifts = safeShifts.reduce((acc, shift) => {
    const date = shift.date;
    if (!acc[date]) acc[date] = [];
    acc[date].push(shift);
    return acc;
  }, {} as Record<string, Shift[]>);

  const sortedDates = Object.keys(groupedShifts).sort();

  // Se não há plantões, mostrar mensagem
  if (safeShifts.length === 0) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <div
          className={`rounded-xl border w-full max-w-md ${
            theme === 'dark'
              ? 'bg-gray-800 border-gray-700'
              : 'bg-white border-gray-200'
          }`}
        >
          <div className="p-6 border-b border-gray-700">
            <div className="flex justify-between items-center">
              <h2
                className={`text-xl font-bold ${
                  theme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}
              >
                Definir Disponibilidade
              </h2>
              <button
                onClick={onClose}
                className={`hover:text-gray-300 cursor-pointer ${
                  theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                }`}
              >
                <i className="ri-close-line w-6 h-6 flex items-center justify-center"></i>
              </button>
            </div>
          </div>

          <div className="p-6 text-center">
            <i className="ri-calendar-line w-16 h-16 flex items-center justify-center text-gray-500 mx-auto mb-4"></i>
            <h3
              className={`text-lg font-semibold mb-2 ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}
            >
              Nenhum plantão disponível
            </h3>
            <p
              className={`text-sm ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}
            >
              Configure os períodos e locais para visualizar os plantões
              disponíveis.
            </p>
          </div>

          <div className="p-6 border-t border-gray-700 flex justify-end">
            <button
              onClick={onClose}
              className={`px-6 py-2 border rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                theme === 'dark'
                  ? 'border-gray-600 text-gray-300 hover:bg-gray-700'
                  : 'border-gray-300 text-gray-700 hover:bg-gray-50'
              }`}
            >
              Fechar
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div
        className={`rounded-xl border w-full max-w-4xl max-h-[80vh] overflow-hidden ${
          theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
        }`}
      >
        {/* Header */}
        <div
          className={`p-6 border-b ${
            theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
          }`}
        >
          <div className="flex justify-between items-center">
            <h2
              className={`text-xl font-bold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}
            >
              Definir Disponibilidade - {monthNames[currentPeriod.month - 1]}{' '}
              {currentPeriod.year}
            </h2>
            <button
              onClick={onClose}
              className={`hover:text-gray-300 cursor-pointer ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
              }`}
            >
              <i className="ri-close-line w-6 h-6 flex items-center justify-center"></i>
            </button>
          </div>

          <div className="flex items-center space-x-4 mt-4">
            <span className={theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}>
              Aplicar em lote:
            </span>
            <select
              value={bulkAction}
              onChange={(e) => setBulkAction(e.target.value as 'prefer' | 'can' | 'cannot')}
              className="border rounded-lg px-3 py-1 pr-8"
            >
              <option value="prefer">Prefiro</option>
              <option value="can">Posso</option>
              <option value="cannot">Não Posso</option>
            </select>
            <button
              onClick={applyBulkAction}
              className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-1 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Aplicar a Todos
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto max-h-[calc(80vh-200px)]">
          <div className="space-y-4">
            {sortedDates.map((date) => {
              const dayShifts = groupedShifts[date];
              const day = new Date(date).getDate();
              const dayName = dayNames[new Date(date).getDay()];

              return (
                <div
                  key={date}
                  className={`rounded-lg p-4 ${
                    theme === 'dark' ? 'bg-gray-700' : 'bg-gray-100'
                  }`}
                >
                  <h3
                    className={`font-semibold mb-3 ${
                      theme === 'dark' ? 'text-white' : 'text-gray-900'
                    }`}
                  >
                    {dayName}, {day}
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {dayShifts.map((shift) => (
                      <div
                        key={shift.id}
                        className={`flex items-center justify-between rounded-lg p-3 ${
                          theme === 'dark' ? 'bg-gray-600' : 'bg-gray-200'
                        }`}
                      >
                        <span
                          className={`text-sm ${
                            theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                          }`}
                        >
                          {shift.slot}
                        </span>
                        <div className="flex space-x-1">
                          {(['prefer', 'can', 'cannot'] as const).map((option) => {
                            const labels = {
                              prefer: 'Prefiro',
                              can: 'Posso',
                              cannot: 'Não Posso',
                            };
                            const currentAvailability = availability[shift.id] ?? 'can';

                            return (
                              <button
                                key={option}
                                onClick={() =>
                                  setAvailability((prev) => ({
                                    ...prev,
                                    [shift.id]: option,
                                  }))
                                }
                                className={`w-6 h-6 rounded-full cursor-pointer border-2 transition-all ${
                                  currentAvailability === option
                                    ? option === 'prefer'
                                      ? 'bg-green-500 border-green-500'
                                      : option === 'can'
                                      ? 'bg-yellow-500 border-yellow-500'
                                      : 'bg-red-500 border-red-500'
                                    : theme === 'dark'
                                      ? 'bg-gray-600 border-gray-500 hover:bg-gray-500'
                                      : 'bg-gray-300 border-gray-400 hover:bg-gray-400'
                                }`}
                                title={labels[option]}
                              />
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div
          className={`p-6 border-t flex justify-between items-center ${
            theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
          }`}
        >
          <div className="flex items-center space-x-4 text-sm">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              <span className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>
                Prefiro
              </span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
              <span className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>
                Posso
              </span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-red-500 rounded-full"></div>
              <span className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>
                Não Posso
              </span>
            </div>
          </div>

          <div className="flex space-x-3">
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
              onClick={handleSave}
              className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Salvar Disponibilidade
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
