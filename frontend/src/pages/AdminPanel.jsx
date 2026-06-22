import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { ChevronLeft, Database, Sparkles, UserPlus } from 'lucide-react';

function AdminPanel() {
  const [currencyAmount, setCurrencyAmount] = useState(100000);
  const [characters, setCharacters] = useState([]);
  const [selectedCharId, setSelectedCharId] = useState('');
  const [spawnLevel, setSpawnLevel] = useState(1);
  const [loading, setLoading] = useState(true);
  
  const navigate = useNavigate();

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user'));
    if (!user || !user.isAdmin) {
      navigate('/');
      return;
    }
    fetchCharacters();
  }, [navigate]);

  const fetchCharacters = async () => {
    try {
      const res = await api.get('/admin/characters');
      setCharacters(res.data);
      if (res.data.length > 0) setSelectedCharId(res.data[0].id);
      setLoading(false);
    } catch (err) {
      console.error(err);
      alert('Failed to load characters. Are you an admin?');
      navigate('/');
    }
  };

  const handleInjectCurrency = async () => {
    try {
      const res = await api.post('/admin/currency', { amount: Number(currencyAmount) });
      const user = JSON.parse(localStorage.getItem('user'));
      user.currency = res.data.newCurrency;
      localStorage.setItem('user', JSON.stringify(user));
      alert(`Success! New balance: ${res.data.newCurrency}`);
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to inject currency');
    }
  };

  const handleSpawnScholar = async () => {
    if (!selectedCharId) return;
    try {
      const res = await api.post('/admin/spawn', { 
        characterId: Number(selectedCharId), 
        level: Number(spawnLevel) 
      });
      alert(res.data.message);
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to spawn scholar');
    }
  };

  if (loading) return null;

  return (
    <div className="min-h-screen p-4 md:p-8 bg-slate-950">
      <div className="w-full max-w-4xl mx-auto">
        <div className="flex items-center gap-4 mb-12">
          <button onClick={() => navigate('/')} className="text-slate-400 hover:text-white transition-colors">
            <ChevronLeft size={24} />
          </button>
          <h1 className="text-3xl font-bold flex items-center gap-3 text-fuchsia-400">
            <Database /> Developer Console
          </h1>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          
          {/* Currency Injection */}
          <div className="bg-slate-900 border-2 border-fuchsia-500/30 rounded-3xl p-8 shadow-xl shadow-fuchsia-900/20">
            <h2 className="text-2xl font-bold text-white flex items-center gap-2 mb-6">
              <Sparkles className="text-yellow-400" /> Inject Currency
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-slate-400 mb-1">Amount to Add</label>
                <input 
                  type="number" 
                  value={currencyAmount} 
                  onChange={e => setCurrencyAmount(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-fuchsia-500"
                />
              </div>
              <button 
                onClick={handleInjectCurrency}
                className="w-full bg-fuchsia-600 hover:bg-fuchsia-500 text-white font-bold py-3 rounded-xl transition-colors"
              >
                Inject Shards
              </button>
            </div>
          </div>

          {/* Scholar Spawner */}
          <div className="bg-slate-900 border-2 border-fuchsia-500/30 rounded-3xl p-8 shadow-xl shadow-fuchsia-900/20">
            <h2 className="text-2xl font-bold text-white flex items-center gap-2 mb-6">
              <UserPlus className="text-emerald-400" /> Spawn Scholar
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-slate-400 mb-1">Select Scholar</label>
                <select 
                  value={selectedCharId} 
                  onChange={e => setSelectedCharId(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-fuchsia-500"
                >
                  {characters.map(c => (
                    <option key={c.id} value={c.id}>[{c.rarity}] {c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">Initial Level</label>
                <input 
                  type="number" 
                  min="1"
                  max="100"
                  value={spawnLevel} 
                  onChange={e => setSpawnLevel(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-fuchsia-500"
                />
              </div>
              <button 
                onClick={handleSpawnScholar}
                className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-xl transition-colors"
              >
                Force Spawn
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

export default AdminPanel;  