import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { loadContent, loadCategorySettings } from '../services/packages';
import { InstagramFeedError, loadInstagramFeed } from '../services/instagram';
import { categories } from '../data/packages';
import type { TravelDestination, TravelFilm, TravelPackage } from '../types/travel';

const defaultCategories = categories.filter(item => item.toLowerCase() !== 'all');
const emptyPackages: TravelPackage[] = [];
const emptyVideos: TravelFilm[] = [];
const emptyDestinations: TravelDestination[] = [];
const emptyImages: Record<string, string> = {};

export function useTravelContent() {
  const content = useQuery({ queryKey: ['travel', 'content'], queryFn: ({ signal }) => loadContent(signal) });
  const categorySettings = useQuery({ queryKey: ['travel', 'categories'], queryFn: ({ signal }) => loadCategorySettings(signal) });
  const instagram = useQuery({ queryKey: ['travel', 'instagram'], queryFn: ({ signal }) => loadInstagramFeed(signal), retry: false, staleTime: 15 * 60_000 });
  const packages = content.data?.packages ?? emptyPackages;
  const videos = content.data?.videos ?? emptyVideos;
  const instagramVideos = instagram.data?.reels ?? emptyVideos;
  const videoFeedMode = instagram.data?.mode ?? (instagram.error instanceof InstagramFeedError ? instagram.error.mode : undefined) ?? 'both';
  const instagramLoadError = instagram.isError;
  const displayedVideos = useMemo(() => {
    if (videoFeedMode === 'upload' || (videoFeedMode === 'api' && (instagramLoadError || instagramVideos.length === 0))) return videos;
    if (videoFeedMode === 'api') return instagramVideos;
    const reelUrls = new Set(instagramVideos.map(film => film.instagramUrl).filter(Boolean));
    return [...instagramVideos, ...videos.filter(film => !film.instagramUrl || !reelUrls.has(film.instagramUrl))];
  }, [videoFeedMode, instagramLoadError, instagramVideos, videos]);
  return {
    packages,
    destinations: content.data?.destinations ?? emptyDestinations,
    displayedVideos,
    instagramLoadError,
    configuredCategories: categorySettings.data?.categories.length ? categorySettings.data.categories : defaultCategories,
    categoryImages: categorySettings.data?.categories.length ? categorySettings.data.images : emptyImages,
    loadError: content.isError ? 'Travel content is temporarily unavailable.' : '',
    contentLoading: content.isPending || categorySettings.isPending,
  };
}
