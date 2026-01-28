
import React, { useState, useEffect } from 'react';
import { Category, AppState, Media, MediaType } from './types';
import VideoPlayer from './components/VideoPlayer';
import MediaDetails from './components/MediaDetails';

const API_KEY = '2694bcca3b367fc0da55d22b1c37e6de';
const BASE_URL = 'https://api.themoviedb.org/3';
const IMG_BASE = 'https://image.tmdb.org/t/p/w500';
const BACKDROP_BASE = 'https://image.tmdb.org/t/p/original';

export default function App() {
  const [state, setState] = useState<AppState>(() => {
    const savedList = localStorage.getItem('tv_plus_favorites');
    return {
      activeCategory: Category.HOME,
      searchQuery: '',
      isSearchVisible: false,
      selectedMedia: null,
      mediaList: [],
      myList: savedList ? JSON.parse(savedList) : []
    };
  });

  const [heroItems, setHeroItems] = useState<Media[]>([]);
  const [categoryData, setCategoryData] = useState<Media[]>([]);
  const [activeMediaForPlayer, setActiveMediaForPlayer] = useState<Media | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [heroIndex, setHeroIndex] = useState(0);

  // السلايدر التلقائي
  useEffect(() => {
    if (heroItems.length === 0) return;
    const interval = setInterval(() => {
      setHeroIndex(prev => (prev + 1) % heroItems.length);
    }, 10000);
    return () => clearInterval(interval);
  }, [heroItems]);

  // حفظ المفضلات
  useEffect(() => {
    localStorage.setItem('tv_plus_favorites', JSON.stringify(state.myList));
  }, [state.myList]);

  // جلب البيانات حسب القسم
  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      let url = `${BASE_URL}/trending/all/week?api_key=${API_KEY}&language=ar-SA`;
      
      if (state.activeCategory === Category.MOVIES) {
        url = `${BASE_URL}/discover/movie?api_key=${API_KEY}&language=ar-SA&sort_by=popularity.desc`;
      } else if (state.activeCategory === Category.SERIES) {
        url = `${BASE_URL}/discover/tv?api_key=${API_KEY}&language=ar-SA&sort_by=popularity.desc`;
      } else if (state.activeCategory === Category.ANIME) {
        url = `${BASE_URL}/discover/tv?api_key=${API_KEY}&language=ar-SA&with_genres=16&with_origin_country=JP`;
      }

      try {
        const res = await fetch(url);
        const data = await res.json();
        const mapped = data.results.filter((i:any) => i.poster_path).map((item: any) => ({
          id: item.id.toString(),
          type: (item.media_type === 'tv' || state.activeCategory === Category.SERIES || state.activeCategory === Category.ANIME) ? MediaType.SERIES : MediaType.MOVIE,
          title: item.title || item.name,
          poster: IMG_BASE + item.poster_path,
          backdrop: BACKDROP_BASE + (item.backdrop_path || item.poster_path),
          description: item.overview || 'لا يوجد وصف متاح باللغة العربية حالياً.',
          rating: item.vote_average,
          year: new Date(item.release_date || item.first_air_date || Date.now()).getFullYear(),
          genres: []
        }));
        
        if (state.activeCategory === Category.HOME && heroItems.length === 0) {
          setHeroItems(mapped.slice(0, 10));
        }
        setCategoryData(mapped);
      } catch (e) {
        console.error("Fetch error", e);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, [state.activeCategory]);

  // البحث
  useEffect(() => {
    if (state.searchQuery.length < 2) return;
    const delayDebounce = setTimeout(async () => {
      const res = await fetch(`${BASE_URL}/search/multi?api_key=${API_KEY}&language=ar-SA&query=${state.searchQuery}`);
      const data = await res.json();
      const mapped = data.results.filter((i:any) => i.poster_path).map((item: any) => ({
        id: item.id.toString(),
        type: item.media_type === 'tv' ? MediaType.SERIES : MediaType.MOVIE,
        title: item.title || item.name,
        poster: IMG_BASE + item.poster_path,
        backdrop: BACKDROP_BASE + (item.backdrop_path || item.poster_path),
        description: item.overview,
        rating: item.vote_average,
        year: new Date(item.release_date || item.first_air_date || Date.now()).getFullYear(),
      }));
      setCategoryData(mapped);
    }, 500);
    return () => clearTimeout(delayDebounce);
  }, [state.searchQuery]);

  const toggleFavorite = (id: string) => {
    setState(s => ({
      ...s,
      myList: s.myList.includes(id) ? s.myList.filter(x => x !== id) : [...s.myList, id]
    }));
  };

  const handleNavClick = (cat: Category) => {
    // إغلاق أي نافذة مفتوحة فوراً لضمان العودة للأقسام
    setActiveMediaForPlayer(null); 
    setState(s => ({
      ...s,
      activeCategory: cat,
      isSearchVisible: false,
      searchQuery: '',
      selectedMedia: null 
    }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderHero = () => {
    if (heroItems.length === 0) return null;
    const current = heroItems[heroIndex];
    return (
      <section className="relative h-[85vh] w-full overflow-hidden mb-12">
        <div className="absolute inset-0 transition-all duration-1000 ease-in-out">
          <img src={current.backdrop} className="w-full h-full object-cover scale-105 animate-slow-zoom" alt="hero" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a] via-black/40 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-transparent to-transparent" />
        </div>
        <div className="absolute inset-0 flex flex-col justify-end items-start px-8 md:px-24 pb-24 text-right">
          <div className="flex items-center gap-3 mb-4">
             <span className="bg-gold text-black px-3 py-1 rounded-lg font-black text-xs">رائج الآن</span>
             <span className="text-gold font-bold">★ {current.rating.toFixed(1)}</span>
          </div>
          <h1 className="text-4xl md:text-7xl font-black mb-6 max-w-4xl leading-tight drop-shadow-2xl">{current.title}</h1>
          <p className="max-w-2xl text-white/70 text-lg mb-10 line-clamp-3 font-medium leading-relaxed">{current.description}</p>
          <div className="flex gap-4 w-full max-w-md">
            <button onClick={() => setActiveMediaForPlayer(current)} className="flex-1 bg-white text-black font-black py-4 rounded-2xl flex items-center justify-center gap-3 hover:bg-gold transition-all shadow-3xl active:scale-95">
              <svg width="24" height="24" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg> مشاهدة الآن
            </button>
            <button onClick={() => toggleFavorite(current.id)} className={`p-4 rounded-2xl border backdrop-blur-xl transition-all ${state.myList.includes(current.id) ? 'bg-gold border-gold text-black' : 'bg-white/5 border-white/10 text-white hover:bg-white/20'}`}>
              <svg width="24" height="24" fill={state.myList.includes(current.id) ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/></svg>
            </button>
          </div>
        </div>
      </section>
    );
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white font-sans overflow-x-hidden pb-40">
      <header className="fixed top-0 left-0 right-0 z-[250] px-8 py-6 transition-all duration-500 bg-black/40 backdrop-blur-3xl border-b border-white/5">
        <div className="flex items-center justify-between max-w-[1920px] mx-auto">
          <h2 className="text-2xl font-black text-gold tracking-tighter cursor-pointer" onClick={() => window.location.reload()}>TV PLUS+</h2>
          <div className="flex-1 max-w-xl mx-8">
            <input 
              type="text" 
              placeholder="ابحث عن فيلم، مسلسل، أنمي..." 
              className="w-full bg-white/5 border border-white/10 rounded-full py-2.5 px-6 outline-none focus:border-gold/50 text-right text-sm font-bold placeholder:text-white/20"
              value={state.searchQuery}
              onChange={e => setState(s => ({...s, searchQuery: e.target.value, isSearchVisible: e.target.value.length > 0}))}
            />
          </div>
        </div>
      </header>

      <main>
        {state.activeCategory === Category.HOME && !state.isSearchVisible && renderHero()}

        <div className="px-6 md:px-12">
          <div className="flex items-center gap-4 mb-10">
            <div className="w-2 h-8 bg-gold rounded-full shadow-[0_0_15px_rgba(255,184,0,0.5)]"></div>
            <h2 className="text-3xl font-black">
              {state.isSearchVisible ? 'نتائج البحث' : 
               state.activeCategory === Category.HOME ? 'إضافات مميزة' :
               state.activeCategory === Category.MOVIES ? 'أحدث الأفلام' :
               state.activeCategory === Category.SERIES ? 'أفضل المسلسلات' : 
               state.activeCategory === Category.MY_LIST ? 'قائمتي المفضلة' : 'عالم الأنمي'}
            </h2>
          </div>

          {isLoading ? (
            <div className="flex justify-center py-40">
              <div className="w-12 h-12 border-4 border-gold/20 border-t-gold rounded-full animate-spin"></div>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6 md:gap-8">
              {(state.activeCategory === Category.MY_LIST 
                ? categoryData.filter(m => state.myList.includes(m.id))
                : categoryData).map((m: any) => (
                <button key={m.id} onClick={() => setState(s => ({...s, selectedMedia: m}))} className="group text-right transition-all hover:scale-105 active:scale-95">
                  <div className="relative aspect-[2/3] rounded-[2.5rem] overflow-hidden mb-4 border border-white/5 shadow-2xl">
                    <img src={m.poster} className="w-full h-full object-cover" loading="lazy" />
                    <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-xl px-2.5 py-1 rounded-xl text-[10px] font-black text-gold border border-white/10">★ {m.rating?.toFixed(1)}</div>
                  </div>
                  <h4 className="text-sm font-black truncate px-2 group-hover:text-gold transition-colors">{m.title}</h4>
                  <p className="text-[10px] text-white/30 font-bold px-2 mt-1">{m.year}</p>
                </button>
              ))}
            </div>
          )}
          
          {state.activeCategory === Category.MY_LIST && state.myList.length === 0 && (
            <div className="py-40 text-center text-white/10">
               <svg className="w-20 h-20 mx-auto mb-6 opacity-20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/></svg>
               <p className="text-xl font-black">قائمة المفضلات فارغة</p>
            </div>
          )}
        </div>
      </main>

      <nav className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-black/60 backdrop-blur-3xl border border-white/10 px-8 py-3 rounded-[2.5rem] flex items-center gap-10 z-[200] shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
        <NavIcon active={state.activeCategory === Category.HOME} onClick={() => handleNavClick(Category.HOME)} icon="home" label="الرئيسية" />
        <NavIcon active={state.activeCategory === Category.MOVIES} onClick={() => handleNavClick(Category.MOVIES)} icon="movie" label="أفلام" />
        <NavIcon active={state.activeCategory === Category.SERIES} onClick={() => handleNavClick(Category.SERIES)} icon="tv" label="مسلسلات" />
        <NavIcon active={state.activeCategory === Category.ANIME} onClick={() => handleNavClick(Category.ANIME)} icon="anime" label="أنمي" />
        <NavIcon active={state.activeCategory === Category.MY_LIST} onClick={() => handleNavClick(Category.MY_LIST)} icon="heart" label="المفضلة" />
      </nav>

      {state.selectedMedia && (
        <MediaDetails 
          media={state.selectedMedia} 
          isFavorite={state.myList.includes(state.selectedMedia.id)}
          onToggleFavorite={() => toggleFavorite(state.selectedMedia!.id)}
          onClose={() => setState(s => ({...s, selectedMedia: null}))} 
          onWatch={(m) => setActiveMediaForPlayer(m)} 
        />
      )}
      
      {activeMediaForPlayer && (
        <VideoPlayer 
          channel={activeMediaForPlayer} 
          onClose={() => setActiveMediaForPlayer(null)} 
        />
      )}
    </div>
  );
}

const NavIcon = ({ active, onClick, icon, label }: any) => (
  <button onClick={onClick} className={`flex flex-col items-center gap-1 transition-all ${active ? 'text-gold scale-110' : 'text-white/20 hover:text-white/40'}`}>
    <Icon name={icon} size={24} active={active} />
    <span className={`text-[8px] font-black uppercase tracking-widest ${active ? 'opacity-100' : 'opacity-0'}`}>{label}</span>
  </button>
);

const Icon = ({ name, size, active }: any) => {
  const paths: any = {
    home: "M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6",
    movie: "M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z",
    tv: "M7 21h10m-5-3v3m5-9a3 3 0 00-3-3H9a3 3 0 00-3 3v6a3 3 0 003 3h6a3 3 0 003-3v-6zm-3-4l2-2m-2 2l-2-2",
    anime: "M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z",
    heart: "M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
  };
  return <svg width={size} height={size} fill={active && name === 'heart' ? "#FFB800" : "none"} stroke={active ? "#FFB800" : "currentColor"} viewBox="0 0 24 24" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>
};
