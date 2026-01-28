
export enum MediaType {
  MOVIE = 'movie',
  SERIES = 'series',
  ANIME = 'anime'
}

export enum Category {
  HOME = 'home',
  MOVIES = 'movies',
  SERIES = 'series',
  ANIME = 'anime',
  MY_LIST = 'my_list',
  SETTINGS = 'settings'
}

// Added missing optional fields to Media interface to match properties used in data/channels.ts and AdminPanel.tsx
export interface Media {
  id: string;
  type: MediaType;
  title: string;
  poster: string;
  backdrop: string;
  description: string;
  rating: number;
  year: number;
  genres: string[];
  url?: string;
  duration?: string;
  stars?: { name: string; image: string }[];
  keywords?: string[];
}

// Added User interface for SettingsPanel.tsx import
export interface User {
  id: string;
  name: string;
  email: string;
  picture: string;
}

export interface AppState {
  activeCategory: Category;
  searchQuery: string;
  isSearchVisible: boolean;
  selectedMedia: Media | null;
  mediaList: Media[];
  myList: string[]; // Store IDs of favorite media
}
