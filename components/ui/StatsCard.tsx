
'use client';

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: string;
  color: 'blue' | 'green' | 'yellow' | 'purple';
  theme: 'dark' | 'light';
}

export default function StatsCard({ title, value, icon, color, theme }: StatsCardProps) {
  const emojiIcons = {
    'ri-calendar-line': '📅',
    'ri-user-line': '👥',
    'ri-notification-line': '🔔',
    'ri-dashboard-line': '📊',
    'ri-time-line': '⏰',
    'ri-check-line': '✅',
    'ri-alert-line': '⚠️',
    'ri-star-line': '⭐'
  };

  const getEmoji = (iconClass: string) => {
    return emojiIcons[iconClass as keyof typeof emojiIcons] || '📊';
  };

  const colorClasses = {
    blue: 'text-blue-400',
    green: 'text-green-400',
    yellow: 'text-yellow-400',
    purple: 'text-purple-400',
  };

  return (
    <div className={`rounded-xl p-6 border transition-colors ${
      theme === 'dark' 
        ? 'bg-gray-800 border-gray-700' 
        : 'bg-white border-gray-200 shadow-sm'
    }`}>
      <div className="flex items-center justify-between">
        <div>
          <p className={`text-sm font-medium ${
            theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
          }`}>
            {title}
          </p>
          <p className={`text-2xl font-bold mt-2 ${
            theme === 'dark' ? 'text-white' : 'text-gray-900'
          }`}>
            {value}
          </p>
        </div>
        <div className={`p-3 rounded-full ${
          theme === 'dark' ? 'bg-gray-700' : 'bg-gray-100'
        }`}>
          <span className={`${colorClasses[color]} w-6 h-6 flex items-center justify-center text-2xl`}>
            {getEmoji(icon)}
          </span>
        </div>
      </div>
    </div>
  );
}
