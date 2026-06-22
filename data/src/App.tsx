import { useState, useEffect, useRef } from "react";
import { BookOpen, Search, User, Compass, Clock, Bookmark, Play, Activity, Settings, ArrowLeft, MoreVertical, ChevronLeft, ChevronRight, Hash, Shield, LogOut, LogIn, MessageSquare, Flag, Loader, Bot, X, Send } from "lucide-react";
import { GENRES, Manga, MOCK_MANGAS, MOCK_CHAPTERS, Chapter } from "./data";
import { AdminLayout } from "./components/AdminLayout";
import { useAuth } from "./lib/AuthContext";
import { useUserData } from "./lib/useUserData";
import AIChatPopup from "./components/AIChatPopup";

type ViewState = 
  | { name: "home" }
  | { name: "manga"; mangaId: string }
  | { name: "reader"; mangaId: string; chapterId: string }
  | { name: "category"; genre: string }
  | { name: "browse" }
  | { name: "new_chapters" }
  | { name: "history" }
  | { name: "bookmarks" }
  | { name: "profile" }
  | { name: "admin" };

export default function App() {
  const { user } = useAuth();
  const { bookmarks, readHistory: firestoreHistory, toggleBookmark, updateReadHistory } = useUserData();
  const [view, setView] = useState<ViewState>({ name: "home" });
  const [mangas, setMangas] = useState<Manga[]>(MOCK_MANGAS);
  const [chapters, setChapters] = useState<Chapter[]>(MOCK_CHAPTERS);
  
  const [localHistory, setLocalHistory] = useState<Record<string, string>>(() => {
    try {
      return JSON.parse(localStorage.getItem('nettruyen_history') || '{}');
    } catch {
      return {};
    }
  });

  const [localBookmarks, setLocalBookmarks] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('nettruyen_bookmarks') || '[]');
    } catch {
      return [];
    }
  });

  const readHistory = user ? firestoreHistory : localHistory;
  const activeBookmarks = user ? bookmarks : localBookmarks;

  useEffect(() => {
    if (!user) {
      localStorage.setItem('nettruyen_history', JSON.stringify(localHistory));
      localStorage.setItem('nettruyen_bookmarks', JSON.stringify(localBookmarks));
    }
  }, [localHistory, localBookmarks, user]);

  const handleReadChapter = async (mangaId: string, chapterId: string) => {
    if (user) {
      await updateReadHistory(mangaId, chapterId);
    } else {
      setLocalHistory(prev => ({ ...prev, [mangaId]: chapterId }));
    }
    setView({ name: "reader", mangaId, chapterId });
  };

  const handleToggleBookmark = async (mangaId: string) => {
    if (user) {
      await toggleBookmark(mangaId);
    } else {
      setLocalBookmarks(prev => 
        prev.includes(mangaId) ? prev.filter(id => id !== mangaId) : [...prev, mangaId]
      );
    }
  };



  const [genres, setGenres] = useState<{name: string, id: string}[]>([]);

  // Config for lists
  const [listConfig, setListConfig] = useState({ page: 1, filter: 'truyen-moi', keyword: '' });
  const [isLoading, setIsLoading] = useState(false);

  // Fetch actual data from backend API
  useEffect(() => {
    if (!["home", "browse", "new_chapters", "category"].includes(view.name)) {
      if (view.name === "manga") {
        const mangaId = (view as any).mangaId;
        fetch(`/api/mangas/${mangaId}`)
          .then(res => res.json())
          .then(data => {
            if (data && data.manga) {
               const m = data.manga;
               const formatted = {
                  id: m.id,
                  title: m.title,
                  description: m.description,
                  coverUrl: m.thumbnail,
                  author: m.author || "Unknown",
                  status: m.status || "Ongoing",
                  views: m.views || 0,
                  rating: 4.8,
                  genres: m.tags || []
               };
               setMangas(prev => prev.some(p => p.id === formatted.id) ? prev.map(p => p.id === formatted.id ? formatted : p) : [...prev, formatted]);
            }
          })
          .catch(console.error);
      }
      return;
    }

    setIsLoading(true);
    let endpoint = `/api/mangas?page=${listConfig.page}&status=${listConfig.filter}`;
    
    if (view.name === "category") {
      endpoint = `/api/category/${view.genre}?page=${listConfig.page}`;
    } else if (view.name === "browse" && listConfig.keyword) {
      endpoint = `/api/search?keyword=${encodeURIComponent(listConfig.keyword)}&page=${listConfig.page}`;
    }

    fetch(endpoint)
      .then(res => res.json())
      .then(data => {
        const formatted = data.mangas.map((m: any) => ({
          id: m.id,
          title: m.title,
          description: m.description,
          coverUrl: m.thumbnail,
          author: m.author || "Unknown",
          status: m.status || "Ongoing",
          views: m.views || 0,
          rating: 4.8,
          genres: m.tags || []
        }));
        
        if (listConfig.page === 1) {
          setMangas(formatted);
        } else {
          setMangas(prev => {
            const newMangas = formatted.filter((m: any) => !prev.some(p => p.id === m.id));
            const existingIds = new Set(newMangas.map((m: any) => m.id));
            const oldMangas = prev.filter(p => !existingIds.has(p.id));
            return [...oldMangas, ...newMangas];
          });
        }
      })
      .catch(console.error)
      .finally(() => setIsLoading(false));
  }, [view.name, listConfig]);

  useEffect(() => {
    fetch('/api/tags')
      .then(res => res.json())
      .then(data => {
        if (data && data.length > 0) {
          // data is array of { _id, slug, name }
          setGenres(data);
        }
      }).catch(console.error);
  }, []);

  const currentManga = ("mangaId" in view) ? mangas.find(m => m.id === view.mangaId) : null;
  const currentChapter = view.name === "reader" ? chapters.find(c => c.id === view.chapterId) : null;

  return (
    <div className="flex flex-col h-screen bg-[#09090b] text-slate-100 font-sans overflow-hidden">
      {/* Top Navigation */}
      {view.name !== "reader" && (
        <nav className="h-16 border-b border-white/10 flex items-center justify-between px-6 bg-[#09090b]/80 backdrop-blur-md z-50 shrink-0">
          <div className="flex items-center gap-8">
            <button onClick={() => setView({ name: "home" })} className="flex items-center gap-2 hover:opacity-80 transition-opacity">
              <div className="w-8 h-8 bg-orange-600 rounded-lg flex items-center justify-center font-black text-white not-italic text-sm">M</div>
              <span className="text-xl font-bold tracking-tight text-white italic">MANGA<span className="text-orange-500">ELITE</span></span>
            </button>
            <div className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400">
              <button onClick={() => setView({ name: "home" })} className={view.name === "home" ? "text-orange-500" : "hover:text-white"}>Home</button>
              <button onClick={() => setView({ name: "browse" })} className={view.name === "browse" ? "text-orange-500" : "hover:text-white"}>Browse</button>
              <button onClick={() => setView({ name: "new_chapters" })} className={view.name === "new_chapters" ? "text-orange-500" : "hover:text-white"}>New Chapters</button>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <form onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.currentTarget);
              const keyword = formData.get('keyword') as string;
              if (keyword) {
                setView({ name: "browse" });
                setListConfig(p => ({ ...p, page: 1, keyword }));
              }
            }} className="relative hidden sm:block">
              <input name="keyword" type="text" placeholder="Search manga, authors..." className="bg-white/5 border border-white/10 rounded-full py-1.5 pl-9 pr-4 text-xs w-64 focus:outline-none focus:ring-1 focus:ring-orange-500 text-white placeholder-slate-500" />
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
            </form>
            <div className="flex items-center gap-3 border-l border-white/10 pl-4">
              <button onClick={() => setView({ name: "profile" })} className="cursor-pointer w-8 h-8 rounded-full bg-slate-800 border border-white/20 flex items-center justify-center overflow-hidden transition-colors hover:border-orange-500">
                {user && user.photoURL ? (
                  <img src={user.photoURL} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  <User className={`w-4 h-4 ${view.name === 'profile' ? "text-orange-500" : "text-slate-400"}`} />
                )}
              </button>
              <div className="hidden lg:flex flex-col">
                {user ? (
                  <>
                    <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Member</span>
                    <span className="text-xs font-semibold">{user.displayName || user.email?.split('@')[0]}</span>
                  </>
                ) : (
                  <>
                    <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Guest</span>
                    <span className="text-xs font-semibold cursor-pointer hover:text-orange-500" onClick={() => setView({ name: "profile" })}>Sign In</span>
                  </>
                )}
              </div>
            </div>
          </div>
        </nav>
      )}

      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar */}
        {view.name !== "reader" && view.name !== "admin" && (
          <aside className="w-60 border-r border-white/5 bg-[#0c0c0e] hidden md:flex flex-col p-4 shrink-0 overflow-hidden">
            <div className="space-y-1 mb-8 shrink-0">
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-3 px-2">Library</div>
              <button 
                onClick={() => setView({ name: "home" })}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${view.name === "home" ? "bg-orange-600/10 text-orange-500" : "text-slate-400 hover:text-white hover:bg-white/5"}`}>
                <Compass className={`w-4 h-4 ${view.name === "home" ? "text-orange-500" : "opacity-50"}`} />
                <span>All Series</span>
              </button>
              <button 
                onClick={() => setView({ name: "history" })}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${view.name === "history" ? "bg-orange-600/10 text-orange-500" : "text-slate-400 hover:text-white hover:bg-white/5"}`}>
                <Clock className={`w-4 h-4 ${view.name === "history" ? "text-orange-500" : "opacity-50"}`} />
                <span>Reading History</span>
              </button>
              <button 
                onClick={() => setView({ name: "bookmarks" })}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${view.name === "bookmarks" ? "bg-orange-600/10 text-orange-500" : "text-slate-400 hover:text-white hover:bg-white/5"}`}>
                <Bookmark className={`w-4 h-4 ${view.name === "bookmarks" ? "text-orange-500" : "opacity-50"}`} />
                <span>Bookmarked</span>
              </button>
            </div>
            
            <div className="space-y-1 flex-1 overflow-y-auto pr-2 custom-scrollbar">
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-3 px-2 sticky top-0 bg-[#0c0c0e] py-1 z-10">Categories</div>
              {genres.map((genre: any) => (
                <button 
                  key={genre.id} 
                  onClick={() => {
                    setView({ name: "category", genre: genre.id });
                    setListConfig(p => ({ ...p, page: 1 }));
                  }}
                  className={`w-full text-left px-3 py-1.5 text-sm transition-colors flex items-center gap-2 rounded-md ${
                    view.name === "category" && view.genre === genre.id 
                      ? "bg-orange-600/10 text-orange-500 font-medium" 
                      : "text-slate-400 hover:text-white hover:bg-white/5"
                  }`}
                >
                  <Hash className={`w-3.5 h-3.5 shrink-0 ${view.name === "category" && view.genre === genre.id ? "opacity-100" : "opacity-50"}`} />
                  <span className="truncate">{genre.name}</span>
                </button>
              ))}
            </div>
          </aside>
        )}

        {view.name === "admin" ? (
          <AdminLayout user={user} />
        ) : (
          <>
            {/* Main Content Area */}
            <main className="flex-1 overflow-y-auto bg-[#09090b] relative">
              {view.name === "home" && <HomeView 
                mangas={mangas} 
                onSelectManga={(id) => setView({ name: "manga", mangaId: id })}
                isLoading={isLoading}
                onLoadMore={() => setListConfig(p => ({ ...p, page: p.page + 1 }))}
                filter={listConfig.filter}
                onChangeFilter={(f) => setListConfig(p => ({ ...p, page: 1, filter: f }))}
              />}
              {view.name === "browse" && <BrowseView 
                mangas={mangas} 
                onSelectManga={(id) => setView({ name: "manga", mangaId: id })}
                isLoading={isLoading}
                onLoadMore={() => setListConfig(p => ({ ...p, page: p.page + 1 }))}
                keyword={listConfig.keyword}
              />}
              {view.name === "new_chapters" && <NewChaptersView mangas={mangas} onSelectManga={(id) => setView({ name: "manga", mangaId: id })} />}
              {view.name === "history" && <HistoryView mangas={mangas} readHistory={readHistory} chapters={chapters} onSelectManga={(id) => setView({ name: "manga", mangaId: id })} />}
              {view.name === "bookmarks" && <BookmarksView 
                bookmarkIds={activeBookmarks} 
                onSelectManga={(id) => setView({ name: "manga", mangaId: id })} 
              />}
              {view.name === "profile" && <ProfileView onAccessAdmin={() => setView({ name: "admin" })} />}
              
              {view.name === "category" && (
                <CategoryView 
                  mangas={mangas}
                  genre={genres.find(g => g.id === view.genre)?.name || view.genre} 
                  onSelectManga={(id) => setView({ name: "manga", mangaId: id })} 
                  isLoading={isLoading}
                  onLoadMore={() => setListConfig(p => ({ ...p, page: p.page + 1 }))}
                />
              )}

              {view.name === "manga" && currentManga && (
                <MangaDetailView 
                  mangas={mangas}
                  chapters={chapters}
                  manga={currentManga}
                  readHistory={readHistory}
                  isBookmarked={activeBookmarks.includes(currentManga.id)}
                  onToggleBookmark={() => handleToggleBookmark(currentManga.id)}
                  onBack={() => setView({ name: "home" })}
                  onReadChapter={(chapterId) => handleReadChapter(currentManga.id, chapterId)}
                  onSelectManga={(id) => setView({ name: "manga", mangaId: id })}
                  onFetchChapters={async (mangaId) => {
                    try {
                      console.log('Fetching chapters for', mangaId);
                      const res = await fetch(`/api/mangas/${mangaId}`);
                      const data = await res.json();
                      console.log('Data returned:', data);
                      const formatted = data.chapters.map((ch: any) => ({
                        id: ch.id?.toString() || '',
                        mangaId: ch.mangaId?.toString() || mangaId,
                        title: ch.title || '',
                        chapterNumber: ch.chapterNumber !== undefined ? ch.chapterNumber : 0,
                        pages: [],
                        createdAt: new Date().toISOString()
                      }));
                      setChapters(prev => [
                        ...prev.filter(c => c.mangaId !== mangaId), 
                        ...formatted
                      ]);
                    } catch(e) { console.error('Fetch chapters error:', e) }
                  }}
                />
              )}

              {view.name === "reader" && currentManga && currentChapter && (
                <ReaderView 
                  mangas={mangas}
                  chapters={chapters}
                  manga={currentManga}
                  chapter={currentChapter}
                  onBack={() => setView({ name: "manga", mangaId: currentManga.id })}
                  onChangeChapter={(chapterId) => handleReadChapter(currentManga.id, chapterId)}
                  onFetchImages={async (chapterId) => {
                    try {
                      const res = await fetch(`/api/chapters/${chapterId}/images`);
                      const data = await res.json();
                      setChapters(prev => prev.map(c => 
                        c.id === chapterId ? { ...c, pages: data.images.map((img: any) => img.image_url) } : c
                      ));
                    } catch(e) { console.error(e) }
                  }}
                />
              )}
            </main>
          </>
        )}
      </div>

      {/* Status Bar Footer */}
      {view.name !== "reader" && (
        <footer className="h-8 border-t border-white/5 bg-[#060608] px-4 flex items-center justify-between text-[10px] text-slate-500 font-mono shrink-0">
          <div className="flex gap-4">
            <span>UTC2 MANGA API v1.4.2-stable</span>
            <span className="text-green-500 flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block"></span> NODE_ENV: production</span>
            <a href="/api-docs" target="_blank" rel="noreferrer" className="text-orange-500 hover:text-orange-400 flex items-center gap-1 ml-2 underline">API Docs (Swagger)</a>
          </div>
          <div className="hidden sm:flex gap-4">
            <span>LATENCY: 12ms</span>
            <span>UPTIME: 99.98%</span>
            <span className="text-slate-400">UTC+7 {new Date().toLocaleTimeString('en-US', { hour12: false })}</span>
          </div>
        </footer>
      )}

      <AIChatPopup />
    </div>
  );
}

function HomeView({ 
  mangas, onSelectManga, isLoading, filter, onChangeFilter, onLoadMore 
}: { 
  mangas: Manga[], onSelectManga: (id: string) => void, isLoading: boolean, filter: string, onChangeFilter: (f: string) => void, onLoadMore: () => void 
}) {
  const featured = mangas.length > 0 ? mangas[0] : MOCK_MANGAS[0];
  const others = mangas.length > 0 ? mangas.slice(1) : [];

  return (
    <div className="p-6 md:p-8 flex flex-col gap-8 max-w-7xl mx-auto">
      {/* Hero Section */}
      {mangas.length > 0 && (
        <section 
          className="relative h-[300px] sm:h-80 lg:h-96 rounded-3xl overflow-hidden group cursor-pointer border border-white/10"
          onClick={() => onSelectManga(featured.id)}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-[#09090b] via-[#09090b]/60 to-transparent z-10 transition-opacity group-hover:opacity-90"></div>
          <div className="absolute inset-0 bg-gradient-to-t from-[#09090b] via-transparent to-transparent z-10"></div>
          <div 
            className="absolute inset-0 bg-cover bg-center transition-transform duration-700 ease-out group-hover:scale-105"
            style={{ backgroundImage: `url(${featured.coverUrl})` }}
          ></div>
          <div className="relative z-20 h-full flex flex-col justify-end p-8 max-w-2xl">
            <div className="flex flex-wrap gap-2 mb-4">
              <span className="px-2 py-0.5 bg-orange-600 text-[10px] font-bold rounded uppercase tracking-wider text-white">Editor's Choice</span>
              {featured.genres.slice(0,3).map(g => (
                <span key={g} className="px-2 py-0.5 bg-black/50 text-[10px] font-bold rounded uppercase tracking-wider border border-white/20 text-white backdrop-blur-sm">{g}</span>
              ))}
            </div>
            <h1 className="text-3xl md:text-5xl font-black mb-3 leading-tight tracking-tighter text-white">{featured.title}</h1>
            <p className="text-sm md:text-base text-slate-300 line-clamp-2 md:line-clamp-3 mb-6 max-w-lg leading-relaxed">{featured.description || 'Welcome to MangaElite...'}</p>
            <div className="flex gap-3">
              <button className="px-6 py-2.5 bg-white text-black font-bold rounded-lg text-sm hover:bg-slate-200 transition-colors flex items-center gap-2">
                <Play className="w-4 h-4 fill-black" />
                Read Now
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Lists Section */}
      <section>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
          <h2 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
            Library
            {isLoading && <span className="w-4 h-4 rounded-full border-2 border-orange-500 border-t-transparent animate-spin ml-2"></span>}
          </h2>
          <div className="flex gap-2 p-1 bg-white/5 rounded-lg border border-white/10 shrink-0">
            <button onClick={() => onChangeFilter('truyen-moi')} className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors ${filter === 'truyen-moi' ? 'bg-orange-600 text-white' : 'text-slate-400 hover:text-white'}`}>Latest</button>
            <button onClick={() => onChangeFilter('dang-phat-hanh')} className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors ${filter === 'dang-phat-hanh' ? 'bg-orange-600 text-white' : 'text-slate-400 hover:text-white'}`}>Ongoing</button>
            <button onClick={() => onChangeFilter('hoan-thanh')} className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors ${filter === 'hoan-thanh' ? 'bg-orange-600 text-white' : 'text-slate-400 hover:text-white'}`}>Completed</button>
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {others.map((manga, i) => (
            <div key={manga.id + i} className="group cursor-pointer flex flex-col gap-3" onClick={() => onSelectManga(manga.id)}>
              <div className="relative aspect-[3/4] bg-slate-800 rounded-xl overflow-hidden border border-white/5">
                <div 
                  className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-110"
                  style={{ backgroundImage: `url(${manga.coverUrl})` }}
                ></div>
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent transition-opacity group-hover:opacity-80"></div>
                
                <div className="absolute top-3 right-3 z-10">
                  <span className="px-2 py-1 bg-black/60 backdrop-blur-md border border-white/10 text-[10px] font-bold rounded text-white shadow-lg">★ {manga.rating}</span>
                </div>
              </div>
              <div>
                <h3 className="font-bold text-sm leading-snug text-white group-hover:text-orange-500 transition-colors line-clamp-1">{manga.title}</h3>
                <p className="text-xs text-slate-500 font-medium mt-1">{manga.status} • {(manga.views / 1000000).toFixed(1)}M views</p>
              </div>
            </div>
          ))}
        </div>
        
        {mangas.length > 0 && (
          <div className="mt-8 flex justify-center">
            <button 
              onClick={onLoadMore} 
              disabled={isLoading}
              className="px-8 py-3 bg-white/5 border border-white/10 hover:bg-white/10 text-white font-bold rounded-xl transition-colors disabled:opacity-50"
            >
              {isLoading ? 'Loading...' : 'Load More'}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

function MangaDetailView({ mangas, chapters: globalChapters, manga, readHistory, isBookmarked, onToggleBookmark, onBack, onReadChapter, onFetchChapters, onSelectManga }: { mangas: Manga[], chapters: Chapter[], manga: Manga, readHistory: Record<string, string>, isBookmarked: boolean, onToggleBookmark: () => void, onBack: () => void, onReadChapter: (chId: string) => void, onFetchChapters: (id: string) => void, onSelectManga: (id: string) => void }) {
  const { user } = useAuth();
  const chapters = globalChapters.filter(c => c.mangaId === manga.id);

  const [activeTab, setActiveTab] = useState<'chapters' | 'comments'>('chapters');
  const [comments, setComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState("");
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [isPostingComment, setIsPostingComment] = useState(false);
  
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);

  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [isLoadingSummary, setIsLoadingSummary] = useState(false);

  const [aiRecommendations, setAiRecommendations] = useState<Manga[]>([]);
  const [isLoadingRecommendations, setIsLoadingRecommendations] = useState(true);

  const fetchAiRecommendations = async () => {
    setIsLoadingRecommendations(true);
    try {
      const res = await fetch(`/api/mangas/${manga.id}/ai-recommendations`);
      const data = await res.json();
      if (data.recommendations) {
        setAiRecommendations(data.recommendations);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoadingRecommendations(false);
    }
  };

  const fetchAiSummary = async () => {
    setIsLoadingSummary(true);
    try {
      const res = await fetch(`/api/mangas/${manga.id}/ai-summary`);
      const data = await res.json();
      if (data.summary) {
        setAiSummary(data.summary);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoadingSummary(false);
    }
  };

  useEffect(() => {
    onFetchChapters(manga.id);
    fetchAiRecommendations();
    // Reset AI summary when changing manga
    setAiSummary(null);
  }, [manga.id]);

  const fetchComments = async () => {
    try {
      setCommentsLoading(true);
      const res = await fetch(`/api/comments?manga_id=${manga.id}`);
      const data = await res.json();
      setComments(data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setCommentsLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'comments') {
      fetchComments();
    }
  }, [activeTab, manga.id]);

  const handlePostComment = async () => {
    if (!newComment.trim() || !user) return;
    try {
      setIsPostingComment(true);
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-user-uid': user.uid },
        body: JSON.stringify({ manga_id: manga.id, content: newComment })
      });
      if (res.ok) {
        setNewComment("");
        fetchComments();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsPostingComment(false);
    }
  };

  const handleReport = async () => {
    if (!reportReason.trim() || !user) return;
    try {
      setIsSubmittingReport(true);
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-user-uid': user.uid },
        body: JSON.stringify({ target_type: 'manga', target_id: manga.id, reason: reportReason })
      });
      if (res.ok) {
        setShowReportModal(false);
        setReportReason("");
        alert("Report submitted successfully.");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsSubmittingReport(false);
    }
  };

  const lastReadChapterId = readHistory[manga.id];
  const lastReadChapter = chapters.find(c => c.id === lastReadChapterId);
  const chapterToStart = [...chapters].sort((a,b) => a.chapterNumber - b.chapterNumber)[0];

  return (
    <div className="flex flex-col min-h-full">
      {/* Detail Header with Backdrop */}
      <div className="relative h-64 md:h-80 shrink-0">
        <div 
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${manga.coverUrl})` }}
        ></div>
        <div className="absolute inset-0 bg-gradient-to-t from-[#09090b] via-[#09090b]/80 to-[#09090b]/40 backdrop-blur-sm"></div>
        <div className="absolute top-6 left-6 z-20 flex gap-3">
          <button 
            onClick={onBack}
            className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-md border border-white/10 flex items-center justify-center text-white hover:bg-white/10 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        </div>
        <div className="absolute top-6 right-6 z-20">
          <button 
            onClick={() => {
               if(!user) {
                  alert("You must be logged in to report.");
                  return;
               }
               setShowReportModal(true);
            }}
            className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-md border border-white/10 flex items-center justify-center text-red-500 hover:bg-white/10 transition-colors shadow-xl"
            title="Report Error"
          >
            <Flag className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 w-full -mt-32 relative z-10 pb-20">
        <div className="flex flex-col md:flex-row gap-8">
          {/* Cover & Actions */}
          <div className="w-48 md:w-64 shrink-0 flex flex-col gap-4">
            <div className="aspect-[3/4] rounded-2xl overflow-hidden border-2 border-white/10 shadow-2xl bg-slate-900">
              <img src={manga.coverUrl} alt={manga.title} className="w-full h-full object-cover" />
            </div>
            <div className="grid grid-cols-1 gap-2">
              {lastReadChapterId && lastReadChapter ? (
                <>
                  <button 
                    onClick={() => onReadChapter(lastReadChapterId)}
                    className="w-full py-3 bg-orange-600 hover:bg-orange-500 text-white font-bold rounded-xl transition-colors shadow-[0_0_20px_rgba(234,88,12,0.3)] flex items-center justify-center gap-2"
                  >
                    <Play className="w-4 h-4 fill-white" />
                    Continue Ch. {lastReadChapter.chapterNumber}
                  </button>
                  <button 
                    onClick={() => chapterToStart && onReadChapter(chapterToStart.id)}
                    className="w-full py-3 bg-white/5 hover:bg-white/10 text-white font-bold rounded-xl border border-white/10 transition-colors flex items-center justify-center gap-2"
                  >
                    Read from Start
                  </button>
                </>
              ) : (
                <button 
                  onClick={() => chapterToStart && onReadChapter(chapterToStart.id)}
                  className="w-full py-3 bg-orange-600 hover:bg-orange-500 text-white font-bold rounded-xl transition-colors shadow-[0_0_20px_rgba(234,88,12,0.3)] flex items-center justify-center gap-2"
                >
                  <Play className="w-4 h-4 fill-white" />
                  Start Reading
                </button>
              )}
              <button 
                onClick={onToggleBookmark}
                className={`w-full py-3 hover:bg-white/10 font-bold rounded-xl border transition-colors flex items-center justify-center gap-2 ${isBookmarked ? 'bg-orange-500/20 text-orange-500 border-orange-500/30' : 'bg-white/5 text-white border-white/10'}`}
              >
                <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-orange-500' : ''}`} />
                {isBookmarked ? 'Saved to Library' : 'Add to Library'}
              </button>
            </div>
          </div>

          {/* Info & Chapters/Comments */}
          <div className="flex-1 pt-4 md:pt-32">
            <div className="flex flex-wrap gap-2 mb-4">
              <span className="px-2.5 py-1 bg-green-500/10 text-green-400 text-xs font-bold rounded border border-green-500/20">{manga.status}</span>
              <span className="px-2.5 py-1 bg-white/5 text-slate-300 text-xs font-bold rounded border border-white/10">★ {manga.rating}</span>
              <span className="px-2.5 py-1 bg-white/5 text-slate-300 text-xs font-bold rounded border border-white/10">{(manga.views / 1000).toFixed(1)}k Views</span>
            </div>
            
            <h1 className="text-3xl md:text-5xl font-black mb-2 text-white">{manga.title}</h1>
            <p className="text-orange-500 font-medium mb-6">{manga.author}</p>
            
            <div className="flex flex-wrap gap-2 mb-8">
              {manga.genres.map(g => (
                <span key={g} className="px-3 py-1 bg-white/5 text-slate-300 text-xs font-medium rounded-full cursor-pointer hover:bg-white/10 transition-colors">{g}</span>
              ))}
            </div>

            <div className="mb-6">
              {aiSummary ? (
                <div className="bg-gradient-to-r from-orange-500/10 to-orange-600/5 border border-orange-500/20 rounded-xl p-4 relative overflow-hidden group">
                  <div className="flex items-center gap-2 mb-2">
                    <svg className="w-4 h-4 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                    <span className="text-xs font-bold text-orange-500 uppercase tracking-wider">AI Summary (Powered by Google Cloud Gemini)</span>
                  </div>
                  <p className="text-slate-200 text-sm leading-relaxed relative z-10 font-medium">
                    {aiSummary}
                  </p>
                </div>
              ) : (
                <button 
                  onClick={fetchAiSummary}
                  disabled={isLoadingSummary}
                  className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-orange-500/30 text-orange-400 text-xs font-bold rounded-lg transition-colors flex items-center gap-2"
                >
                  {isLoadingSummary ? <Loader className="w-4 h-4 animate-spin text-orange-500" /> : <svg className="w-4 h-4 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>}
                  {isLoadingSummary ? 'Analyzing Manga...' : 'Generate AI Summary'}
                </button>
              )}
            </div>

            <div 
              className="text-slate-300 leading-relaxed max-w-3xl mb-8 prose prose-invert prose-orange"
              dangerouslySetInnerHTML={{ __html: manga.description }}
            />

            {/* AI Recommendations */}
            <div className="mb-12">
              <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                <svg className="w-5 h-5 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                AI Recommendations
              </h3>
              {isLoadingRecommendations ? (
                <div className="flex gap-4 overflow-x-auto pb-4 custom-scrollbar">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="w-32 md:w-40 shrink-0 aspect-[3/4] bg-slate-800 animate-pulse rounded-xl"></div>
                  ))}
                </div>
              ) : aiRecommendations.length > 0 ? (
                <div className="flex gap-4 overflow-x-auto pb-4 custom-scrollbar">
                  {aiRecommendations.map(rec => (
                    <div key={rec.id} className="w-32 md:w-40 shrink-0 cursor-pointer group" onClick={() => onSelectManga(rec.id)}>
                      <div className="aspect-[3/4] rounded-xl overflow-hidden mb-2 bg-slate-800 border border-white/10 relative">
                        <img src={rec.coverUrl} alt={rec.title} className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                      </div>
                      <h4 className="text-sm font-bold text-white line-clamp-2 group-hover:text-orange-500 transition-colors">{rec.title}</h4>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-500">No recommendations available at this time.</p>
              )}
            </div>

            {/* Tabs */}
            <div className="flex items-center gap-6 mb-6 border-b border-white/10">
               <button 
                  onClick={() => setActiveTab('chapters')}
                  className={`pb-4 text-sm font-bold uppercase tracking-wider transition-colors border-b-2 flex gap-2 items-center ${activeTab === 'chapters' ? 'text-white border-orange-500' : 'text-slate-500 border-transparent hover:text-slate-300'}`}
               >
                  Chapters <span className="text-xs opacity-50">({chapters.length})</span>
               </button>
               <button 
                  onClick={() => setActiveTab('comments')}
                  className={`pb-4 text-sm font-bold uppercase tracking-wider transition-colors border-b-2 flex items-center gap-2 ${activeTab === 'comments' ? 'text-white border-orange-500' : 'text-slate-500 border-transparent hover:text-slate-300'}`}
               >
                  <MessageSquare className="w-4 h-4" />
                  Comments
               </button>
            </div>

            {/* Tab Content */}
            <div className="min-h-[400px]">
               {activeTab === 'chapters' && (
                 <div className="space-y-2">
                   {chapters.length === 0 ? (
                     <div className="text-center py-10 text-slate-500 border border-dashed border-white/10 rounded-xl">No chapters available yet.</div>
                   ) : (
                     chapters.map(ch => (
                       <div 
                         key={ch.id} 
                         onClick={() => onReadChapter(ch.id)}
                         className="group flex items-center justify-between p-4 rounded-xl hover:bg-white/5 border border-transparent hover:border-white/5 transition-all cursor-pointer"
                       >
                         <div className="flex items-center gap-4">
                           <div className="w-12 h-12 rounded-lg bg-slate-800 flex items-center justify-center font-bold text-slate-400 group-hover:bg-orange-600/20 group-hover:text-orange-500 transition-colors">
                             {ch.chapterNumber}
                           </div>
                           <div>
                             <h4 className="text-white font-medium group-hover:text-orange-400 transition-colors">Chapter {ch.chapterNumber}: {ch.title}</h4>
                             <span className="text-xs text-slate-500">{new Date(ch.createdAt).toLocaleDateString()}</span>
                           </div>
                         </div>
                         <button className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center text-slate-400 hover:text-white transition-colors">
                           <Play className="w-4 h-4 ml-0.5" />
                         </button>
                       </div>
                     ))
                   )}
                 </div>
               )}

               {activeTab === 'comments' && (
                  <div className="flex flex-col gap-6">
                     {user ? (
                        <div className="bg-slate-900/50 border border-white/5 p-4 rounded-xl flex gap-4 items-start">
                           <img src={user.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.email}`} className="w-10 h-10 rounded-full bg-slate-800 shrink-0" alt="Avatar" />
                           <div className="flex-1 flex flex-col gap-3">
                              <textarea 
                                 value={newComment}
                                 onChange={e => setNewComment(e.target.value)}
                                 placeholder="Share your thoughts about this manga..."
                                 className="w-full bg-slate-800/50 border border-white/10 rounded-lg p-3 text-sm text-white focus:outline-none focus:border-orange-500 min-h-[80px]"
                              />
                              <div className="flex justify-end">
                                 <button 
                                    onClick={handlePostComment}
                                    disabled={!newComment.trim() || isPostingComment}
                                    className="px-6 py-2 bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white text-sm font-bold rounded-lg transition-colors flex items-center gap-2"
                                 >
                                    {isPostingComment ? <Loader className="w-4 h-4 animate-spin" /> : 'Post Comment'}
                                 </button>
                              </div>
                           </div>
                        </div>
                     ) : (
                        <div className="text-center py-8 bg-slate-900/50 border border-white/5 rounded-xl text-slate-400">
                           Please sign in to join the discussion.
                        </div>
                     )}

                     <div className="space-y-4">
                        {commentsLoading ? (
                           <div className="flex justify-center py-8"><Loader className="w-6 h-6 animate-spin text-orange-500" /></div>
                        ) : comments.length > 0 ? (
                           comments.map(c => (
                              <div key={c.id} className="flex gap-4 items-start p-4 bg-slate-900/30 border border-white/5 rounded-xl">
                                 <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center shrink-0 uppercase font-black text-slate-500 overflow-hidden border border-white/10">
                                    {c.user_email?.charAt(0) || '?'}
                                 </div>
                                 <div className="flex-1">
                                    <div className="flex items-center justify-between mb-1">
                                       <span className="font-bold text-white text-sm">{c.user_email?.split('@')[0]}</span>
                                       <span className="text-xs text-slate-500 flex items-center gap-1.5"><Clock className="w-3 h-3" /> {new Date(c.created_at).toLocaleDateString()}</span>
                                    </div>
                                    <p className="text-slate-300 text-sm leading-relaxed whitespace-pre-wrap">{c.content}</p>
                                 </div>
                              </div>
                           ))
                        ) : (
                           <div className="text-center py-12 text-slate-500 border border-dashed border-white/10 rounded-xl">
                              No comments yet. Be the first to share your thoughts!
                           </div>
                        )}
                     </div>
                  </div>
               )}
            </div>
          </div>
        </div>
      </div>

      {showReportModal && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-white/10 rounded-2xl w-full max-w-md p-6 shadow-2xl relative">
            <h3 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
               <Flag className="w-5 h-5 text-red-500" /> Report Issue
            </h3>
            <p className="text-sm text-slate-400 mb-6">Found an issue with "{manga.title}"? Please let us know.</p>
            
            <textarea 
              autoFocus
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="Describe the issue (e.g., chapters missing, incorrect author, bad images...)"
              className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-3 text-white mb-6 focus:outline-none focus:border-red-500 h-32"
            />
            
            <div className="flex justify-end gap-3">
              <button 
                 onClick={() => { setShowReportModal(false); setReportReason(""); }} 
                 className="px-4 py-2 rounded-lg font-bold text-sm text-slate-300 hover:text-white transition-colors"
               >
                 Cancel
               </button>
              <button 
                 onClick={handleReport} 
                 disabled={!reportReason.trim() || isSubmittingReport}
                 className="px-6 py-2 rounded-lg font-bold text-sm transition-colors text-white bg-red-600 hover:bg-red-500 disabled:opacity-50 flex items-center gap-2"
               >
                {isSubmittingReport ? <Loader className="w-4 h-4 animate-spin" /> : 'Submit Report'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ReaderView({ mangas, chapters: globalChapters, manga, chapter, onBack, onChangeChapter, onFetchImages }: { mangas: Manga[], chapters: Chapter[], manga: Manga, chapter: Chapter, onBack: () => void, onChangeChapter: (id: string) => void, onFetchImages: (id: string) => void }) {
  const { user } = useAuth();
  const [showUI, setShowUI] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  // New States
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const [comments, setComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState("");
  const [isPostingComment, setIsPostingComment] = useState(false);
  const [commentsLoading, setCommentsLoading] = useState(true);

  const fetchComments = async () => {
    try {
      setCommentsLoading(true);
      const res = await fetch(`/api/comments?manga_id=${manga.id}&chapter_id=${chapter.id}`);
      const data = await res.json();
      setComments(data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setCommentsLoading(false);
    }
  };

  useEffect(() => {
    fetchComments();
  }, [manga.id, chapter.id]);

  const handlePostComment = async () => {
    if (!newComment || !user) return;
    try {
      setIsPostingComment(true);
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-user-uid': user.uid },
        body: JSON.stringify({ manga_id: manga.id, chapter_id: chapter.id, content: newComment })
      });
      if (res.ok) {
        setNewComment("");
        fetchComments();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsPostingComment(false);
    }
  };

  const handleReport = async () => {
    if (!reportReason || !user) return;
    try {
      setIsSubmittingReport(true);
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-user-uid': user.uid },
        body: JSON.stringify({ target_type: 'chapter', target_id: chapter.id, reason: reportReason })
      });
      if (res.ok) {
        setShowReportModal(false);
        setReportReason("");
        alert("Report submitted successfully.");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsSubmittingReport(false);
    }
  };

  const chapters = globalChapters.filter(c => c.mangaId === manga.id).sort((a,b) => a.chapterNumber - b.chapterNumber);
  const currentIndex = chapters.findIndex(c => c.id === chapter.id);
  const nextChapter = currentIndex < chapters.length - 1 ? chapters[currentIndex + 1] : null;
  const prevChapter = currentIndex > 0 ? chapters[currentIndex - 1] : null;

  useEffect(() => {
    if (chapter.pages.length === 0) {
      onFetchImages(chapter.id);
    }
  }, [chapter.id]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' && nextChapter) {
        onChangeChapter(nextChapter.id);
        scrollRef.current?.scrollTo({ top: 0 });
      } else if (e.key === 'ArrowLeft' && prevChapter) {
        onChangeChapter(prevChapter.id);
        scrollRef.current?.scrollTo({ top: 0 });
      } else if (e.key === 'Escape') {
        onBack();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [nextChapter, prevChapter, onBack, onChangeChapter]);

  const handleNext = () => {
    if (nextChapter) {
      onChangeChapter(nextChapter.id);
      scrollRef.current?.scrollTo({ top: 0 });
    }
  };

  const handlePrev = () => {
    if (prevChapter) {
      onChangeChapter(prevChapter.id);
      scrollRef.current?.scrollTo({ top: 0 });
    }
  };

  return (
    <div className="relative h-screen w-full bg-black flex flex-col overflow-hidden">
      {/* Reader Navbar */}
      <div className={`absolute top-0 left-0 right-0 h-16 bg-gradient-to-b from-black/80 to-transparent z-50 flex items-center justify-between px-4 transition-transform duration-300 ${showUI ? 'translate-y-0' : '-translate-y-full'}`}>
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center text-white transition-colors" title="Go back (Esc)">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex flex-col">
            <span className="text-sm font-bold text-white line-clamp-1">{manga.title}</span>
            <span className="text-[10px] text-slate-400">Chapter {chapter.chapterNumber}: {chapter.title}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button className="w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center text-white transition-colors">
            <Settings className="w-5 h-5" />
          </button>
          <button className="w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center text-white transition-colors">
            <MoreVertical className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Reading Canvas */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto w-full scroll-smooth"
        onClick={() => setShowUI(!showUI)}
      >
        <div className="max-w-3xl mx-auto flex flex-col items-center">
          {chapter.pages.map((page, i) => (
            <img 
              key={i} 
              src={page} 
              alt={`Page ${i + 1}`} 
              className="w-full object-contain mb-[-1px]" // Negative margin fixes tiny gaps between images
              loading="lazy"
              referrerPolicy="no-referrer"
            />
          ))}
          
          <div className="w-full py-20 flex flex-col items-center justify-center gap-6 bg-[#09090b] border-t border-white/5 mt-[-1px] px-4">
            <h3 className="text-2xl font-bold text-white">End of Chapter {chapter.chapterNumber}</h3>
            <p className="text-slate-500 text-sm -mt-2">Use <kbd className="bg-white/10 px-2 py-1 rounded text-white font-mono text-xs">←</kbd> <kbd className="bg-white/10 px-2 py-1 rounded text-white font-mono text-xs">→</kbd> keys to navigate chapters</p>
            <div className="flex items-center gap-4">
              <button 
                disabled={!prevChapter}
                onClick={(e) => { e.stopPropagation(); handlePrev(); }}
                className={`px-6 py-3 rounded-xl font-bold flex items-center gap-2 transition-colors ${!prevChapter ? 'bg-white/5 text-slate-500 cursor-not-allowed' : 'bg-white/10 hover:bg-white/20 text-white'}`}
              >
                <ChevronLeft className="w-5 h-5" />
                Previous
              </button>
              <button 
                disabled={!nextChapter}
                onClick={(e) => { e.stopPropagation(); handleNext(); }}
                className={`px-6 py-3 rounded-xl font-bold transition-colors shadow-lg flex items-center gap-2 ${!nextChapter ? 'bg-white/5 text-slate-500 cursor-not-allowed' : 'bg-orange-600 hover:bg-orange-500 text-white'}`}
              >
                Next Chapter
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
            <div className="flex gap-4 items-center">
              <button onClick={(e) => { e.stopPropagation(); onBack(); }} className="text-sm text-slate-400 hover:text-white mt-4 underline decoration-slate-600 underline-offset-4">Return to Title</button>
              <button onClick={(e) => { e.stopPropagation(); setShowReportModal(true); }} className="text-sm text-red-500 hover:text-red-400 mt-4 underline decoration-red-900 underline-offset-4 flex items-center gap-1.5"><Flag className="w-3.5 h-3.5" /> Report Chapter</button>
            </div>
            
            {/* Comments Section */}
            <div className="w-full max-w-3xl mt-12 bg-slate-900/50 rounded-2xl border border-white/5 p-6" onClick={(e) => e.stopPropagation()}>
              <h4 className="text-lg font-bold text-white flex items-center gap-2 mb-6"><MessageSquare className="w-5 h-5 text-orange-500"/> Discussion</h4>
              
              {user ? (
                <div className="flex gap-3 mb-8">
                  <div className="w-10 h-10 rounded-full bg-slate-800 flex-shrink-0 flex items-center justify-center overflow-hidden">
                    {user.photoURL ? <img src={user.photoURL} className="w-full h-full object-cover"/> : <User className="w-5 h-5 text-slate-400"/>}
                  </div>
                  <div className="flex-1 flex flex-col gap-2">
                    <textarea 
                      value={newComment}
                      onChange={e => setNewComment(e.target.value)}
                      placeholder="What are your thoughts?" 
                      className="w-full bg-slate-800 border border-white/10 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-orange-500 resize-none h-24"
                    />
                    <button 
                      onClick={handlePostComment}
                      disabled={!newComment || isPostingComment}
                      className="self-end px-5 py-2 bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white font-bold rounded-lg text-sm transition-colors"
                    >
                      {isPostingComment ? 'Posting...' : 'Post Comment'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mb-8 p-4 bg-orange-500/10 border border-orange-500/20 rounded-xl text-center">
                  <p className="text-sm text-orange-400 font-medium">Please sign in to leave a comment.</p>
                </div>
              )}

              <div className="space-y-4">
                {commentsLoading ? (
                  <div className="text-center py-8 text-slate-500"><Loader className="w-6 h-6 animate-spin mx-auto text-orange-500" /></div>
                ) : comments.length > 0 ? comments.map(c => (
                  <div key={c.id} className="flex gap-4">
                    <div className="w-10 h-10 rounded-full bg-slate-800 flex-shrink-0 flex items-center justify-center text-xs font-bold text-slate-400 uppercase">
                      {c.user_email ? c.user_email.slice(0,2) : 'A'}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                         <span className="font-bold text-white text-sm">{c.user_email?.split('@')[0] || 'Anonymous'}</span>
                         <span className="text-[10px] text-slate-500">{new Date(c.created_at).toLocaleString()}</span>
                      </div>
                      <p className="text-slate-300 text-sm">{c.content}</p>
                    </div>
                  </div>
                )) : (
                  <p className="text-center text-slate-500 py-8 text-sm">No comments yet. Be the first to start the discussion!</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {showReportModal && (
        <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-white/10 rounded-2xl w-full max-w-md overflow-hidden relative shadow-2xl flex flex-col">
            <div className="p-6 border-b border-white/5 flex items-center justify-between">
              <h3 className="text-xl font-bold text-white tracking-tight flex items-center gap-2"><Flag className="w-5 h-5 text-red-500"/> Report content</h3>
              <button onClick={() => setShowReportModal(false)} className="text-slate-400 hover:text-white"><Settings className="w-5 h-5 rotate-45 opacity-0"/></button>
            </div>
            <div className="p-6 flex flex-col gap-4 text-sm text-slate-300">
              <p>You are reporting: <strong className="text-white">{manga.title} - Ch. {chapter.chapterNumber}</strong></p>
              <div className="flex flex-col gap-2">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Reason</label>
                <textarea 
                  value={reportReason}
                  onChange={e => setReportReason(e.target.value)}
                  placeholder="E.g., Missing pages, Translation errors, Inappropriate content..." 
                  className="w-full bg-slate-800 border border-white/10 rounded-lg p-3 text-white focus:outline-none focus:border-red-500 resize-none h-24"
                />
              </div>
            </div>
            <div className="p-6 bg-slate-900/50 border-t border-white/5 flex justify-end gap-3">
              <button 
                onClick={() => setShowReportModal(false)}
                className="px-4 py-2 hover:bg-white/5 text-slate-300 font-bold rounded-lg transition-colors"
              >Cancel</button>
              <button 
                onClick={handleReport}
                disabled={!reportReason || isSubmittingReport}
                className="px-6 py-2 bg-red-600 hover:bg-red-500 text-white font-bold rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                {isSubmittingReport ? <Loader className="w-4 h-4 animate-spin"/> : null} 
                Submit Report
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reading Progress Footer */}
      <div className={`absolute bottom-0 left-0 right-0 h-12 bg-black/80 backdrop-blur-md border-t border-white/10 z-50 flex items-center justify-center px-4 transition-transform duration-300 ${showUI ? 'translate-y-0' : 'translate-y-full'}`}>
        <div className="w-full max-w-2xl flex items-center gap-4">
          <span className="text-xs font-mono text-slate-400">01</span>
          <div className="flex-1 h-1.5 bg-white/10 rounded-full overflow-hidden cursor-pointer">
            <div className="h-full bg-orange-500 rounded-full w-1/3"></div>
          </div>
          <span className="text-xs font-mono text-slate-400">{chapter.pages.length < 10 ? `0${chapter.pages.length}` : chapter.pages.length}</span>
        </div>
      </div>
    </div>
  );
}

function CategoryView({ mangas, genre, onSelectManga, isLoading, onLoadMore }: { mangas: Manga[], genre: string; onSelectManga: (id: string) => void, isLoading: boolean, onLoadMore: () => void }) {
  // mangas are already filtered by the API! Just render them directly.
  return (
    <div className="p-6 md:p-8 flex flex-col gap-8 max-w-7xl mx-auto w-full">
      <div className="flex items-center gap-3 border-b border-white/10 pb-6">
        <div className="w-12 h-12 rounded-xl bg-orange-600/10 flex items-center justify-center text-orange-500">
          <Hash className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-3xl font-black text-white tracking-tight">{genre}</h1>
          <p className="text-slate-400 text-sm mt-1">{isLoading ? 'Loading...' : `${mangas.length} series loaded`}</p>
        </div>
      </div>

      {mangas.length === 0 && !isLoading ? (
        <div className="text-center py-20 text-slate-500 border border-dashed border-white/10 rounded-2xl flex flex-col items-center gap-4">
          <Search className="w-8 h-8 opacity-50" />
          <p>No manga found in this category yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {mangas.map((manga, i) => (
            <div key={manga.id + i} className="group cursor-pointer flex flex-col gap-3" onClick={() => onSelectManga(manga.id)}>
              <div className="relative aspect-[3/4] bg-slate-800 rounded-xl overflow-hidden border border-white/5">
                <div 
                  className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-110"
                  style={{ backgroundImage: `url(${manga.coverUrl})` }}
                ></div>
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent transition-opacity group-hover:opacity-80"></div>
                <div className="absolute top-3 right-3 z-10">
                  <span className="px-2 py-1 bg-black/60 backdrop-blur-md border border-white/10 text-[10px] font-bold rounded text-white shadow-lg">★ {manga.rating}</span>
                </div>
              </div>
              <div>
                <h3 className="font-bold text-sm leading-snug text-white group-hover:text-orange-500 transition-colors line-clamp-1">{manga.title}</h3>
                <p className="text-xs text-slate-500 font-medium mt-1">{manga.status} • {(manga.views / 1000000).toFixed(1)}M views</p>
              </div>
            </div>
          ))}
        </div>
      )}
      
      {mangas.length > 0 && (
        <div className="mt-8 flex justify-center">
          <button 
            onClick={onLoadMore} 
            disabled={isLoading}
            className="px-8 py-3 bg-white/5 border border-white/10 hover:bg-white/10 text-white font-bold rounded-xl transition-colors disabled:opacity-50"
          >
            {isLoading ? 'Loading...' : 'Load More'}
          </button>
        </div>
      )}
    </div>
  );
}

function BrowseView({ mangas, onSelectManga, isLoading, keyword, onLoadMore }: { mangas: Manga[], onSelectManga: (id: string) => void, isLoading: boolean, keyword: string, onLoadMore: () => void }) {
  return (
    <div className="p-6 md:p-8 flex flex-col gap-8 max-w-7xl mx-auto w-full">
      <div className="flex items-center gap-3 border-b border-white/10 pb-6">
        <div className="w-12 h-12 rounded-xl bg-orange-600/10 flex items-center justify-center text-orange-500">
          <Compass className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-3xl font-black text-white tracking-tight">{keyword ? `Search: ${keyword}` : 'Search Results'}</h1>
          <p className="text-slate-400 text-sm mt-1">{isLoading ? 'Loading...' : `${mangas.length} series loaded`}</p>
        </div>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {mangas.map((manga, i) => (
          <div key={manga.id + i} className="group cursor-pointer flex flex-col gap-3" onClick={() => onSelectManga(manga.id)}>
            <div className="relative aspect-[3/4] bg-slate-800 rounded-xl overflow-hidden border border-white/5">
              <div 
                className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-110"
                style={{ backgroundImage: `url(${manga.coverUrl})` }}
              ></div>
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent transition-opacity group-hover:opacity-80"></div>
              <div className="absolute top-3 right-3 z-10">
                <span className="px-2 py-1 bg-black/60 backdrop-blur-md border border-white/10 text-[10px] font-bold rounded text-white shadow-lg">★ {manga.rating}</span>
              </div>
            </div>
            <div>
              <h3 className="font-bold text-sm leading-snug text-white group-hover:text-orange-500 transition-colors line-clamp-1">{manga.title}</h3>
              <p className="text-xs text-slate-500 font-medium mt-1">{manga.status} • {(manga.views / 1000000).toFixed(1)}M views</p>
            </div>
          </div>
        ))}
      </div>
      
      {mangas.length > 0 && (
        <div className="mt-8 flex justify-center">
          <button 
            onClick={onLoadMore} 
            disabled={isLoading}
            className="px-8 py-3 bg-white/5 border border-white/10 hover:bg-white/10 text-white font-bold rounded-xl transition-colors disabled:opacity-50"
          >
            {isLoading ? 'Loading...' : 'Load More'}
          </button>
        </div>
      )}
    </div>
  );
}

function NewChaptersView({ mangas, onSelectManga }: { mangas: Manga[], onSelectManga: (id: string) => void }) {
  const recent = [...mangas].reverse();
  return (
    <div className="p-6 md:p-8 flex flex-col gap-8 max-w-7xl mx-auto w-full">
      <div className="flex items-center gap-3 border-b border-white/10 pb-6">
        <div className="w-12 h-12 rounded-xl bg-orange-600/10 flex items-center justify-center text-orange-500">
          <BookOpen className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-3xl font-black text-white tracking-tight">New Chapters</h1>
          <p className="text-slate-400 text-sm mt-1">Recently updated series</p>
        </div>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {recent.map((manga, i) => (
          <div key={manga.id + "-" + i} className="group cursor-pointer flex flex-col gap-3" onClick={() => onSelectManga(manga.id)}>
            <div className="relative aspect-[3/4] bg-slate-800 rounded-xl overflow-hidden border border-white/5">
              <div className="absolute top-3 left-3 z-10 px-2 py-1 bg-orange-500 text-[10px] font-bold rounded text-white shadow-lg uppercase tracking-wider">Updated</div>
              <div 
                className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-110"
                style={{ backgroundImage: `url(${manga.coverUrl})` }}
              ></div>
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent transition-opacity group-hover:opacity-80"></div>
            </div>
            <div>
              <h3 className="font-bold text-sm leading-snug text-white group-hover:text-orange-500 transition-colors line-clamp-1">{manga.title}</h3>
              <p className="text-xs text-slate-500 font-medium mt-1">Ch. {(Math.floor(manga.views % 100)) + 1} • {Math.floor(Math.random() * 24) + 1}h ago</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function HistoryView({ mangas, readHistory, chapters, onSelectManga }: { mangas: Manga[], readHistory: Record<string, string>, chapters: Chapter[], onSelectManga: (id: string) => void }) {
  const historyMangas = Object.keys(readHistory).map(id => mangas.find(m => m.id === id)).filter(Boolean) as Manga[];

  return (
    <div className="p-6 md:p-8 flex flex-col gap-8 max-w-7xl mx-auto w-full">
      <div className="flex items-center gap-3 border-b border-white/10 pb-6">
        <div className="w-12 h-12 rounded-xl bg-orange-600/10 flex items-center justify-center text-orange-500">
          <Clock className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-3xl font-black text-white tracking-tight">Reading History</h1>
          <p className="text-slate-400 text-sm mt-1">Pick up where you left off</p>
        </div>
      </div>
      
      {historyMangas.length === 0 ? (
        <div className="text-center py-20 text-slate-500 border border-dashed border-white/10 rounded-2xl flex flex-col items-center gap-4">
          <Clock className="w-8 h-8 opacity-50" />
          <p>No reading history found.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {historyMangas.map((manga, i) => {
            const chId = readHistory[manga.id];
            const ch = chapters.find(c => c.id === chId);
            return (
              <div key={manga.id + "-" + i} className="group cursor-pointer flex items-center gap-4 bg-slate-900/50 p-4 rounded-xl border border-white/5 hover:border-white/10 transition-colors" onClick={() => onSelectManga(manga.id)}>
                <div className="w-16 h-20 bg-slate-800 rounded-md overflow-hidden shrink-0">
                   <img src={manga.coverUrl} alt={manga.title} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1">
                  <h3 className="font-bold text-base text-white group-hover:text-orange-500 transition-colors">{manga.title}</h3>
                  <p className="text-sm text-slate-400 mt-1">{ch ? `Chapter ${ch.chapterNumber}` : "Started reading"}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function BookmarksView({ bookmarkIds, onSelectManga }: { bookmarkIds: string[], onSelectManga: (id: string) => void }) {
  const [bookmarks, setBookmarks] = useState<Manga[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (bookmarkIds.length === 0) {
      setBookmarks([]);
      return;
    }
    setIsLoading(true);
    fetch(`/api/mangas/${bookmarkIds.join(',')}`)
      .then(res => res.json())
      .then(data => {
        if (data.mangas) {
          setBookmarks(data.mangas);
        }
      })
      .catch(console.error)
      .finally(() => setIsLoading(false));
  }, [bookmarkIds]);

  return (
    <div className="p-6 md:p-8 flex flex-col gap-8 max-w-7xl mx-auto w-full">
      <div className="flex items-center gap-3 border-b border-white/10 pb-6">
        <div className="w-12 h-12 rounded-xl bg-orange-600/10 flex items-center justify-center text-orange-500">
          <Bookmark className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-3xl font-black text-white tracking-tight">Bookmarks</h1>
          <p className="text-slate-400 text-sm mt-1">Your saved series</p>
        </div>
      </div>
      
      {isLoading ? (
        <div className="flex justify-center p-12">
          <span className="w-8 h-8 rounded-full border-2 border-orange-500 border-t-transparent animate-spin"></span>
        </div>
      ) : bookmarks.length === 0 ? (
        <div className="text-center py-20 bg-white/5 border border-white/10 border-dashed rounded-xl">
          <Bookmark className="w-12 h-12 mx-auto text-slate-500 mb-4 opacity-50" />
          <h3 className="text-xl font-bold text-white mb-2">No bookmarks yet</h3>
          <p className="text-slate-400 max-w-sm mx-auto">Series you add to your library will appear here for easy access.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {bookmarks.map((manga, i) => (
             <div key={manga.id + "-" + i} className="group cursor-pointer flex flex-col gap-3" onClick={() => onSelectManga(manga.id)}>
             <div className="relative aspect-[3/4] bg-slate-800 rounded-xl overflow-hidden border border-white/5">
               <div 
                 className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-110"
                 style={{ backgroundImage: `url(${manga.coverUrl})` }}
               ></div>
             <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent transition-opacity group-hover:opacity-80"></div>
           </div>
           <div>
             <h3 className="font-bold text-sm leading-snug text-white group-hover:text-orange-500 transition-colors line-clamp-1">{manga.title}</h3>
             <p className="text-xs text-slate-500 font-medium mt-1">Saved</p>
           </div>
         </div>
        ))}
      </div>
      )}
    </div>
  );
}

function ProfileView({ onAccessAdmin }: { onAccessAdmin: () => void }) {
  const { user, signInWithGoogle, signInWithEmail, logout } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [role, setRole] = useState('user');
  
  useEffect(() => {
    if (user?.uid) {
      fetch(`/api/users/${user.uid}/role`)
        .then(r => r.json())
        .then(d => setRole(d.role));
    }
  }, [user]);

  if (!user) {
    const handleEmailLogin = async (e: React.FormEvent) => {
      e.preventDefault();
      try {
        setLoginError('');
        await signInWithEmail(email, password);
      } catch (err: any) {
        setLoginError(err.message);
      }
    };

    return (
      <div className="p-6 md:p-8 flex flex-col gap-8 max-w-lg mx-auto w-full items-center justify-center min-h-[60vh]">
        <div className="w-24 h-24 rounded-full bg-slate-800 border-2 border-slate-700 flex items-center justify-center mb-4">
          <User className="w-10 h-10 text-slate-500" />
        </div>
        <h1 className="text-3xl font-black text-white tracking-tight text-center">Sign in to MangaElite</h1>
        <p className="text-slate-400 text-center max-w-sm">Save your reading history, bookmark your favorite series, and sync across devices.</p>
        
        <form onSubmit={handleEmailLogin} className="w-full flex flex-col gap-4 bg-white/5 p-6 rounded-xl border border-white/10">
          {loginError && <div className="p-3 bg-red-500/10 text-red-500 text-sm rounded-lg border border-red-500/20">{loginError}</div>}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Email</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} required className="bg-slate-900 border border-white/10 rounded-lg p-3 text-sm text-white focus:outline-none focus:border-orange-500" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Password</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} required className="bg-slate-900 border border-white/10 rounded-lg p-3 text-sm text-white focus:outline-none focus:border-orange-500" />
          </div>
          <button type="submit" className="mt-2 bg-orange-600 text-white font-bold py-3 rounded-lg hover:bg-orange-500 transition-colors">Sign In</button>
        </form>

        <div className="flex items-center gap-4 w-full">
          <div className="h-px bg-white/10 flex-1"></div>
          <span className="text-xs text-slate-500 font-bold uppercase">Or</span>
          <div className="h-px bg-white/10 flex-1"></div>
        </div>

        <button onClick={signInWithGoogle} className="w-full flex items-center justify-center gap-3 px-8 py-3.5 bg-white text-black hover:bg-slate-200 font-bold rounded-xl transition-colors">
          <LogIn className="w-5 h-5" />
          Continue with Google
        </button>
      </div>
    );
  }

  const handleUpdateProfile = () => {
    alert("Profile updated successfully (mock)");
  };
  
  const handleUpdatePassword = () => {
    alert("Password updated successfully (mock)");
  };

  return (
    <div className="p-6 md:p-8 flex flex-col gap-8 max-w-3xl mx-auto w-full">
      <div className="flex flex-col md:flex-row md:items-center gap-6 pb-8 border-b border-white/10">
        <div className="w-24 h-24 rounded-full bg-slate-800 border-2 border-orange-500 flex items-center justify-center overflow-hidden shrink-0">
          {user.photoURL ? (
            <img src={user.photoURL} alt={user.displayName || "Avatar"} className="w-full h-full object-cover" />
          ) : (
            <User className="w-10 h-10 text-slate-400" />
          )}
        </div>
        <div className="flex-1">
          <h1 className="text-3xl font-black text-white tracking-tight">{user.displayName || user.email?.split('@')[0]}</h1>
          <p className="text-slate-400 mt-1">{user.email}</p>
          <div className="flex flex-wrap gap-4 mt-4">
            <div className="text-center bg-slate-900/50 px-4 py-2 rounded-lg border border-white/5">
              <span className="block font-black text-xl text-white">0</span>
              <span className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Chapters Read</span>
            </div>
            <div className="text-center bg-slate-900/50 px-4 py-2 rounded-lg border border-white/5">
              <span className="block font-black text-xl text-white">0</span>
              <span className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Bookmarks</span>
            </div>
            {role !== 'user' && (
              <div className="text-center bg-orange-500/10 px-4 py-2 rounded-lg border border-orange-500/20">
                <span className="block font-black text-xl text-orange-500 capitalize">{role}</span>
                <span className="text-[10px] uppercase tracking-wider text-orange-500 font-bold">Account Role</span>
              </div>
            )}
          </div>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {role !== 'user' && (
          <button onClick={onAccessAdmin} className="flex items-center justify-center gap-2 w-full py-4 bg-orange-600/10 hover:bg-orange-600/20 text-orange-500 font-bold rounded-xl border border-orange-500/20 transition-colors">
            <Settings className="w-5 h-5" />
            Control Panel ({role})
          </button>
        )}
        
        <button onClick={logout} className="flex items-center justify-center gap-2 w-full py-4 bg-white/5 hover:bg-white/10 text-white font-bold rounded-xl border border-white/10 transition-colors">
          <LogOut className="w-5 h-5" />
          Sign Out
        </button>
      </div>

      <div className="flex flex-col gap-4 mt-4">
        <h2 className="font-bold text-lg text-white mb-2">Account Settings</h2>
        <div className="bg-slate-900/50 border border-white/5 rounded-xl p-6 flex flex-col gap-4">
            <h3 className="font-bold text-white text-sm">Update Profile</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Display Name</label>
                <input type="text" placeholder="Your name" className="bg-slate-800 border border-white/10 rounded-lg p-3 text-sm text-white focus:outline-none focus:border-orange-500" defaultValue={user.displayName || ''} />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Photo URL</label>
                <input type="text" placeholder="https://" className="bg-slate-800 border border-white/10 rounded-lg p-3 text-sm text-white focus:outline-none focus:border-orange-500" defaultValue={user.photoURL || ''} />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Bio</label>
                <textarea placeholder="About you..." className="bg-slate-800 border border-white/10 rounded-lg p-3 text-sm text-white focus:outline-none focus:border-orange-500 h-24"></textarea>
            </div>
            <button onClick={handleUpdateProfile} className="bg-white/10 hover:bg-white/20 text-white font-bold py-2.5 px-6 rounded-lg self-start text-sm transition-colors mt-2">Update Profile</button>
        </div>

        <div className="bg-slate-900/50 border border-white/5 rounded-xl p-6 flex flex-col gap-4">
            <h3 className="font-bold text-white text-sm">Change Password</h3>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">New Password</label>
              <input type="password" placeholder="••••••••" className="bg-slate-800 border border-white/10 rounded-lg p-3 text-sm text-white focus:outline-none focus:border-orange-500" />
            </div>
            <button onClick={handleUpdatePassword} className="bg-white/10 hover:bg-white/20 text-white font-bold py-2.5 px-6 rounded-lg self-start text-sm transition-colors mt-2">Update Password</button>
        </div>
      </div>
    </div>
  );
}

