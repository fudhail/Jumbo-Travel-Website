import { create } from 'zustand';
import type { TravelPackage } from '../types/travel';

type TravelUI = {
  inputModality: 'pointer' | 'keyboard';
  category: string;
  selected: TravelPackage | null;
  setInputModality: (value: TravelUI['inputModality']) => void;
  setCategory: (value: string) => void;
  setSelected: (value: TravelPackage | null) => void;
};

export const useTravelUI = create<TravelUI>(set => ({
  inputModality: 'pointer',
  category: 'All',
  selected: null,
  setInputModality: inputModality => set({ inputModality }),
  setCategory: category => set({ category }),
  setSelected: selected => set({ selected }),
}));
