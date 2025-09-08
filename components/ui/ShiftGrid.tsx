
'use client';

import { useState, useEffect } from 'react';
import ShiftChip from './ShiftChip';
import CreatePeriodModal from './CreatePeriodModal';
import ShiftDetailsModal from './ShiftDetailsModal';
import AvailabilityModal from './AvailabilityModal';
import AutoDistributeModal from './AutoDistributeModal';
import SwapModal from './SwapModal';

interface ShiftGridProps {
  currentPeriod: { month: number; year: number };
  onPeriodChange: (period: { month: number; year: number }) => void;
  userRole: 'admin' | 'agent' | 'observer';
  theme: 'dark' | 'light';
  currentUser: string;
}

export default function ShiftGrid({
  currentPeriod,
  onPeriodChange,
  userRole,
  theme,
  currentUser
}: ShiftGridProps) {
  const [locations, setLocations] = useState<any[]>([]);
  const [shifts, setShifts] = useState<any>({});
  const [selectedShift, setSelectedShift] = useState<any>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showAvailabilityModal, setShowAvailabilityModal] = useState(false);
  const [showAutoDistributeModal, setShowAutoDistributeModal] = useState(false);
  const [showSwapModal, setShowSwapModal] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // CARREGAMENTO ULTRA SIMPLIFICADO E DIRETO
  const loadData = () => {
    console.log('📅 Carregando dados da escala...');
    
    try {
      setIsLoading(true);
      setError(null);

      // STEP 1: CARREGAR LOCAIS - GARANTIDO
      let loadedLocations = [];
      try {
        const savedLocations = localStorage.getItem('plantoes_shiftLocations');
        if (savedLocations) {
          loadedLocations = JSON.parse(savedLocations);
        }
        
        // VERIFICAR SE LOCAIS SÃO VÁLIDOS
        if (!Array.isArray(loadedLocations) || loadedLocations.length === 0) {
          console.log('📍 Criando locais padrão...');
          loadedLocations = [
            {
              id: 'loc_escritorio',
              name: 'Escritório Principal',
              periods: { morning: true, afternoon: true, night: false },
              capacity: 2,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            },
            {
              id: 'loc_shopping',
              name: 'Plantão Shopping',
              periods: { morning: true, afternoon: true, night: true },
              capacity: 1,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()  
            }
          ];
          localStorage.setItem('plantoes_shiftLocations', JSON.stringify(loadedLocations));
        }
        
        setLocations(loadedLocations);
        console.log('✅ Locais carregados:', loadedLocations.length);
        
      } catch (locationError) {
        console.error('❌ Erro ao carregar locais:', locationError);
        throw new Error('Falha ao carregar locais');
      }

      // STEP 2: CARREGAR PLANTÕES
      const loadedShifts: any = {};
      
      for (const location of loadedLocations) {
        const shiftsKey = `plantoes_shifts_${location.id}_${currentPeriod.month}_${currentPeriod.year}`;
        
        try {
          const savedShifts = localStorage.getItem(shiftsKey);
          if (savedShifts) {
            const parsedShifts = JSON.parse(savedShifts);
            
            // VALIDAR ESTRUTURA
            const validatedShifts: any = {};
            Object.keys(parsedShifts).forEach(shiftKey => {
              const shift = parsedShifts[shiftKey];
              validatedShifts[shiftKey] = {
                assignments: Array.isArray(shift?.assignments) ? shift.assignments : [],
                capacity: typeof shift?.capacity === 'number' ? shift.capacity : location.capacity,
                updated_at: shift?.updated_at || new Date().toISOString()
              };
            });
            
            loadedShifts[location.id] = validatedShifts;
          } else {
            loadedShifts[location.id] = {};
          }
        } catch (parseError) {
          console.error(`Erro ao parsear plantões de ${location.name}:`, parseError);
          loadedShifts[location.id] = {};
        }
      }
      
      setShifts(loadedShifts);
      console.log('✅ Plantões carregados');
      
      setIsLoading(false);
      console.log('✅ CARREGAMENTO CONCLUÍDO');

    } catch (criticalError) {
      console.error('💥 ERRO CRÍTICO:', criticalError);
      setError(`Erro: ${criticalError.message}`);
      setIsLoading(false);
    }
  };

  // EFFECT SIMPLIFICADO
  useEffect(() => {
    const timer = setTimeout(loadData, 200);
    
    // TIMEOUT DE SEGURANÇA
    const safetyTimer = setTimeout(() => {
      if (isLoading) {
        console.warn('⚠️ TIMEOUT: Forçando fim do loading');
        setIsLoading(false);
        setError('Timeout no carregamento');
      }
    }, 8000);

    return () => {
      clearTimeout(timer);
      clearTimeout(safetyTimer);
    };
  }, [currentPeriod.month, currentPeriod.year]);

  // LOADING SIMPLIFICADO
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
          <h3 className={`text-lg font-medium ${
            theme === 'dark' ? 'text-white' : 'text-gray-900'
          }`}>
            Carregando Escala
          </h3>
          <p className={`text-sm ${
            theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
          }`}>
            {currentPeriod.month}/{currentPeriod.year}
          </p>
          
          <button
            onClick={() => {
              setIsLoading(false);
              setError(null);
              setTimeout(loadData, 500);
            }}
            className={`px-4 py-2 text-xs rounded-lg border transition-colors cursor-pointer ${
              theme === 'dark'
                ? 'border-gray-600 text-gray-400 hover:text-white'
                : 'border-gray-300 text-gray-600 hover:text-gray-900'
            }`}
          >
            Cancelar
          </button>
        </div>
      </div>
    );
  }

  // ERRO SIMPLIFICADO
  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center space-y-4 max-w-md">
          <div className="text-red-500 text-5xl">⚠️</div>
          <h3 className={`text-lg font-medium ${
            theme === 'dark' ? 'text-white' : 'text-gray-900'
          }`}>
            Erro no Sistema
          </h3>
          <p className={`text-sm ${
            theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
          }`}>
            {error}
          </p>
          
          <div className="space-y-2">
            <button
              onClick={() => {
                setError(null);
                loadData();
              }}
              className="w-full px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors cursor-pointer"
            >
              🔄 Tentar Novamente
            </button>
            
            <button
              onClick={() => {
                localStorage.clear();
                window.location.reload();
              }}
              className={`w-full px-4 py-2 border rounded-lg transition-colors cursor-pointer ${
                theme === 'dark'
                  ? 'border-gray-600 text-gray-400 hover:text-white'
                  : 'border-gray-300 text-gray-600 hover:text-gray-900'
              }`}
            >
              🗑️ Limpar e Recarregar
            </button>
          </div>
        </div>
      </div>
    );
  }

  // RESTO DO COMPONENTE INALTERADO
  const monthNames = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  const getDaysInMonth = (month: number, year: number) => {
    return new Date(year, month, 0).getDate();
  };

  const getFirstDayOfWeek = (month: number, year: number) => {
    const firstDay = new Date(year, month - 1, 1).getDay();
    return firstDay === 0 ? 6 : firstDay - 1;
  };

  const daysInMonth = getDaysInMonth(currentPeriod.month, currentPeriod.year);
  const firstDayOfWeek = getFirstDayOfWeek(currentPeriod.month, currentPeriod.year);
  const weekDays = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

  const handlePrevMonth = () => {
    const newMonth = currentPeriod.month === 1 ? 12 : currentPeriod.month - 1;
    const newYear = currentPeriod.month === 1 ? currentPeriod.year - 1 : currentPeriod.year;
    onPeriodChange({ month: newMonth, year: newYear });
  };

  const handleNextMonth = () => {
    const newMonth = currentPeriod.month === 12 ? 1 : currentPeriod.month + 1;
    const newYear = currentPeriod.month === 12 ? currentPeriod.year + 1 : currentPeriod.year;
    onPeriodChange({ month: newMonth, year: newYear });
  };

  const handleShiftClick = (locationId: string, day: number, period: string) => {
    const shiftKey = `${day}_${period}`;
    const locationShifts = shifts[locationId] || {};
    const existingShift = locationShifts[shiftKey];
    
    const location = locations.find(loc => loc.id === locationId);
    
    setSelectedShift({
      locationId,
      locationName: location?.name || 'Local',
      day,
      period,
      date: `${currentPeriod.year}-${String(currentPeriod.month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
      assignments: existingShift?.assignments || [],
      capacity: location?.capacity || 1
    });
    
    setShowDetailsModal(true);
  };

  const handleSaveShift = (shiftData: any) => {
    try {
      console.log('💾 Salvando plantão:', shiftData);
      
      const locationShifts = { ...shifts[shiftData.locationId] };
      const shiftKey = `${shiftData.day}_${shiftData.period}`;
      
      locationShifts[shiftKey] = {
        assignments: shiftData.assignments,
        capacity: shiftData.capacity,
        updated_at: new Date().toISOString()
      };
      
      const updatedShifts = {
        ...shifts,
        [shiftData.locationId]: locationShifts
      };
      
      setShifts(updatedShifts);
      
      const shiftsKey = `plantoes_shifts_${shiftData.locationId}_${currentPeriod.month}_${currentPeriod.year}`;
      localStorage.setItem(shiftsKey, JSON.stringify(locationShifts));
      
      console.log('✅ Plantão salvo');
      
    } catch (error) {
      console.error('❌ Erro ao salvar:', error);
      alert('Erro ao salvar plantão.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={handlePrevMonth}
            className={`p-2 rounded-lg transition-colors cursor-pointer ${
              theme === 'dark'
                ? 'hover:bg-gray-700 text-gray-400 hover:text-white'
                : 'hover:bg-gray-100 text-gray-600 hover:text-gray-900'
            }`}
          >
            <i className="ri-arrow-left-line w-5 h-5 flex items-center justify-center"></i>
          </button>
          
          <h2 className={`text-2xl font-bold ${
            theme === 'dark' ? 'text-white' : 'text-gray-900'
          }`}>
            {monthNames[currentPeriod.month - 1]} {currentPeriod.year}
          </h2>
          
          <button
            onClick={handleNextMonth}
            className={`p-2 rounded-lg transition-colors cursor-pointer ${
              theme === 'dark'
                ? 'hover:bg-gray-700 text-gray-400 hover:text-white'
                : 'hover:bg-gray-100 text-gray-600 hover:text-gray-900'
            }`}
          >
            <i className="ri-arrow-right-line w-5 h-5 flex items-center justify-center"></i>
          </button>
        </div>

        <div className="flex items-center space-x-2">
          {userRole === 'admin' && (
            <>
              <button
                onClick={() => setShowCreateModal(true)}
                className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium transition-colors cursor-pointer"
              >
                <i className="ri-add-line w-4 h-4 flex items-center justify-center mr-1"></i>
                Novo Período
              </button>
              
              <button
                onClick={() => setShowAutoDistributeModal(true)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors cursor-pointer"
              >
                <i className="ri-shuffle-line w-4 h-4 flex items-center justify-center mr-1"></i>
                Auto Distribuir
              </button>
            </>
          )}

          {userRole === 'agent' && (
            <>
              <button
                onClick={() => setShowAvailabilityModal(true)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors cursor-pointer"
              >
                <i className="ri-calendar-check-line w-4 h-4 flex items-center justify-center mr-1"></i>
                Disponibilidade
              </button>
              
              <button
                onClick={() => setShowSwapModal(true)}
                className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg text-sm font-medium transition-colors cursor-pointer"
              >
                <i className="ri-exchange-line w-4 h-4 flex items-center justify-center mr-1"></i>
                Trocar
              </button>
            </>
          )}
        </div>
      </div>

      {/* Grade por local */}
      {locations.map(location => (
        <div key={location.id} className={`border rounded-lg overflow-hidden ${
          theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
        }`}>
          <div className={`px-4 py-3 border-b ${
            theme === 'dark' 
              ? 'bg-gray-800 border-gray-700' 
              : 'bg-gray-50 border-gray-200'
          }`}>
            <h3 className={`text-lg font-semibold ${
              theme === 'dark' ? 'text-white' : 'text-gray-900'
            }`}>
              {location.name}
            </h3>
            <p className={`text-sm ${
              theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
            }`}>
              Capacidade: {location.capacity} pessoa(s) por turno
            </p>
          </div>

          <div className={`${theme === 'dark' ? 'bg-gray-800' : 'bg-white'}`}>
            {/* Cabeçalho dos dias */}
            <div className="grid grid-cols-7 gap-px">
              {weekDays.map(day => (
                <div
                  key={day}
                  className={`p-2 text-center text-sm font-medium ${
                    theme === 'dark' 
                      ? 'bg-gray-700 text-gray-300' 
                      : 'bg-gray-100 text-gray-700'
                  }`}
                >
                  {day}
                </div>
              ))}
            </div>

            {/* Grade de dias */}
            <div className="grid grid-cols-7 gap-px">
              {/* Espaços em branco */}
              {Array.from({ length: firstDayOfWeek }, (_, index) => (
                <div
                  key={`empty-${index}`}
                  className={`h-32 ${
                    theme === 'dark' ? 'bg-gray-800' : 'bg-gray-50'
                  }`}
                />
              ))}

              {/* Dias do mês */}
              {Array.from({ length: daysInMonth }, (_, index) => {
                const day = index + 1;
                const date = new Date(currentPeriod.year, currentPeriod.month - 1, day);
                const isToday = date.toDateString() === new Date().toDateString();
                const isPast = date < new Date() && !isToday;

                return (
                  <div
                    key={day}
                    className={`h-32 border-l border-t ${
                      theme === 'dark' 
                        ? 'bg-gray-800 border-gray-700' 
                        : 'bg-white border-gray-200'
                    } ${isToday ? 'ring-2 ring-blue-500' : ''}`}
                  >
                    <div className={`p-1 text-sm font-medium ${
                      isToday
                        ? 'text-blue-600'
                        : isPast
                          ? theme === 'dark' ? 'text-gray-500' : 'text-gray-400'
                          : theme === 'dark' ? 'text-white' : 'text-gray-900'
                    }`}>
                      {day}
                    </div>

                    <div className="space-y-1 px-1">
                      {location.periods.morning && (
                        <ShiftChip
                          period="morning"
                          assignments={shifts[location.id]?.[`${day}_morning`]?.assignments || []}
                          capacity={location.capacity}
                          theme={theme}
                          onClick={() => handleShiftClick(location.id, day, 'morning')}
                          isPast={isPast}
                          userRole={userRole}
                        />
                      )}
                      
                      {location.periods.afternoon && (
                        <ShiftChip
                          period="afternoon"
                          assignments={shifts[location.id]?.[`${day}_afternoon`]?.assignments || []}
                          capacity={location.capacity}
                          theme={theme}
                          onClick={() => handleShiftClick(location.id, day, 'afternoon')}
                          isPast={isPast}
                          userRole={userRole}
                        />
                      )}
                      
                      {location.periods.night && (
                        <ShiftChip
                          period="night"
                          assignments={shifts[location.id]?.[`${day}_night`]?.assignments || []}
                          capacity={location.capacity}
                          theme={theme}
                          onClick={() => handleShiftClick(location.id, day, 'night')}
                          isPast={isPast}
                          userRole={userRole}
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ))}

      {/* Modais */}
      {showCreateModal && (
        <CreatePeriodModal
          onClose={() => setShowCreateModal(false)}
          onSave={() => {
            setShowCreateModal(false);
            loadData();
          }}
          theme={theme}
          currentPeriod={currentPeriod}
        />
      )}

      {showDetailsModal && selectedShift && (
        <ShiftDetailsModal
          shift={selectedShift}
          onClose={() => setShowDetailsModal(false)}
          onSave={handleSaveShift}
          theme={theme}
          userRole={userRole}
          currentUser={currentUser}
        />
      )}

      {showAvailabilityModal && (
        <AvailabilityModal
          onClose={() => setShowAvailabilityModal(false)}
          onSave={() => setShowAvailabilityModal(false)}
          theme={theme}
          currentPeriod={currentPeriod}
          locations={locations}
          currentUser={currentUser}
        />
      )}

      {showAutoDistributeModal && (
        <AutoDistributeModal
          onClose={() => setShowAutoDistributeModal(false)}
          onSave={() => {
            setShowAutoDistributeModal(false);
            loadData();
          }}
          theme={theme}
          currentPeriod={currentPeriod}
          locations={locations}
        />
      )}

      {showSwapModal && (
        <SwapModal
          onClose={() => setShowSwapModal(false)}
          onSave={() => setShowSwapModal(false)}
          theme={theme}
          currentPeriod={currentPeriod}
          locations={locations}
          shifts={shifts}
          currentUser={currentUser}
        />
      )}
    </div>
  );
}
