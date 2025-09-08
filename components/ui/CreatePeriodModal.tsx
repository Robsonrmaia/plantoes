
'use client';

import { useState, useEffect } from 'react';

interface Location {
  id: string;
  name: string;
  periods: {
    morning: boolean;
    afternoon: boolean;
    night: boolean;
  };
}

interface CreatePeriodModalProps {
  onClose: () => void;
  onSave: (periodData: { month: number; year: number; template?: string; locationId: string; capacitySettings: { morning: number; afternoon: number; night: number } }) => void;
}

export default function CreatePeriodModal({ onClose, onSave }: CreatePeriodModalProps) {
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(2025);
  const [selectedLocation, setSelectedLocation] = useState('');
  const [template, setTemplate] = useState('blank');
  const [isCreating, setIsCreating] = useState(false);
  const [locations, setLocations] = useState<Location[]>([]);
  const [capacitySettings, setCapacitySettings] = useState({
    morning: 2,
    afternoon: 2,
    night: 2
  });

  const monthNames = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  useEffect(() => {
    // Carregar locais salvos
    const savedLocations = localStorage.getItem('shiftLocations');
    if (savedLocations) {
      const parsedLocations = JSON.parse(savedLocations);
      setLocations(parsedLocations);
      if (parsedLocations.length > 0) {
        setSelectedLocation(parsedLocations[0].id);
      }
    }
  }, []);

  const selectedLocationData = locations.find(loc => loc.id === selectedLocation);

  const handleCreate = async () => {
    if (!selectedLocation) {
      alert('Por favor, selecione um local para o plantão');
      return;
    }

    setIsCreating(true);
    
    // Simulate API call delay
    setTimeout(() => {
      onSave({
        month: selectedMonth,
        year: selectedYear,
        template,
        locationId: selectedLocation,
        capacitySettings
      });
      setIsCreating(false);
    }, 1000);
  };

  const templateOptions = [
    { value: 'blank', label: 'Escala em Branco', description: 'Começar com uma escala completamente vazia' },
    { value: 'copy-previous', label: 'Copiar Período Anterior', description: 'Copiar a estrutura do período anterior' },
    { value: 'auto-distribute', label: 'Distribuição Automática', description: 'Distribuir automaticamente baseado na disponibilidade' }
  ];

  const getAvailablePeriods = () => {
    if (!selectedLocationData) return [];
    const periods = [];
    if (selectedLocationData.periods.morning) periods.push({ key: 'morning', label: 'Manhã' });
    if (selectedLocationData.periods.afternoon) periods.push({ key: 'afternoon', label: 'Tarde' });
    if (selectedLocationData.periods.night) periods.push({ key: 'night', label: 'Noite' });
    return periods;
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-xl border border-gray-700 w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-700">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-bold text-white">
              Criar Novo Período
            </h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-white cursor-pointer"
            >
              <i className="ri-close-line w-6 h-6 flex items-center justify-center"></i>
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Local do Plantão
            </label>
            {locations.length === 0 ? (
              <div className="bg-yellow-900/50 border border-yellow-600 rounded-lg p-3">
                <p className="text-yellow-300 text-sm">
                  Nenhum local cadastrado. Configure os locais primeiro nas configurações.
                </p>
              </div>
            ) : (
              <select
                value={selectedLocation}
                onChange={(e) => setSelectedLocation(e.target.value)}
                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white pr-8"
              >
                <option value="">Selecione um local</option>
                {locations.map(location => (
                  <option key={location.id} value={location.id}>{location.name}</option>
                ))}
              </select>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Mês
              </label>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white pr-8"
              >
                {monthNames.map((month, index) => (
                  <option key={index} value={index + 1}>{month}</option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Ano
              </label>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white pr-8"
              >
                {[2025, 2026, 2027, 2028].map(year => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </select>
            </div>
          </div>

          {selectedLocationData && (
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-3">
                Capacidade por Período
              </label>
              <div className="space-y-3">
                {getAvailablePeriods().map(period => (
                  <div key={period.key} className="flex items-center justify-between">
                    <span className="text-gray-300">{period.label}</span>
                    <select
                      value={capacitySettings[period.key as keyof typeof capacitySettings]}
                      onChange={(e) => setCapacitySettings({
                        ...capacitySettings,
                        [period.key]: parseInt(e.target.value)
                      })}
                      className="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white pr-8"
                    >
                      <option value={1}>1 corretor</option>
                      <option value={2}>2 corretores</option>
                      <option value={3}>3 corretores</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-3">
              Modelo de Criação
            </label>
            <div className="space-y-3">
              {templateOptions.map(option => (
                <label key={option.value} className="flex items-start space-x-3 cursor-pointer">
                  <input
                    type="radio"
                    name="template"
                    value={option.value}
                    checked={template === option.value}
                    onChange={(e) => setTemplate(e.target.value)}
                    className="mt-1 text-blue-600 bg-gray-700 border-gray-600 focus:ring-blue-500"
                  />
                  <div>
                    <div className="text-white font-medium">{option.label}</div>
                    <div className="text-sm text-gray-400">{option.description}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {selectedLocationData && (
            <div className="bg-gray-700 rounded-lg p-4">
              <div className="flex items-center space-x-2 text-blue-400 mb-2">
                <i className="ri-information-line w-4 h-4 flex items-center justify-center"></i>
                <span className="text-sm font-medium">Informações do Período</span>
              </div>
              <div className="text-sm text-gray-300 space-y-1">
                <p><strong>Local:</strong> {selectedLocationData.name}</p>
                <p><strong>Período:</strong> {monthNames[selectedMonth - 1]} {selectedYear}</p>
                <p><strong>Dias no mês:</strong> {new Date(selectedYear, selectedMonth, 0).getDate()} dias</p>
                <p><strong>Períodos ativos:</strong> {getAvailablePeriods().map(p => p.label).join(', ')}</p>
                <p><strong>Total de plantões:</strong> {new Date(selectedYear, selectedMonth, 0).getDate() * getAvailablePeriods().length} plantões</p>
              </div>
            </div>
          )}
        </div>

        <div className="p-6 border-t border-gray-700 flex justify-end space-x-3">
          <button
            onClick={onClose}
            disabled={isCreating}
            className="px-6 py-2 border border-gray-600 text-gray-300 rounded-lg hover:bg-gray-700 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            onClick={handleCreate}
            disabled={isCreating || !selectedLocation || locations.length === 0}
            className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50 flex items-center space-x-2"
          >
            {isCreating && (
              <i className="ri-loader-4-line w-4 h-4 flex items-center justify-center animate-spin"></i>
            )}
            <span>{isCreating ? 'Criando...' : 'Criar Período'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
