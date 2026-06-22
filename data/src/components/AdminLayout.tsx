import { useState, useEffect } from "react";
import { 
  BarChart, Book, BookOpen, Hash, Users, PenTool, MessageSquare, Flag, Settings, 
  Search, Filter, Plus, Edit2, Trash2, Eye, EyeOff, Lock, Unlock, UploadCloud, ChevronDown, Activity, Loader
} from "lucide-react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
  useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GENRES } from "../data";

type AdminTab = "dashboard" | "mangas" | "chapters" | "categories" | "authors" | "users" | "comments" | "reports";

export function AdminLayout({ user }: { user: any }) {
  const [activeTab, setActiveTab] = useState<AdminTab>("dashboard");
  const [role, setRole] = useState<string>("user");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.uid) {
      fetch(`/api/users/${user.uid}/role`)
        .then(r => r.json())
        .then(data => {
          setRole(data.role);
          setLoading(false);
        }).catch(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [user]);

  if (loading) return <div className="p-8 text-center"><Loader className="w-8 h-8 animate-spin mx-auto text-orange-500" /></div>;
  if (!user || (role !== "admin" && role !== "uploader")) {
    return <div className="p-8 text-center text-white">Access Denied</div>;
  }
  
  return (
    <div className="flex w-full h-full bg-[#09090b] text-slate-100">
      {/* Admin Sidebar */}
      <aside className="w-64 border-r border-white/5 bg-[#0c0c0e] flex flex-col p-4 shrink-0 overflow-y-auto">
        <div className="mb-8 px-2 flex items-center gap-3">
          <div className="w-8 h-8 bg-red-600/20 text-red-500 rounded-lg flex items-center justify-center font-black">A</div>
          <div>
            <h2 className="text-sm font-bold tracking-tight text-white uppercase">{role === 'uploader' ? 'Uploader Panel' : 'Admin Panel'}</h2>
            <p className="text-[10px] text-slate-400">Control Center</p>
          </div>
        </div>

        <div className="space-y-1">
          <AdminNavItem active={activeTab === "dashboard"} onClick={() => setActiveTab("dashboard")} icon={BarChart} label="Dashboard" />
          <AdminNavItem active={activeTab === "mangas"} onClick={() => setActiveTab("mangas")} icon={Book} label="Series & Chapters" />
          {role === 'admin' && (
            <>
              <AdminNavItem active={activeTab === "categories"} onClick={() => setActiveTab("categories")} icon={Hash} label="Categories" />
              <AdminNavItem active={activeTab === "authors"} onClick={() => setActiveTab("authors")} icon={PenTool} label="Authors" />
              <AdminNavItem active={activeTab === "users"} onClick={() => setActiveTab("users")} icon={Users} label="Users" />
              <AdminNavItem active={activeTab === "comments"} onClick={() => setActiveTab("comments")} icon={MessageSquare} label="Comments" />
              <AdminNavItem active={activeTab === "reports"} onClick={() => setActiveTab("reports")} icon={Flag} label="Reports" />
            </>
          )}
        </div>
      </aside>

      {/* Admin Content */}
      <main className="flex-1 overflow-y-auto bg-[#09090b] relative">
        <div className="p-8 max-w-7xl mx-auto">
          {activeTab === "dashboard" && <AdminDashboard user={user} />}
          {activeTab === "mangas" && <AdminMangas user={user} role={role} />}
          {role === 'admin' && activeTab === "categories" && <AdminCategories user={user} />}
          {role === 'admin' && activeTab === "authors" && <AdminAuthors user={user} />}
          {role === 'admin' && activeTab === "users" && <AdminUsers user={user} />}
          {role === 'admin' && activeTab === "comments" && <AdminComments user={user} />}
          {role === 'admin' && activeTab === "reports" && <AdminReports user={user} />}
        </div>
      </main>
    </div>
  );
}

