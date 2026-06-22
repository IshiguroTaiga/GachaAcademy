import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { ChevronLeft, Sparkles, Wand2 } from 'lucide-react';

function SummonAltar() {
  const [user, setUser] = useState(null);
  const [summoning, setSummoning] = useState(false);
  const [results, setResults] = useState(null); // Now an array
  const [skipAnimation, setSkipAnimation] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const userData = JSON.parse(localStorage.getItem('user'));
    if (!userData) navigate('/login');
    else setUser(userData);
  }, [navigate]);

  const handleSummon = async (count) => {
    const cost = count * 100;
    if (user.currency < cost) {
      alert('Insufficient Crystal Shards!');
      return;
    }

    setSummoning(!skipAnimation);
    setResults(null);

    try {
      const res = await api.post('/gacha/summon', { count });
      
      const finalize = () => {
        setResults(res.data.results);
        setSummoning(false);
        
        const newUser = { ...user, currency: user.currency - cost };
        setUser(newUser);
        localStorage.setItem('user', JSON.stringify(newUser));
      };

      if (skipAnimation) {
        finalize();
      } else {
        setTimeout(finalize, 2500); // 2.5s dramatic pause
      }

    } catch (err) {
      alert(err.response?.data?.error || 'Summoning failed');
      setSummoning(false);
    }
  };

  const getRarityStyle = (rarity) => {
    switch(rarity) {
      case 'USR': return { border: 'border-fuchsia-500', text: 'text-fuchsia-400', bg: 'bg-fuchsia-500', from: 'from-fuchsia-400', to: 'to-rose-600', shadow: 'shadow-fuchsia-500/50' };
      case 'SCR': return { border: 'border-rose-600', text: 'text-rose-500', bg: 'bg-rose-600', from: 'from-rose-500', to: 'to-red-900', shadow: 'shadow-rose-600/50' };
      case 'UR': return { border: 'border-red-500', text: 'text-red-500', bg: 'bg-red-500', from: 'from-red-400', to: 'to-red-700', shadow: 'shadow-red-500/40' };
      case 'SSR': return { border: 'border-yellow-400', text: 'text-yellow-400', bg: 'bg-yellow-400', from: 'from-yellow-300', to: 'to-amber-600', shadow: 'shadow-yellow-500/40' };
      case 'SR': return { border: 'border-purple-500', text: 'text-purple-400', bg: 'bg-purple-500', from: 'from-purple-400', to: 'to-indigo-600', shadow: 'shadow-purple-500/30' };
      default: return { border: 'border-slate-600', text: 'text-slate-300', bg: 'bg-slate-600', from: 'from-slate-500', to: 'to-slate-700', shadow: 'shadow-slate-500/20' };
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen p-4 md:p-8 flex flex-col items-center bg-slate-950">
      <div className="w-full max-w-6xl flex justify-between items-center mb-8">
        <button onClick={() => navigate('/')} className="text-slate-400 hover:text-white transition-colors">
          <ChevronLeft size={24} />
        </button>
        <div className="bg-slate-900 px-4 py-2 rounded-full border border-slate-800 flex items-center gap-2">
          <Sparkles className="text-yellow-400 size-5" />
          <span className="font-mono font-bold text-yellow-500">{user.currency}</span>
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center w-full max-w-6xl text-center">
        {!results && !summoning && (
          <div className="animate-in fade-in zoom-in duration-700 w-full max-w-2xl">
            <div className="relative mb-8">
              <div className="absolute inset-0 bg-blue-500/20 blur-3xl rounded-full animate-pulse" />
              <div className="bg-slate-900 p-12 rounded-full border-4 border-blue-500/30 relative w-48 h-48 mx-auto flex items-center justify-center">
                <Wand2 className="text-blue-400 size-20 animate-bounce" />
              </div>
            </div>
            
            <h1 className="text-4xl font-bold mb-2">The Summon Altar</h1>
            <p className="text-slate-400 mb-8 max-w-md mx-auto">
              Call upon the greatest minds of the computational realm.
            </p>

            <div className="flex flex-col sm:flex-row justify-center gap-6 mb-8">
              <button 
                onClick={() => handleSummon(1)}
                className="group relative px-8 py-4 bg-slate-800 border-2 border-slate-700 rounded-2xl font-bold text-lg hover:border-blue-500 transition-all shadow-xl overflow-hidden"
              >
                <div className="flex items-center justify-center gap-2 relative z-10">
                  <span>Summon x1</span>
                  <span className="text-yellow-500 flex items-center text-sm"><Sparkles size={14}/> 100</span>
                </div>
              </button>
              
              <button 
                onClick={() => handleSummon(10)}
                className="group relative px-8 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl font-bold text-lg hover:scale-105 transition-all shadow-xl shadow-blue-900/40 overflow-hidden"
              >
                <div className="absolute inset-0 bg-white/10 group-hover:translate-x-full transition-transform duration-500 -skew-x-12 -translate-x-full" />
                <div className="flex items-center justify-center gap-2 relative z-10">
                  <span>Summon x10</span>
                  <span className="text-yellow-300 flex items-center text-sm"><Sparkles size={14}/> 1000</span>
                </div>
              </button>
            </div>

            <label className="flex items-center justify-center gap-2 text-slate-400 cursor-pointer hover:text-white transition-colors">
              <input 
                type="checkbox" 
                checked={skipAnimation}
                onChange={(e) => setSkipAnimation(e.target.checked)}
                className="rounded border-slate-700 bg-slate-800 text-blue-500 focus:ring-blue-500"
              />
              <span className="text-sm font-medium">Skip Animation</span>
            </label>
          </div>
        )}

        {summoning && (
          <div className="flex flex-col items-center animate-in fade-in duration-300">
            <div className="w-48 h-48 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin mb-8" />
            <h2 className="text-2xl font-bold text-blue-400 animate-pulse tracking-widest">CONNECTING TO THE GRID...</h2>
          </div>
        )}

        {results && (
          <div className="animate-in zoom-in fade-in duration-500 w-full">
            <h2 className="text-3xl font-bold mb-8 text-white">Summon Results</h2>
            
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-12">
              {results.map((res, idx) => {
                const style = getRarityStyle(res.rarity);
                return (
                  <div key={idx} className={`relative p-1 rounded-2xl bg-gradient-to-b ${style.from} ${style.to} shadow-lg ${style.shadow} animate-in slide-in-from-bottom-8`} style={{ animationDelay: `${idx * 100}ms`, animationFillMode: 'both' }}>
                    <div className="bg-slate-900 rounded-[calc(1rem-1px)] p-4 h-full flex flex-col items-center">
                      <span className={`inline-block px-3 py-1 rounded-full text-[10px] font-black mb-3 ${style.bg} ${res.rarity === 'SSR' || res.rarity === 'USR' ? 'text-black' : 'text-white'}`}>
                        {res.rarity}
                      </span>
                      <h3 className={`font-bold text-center leading-tight mb-2 ${style.text}`}>{res.character.name}</h3>
                      <div className="mt-auto pt-2 w-full text-center border-t border-slate-800">
                         <span className="text-[10px] text-slate-500 font-bold">POWER </span>
                         <span className="font-mono font-bold text-white text-sm">{res.character.base_stat}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            
            <button 
              onClick={() => setResults(null)}
              className="px-12 py-4 bg-slate-800 hover:bg-slate-700 rounded-xl font-bold transition-colors"
            >
              Return to Altar
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default SummonAltar;
