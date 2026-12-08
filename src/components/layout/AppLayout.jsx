import { useState } from 'react';
import Sidebar from './Sidebar';
import TopBar from './TopBar';

export default function AppLayout({ children }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden bg-[#F8F9FA] dark:bg-[#0f0f10] text-zinc-800 dark:text-zinc-100 font-body transition-colors duration-200">
      <Sidebar
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <TopBar onToggleMobileMenu={() => setMobileMenuOpen(o => !o)} />
        <main className="flex-1 overflow-y-auto overflow-x-hidden p-4 sm:p-6 max-w-full">
          {children}
        </main>
      </div>
    </div>
  );
}
