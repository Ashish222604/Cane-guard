import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const AppShellContext = createContext(null);

export function AppShellProvider({ children }) {
  const [commandOpen, setCommandOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatContext, setChatContext] = useState(null);

  const openChat = useCallback((context = null) => {
    setChatContext(context);
    setChatOpen(true);
  }, []);

  const value = useMemo(
    () => ({
      commandOpen,
      setCommandOpen,
      authOpen,
      setAuthOpen,
      openAuth: () => setAuthOpen(true),
      closeAuth: () => setAuthOpen(false),
      chatOpen,
      setChatOpen,
      chatContext,
      setChatContext,
      openChat,
    }),
    [commandOpen, authOpen, chatOpen, chatContext, openChat],
  );

  return <AppShellContext.Provider value={value}>{children}</AppShellContext.Provider>;
}

export function useAppShell() {
  const context = useContext(AppShellContext);
  if (!context) throw new Error('useAppShell must be used inside AppShellProvider');
  return context;
}
