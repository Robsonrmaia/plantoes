
'use client';

interface Assignment {
  id: string;
  name: string;
  user_id?: string;
  is_current_user?: boolean;
}

interface ShiftChipProps {
  period: 'morning' | 'afternoon' | 'night';
  assignments: Assignment[];
  capacity: number;
  theme: 'dark' | 'light';
  onClick: () => void;
  isPast: boolean;
  userRole: 'admin' | 'agent' | 'observer';
}

export default function ShiftChip({ 
  period, 
  assignments = [], // VALOR PADRÃO GARANTIDO
  capacity, 
  theme, 
  onClick, 
  isPast, 
  userRole 
}: ShiftChipProps) {
  // VERIFICAÇÃO DE SEGURANÇA RIGOROSA
  const safeAssignments = Array.isArray(assignments) ? assignments : [];
  const assignedCount = safeAssignments.length;
  const hasSpaces = assignedCount < capacity;
  
  // DEFINIR TEXTOS DOS PERÍODOS
  const periodLabels = {
    morning: 'Manhã',
    afternoon: 'Tarde', 
    night: 'Noite'
  };

  // DEFINIR ÍCONES DOS PERÍODOS
  const periodIcons = {
    morning: 'ri-sun-line',
    afternoon: 'ri-sun-cloudy-line',
    night: 'ri-moon-line'
  };

  // CORES BASEADAS NO STATUS E PERÍODO
  const getChipColor = () => {
    if (isPast) {
      return theme === 'dark' 
        ? 'bg-gray-700 text-gray-500 border-gray-600' 
        : 'bg-gray-100 text-gray-400 border-gray-200';
    }
    
    if (assignedCount === 0) {
      return theme === 'dark'
        ? 'bg-gray-800 text-gray-300 border-gray-600 hover:bg-gray-700'
        : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50';
    }
    
    if (assignedCount >= capacity) {
      return theme === 'dark'
        ? 'bg-green-900 text-green-200 border-green-700'
        : 'bg-green-100 text-green-800 border-green-300';
    }
    
    return theme === 'dark'
      ? 'bg-yellow-900 text-yellow-200 border-yellow-700'
      : 'bg-yellow-100 text-yellow-800 border-yellow-300';
  };

  return (
    <div
      onClick={userRole !== 'observer' && !isPast ? onClick : undefined}
      className={`text-xs p-2 rounded border transition-all cursor-pointer ${getChipColor()} ${
        userRole === 'observer' || isPast ? 'cursor-default' : 'cursor-pointer'
      }`}
      title={`${periodLabels[period]} - ${assignedCount}/${capacity} pessoa(s)`}
    >
      <div className="flex items-center justify-between space-x-1">
        <div className="flex items-center space-x-1">
          <i className={`${periodIcons[period]} w-3 h-3 flex items-center justify-center`}></i>
          <span className="font-medium">{periodLabels[period]}</span>
        </div>
        
        <div className="flex items-center space-x-1">
          <span className={`px-1 py-0.5 rounded text-xs ${
            assignedCount >= capacity
              ? theme === 'dark' ? 'bg-green-800 text-green-200' : 'bg-green-200 text-green-800'
              : assignedCount > 0
                ? theme === 'dark' ? 'bg-yellow-800 text-yellow-200' : 'bg-yellow-200 text-yellow-800'
                : theme === 'dark' ? 'bg-gray-700 text-gray-300' : 'bg-gray-200 text-gray-600'
          }`}>
            {assignedCount}/{capacity}
          </span>
        </div>
      </div>

      {/* MOSTRAR NOMES DOS DESIGNADOS SE HOUVER */}
      {safeAssignments.length > 0 && (
        <div className="mt-1 space-y-0.5">
          {safeAssignments.slice(0, 2).map((assignment, index) => (
            <div
              key={assignment.id || index}
              className={`text-xs truncate ${
                assignment.is_current_user
                  ? theme === 'dark' ? 'text-blue-300 font-medium' : 'text-blue-700 font-medium'
                  : theme === 'dark' ? 'text-gray-300' : 'text-gray-600'
              }`}
            >
              {assignment.name || 'Sem nome'}
              {assignment.is_current_user && ' (Você)'}
            </div>
          ))}
          
          {safeAssignments.length > 2 && (
            <div className={`text-xs ${
              theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
            }`}>
              +{safeAssignments.length - 2} mais
            </div>
          )}
        </div>
      )}

      {/* INDICADOR DE VAGAS DISPONÍVEIS */}
      {hasSpaces && !isPast && (
        <div className={`text-xs mt-1 ${
          theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
        }`}>
          {capacity - assignedCount === 1 ? '1 vaga' : `${capacity - assignedCount} vagas`}
        </div>
      )}
    </div>
  );
}
