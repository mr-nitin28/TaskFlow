import { create } from 'zustand';

interface AppState {
  isSidebarOpen: boolean;
  toggleSidebar: () => void;
  setSidebarOpen: (isOpen: boolean) => void;
  activeItem: string;
  setActiveItem: (item: string) => void;
}

export const useAppStore = create<AppState>((set) => ({
  isSidebarOpen: true, // Default to open
  toggleSidebar: () => set((state) => ({ isSidebarOpen: !state.isSidebarOpen })),
  setSidebarOpen: (isOpen: boolean) => set({ isSidebarOpen: isOpen }),
  activeItem: 'overview',
  setActiveItem: (item: string) => set({ activeItem: item }),
}));