function AdminNavItem({ active, onClick, icon: Icon, label }: { active: boolean; onClick: () => void; icon: any; label: string }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
        active ? "bg-red-600/10 text-red-500" : "text-slate-400 hover:text-white hover:bg-white/5"
      }`}
    >
      <Icon className={`w-4 h-4 ${active ? "opacity-100" : "opacity-50"}`} />
      <span>{label}</span>
    </button>
  );
}

// 1. Dashboard
function AdminDashboard({ user }: { user: any }) {
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    fetch('/api/admin/stats', { headers: { 'x-user-uid': user.uid } })
      .then(res => res.json())
      .then(data => setStats(data));
  }, [user]);

  if (!stats) return <Loader className="animate-spin text-orange-500 w-8 h-8" />;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-3xl font-black text-white tracking-tight">Dashboard Overview</h1>
        <p className="text-slate-400 text-sm mt-1">Platform statistics and recent activity</p>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard label="Total Series" value={stats.totalMangas} trend="+0 this wk" />
        <StatCard label="Total Chapters" value={stats.totalChapters} trend="+0 this wk" />
        {stats.totalUsers !== undefined && <StatCard label="Total Users" value={stats.totalUsers} trend="+0 this mo" />}
        <StatCard label="Total Views" value={stats.totalViews} trend="+0 this mo" />
        <StatCard label="Total Comments" value="0" trend="+0 this mo" />
        <StatCard label="Revenue (Premium)" value="$0" trend="0% this mo" />
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-slate-900/50 border border-white/5 rounded-xl p-6">
           <h3 className="font-bold text-white mb-6">Traffic & Views (30 days)</h3>
           <div className="h-64 flex items-end gap-2 text-slate-500">
              {[40, 50, 30, 60, 45, 70, 80, 65, 90, 85, 100, 75].map((h, i) => (
                <div key={i} className="flex-1 bg-orange-500/20 hover:bg-orange-500 transition-colors rounded-t-sm" style={{ height: `${h}%` }}></div>
              ))}
           </div>
        </div>
        <div className="bg-slate-900/50 border border-white/5 rounded-xl p-6">
           <h3 className="font-bold text-white mb-6">Recent Activity</h3>
           <div className="space-y-4">
              <ActivityRow icon={UploadCloud} color="text-green-500" text="Dashboard stats loaded." time="Just now" />
           </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, trend }: { label: string; value: string | number; trend: string }) {
  return (
    <div className="bg-slate-900/50 border border-white/5 rounded-xl p-6 hover:bg-white/5 transition-colors">
       <span className="text-[10px] uppercase tracking-wider text-slate-500 font-bold mb-2 block">{label}</span>
       <span className="text-3xl font-black text-white">{value}</span>
       <span className="text-[10px] text-green-500 block mt-2">{trend}</span>
    </div>
  );
}

function ActivityRow({ icon: Icon, color, text, time }: any) {
  return (
    <div className="flex items-start gap-4">
      <div className={`p-2 rounded-lg bg-slate-800 border border-white/5 ${color}`}>
        <Icon className="w-4 h-4" />
      </div>
      <div>
        <p className="text-sm text-slate-300">{text}</p>
        <p className="text-xs text-slate-500 mt-1">{time}</p>
      </div>
    </div>
  )
}

// 2. Mangas & Chapters
function AdminMangas({ user, role }: { user: any, role: string }) {
  const [isAdding, setIsAdding] = useState(false);
  const [editingManga, setEditingManga] = useState<any | null>(null);
  const [mangas, setMangas] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [formData, setFormData] = useState({
    title: '', id: '', author: '', description: '', thumbnail: '', status: 'Ongoing'
  });

  const fetchMangas = () => {
    setLoading(true);
    fetch('/api/admin/mangas', { headers: { 'x-user-uid': user.uid } })
      .then(res => res.json())
      .then(data => {
        setMangas(data.mangas || []);
        setLoading(false);
      }).catch(() => setLoading(false));
  };

  useEffect(() => {
    fetchMangas();
  }, [user]);

  const handleSave = () => {
    fetch('/api/admin/mangas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-uid': user.uid },
      body: JSON.stringify(formData)
    }).then(res => res.json())
      .then(data => {
        if (data.success) {
          setIsAdding(false);
          setFormData({ title: '', id: '', author: '', description: '', thumbnail: '', status: 'Ongoing' });
          fetchMangas();
        } else {
          alert('Error: ' + data.error);
        }
      });
  };

  const handleUpdate = () => {
    setEditingManga(null);
    fetchMangas();
  };

  const handleDelete = (id: string) => {
    if (!confirm('Are you sure you want to delete this manga?')) return;
    fetch(`/api/admin/mangas/${id}`, {
      method: 'DELETE',
      headers: { 'x-user-uid': user.uid }
    }).then(res => res.json())
      .then(data => {
        if (data.success) fetchMangas();
      });
  };

  if (isAdding) {
    return (
       <div className="flex flex-col gap-6 max-w-4xl max-w-3xl">
          <div className="flex items-center justify-between">
            <h1 className="text-3xl font-black text-white tracking-tight">Add New Manga</h1>
            <button onClick={() => setIsAdding(false)} className="text-slate-400 hover:text-white px-4 py-2 font-medium text-sm">Cancel</button>
          </div>
          <div className="bg-slate-900/50 border border-white/5 rounded-xl p-8 flex flex-col gap-6">
             <div className="grid grid-cols-2 gap-6">
               <div className="flex flex-col gap-2">
                 <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Title</label>
                 <input type="text" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} className="bg-slate-800 border border-white/5 rounded-lg p-3 text-sm text-white focus:outline-none focus:border-orange-500" placeholder="Main Title" />
               </div>
               <div className="flex flex-col gap-2">
                 <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Slug ID (Optional)</label>
                 <input type="text" value={formData.id} onChange={e => setFormData({...formData, id: e.target.value})} className="bg-slate-800 border border-white/5 rounded-lg p-3 text-sm text-white focus:outline-none focus:border-orange-500" placeholder="leave blank to auto-generate" />
               </div>
               <div className="flex flex-col gap-2">
                 <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Author</label>
                 <input type="text" value={formData.author} onChange={e => setFormData({...formData, author: e.target.value})} className="bg-slate-800 border border-white/5 rounded-lg p-3 text-sm text-white focus:outline-none focus:border-orange-500" placeholder="Author name" />
               </div>
               <div className="flex flex-col gap-2">
                 <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Cover Image URL</label>
                 <input type="text" value={formData.thumbnail} onChange={e => setFormData({...formData, thumbnail: e.target.value})} className="bg-slate-800 border border-white/5 rounded-lg p-3 text-sm text-white focus:outline-none focus:border-orange-500" placeholder="https://" />
               </div>
             </div>
             
             <div className="flex flex-col gap-2">
                 <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Description</label>
                 <textarea value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} className="bg-slate-800 border border-white/5 rounded-lg p-3 text-sm text-white focus:outline-none focus:border-orange-500 h-32" placeholder="Synopsis..."></textarea>
             </div>

             <div className="grid grid-cols-2 gap-6">
               <div className="flex flex-col gap-2">
                 <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Status</label>
                 <select value={formData.status} onChange={e => setFormData({...formData, status: e.target.value})} className="bg-slate-800 border border-white/5 rounded-lg p-3 text-sm text-white focus:outline-none focus:border-orange-500">
                    <option value="Ongoing">Ongoing</option>
                    <option value="Completed">Completed</option>
                    <option value="Hiatus">Hiatus</option>
                 </select>
               </div>
             </div>
             
             <button onClick={handleSave} className="mt-4 bg-orange-500 text-white px-6 py-3 rounded-lg font-bold hover:bg-orange-600 transition-colors self-start">
               Save Manga
             </button>
          </div>
       </div>
    );
  }

  if (editingManga) {
    return <MangaDetailManager user={user} manga={editingManga} onClose={() => setEditingManga(null)} onSave={handleUpdate} />;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-black text-white tracking-tight">Series & Chapters</h1>
        <button onClick={() => setIsAdding(true)} className="bg-orange-500 text-white px-4 py-2 rounded-lg font-bold text-sm hover:bg-orange-600 transition-colors flex items-center gap-2">
          <Plus className="w-4 h-4" /> Add New Manga
        </button>
      </div>

      <div className="bg-slate-900/50 border border-white/5 rounded-xl overflow-hidden">
         <table className="w-full text-left text-sm">
           <thead className="bg-slate-800 text-slate-400 text-xs uppercase tracking-wider">
             <tr>
               <th className="px-6 py-4 font-medium">Title</th>
               <th className="px-6 py-4 font-medium">Status</th>
               <th className="px-6 py-4 font-medium">Chapters</th>
               <th className="px-6 py-4 font-medium">Views</th>
               {role === 'admin' && <th className="px-6 py-4 font-medium">Uploader</th>}
               <th className="px-6 py-4 font-medium text-right">Actions</th>
             </tr>
           </thead>
           <tbody className="divide-y divide-white/5 text-slate-300">
             {loading ? <tr><td colSpan={6} className="text-center py-8"><Loader className="w-6 h-6 animate-spin mx-auto text-orange-500" /></td></tr> : mangas.map(manga => (
               <tr key={manga.id} className="hover:bg-white/5 transition-colors group">
                 <td className="px-6 py-4">
                   <div className="flex items-center gap-3">
                     <img src={manga.thumbnail} className="w-10 h-14 rounded object-cover bg-slate-800" />
                     <div>
                       <div className="font-bold text-white group-hover:text-orange-500 cursor-pointer" onClick={() => setEditingManga(manga)}>{manga.title}</div>
                       <div className="text-xs text-slate-500">{manga.tags?.slice(0, 2).join(', ')}</div>
                     </div>
                   </div>
                 </td>
                 <td className="px-6 py-4">
                   <span className="px-2 py-1 rounded text-[10px] font-bold uppercase tracking-widest bg-green-500/10 text-green-500">{manga.status}</span>
                 </td>
                 <td className="px-6 py-4 font-mono">{manga.chapter_count || 0}</td>
                 <td className="px-6 py-4 font-mono">{manga.views}</td>
                 {role === 'admin' && <td className="px-6 py-4 text-xs font-mono opacity-50">{manga.uploader_id?.slice(0,8)}</td>}
                 <td className="px-6 py-4 text-right">
                   <div className="flex items-center justify-end gap-2 opacity-100 md:opacity-50 group-hover:opacity-100 transition-opacity">
                     <button onClick={() => setEditingManga(manga)} className="p-2 bg-slate-800 rounded hover:bg-slate-700 text-slate-300"><Edit2 className="w-4 h-4" /></button>
                     <button onClick={() => handleDelete(manga.id)} className="p-2 bg-red-500/10 rounded hover:bg-red-500/20 text-red-500"><Trash2 className="w-4 h-4" /></button>
                   </div>
                 </td>
               </tr>
             ))}
             {mangas.length === 0 && !loading && (
               <tr><td colSpan={6} className="text-center py-8 text-slate-500">No series found.</td></tr>
             )}
           </tbody>
         </table>
      </div>
    </div>
  );
}

function MangaDetailManager({ user, manga, onClose, onSave }: { user: any, manga: any, onClose: () => void, onSave: () => void }) {
  const [chapters, setChapters] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddingChapter, setIsAddingChapter] = useState(false);
  const [newChapter, setNewChapter] = useState({ title: '', chapter_number: 1, url: '' });
  
  const [formData, setFormData] = useState({
    title: manga.title || '',
    author: manga.author || '',
    thumbnail: manga.thumbnail || '',
    status: manga.status || 'Ongoing',
    description: manga.description || ''
  });

  const [selectedChapter, setSelectedChapter] = useState<any | null>(null);

  useEffect(() => {
    fetchChapters();
  }, [manga.id]);

  const fetchChapters = () => {
    setLoading(true);
    fetch(`/api/mangas/${manga.id}`)
      .then(res => res.json())
      .then(data => {
        setChapters(data.chapters || []);
        if (data.chapters && data.chapters.length > 0) {
          setNewChapter(prev => ({ ...prev, chapter_number: data.chapters.length + 1 }));
        }
        setLoading(false);
      });
  };

  const handleAddChapter = () => {
    if (!newChapter.title) return;
    fetch('/api/admin/chapters', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-uid': user.uid },
      body: JSON.stringify({ ...newChapter, manga_id: manga.id })
    }).then(r => r.json()).then(d => {
      if (d.success) {
        setIsAddingChapter(false);
        setNewChapter({ title: '', chapter_number: chapters.length + 1, url: '' });
        fetchChapters();
      } else {
        alert(d.error);
      }
    });
  };

  const handleDeleteChapter = (id: string, e: any) => {
    e.stopPropagation();
    if (!confirm('Delete this chapter?')) return;
    fetch(`/api/admin/chapters/${id}`, {
      method: 'DELETE',
      headers: { 'x-user-uid': user.uid }
    }).then(r => r.json()).then(d => {
      if (d.success) {
        setChapters(chapters.filter(c => c.id !== id));
      }
    });
  };

  const handleSaveMangaInfo = () => {
    fetch(`/api/admin/mangas/${manga.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'x-user-uid': user.uid },
      body: JSON.stringify({ ...manga, ...formData })
    }).then(res => res.json())
      .then(data => {
        if (data.success) {
          alert('Saved metadata successfully!');
          onSave(); // Refresh manga list
        } else {
          alert('Error updating metadata: ' + data.error);
        }
      });
  };

  if (selectedChapter) {
    return <ChapterPagesManager user={user} manga={manga} chapter={selectedChapter} onClose={() => setSelectedChapter(null)} />;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-4 border-b border-white/5 pb-4">
        <button onClick={onClose} className="p-2 bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors">
          <ChevronDown className="w-5 h-5 rotate-90" />
        </button>
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight">{manga.title}</h1>
          <p className="text-slate-500 text-sm">Manage metadata and upload chapters</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Metadata */}
        <div className="lg:col-span-1 border border-white/5 bg-slate-900/50 rounded-xl p-6 self-start flex flex-col gap-6">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-white text-sm uppercase tracking-wider">Series Info</h2>
            <button onClick={handleSaveMangaInfo} className="text-xs bg-white/10 hover:bg-white/20 text-white px-3 py-1.5 rounded font-bold transition-colors">Save</button>
          </div>
          
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Title</label>
            <input type="text" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} className="bg-slate-800 border border-white/5 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-orange-500" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Author</label>
            <input type="text" value={formData.author} onChange={e => setFormData({...formData, author: e.target.value})} className="bg-slate-800 border border-white/5 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-orange-500" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Cover Image URL</label>
            <input type="text" value={formData.thumbnail} onChange={e => setFormData({...formData, thumbnail: e.target.value})} className="bg-slate-800 border border-white/5 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-orange-500" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Status</label>
            <select value={formData.status} onChange={e => setFormData({...formData, status: e.target.value})} className="bg-slate-800 border border-white/5 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-orange-500">
              <option value="Ongoing">Ongoing</option>
              <option value="Completed">Completed</option>
              <option value="Hiatus">Hiatus</option>
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Description</label>
            <textarea value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} className="bg-slate-800 border border-white/5 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-orange-500 h-24"></textarea>
          </div>
        </div>

        {/* Right Column: Chapters */}
        <div className="lg:col-span-2 border border-white/5 bg-slate-900/50 rounded-xl overflow-hidden flex flex-col">
          <div className="p-6 border-b border-white/5 flex items-center justify-between">
            <h2 className="font-bold text-white text-lg">Chapters ({chapters.length})</h2>
            <button onClick={() => setIsAddingChapter(!isAddingChapter)} className="bg-orange-500 text-white px-4 py-2 rounded-lg font-bold text-sm hover:bg-orange-600 transition-colors flex items-center gap-2">
              <Plus className="w-4 h-4" /> Add Chapter
            </button>
          </div>

          {isAddingChapter && (
            <div className="p-6 bg-slate-800/50 border-b border-white/5 flex gap-4 items-end">
               <div className="flex flex-col gap-1.5 flex-1">
                 <label className="text-xs font-bold text-slate-400">Title</label>
                 <input type="text" value={newChapter.title} onChange={e => setNewChapter({...newChapter, title: e.target.value})} className="bg-slate-800 border border-white/5 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-orange-500" placeholder="e.g. Chapter 1" />
               </div>
               <div className="flex flex-col gap-1.5 w-24">
                 <label className="text-xs font-bold text-slate-400">No.</label>
                 <input type="number" value={newChapter.chapter_number} onChange={e => setNewChapter({...newChapter, chapter_number: parseFloat(e.target.value)})} className="bg-slate-800 border border-white/5 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-orange-500" />
               </div>
               <button onClick={handleAddChapter} className="bg-green-500 text-white px-6 py-2.5 rounded-lg font-bold hover:bg-green-600">Save</button>
            </div>
          )}

          <div className="overflow-x-auto min-h-[300px]">
             <table className="w-full text-left text-sm">
               <thead className="bg-slate-800 text-slate-400 text-xs uppercase tracking-wider">
                 <tr>
                   <th className="px-6 py-4 font-medium">No.</th>
                   <th className="px-6 py-4 font-medium">Chapter Title</th>
                   <th className="px-6 py-4 font-medium text-right">Actions</th>
                 </tr>
               </thead>
               <tbody className="divide-y divide-white/5 text-slate-300">
                {loading ? <tr><td colSpan={3} className="text-center py-8"><Loader className="w-6 h-6 animate-spin mx-auto text-orange-500" /></td></tr> : chapters.map(c => (
                  <tr key={c.id} className="hover:bg-white/5 transition-colors cursor-pointer group" onClick={() => setSelectedChapter(c)}>
                     <td className="px-6 py-4 font-mono opacity-50">Ch. {c.chapterNumber}</td>
                     <td className="px-6 py-4 font-bold group-hover:text-orange-500">{c.title}</td>
                     <td className="px-6 py-4 text-right">
                       <button onClick={(e) => handleDeleteChapter(c.id, e)} className="p-2 bg-red-500/10 rounded hover:bg-red-500/20 text-red-500"><Trash2 className="w-4 h-4" /></button>
                     </td>
                  </tr>
                ))}
                {chapters.length === 0 && !loading && (
                   <tr><td colSpan={3} className="text-center py-12 text-slate-500">No chapters yet. Click 'Add Chapter' to start.</td></tr>
                )}
               </tbody>
             </table>
          </div>
        </div>
      </div>
    </div>
  );
}

