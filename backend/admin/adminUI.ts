import { create } from 'zustand';

type AdminUI = {
  kind: 'packages' | 'videos';
  viewMode: 'list' | 'grid';
  query: string;
  filter: 'all' | 'published' | 'draft' | 'modified';
  categoryFilter: string;
  setKind: (kind: AdminUI['kind']) => void;
  setViewMode: (viewMode: AdminUI['viewMode']) => void;
  setQuery: (query: string) => void;
  setFilter: (filter: AdminUI['filter']) => void;
  setCategoryFilter: (categoryFilter: string) => void;
};

export const useAdminUI = create<AdminUI>(set => ({
  kind: 'packages', viewMode: 'grid', query: '', filter: 'all', categoryFilter: 'All',
  setKind: kind => set({ kind }),
  setViewMode: viewMode => set({ viewMode }),
  setQuery: query => set({ query }),
  setFilter: filter => set({ filter }),
  setCategoryFilter: categoryFilter => set({ categoryFilter }),
}));
