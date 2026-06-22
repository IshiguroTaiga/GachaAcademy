import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { BookOpen, Sparkles, Layout, User as UserIcon, LogOut, Shield, Settings, X } from 'lucide-react';

function Dashboard() {
  const [user, setUser] = useState(null);
  const [decks, setDecks] = useState([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newDeck, setNewDeck] = useState({ name: '', description: '' });
  const navigate = useNavigate();

  useEffect(() => {
    const userData = JSON.parse(localStorage.getItem('user'));
    if (!userData) {
      navigate('/login');
    } else {
      setUser(userData);
      fetchDecks();
    }
  }, [navigate]);

  const fetchDecks = async () => {
    try {
      const res = await api.get('/study/decks');
      setDecks(res.data);
    } catch (err) {
      console.error('Failed to fetch decks');
    }
  };

  const handleCreateDeck = async (e) => {
    e.preventDefault();
    try {
      await api.post('/study/decks', newDeck);
      setNewDeck({ name: '', description: '' });
      setShowCreateModal(false);
      fetchDecks();
    } catch (err) {
      alert('Failed to create deck');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const handleSyncKit = async () => {
    try {
      await api.post('/study/sync-kit');
      alert('Academy databanks populated!');
      fetchDecks();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to sync');
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen p-4 md:p-8">
      <header className="flex justify-between items-center mb-12">
        <div className="flex items-center gap-3">
          <img src="/logo.png" alt="Logo" className="size-16 object-contain" />
          <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 via-fuchsia-500 to-purple-600 bg-clip-text text-transparent tracking-tight">
            Gacha Academy
          </h1>
        </div>
        <div className="flex items-center gap-4">
          {user.isAdmin && (
            <button 
              onClick={() => navigate('/admin')}
              className="bg-fuchsia-600/20 text-fuchsia-400 px-4 py-2 rounded-full border border-fuchsia-500/50 flex items-center gap-2 font-bold hover:bg-fuchsia-600/30 transition-colors"
            >
              <Layout size={16} /> Dev Console
            </button>
          )}
          <div className="bg-slate-800 px-4 py-2 rounded-full border border-slate-700 flex items-center gap-2">
            <Sparkles className="text-yellow-400 size-5" />
            <span className="font-mono font-bold text-yellow-500">{user.currency}</span>
          </div>
          <button onClick={handleLogout} className="p-2 hover:bg-slate-800 rounded-full transition-colors text-slate-400">
            <LogOut size={20} />
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-12">
        <div 
          onClick={() => navigate('/study')}
          className="bg-slate-800 p-6 rounded-2xl border border-slate-700 hover:border-blue-500 transition-all cursor-pointer group"
        >
          <div className="bg-blue-500/20 p-3 rounded-xl w-fit mb-4 group-hover:scale-110 transition-transform">
            <BookOpen className="text-blue-400 size-6" />
          </div>
          <h2 className="text-xl font-bold mb-1">Study Dungeon</h2>
          <p className="text-sm text-slate-400">Master your decks.</p>
        </div>

        <div 
          onClick={() => navigate('/summon')}
          className="bg-slate-800 p-6 rounded-2xl border border-slate-700 hover:border-purple-500 transition-all cursor-pointer group"
        >
          <div className="bg-purple-500/20 p-3 rounded-xl w-fit mb-4 group-hover:scale-110 transition-transform">
            <Sparkles className="text-purple-400 size-6" />
          </div>
          <h2 className="text-xl font-bold mb-1">Summon Altar</h2>
          <p className="text-sm text-slate-400">Summon legendary scholars.</p>
        </div>

        <div 
          onClick={() => navigate('/party')}
          className="bg-slate-800 p-6 rounded-2xl border border-slate-700 hover:border-emerald-500 transition-all cursor-pointer group"
        >
          <div className="bg-emerald-500/20 p-3 rounded-xl w-fit mb-4 group-hover:scale-110 transition-transform">
            <Shield className="text-emerald-400 size-6" />
          </div>
          <h2 className="text-xl font-bold mb-1">Formation</h2>
          <p className="text-sm text-slate-400">Equip scholars for bonuses.</p>
        </div>

        <div 
          onClick={() => navigate('/inventory')}
          className="bg-slate-800 p-6 rounded-2xl border border-slate-700 hover:border-amber-500 transition-all cursor-pointer group"
        >
          <div className="bg-amber-500/20 p-3 rounded-xl w-fit mb-4 group-hover:scale-110 transition-transform">
            <UserIcon className="text-amber-400 size-6" />
          </div>
          <h2 className="text-xl font-bold mb-1">Databanks</h2>
          <p className="text-sm text-slate-400">Manage your collection.</p>
        </div>
      </div>

      <section>
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-bold flex items-center gap-2">
            <Layout className="text-blue-400" /> Your Decks
          </h3>
          <button 
            onClick={() => setShowCreateModal(true)}
            className="text-sm text-blue-400 hover:underline"
          >
            + New Deck
          </button>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {decks.map(deck => (
            <div key={deck.id} className="bg-slate-800 p-6 rounded-xl border border-slate-700 group hover:border-blue-500/50 transition-colors">
              <div className="flex justify-between items-start mb-2">
                <h4 className="font-bold truncate pr-2">{deck.name}</h4>
                <button 
                  onClick={() => navigate(`/manage/${deck.id}`)}
                  className="p-1.5 text-slate-500 hover:text-white hover:bg-slate-700 rounded-lg transition-all"
                  title="Manage Cards"
                >
                  <Settings size={16} />
                </button>
              </div>
              <p className="text-xs text-slate-400 mb-4 h-8 overflow-hidden line-clamp-2">{deck.description}</p>
              <button 
                onClick={() => navigate('/study')}
                className="w-full py-2 bg-slate-700 hover:bg-blue-600 text-white rounded-lg text-sm font-bold transition-all"
              >
                Quick Review
              </button>
            </div>
          ))}
          {decks.length === 0 && (
            <div className="col-span-full text-center py-16 border-2 border-dashed border-slate-800 rounded-3xl bg-slate-900/50 animate-in fade-in duration-700">
              <BookOpen className="mx-auto text-slate-700 mb-4 size-12" />
              <p className="text-slate-500 mb-6">Your academy databanks are empty.</p>
              <div className="flex justify-center gap-4">
                <button 
                  onClick={handleSyncKit}
                  className="px-6 py-2 bg-blue-600/20 text-blue-400 font-bold rounded-xl border border-blue-500/50 hover:bg-blue-600/30 transition-colors"
                >
                  Establish Starter Kit
                </button>
                <button 
                  onClick={() => setShowCreateModal(true)}
                  className="px-6 py-2 bg-slate-800 text-slate-300 font-bold rounded-xl border border-slate-700 hover:bg-slate-700 transition-colors"
                >
                  Create Custom Deck
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Create Deck Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-md rounded-3xl p-8 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">Create New Deck</h2>
              <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-white">
                <X size={24} />
              </button>
            </div>
            <form onSubmit={handleCreateDeck} className="space-y-4">
              <div>
                <label className="block text-sm text-slate-400 mb-1">Deck Name</label>
                <input 
                  type="text" 
                  required
                  value={newDeck.name}
                  onChange={e => setNewDeck({...newDeck, name: e.target.value})}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500"
                  placeholder="e.g. Algorithms 101"
                />
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">Description</label>
                <textarea 
                  value={newDeck.description}
                  onChange={e => setNewDeck({...newDeck, description: e.target.value})}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 min-h-[100px]"
                  placeholder="What will you study in this deck?"
                />
              </div>
              <button 
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 rounded-xl transition-colors shadow-lg shadow-blue-900/20"
              >
                Establish Deck
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;
