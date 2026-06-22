import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { ChevronLeft, Shield, User as UserIcon, X, Zap, ChevronDown } from 'lucide-react';

const RARITY_ORDER = { USR: 6, SCR: 5, UR: 4, SSR: 3, SR: 2, R: 1 };

function Party() {
  const [inventory, setInventory] = useState([]);
  const [party, setParty] = useState([null, null, null, null, null]);
  const [loading, setLoading] = useState(true);
  const [selectedSlot, setSelectedSlot] = useState(null); // 0-4
  const [sortBy, setSortBy] = useState('rarity');
  
  const navigate = useNavigate();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [invRes, partyRes] = await Promise.all([
        api.get('/gacha/inventory'),
        api.get('/party')
      ]);
      
      setInventory(invRes.data);
      
      const newParty = [null, null, null, null, null];
      partyRes.data.forEach(p => {
        if (p.slot >= 1 && p.slot <= 5 && p.user_character_id) {
          // Find full char details from inventory
          const fullChar = invRes.data.find(c => c.id === p.user_character_id);
          newParty[p.slot - 1] = fullChar || null;
        }
      });
      setParty(newParty);
      setLoading(false);
    } catch (err) {
      console.error('Failed to fetch data');
      setLoading(false);
    }
  };

  const equipScholar = async (char) => {
    if (selectedSlot === null) return;
    const slotNum = selectedSlot + 1;

    try {
      await api.post('/party/equip', { slot: slotNum, userCharacterId: char ? char.id : null });
      
      setParty(prev => {
        const newParty = [...prev];
        newParty[selectedSlot] = char;
        return newParty;
      });
      
      setSelectedSlot(null);
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to equip');
    }
  };

  const getRarityStyle = (rarity) => {
    switch(rarity) {
      case 'USR': return { border: 'border-fuchsia-500/50', text: 'text-fuchsia-400', bg: 'bg-fuchsia-500', shadow: 'shadow-fuchsia-500/20' };
      case 'SCR': return { border: 'border-rose-600/50', text: 'text-rose-500', bg: 'bg-rose-600', shadow: 'shadow-rose-600/20' };
      case 'UR': return { border: 'border-red-500/50', text: 'text-red-500', bg: 'bg-red-500', shadow: 'shadow-red-500/10' };
      case 'SSR': return { border: 'border-yellow-400/50', text: 'text-yellow-400', bg: 'bg-yellow-400', shadow: 'shadow-yellow-500/10' };
      case 'SR': return { border: 'border-purple-500/50', text: 'text-purple-400', bg: 'bg-purple-500', shadow: '' };
      default: return { border: 'border-slate-700', text: 'text-slate-400', bg: 'bg-slate-600', shadow: '' };
    }
  };

  const sortedInventory = [...inventory].sort((a, b) => {
    if (sortBy === 'newest') return new Date(b.acquired_at) - new Date(a.acquired_at);
    if (sortBy === 'level') return b.level - a.level;
    if (sortBy === 'damage') return (b.base_stat + b.level*2) - (a.base_stat + a.level*2);
    if (sortBy === 'rarity') return (RARITY_ORDER[b.rarity] || 0) - (RARITY_ORDER[a.rarity] || 0);
    return 0;
  });

  const equippedIds = new Set(party.filter(p => p !== null).map(p => p.id));

  if (loading) return <div className="min-h-screen flex items-center justify-center text-slate-400">Loading Formation...</div>;

  return (
    <div className="min-h-screen p-4 md:p-8 pb-32">
      <div className="w-full max-w-7xl mx-auto">
        <div className="flex items-center gap-4 mb-8">
          <button onClick={() => navigate('/')} className="text-slate-400 hover:text-white transition-colors">
            <ChevronLeft size={24} />
          </button>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Shield className="text-emerald-400" /> Formation
          </h1>
        </div>

        <p className="text-slate-400 mb-8 max-w-2xl">
          Equip up to 5 scholars. When you study a deck that matches a scholar's category, their total power will grant you bonus Crystal Shards!
        </p>

        {/* Party Slots */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-12">
          {party.map((char, index) => {
            const isSelected = selectedSlot === index;
            const style = char ? getRarityStyle(char.rarity) : { border: 'border-slate-800 border-dashed', bg: '', text: 'text-slate-600' };
            
            return (
              <div 
                key={index}
                onClick={() => setSelectedSlot(isSelected ? null : index)}
                className={`cursor-pointer rounded-3xl border-2 transition-all p-4 flex flex-col items-center justify-center min-h-[200px] relative overflow-hidden ${isSelected ? 'ring-4 ring-blue-500 scale-105 bg-slate-800' : 'bg-slate-900/50 hover:bg-slate-800'} ${style.border}`}
              >
                {char ? (
                  <>
                    <div className={`absolute inset-0 opacity-10 ${style.bg} blur-xl`} />
                    <UserIcon size={48} className={`mb-4 relative z-10 ${style.text}`} />
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black mb-2 ${style.bg} ${char.rarity === 'SSR' || char.rarity === 'USR' ? 'text-black' : 'text-white'}`}>
                      {char.rarity}
                    </span>
                    <h3 className="font-bold text-sm text-center leading-tight mb-2 relative z-10 truncate w-full">{char.name}</h3>
                    <div className="text-[10px] font-bold text-slate-400 bg-slate-950 px-2 py-1 rounded-lg truncate w-full text-center">{char.category}</div>
                    <div className="mt-2 text-xs font-mono font-bold text-emerald-400">PWR: {char.base_stat + (char.level * 2)}</div>
                  </>
                ) : (
                  <>
                    <div className="w-16 h-16 rounded-full bg-slate-800/50 flex items-center justify-center mb-4 border border-slate-700">
                      <span className="text-slate-600 font-bold text-xl">{index + 1}</span>
                    </div>
                    <span className="text-slate-500 font-bold text-sm">Empty Slot</span>
                  </>
                )}
              </div>
            );
          })}
        </div>

        {/* Selection Area */}
        {selectedSlot !== null && (
          <div className="animate-in slide-in-from-bottom-8 duration-300">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold flex items-center gap-2">
                Select Scholar for Slot {selectedSlot + 1}
              </h2>
              <div className="flex gap-4">
                {party[selectedSlot] && (
                  <button 
                    onClick={() => equipScholar(null)}
                    className="px-4 py-2 bg-red-600/20 text-red-400 font-bold rounded-xl border border-red-500/50 hover:bg-red-600/30 transition-colors"
                  >
                    Unequip
                  </button>
                )}
                <select 
                  value={sortBy} 
                  onChange={(e) => setSortBy(e.target.value)}
                  className="bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-blue-500"
                >
                  <option value="rarity">Sort: Rarity</option>
                  <option value="damage">Sort: Power</option>
                  <option value="level">Sort: Level</option>
                  <option value="newest">Sort: Newest</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 bg-slate-900 p-6 rounded-3xl border border-slate-800">
              {sortedInventory.map((char) => {
                const style = getRarityStyle(char.rarity);
                const isEquipped = equippedIds.has(char.id);

                return (
                  <div 
                    key={char.id} 
                    onClick={() => {
                      if (!isEquipped) equipScholar(char);
                    }}
                    className={`cursor-pointer group bg-slate-800 rounded-2xl border-2 transition-all ${isEquipped ? 'opacity-30 grayscale cursor-not-allowed' : 'hover:scale-105'} ${style.border} overflow-hidden flex flex-col relative`}
                  >
                    {isEquipped && (
                       <div className="absolute inset-0 flex items-center justify-center z-30">
                         <span className="bg-black/80 px-3 py-1 rounded-lg font-bold text-xs border border-slate-600">Equipped</span>
                       </div>
                    )}
                    <div className={`h-24 flex items-center justify-center bg-slate-900/50 border-b border-slate-700/50 relative overflow-hidden pointer-events-none`}>
                       <div className={`absolute inset-0 opacity-20 ${style.bg} blur-xl group-hover:opacity-40 transition-opacity`} />
                      <UserIcon size={40} className={`relative z-10 ${style.text}`} />
                    </div>
                    
                    <div className="p-3 flex flex-col flex-1 pointer-events-none">
                      <div className="flex justify-between items-start mb-2">
                        <span className={`text-[9px] font-black px-2 py-0.5 rounded-sm ${style.bg} ${char.rarity === 'SSR' || char.rarity === 'USR' ? 'text-black' : 'text-white'}`}>
                          {char.rarity}
                        </span>
                      </div>
                      <h3 className="font-bold text-xs leading-tight mb-2 flex-1">{char.name}</h3>
                      <div className="text-[9px] text-slate-400 mb-2 truncate">{char.category}</div>
                      <div className="flex justify-between items-center text-xs border-t border-slate-700 pt-2 mt-auto">
                        <span className="text-slate-500 font-bold">LVL {char.level}</span>
                        <span className="text-white font-mono font-bold">{char.base_stat + (char.level * 2)}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
              
              {sortedInventory.length === 0 && (
                <div className="col-span-full py-12 text-center text-slate-500">
                  You have no scholars. Go to the Summon Altar!
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Party;