function ChapterPagesManager({ user, manga, chapter, onClose }: { user: any, manga: any, chapter: any, onClose: () => void }) {
  const [pages, setPages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [newImageUrls, setNewImageUrls] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  useEffect(() => {
    fetchPages();
  }, [chapter.id]);

  const fetchPages = () => {
    setLoading(true);
    fetch(`/api/chapters/${chapter.id}/images`)
      .then(res => res.json())
      .then(data => {
        setPages(data.images || []);
        setLoading(false);
      }).catch(e => {
        console.error("fetchPages error:", e);
        setLoading(false);
      });
  };

  const handleAddPages = () => {
    const urls = newImageUrls.split('\n').map(u => u.trim()).filter(u => u);
    if (!urls.length) return;
    
    fetch(`/api/admin/chapters/${chapter.id}/pages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-uid': user.uid },
      body: JSON.stringify({ urls })
    }).then(r => r.json()).then(d => {
      if (d.success) {
        setNewImageUrls('');
        setIsAdding(false);
        fetchPages();
      } else {
        alert(d.error);
      }
    });
  };

  const handleDeletePage = (pageId: string) => {
    if (!confirm('Delete this page?')) return;
    fetch(`/api/admin/chapters/${chapter.id}/pages/${pageId}`, {
      method: 'DELETE',
      headers: { 'x-user-uid': user.uid }
    }).then(r => r.json()).then(d => {
      if (d.success) {
        fetchPages();
      }
    });
  };

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: any) => {
    const { active, over } = event;

    if (active.id !== over?.id) {
      setPages((items) => {
        const oldIndex = items.findIndex(item => item.id === active.id);
        const newIndex = items.findIndex(item => item.id === over.id);
        
        const newItems = arrayMove(items, oldIndex, newIndex);
        
        fetch(`/api/admin/chapters/${chapter.id}/pages/reorder`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', 'x-user-uid': user.uid },
          body: JSON.stringify({ pageIds: newItems.map(i => i.id) })
        }).then(res => res.json()).then(data => {
            if(!data.success) {
                alert('Failed to reorder');
            }
        });

        return newItems;
      });
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-4 border-b border-white/5 pb-4">
        <button onClick={onClose} className="p-2 bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors">
          <ChevronDown className="w-5 h-5 rotate-90" />
        </button>
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight">{manga.title} - {chapter.title}</h1>
          <p className="text-slate-500 text-sm">Manage pages for Chapter {chapter.chapterNumber}</p>
        </div>
      </div>

      <div className="border border-white/5 bg-slate-900/50 rounded-xl overflow-hidden flex flex-col">
        <div className="p-6 border-b border-white/5 flex items-center justify-between">
          <h2 className="font-bold text-white text-lg">Pages ({pages.length})</h2>
          <button onClick={() => setIsAdding(!isAdding)} className="bg-orange-500 text-white px-4 py-2 rounded-lg font-bold text-sm hover:bg-orange-600 transition-colors flex items-center gap-2">
            <UploadCloud className="w-4 h-4" /> Add Pages
          </button>
        </div>

        {isAdding && (
          <div className="p-6 bg-slate-800/50 border-b border-white/5 flex flex-col gap-4">
             <div className="flex flex-col gap-1.5">
               <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Image URLs (one per line)</label>
               <textarea value={newImageUrls} onChange={e => setNewImageUrls(e.target.value)} className="bg-slate-900 border border-white/5 rounded-lg p-3 text-sm text-white focus:outline-none focus:border-orange-500 h-32" placeholder="https://...&#10;https://..."></textarea>
             </div>
             <button onClick={handleAddPages} className="bg-green-500 text-white px-6 py-2.5 rounded-lg font-bold hover:bg-green-600 self-start">Upload Pages</button>
          </div>
        )}

        <div className="p-6 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {loading ? (
            <div className="col-span-full py-12 flex justify-center"><Loader className="w-6 h-6 animate-spin text-orange-500" /></div>
          ) : pages.length > 0 ? (
            <DndContext 
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext 
                items={pages.map(p => p.id)}
                strategy={rectSortingStrategy}
              >
                {pages.map((p, idx) => (
                  <SortablePage key={p.id} p={p} idx={idx} handleDeletePage={handleDeletePage} />
                ))}
              </SortableContext>
            </DndContext>
          ) : (
            <div className="col-span-full py-12 text-center text-slate-500">No pages added to this chapter yet.</div>
          )}
        </div>
      </div>
    </div>
  );
}

function SortablePage({ p, idx, handleDeletePage }: { p: any, idx: number, handleDeletePage: (id: string) => void }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id: p.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners} className="relative group bg-slate-800 rounded-lg overflow-hidden border border-white/5 aspect-[2/3] cursor-grab active:cursor-grabbing touch-none">
      <img src={p.image_url} className="w-full h-full object-cover" referrerPolicy="no-referrer" draggable={false} />
      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2 p-4">
          <span className="text-white font-bold text-lg bg-black/50 px-3 py-1 rounded">#{idx + 1}</span>
          <button onPointerDown={(e) => e.stopPropagation()} onClick={() => handleDeletePage(p.id)} className="bg-red-500/20 text-red-500 p-2 rounded-full hover:bg-red-500 hover:text-white transition-colors relative z-10">
            <Trash2 className="w-4 h-4" />
          </button>
      </div>
    </div>
  );
}

// 4. Categories
function AdminCategories({ user }: { user: any }) {
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [promptData, setPromptData] = useState<{type: 'add' | 'rename' | 'delete', id?: string, currentName?: string} | null>(null);
  const [inputValue, setInputValue] = useState('');

  const fetchCategories = () => {
    setLoading(true);
    fetch('/api/tags')
      .then(res => res.json())
      .then(data => {
        setCategories(data || []);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleSubmit = () => {
    if (!promptData) return;
    const { type, id, currentName } = promptData;

    if (type === 'add') {
      const name = inputValue.trim();
      if (!name) return;
      const tagId = name.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-');
      fetch('/api/admin/tags', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-user-uid': user.uid },
        body: JSON.stringify({ id: tagId, name })
      }).then(res => res.json()).then(data => {
        if(data.success) fetchCategories();
      });
    } else if (type === 'rename') {
      const name = inputValue.trim();
      if (!name || name === currentName || !id) return;
      fetch(`/api/admin/tags/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'x-user-uid': user.uid },
        body: JSON.stringify({ name })
      }).then(res => res.json()).then(data => {
        if(data.success) fetchCategories();
      });
    } else if (type === 'delete' && id) {
      fetch(`/api/admin/tags/${id}`, {
        method: 'DELETE',
        headers: { 'x-user-uid': user.uid }
      }).then(res => res.json()).then(data => {
        if(data.success) fetchCategories();
      });
    }
    setPromptData(null);
  };

  return (
    <div className="flex flex-col gap-6 relative">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-black text-white tracking-tight">Category Management</h1>
        <button onClick={() => { setPromptData({type: 'add'}); setInputValue(''); }} className="bg-orange-500 text-white px-4 py-2 rounded-lg font-bold text-sm hover:bg-orange-600 transition-colors flex items-center gap-2">
          <Plus className="w-4 h-4" /> Add Category
        </button>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {loading ? (
          <div className="col-span-full py-12 flex justify-center"><Loader className="w-6 h-6 animate-spin text-orange-500" /></div>
        ) : categories.map(g => (
          <div key={g.id} className="bg-slate-900/50 border border-white/5 rounded-xl p-4 flex items-center justify-between group">
             <span className="font-bold text-white group-hover:text-orange-500 transition-colors">{g.name}</span>
             <div className="flex gap-2 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                <button onClick={() => { setPromptData({type: 'rename', id: g.id, currentName: g.name}); setInputValue(g.name); }} className="text-slate-400 hover:text-white"><Edit2 className="w-3.5 h-3.5" /></button>
                <button onClick={() => { setPromptData({type: 'delete', id: g.id}); setInputValue(''); }} className="text-red-500 hover:text-red-400"><Trash2 className="w-3.5 h-3.5" /></button>
             </div>
          </div>
        ))}
      </div>

      {promptData && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-white/10 rounded-2xl w-full max-w-sm p-6 shadow-2xl relative">
            <h3 className="text-xl font-bold text-white mb-4">
              {promptData.type === 'add' ? 'Add Category' : promptData.type === 'rename' ? 'Rename Category' : 'Delete Category'}
            </h3>
            {promptData.type !== 'delete' && (
              <input 
                autoFocus
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Category name..."
                onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
                className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-3 text-white mb-6 focus:outline-none focus:border-orange-500"
              />
            )}
            {promptData.type === 'delete' && (
              <p className="text-slate-400 mb-6">Are you sure you want to delete this category? This action cannot be undone.</p>
            )}
            <div className="flex justify-end gap-3">
              <button onClick={() => setPromptData(null)} className="px-4 py-2 rounded-lg font-bold text-sm text-slate-300 hover:text-white transition-colors">Cancel</button>
              <button onClick={handleSubmit} className={`px-4 py-2 rounded-lg font-bold text-sm transition-colors text-white ${promptData.type === 'delete' ? 'bg-red-500 hover:bg-red-600' : 'bg-orange-500 hover:bg-orange-600'}`}>
                {promptData.type === 'delete' ? 'Delete' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// 5. Authors
function AdminAuthors({ user }: { user?: any }) {
  const [authors, setAuthors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAuthors = () => {
    setLoading(true);
    fetch('/api/admin/authors')
      .then(res => res.json())
      .then(data => {
        setAuthors(data || []);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchAuthors();
  }, []);

  const [editingAuthor, setEditingAuthor] = useState<{oldName: string} | null>(null);
  const [inputValue, setInputValue] = useState('');

  const handleRename = () => {
    if (!editingAuthor) return;
    const oldName = editingAuthor.oldName;
    const newName = inputValue.trim();
    if (!newName || newName === oldName) {
      setEditingAuthor(null);
      return;
    }

    fetch(`/api/admin/authors`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'x-user-uid': user?.uid },
      body: JSON.stringify({ oldName, newName })
    }).then(res => res.json()).then(data => {
      if(data.success) fetchAuthors();
      else alert(data.error);
      setEditingAuthor(null);
    });
  };

  return (
    <div className="flex flex-col gap-6 relative">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-black text-white tracking-tight">Author Management</h1>
      </div>
      <div className="bg-slate-900/50 border border-white/5 rounded-xl overflow-hidden">
         <table className="w-full text-left text-sm">
           <thead className="bg-slate-800 text-slate-400 text-xs uppercase tracking-wider">
             <tr>
               <th className="px-6 py-4 font-medium">Name</th>
               <th className="px-6 py-4 font-medium">Role</th>
               <th className="px-6 py-4 font-medium">Works</th>
               <th className="px-6 py-4 font-medium text-right">Actions</th>
             </tr>
           </thead>
           <tbody className="divide-y divide-white/5 text-slate-300">
             {loading ? (
                <tr>
                   <td colSpan={4} className="px-6 py-12 text-center text-slate-500"><Loader className="w-6 h-6 animate-spin mx-auto text-orange-500" /></td>
                </tr>
             ) : authors.map((a, i) => (
               <tr key={i} className="hover:bg-white/5 transition-colors group">
                 <td className="px-6 py-4 font-bold text-white">{a.author}</td>
                 <td className="px-6 py-4"><span className="text-[10px] uppercase font-bold text-slate-400 bg-slate-800 py-1 px-2 rounded">Author</span></td>
                 <td className="px-6 py-4">{a.works}</td>
                 <td className="px-6 py-4 text-right">
                   <div className="flex opacity-0 group-hover:opacity-100 items-center justify-end gap-2 transition-opacity">
                     <button onClick={() => { setEditingAuthor({oldName: a.author}); setInputValue(a.author); }} className="p-2 bg-slate-800 rounded text-slate-400 hover:text-white"><Edit2 className="w-4 h-4" /></button>
                   </div>
                 </td>
               </tr>
             ))}
           </tbody>
         </table>
      </div>

      {editingAuthor && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-white/10 rounded-2xl w-full max-w-sm p-6 shadow-2xl relative">
            <h3 className="text-xl font-bold text-white mb-4">Rename Author</h3>
            <p className="text-sm text-slate-400 mb-4">Renaming this author will update all mangas associated with them.</p>
            <input 
              autoFocus
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Author name..."
              onKeyDown={(e) => e.key === 'Enter' && handleRename()}
              className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-3 text-white mb-6 focus:outline-none focus:border-orange-500"
            />
            <div className="flex justify-end gap-3">
              <button onClick={() => setEditingAuthor(null)} className="px-4 py-2 rounded-lg font-bold text-sm text-slate-300 hover:text-white transition-colors">Cancel</button>
              <button onClick={handleRename} className="px-4 py-2 rounded-lg font-bold text-sm bg-orange-500 hover:bg-orange-600 transition-colors text-white">Save Changes</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// 6. Users
function AdminUsers({ user }: { user?: any }) {
  const [usersList, setUsersList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal states
  const [modalType, setModalType] = useState<'ADD_USER' | 'EDIT_ROLE' | 'NOTIFY' | 'GLOBAL_NOTIFY' | 'CONFIRM_ACTION' | null>(null);
  const [modalData, setModalData] = useState<any>({});
  const [modalInput1, setModalInput1] = useState('');
  const [modalInput2, setModalInput2] = useState('');
  const [modalStatus, setModalStatus] = useState<'IDLE'|'LOADING'>('IDLE');

  const fetchUsers = () => {
    setLoading(true);
    fetch('/api/admin/users', { headers: { 'x-user-uid': user?.uid } })
      .then(res => res.json())
      .then(data => {
        setUsersList(data || []);
        setLoading(false);
      });
  };

  useEffect(() => {
    if (user) fetchUsers();
  }, [user]);
  
  const closeModal = () => {
    setModalType(null);
    setModalData({});
    setModalInput1('');
    setModalInput2('');
  }

  const handleAddUserSubmit = () => {
    setModalStatus('LOADING');
    fetch(`/api/admin/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-uid': user?.uid },
      body: JSON.stringify({ email: modalInput1, role: modalInput2.toLowerCase() || 'user', status: 'ACTIVE' })
    }).then(r => r.json()).then(d => {
      if(d.success) fetchUsers();
      closeModal();
      setModalStatus('IDLE');
    });
  };

  const handleUpdateRoleSubmit = () => {
    setModalStatus('LOADING');
    fetch(`/api/admin/users/${modalData.id}/role`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'x-user-uid': user?.uid },
      body: JSON.stringify({ role: modalInput1.toLowerCase() })
    }).then(r => r.json()).then(d => {
      if(d.success) fetchUsers();
      closeModal();
      setModalStatus('IDLE');
    });
  };

  const handleUpdateStatusSubmit = () => {
    setModalStatus('LOADING');
    fetch(`/api/admin/users/${modalData.id}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'x-user-uid': user?.uid },
      body: JSON.stringify({ status: modalData.newStatus })
    }).then(r => r.json()).then(d => {
      if(d.success) fetchUsers();
      closeModal();
      setModalStatus('IDLE');
    });
  };

  const handleDeleteUserSubmit = () => {
    setModalStatus('LOADING');
    fetch(`/api/admin/users/${modalData.id}`, {
      method: 'DELETE',
      headers: { 'x-user-uid': user?.uid }
    }).then(r => r.json()).then(d => {
      if(d.success) fetchUsers();
      closeModal();
      setModalStatus('IDLE');
    });
  };

  const handleNotifySubmit = () => {
    setModalStatus('LOADING');
    fetch(`/api/admin/notifications`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-uid': user?.uid },
      body: JSON.stringify({ user_id: modalData.user_id, title: modalInput1, message: modalInput2 })
    }).then(r => r.json()).then(d => {
      closeModal();
      setModalStatus('IDLE');
    });
  };

  return (
    <div className="flex flex-col gap-6 relative">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-black text-white tracking-tight">User Management</h1>
        <div className="flex items-center gap-2">
          <button onClick={() => { setModalType('ADD_USER'); setModalInput1(''); setModalInput2('user'); }} className="bg-green-600 hover:bg-green-500 text-white px-4 py-2 rounded-lg font-bold text-sm transition-colors flex items-center gap-2">
            <Plus className="w-4 h-4" /> Add User
          </button>
          <button onClick={() => { setModalType('GLOBAL_NOTIFY'); setModalInput1(''); setModalInput2(''); setModalData({ user_id: 'ALL' }); }} className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg font-bold text-sm transition-colors flex items-center gap-2">
            <MessageSquare className="w-4 h-4" /> Global Notice
          </button>
        </div>
      </div>
      <div className="bg-slate-900/50 border border-white/5 rounded-xl overflow-hidden">
         <table className="w-full text-left text-sm">
           <thead className="bg-slate-800 text-slate-400 text-xs uppercase tracking-wider">
             <tr>
               <th className="px-6 py-4 font-medium">Email / ID</th>
               <th className="px-6 py-4 font-medium">Role</th>
               <th className="px-6 py-4 font-medium">Status</th>
               <th className="px-6 py-4 font-medium text-right">Actions</th>
             </tr>
           </thead>
           <tbody className="divide-y divide-white/5 text-slate-300">
             {loading ? (
                <tr>
                   <td colSpan={4} className="px-6 py-12 text-center text-slate-500"><Loader className="w-6 h-6 animate-spin mx-auto text-orange-500" /></td>
                </tr>
             ) : usersList.map((u) => (
             <tr key={u.id} className={`hover:bg-white/5 transition-colors group ${u.status === 'BANNED' ? 'opacity-70' : ''}`}>
               <td className="px-6 py-4">
                 <div className="font-bold text-white break-all">{u.email || 'No email provided'}</div>
                 <div className="text-xs text-slate-500 font-mono break-all mt-1">{u.id}</div>
               </td>
               <td className="px-6 py-4">
                 <span className={`text-[10px] uppercase font-bold py-1 px-2 rounded ${
                   u.role === 'admin' ? 'bg-orange-500/10 text-orange-500' :
                   u.role === 'uploader' ? 'bg-purple-500/10 text-purple-500' :
                   'bg-slate-800 text-slate-400'
                 }`}>
                   {u.role}
                 </span>
               </td>
               <td className="px-6 py-4">
                 <span className={`text-[10px] uppercase font-bold py-1 px-2 rounded ${
                   u.status === 'BANNED' ? 'bg-red-500/10 text-red-500' : 'bg-green-500/10 text-green-500'
                 }`}>
                   {u.status || 'ACTIVE'}
                 </span>
               </td>
               <td className="px-6 py-4 text-right">
                 <div className="flex opacity-100 md:opacity-0 group-hover:opacity-100 items-center justify-end gap-2 transition-opacity">
                   <button onClick={() => { setModalType('EDIT_ROLE'); setModalInput1(u.role); setModalData({ id: u.id, email: u.email }); }} className="p-2 bg-slate-800 rounded text-slate-400 hover:text-white" title="Change Role"><Edit2 className="w-4 h-4" /></button>
                   <button onClick={() => { setModalType('NOTIFY'); setModalData({ user_id: u.id, email: u.email }); setModalInput1(''); setModalInput2(''); }} className="p-2 bg-blue-500/10 rounded text-blue-500 hover:bg-blue-500/20" title="Send Notification"><MessageSquare className="w-4 h-4" /></button>
                   {u.status === 'BANNED' ? (
                     <button onClick={() => { setModalType('CONFIRM_ACTION'); setModalData({ id: u.id, action: 'STATUS', newStatus: 'ACTIVE', title: 'Unban User', msg: `Are you sure you want to unban ${u.email}?`}); }} className="p-2 bg-green-500/10 rounded text-green-500 hover:bg-green-500/20" title="Unban user"><Unlock className="w-4 h-4" /></button>
                   ) : (
                     <button onClick={() => { setModalType('CONFIRM_ACTION'); setModalData({ id: u.id, action: 'STATUS', newStatus: 'BANNED', title: 'Ban User', msg: `Are you sure you want to ban ${u.email}?`}); }} className="p-2 bg-red-500/10 rounded text-red-500 hover:bg-red-500/20" title="Ban user"><Lock className="w-4 h-4" /></button>
                   )}
                   <button onClick={() => { setModalType('CONFIRM_ACTION'); setModalData({ id: u.id, action: 'DELETE', title: 'Delete User', msg: `WARNING: Are you sure you want to permanently delete ${u.email}?`}); }} className="p-2 bg-red-500/10 rounded text-red-500 hover:bg-red-500/20" title="Delete user"><Trash2 className="w-4 h-4" /></button>
                 </div>
               </td>
             </tr>
             ))}
             {usersList.length === 0 && !loading && (
                <tr><td colSpan={4} className="text-center py-12 text-slate-500">No users found.</td></tr>
             )}
           </tbody>
         </table>
      </div>

      {/* Modals */}
      {modalType && (
        <div className="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-white/10 rounded-2xl w-full max-w-sm p-6 shadow-2xl">
            {modalType === 'ADD_USER' && (
              <>
                <h3 className="text-xl font-bold text-white mb-4">Add User</h3>
                <div className="space-y-4 mb-6">
                   <div>
                     <label className="block text-xs uppercase text-slate-500 font-bold mb-2">Email</label>
                     <input type="email" autoFocus value={modalInput1} onChange={e => setModalInput1(e.target.value)} className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-green-500" />
                   </div>
                   <div>
                     <label className="block text-xs uppercase text-slate-500 font-bold mb-2">Role</label>
                     <select value={modalInput2} onChange={e => setModalInput2(e.target.value)} className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-green-500">
                        <option value="user">User</option>
                        <option value="uploader">Uploader</option>
                        <option value="admin">Admin</option>
                     </select>
                   </div>
                </div>
                <div className="flex justify-end gap-3">
                  <button onClick={closeModal} className="px-4 py-2 rounded-lg font-bold text-sm text-slate-300 hover:text-white">Cancel</button>
                  <button onClick={handleAddUserSubmit} disabled={!modalInput1 || modalStatus === 'LOADING'} className="px-4 py-2 rounded-lg font-bold text-sm bg-green-600 hover:bg-green-500 text-white disabled:opacity-50">Create Person</button>
                </div>
              </>
            )}

            {modalType === 'EDIT_ROLE' && (
               <>
                 <h3 className="text-xl font-bold text-white mb-2">Edit Role</h3>
                 <p className="text-sm text-slate-400 mb-4">{modalData.email}</p>
                 <div className="mb-6">
                     <label className="block text-xs uppercase text-slate-500 font-bold mb-2">Role</label>
                     <select value={modalInput1} onChange={e => setModalInput1(e.target.value)} className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-orange-500">
                        <option value="user">User</option>
                        <option value="uploader">Uploader</option>
                        <option value="admin">Admin</option>
                     </select>
                 </div>
                 <div className="flex justify-end gap-3">
                  <button onClick={closeModal} className="px-4 py-2 rounded-lg font-bold text-sm text-slate-300 hover:text-white">Cancel</button>
                  <button onClick={handleUpdateRoleSubmit} disabled={modalStatus === 'LOADING'} className="px-4 py-2 rounded-lg font-bold text-sm bg-orange-500 hover:bg-orange-600 text-white disabled:opacity-50">Save Role</button>
                </div>
               </>
            )}

            {(modalType === 'NOTIFY' || modalType === 'GLOBAL_NOTIFY') && (
              <>
                 <h3 className="text-xl font-bold text-white mb-2">{modalType === 'GLOBAL_NOTIFY' ? 'Global Notification' : 'Send Notification'}</h3>
                 <p className="text-sm text-slate-400 mb-4">{modalType === 'GLOBAL_NOTIFY' ? 'Everyone will receive this' : modalData.email}</p>
                 <div className="space-y-4 mb-6">
                   <div>
                     <label className="block text-xs uppercase text-slate-500 font-bold mb-2">Title</label>
                     <input autoFocus value={modalInput1} onChange={e => setModalInput1(e.target.value)} className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500" />
                   </div>
                   <div>
                     <label className="block text-xs uppercase text-slate-500 font-bold mb-2">Message</label>
                     <textarea value={modalInput2} onChange={e => setModalInput2(e.target.value)} rows={3} className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500"></textarea>
                   </div>
                </div>
                <div className="flex justify-end gap-3">
                  <button onClick={closeModal} className="px-4 py-2 rounded-lg font-bold text-sm text-slate-300 hover:text-white">Cancel</button>
                  <button onClick={handleNotifySubmit} disabled={!modalInput1 || !modalInput2 || modalStatus === 'LOADING'} className="px-4 py-2 rounded-lg font-bold text-sm bg-blue-600 hover:bg-blue-500 text-white disabled:opacity-50">Send Notice</button>
                </div>
              </>
            )}

            {modalType === 'CONFIRM_ACTION' && (
              <>
                <h3 className="text-xl font-bold text-white mb-4">{modalData.title}</h3>
                <p className="text-sm text-slate-300 mb-6">{modalData.msg}</p>
                <div className="flex justify-end gap-3">
                  <button onClick={closeModal} className="px-4 py-2 rounded-lg font-bold text-sm text-slate-300 hover:text-white">Cancel</button>
                  <button onClick={modalData.action === 'DELETE' ? handleDeleteUserSubmit : handleUpdateStatusSubmit} disabled={modalStatus === 'LOADING'} className="px-4 py-2 rounded-lg font-bold text-sm bg-red-600 hover:bg-red-500 text-white disabled:opacity-50">Confirm</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// 7. Comments
function AdminComments({ user }: { user?: any }) {
  const [comments, setComments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchComments = () => {
    setLoading(true);
    fetch('/api/admin/comments', { headers: { 'x-user-uid': user?.uid } })
      .then(res => res.json())
      .then(data => {
        setComments(data || []);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchComments();
  }, [user]);

  const handleDelete = (id: string) => {
    if (!confirm('Are you sure you want to delete this comment?')) return;
    fetch(`/api/admin/comments/${id}`, {
      method: 'DELETE',
      headers: { 'x-user-uid': user?.uid }
    }).then(r => r.json()).then(d => {
      if (d.success) fetchComments();
      else alert(d.error);
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-black text-white tracking-tight">Comment Moderation</h1>
      </div>
      <div className="flex flex-col gap-4">
        {loading ? (
          <div className="py-12 text-center"><Loader className="w-6 h-6 animate-spin mx-auto text-orange-500"/></div>
        ) : comments.length > 0 ? comments.map(c => (
          <div key={c.id} className="bg-slate-900/50 p-4 border border-white/5 rounded-xl">
             <div className="flex items-center justify-between mb-2">
                <div className="flex gap-2 items-center text-sm">
                  <span className="font-bold text-white hover:underline cursor-pointer">{c.user_email?.split('@')[0]}</span>
                  <span className="text-slate-500 text-xs">on</span>
                  <span className="text-orange-400 hover:underline cursor-pointer">{c.manga_title} {c.chapter_number ? `Ch. ${c.chapter_number}` : ''}</span>
                </div>
                <span className="text-[10px] text-slate-500">{new Date(c.created_at).toLocaleString()}</span>
             </div>
             <p className="text-slate-300 text-sm py-2">{c.content}</p>
             <div className="mt-2 flex gap-3">
                <button onClick={() => handleDelete(c.id)} className="text-xs bg-red-500/10 text-red-500 hover:bg-red-500/20 px-3 py-1.5 rounded font-bold transition-colors">Delete Comment</button>
             </div>
          </div>
        )) : (
          <div className="py-12 text-center text-slate-500">No comments found.</div>
        )}
      </div>
    </div>
  );
}

// 8. Reports
function AdminReports({ user }: { user?: any }) {
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchReports = () => {
    setLoading(true);
    fetch('/api/admin/reports', { headers: { 'x-user-uid': user?.uid } })
      .then(res => res.json())
      .then(data => {
        setReports(data || []);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchReports();
  }, [user]);

  const handleUpdateStatus = (id: string, newStatus: string) => {
    fetch(`/api/admin/reports/${id}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'x-user-uid': user?.uid },
      body: JSON.stringify({ status: newStatus })
    }).then(r => r.json()).then(d => {
      if (d.success) fetchReports();
      else alert(d.error);
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-black text-white tracking-tight">Abuse Reports</h1>
      </div>
      <div className="bg-slate-900/50 border border-white/5 rounded-xl overflow-hidden">
         <table className="w-full text-left text-sm">
           <thead className="bg-slate-800 text-slate-400 text-xs uppercase tracking-wider">
             <tr>
               <th className="px-6 py-4 font-medium">Type</th>
               <th className="px-6 py-4 font-medium">Target</th>
               <th className="px-6 py-4 font-medium">Reason</th>
               <th className="px-6 py-4 font-medium">Reported By</th>
               <th className="px-6 py-4 font-medium">Status</th>
               <th className="px-6 py-4 font-medium text-right">Actions</th>
             </tr>
           </thead>
           <tbody className="divide-y divide-white/5 text-slate-300">
             {loading ? (
               <tr><td colSpan={6} className="py-12 text-center"><Loader className="w-6 h-6 animate-spin mx-auto text-orange-500"/></td></tr>
             ) : reports.length > 0 ? reports.map(r => (
               <tr key={r.id} className="hover:bg-white/5 transition-colors">
                 <td className="px-6 py-4"><span className="text-[10px] uppercase font-bold text-red-500 bg-red-500/10 py-1 px-2 rounded">{r.target_type}</span></td>
                 <td className="px-6 py-4 font-bold text-white max-w-[150px] truncate">{r.target_id}</td>
                 <td className="px-6 py-4 text-xs max-w-[200px] truncate" title={r.reason}>{r.reason}</td>
                 <td className="px-6 py-4">{r.user_email?.split('@')[0]}</td>
                 <td className="px-6 py-4">
                    <span className={`text-[10px] font-bold ${r.status === 'RESOLVED' ? 'text-green-500' : 'text-orange-400'}`}>{r.status}</span>
                 </td>
                 <td className="px-6 py-4 text-right">
                    {r.status === 'PENDING' ? (
                      <button onClick={() => handleUpdateStatus(r.id, 'RESOLVED')} className="bg-green-500/10 text-green-500 hover:bg-green-500/20 px-3 py-1.5 rounded text-xs font-bold transition-colors">Mark Resolved</button>
                    ) : (
                      <span className="text-xs text-slate-500">Resolved</span>
                    )}
                 </td>
               </tr>
             )) : (
               <tr><td colSpan={6} className="py-12 text-center text-slate-500">No reports found.</td></tr>
             )}
           </tbody>
         </table>
      </div>
    </div>
  );
}
