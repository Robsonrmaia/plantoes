
'use client';

interface FooterProps {
  theme: 'dark' | 'light';
}

export default function Footer({ theme }: FooterProps) {
  return (
    <footer className={`border-t mt-8 ${
      theme === 'dark' 
        ? 'bg-gray-800 border-gray-700' 
        : 'bg-white border-gray-200'
    }`}>
      <div className="px-4 md:px-6 py-6">
        <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
          <div className="text-center md:text-left">
            <p className={`text-sm font-medium ${
              theme === 'dark' ? 'text-white' : 'text-gray-900'
            }`}>
              Sistema de Gestão de Plantões
            </p>
            <p className={`text-xs ${
              theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
            }`}>
              Desenvolvido por Robson Maia
            </p>
          </div>
          
          <div className="flex items-center space-x-6 text-xs">
            <span className={`${
              theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
            }`}>
              © 2025 Digitalios
            </span>
            <span className={`${
              theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
            }`}>
              Versão 2.0.0
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
