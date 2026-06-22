import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { ChevronLeft, User as UserIcon, X, Zap, Coins, Check, AlertCircle, Sparkles, Shield } from 'lucide-react';

const RARITY_ORDER = { USR: 6, SCR: 5, UR: 4, SSR: 3, SR: 2, R: 1 };
const RARITY_SELL_VALUE = { USR: 20000, SCR: 5000, UR: 1000, SSR: 200, SR: 50, R: 10 };
const RARITY_EXP_VALUE = { USR: 10000, SCR: 2000, UR: 500, SSR: 100, SR: 25, R: 5 };

function Inventory() {
  const [characters, setCharacters] = useState([]);
  const [party, setParty] = useState([null, null, null, null, null]);
  const [loading, setLoading] = useState(true);
  const [selectedChar, setSelectedChar] = useState(null);
  
  // Progression states
  const [sortBy, setSortBy] = useState('newest');
  const [mode, setMode] = useState('view'); // view, sell, fuseTarget, fuseMaterials
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [fuseTarget, setFuseTarget] = useState(null);

  // Drag-to-select states
  const [isDragging, setIsDragging] = useState(false);
  const [dragAction, setDragAction] = useState(null);

  const navigate = useNavigate();

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    const handleGlobalMouseUp = () => {
      setIsDragging(false);
      setDragAction(null);
    };
    window.addEventListener('mouseup', handleGlobalMouseUp);
    return () => window.removeEventListener('mouseup', handleGlobalMouseUp);
  }, []);

  const fetchData = async () => {
    try {
      const [invRes, partyRes] = await Promise.all([
        api.get('/gacha/inventory'),
        api.get('/party')
      ]);
      
      setCharacters(invRes.data);
      
      const newParty = [null, null, null, null, null];
      partyRes.data.forEach(p => {
        if (p.slot >= 1 && p.slot <= 5 && p.user_character_id) {
          newParty[p.slot - 1] = p.user_character_id;
        }
      });
      setParty(newParty);
      setLoading(false);
    } catch (err) {
      console.error('Failed to fetch data');
      setLoading(false);
    }
  };

  const fetchInventory = async () => {
    try {
      const res = await api.get('/gacha/inventory');
      setCharacters(res.data);
    } catch (err) {
      console.error('Failed to fetch inventory');
    }
  };

  const sortedCharacters = [...characters].sort((a, b) => {
    if (sortBy === 'newest') return new Date(b.acquired_at) - new Date(a.acquired_at);
    if (sortBy === 'level') return b.level - a.level;
    if (sortBy === 'damage') {
       const dmgA = a.base_stat + (a.level * 2);
       const dmgB = b.base_stat + (b.level * 2);
       return dmgB - dmgA;
    }
    if (sortBy === 'rarity') {
       return (RARITY_ORDER[b.rarity] || 0) - (RARITY_ORDER[a.rarity] || 0);
    }
    return 0;
  });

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

  const updateSelection = (id, action) => {
    setSelectedIds(prev => {
      const newSet = new Set(prev);
      if (action === 'select') newSet.add(id);
      else newSet.delete(id);
      return newSet;
    });
  };

  const handleMouseDown = (char) => {
    if (mode === 'view') {
      setSelectedChar(char);
      return;
    }
    if (mode === 'fuseTarget') {
      setFuseTarget(char);
      setMode('fuseMaterials');
      return;
    }
    if (mode === 'sell' || mode === 'fuseMaterials') {
      if (mode === 'fuseMaterials' && char.id === fuseTarget?.id) return;
      setIsDragging(true);
      const action = selectedIds.has(char.id) ? 'deselect' : 'select';
      setDragAction(action);
      updateSelection(char.id, action);
    }
  };

  const handleMouseEnter = (char) => {
    if (!isDragging) return;
    if (mode === 'sell' || mode === 'fuseMaterials') {
      if (mode === 'fuseMaterials' && char.id === fuseTarget?.id) return;
      updateSelection(char.id, dragAction);
    }
  };

  const handleBulkSelect = (rarity) => {
    const newIds = new Set(selectedIds);
    characters.forEach(char => {
      if (char.rarity === rarity) {
        if (mode === 'fuseMaterials' && fuseTarget?.id === char.id) return;
        newIds.add(char.id);
      }
    });
    setSelectedIds(newIds);
  };

  const cancelAction = () => {
    setMode('view');
    setSelectedIds(new Set());
    setFuseTarget(null);
  };

  const handleSellConfirm = async () => {
    if (selectedIds.size === 0) return;
    try {
      const res = await api.post('/gacha/sell', { characterIds: Array.from(selectedIds) });
      const user = JSON.parse(localStorage.getItem('user'));
      if (user) {
        user.currency += res.data.earned;
        localStorage.setItem('user', JSON.stringify(user));
      }
      alert(`Sold scholars for ${res.data.earned} Crystal Shards!`);
      cancelAction();
      fetchInventory();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to sell');
    }
  };

  const handleFuseConfirm = async () => {
    if (selectedIds.size === 0 || !fuseTarget) return;
    try {
      const res = await api.post('/gacha/fuse', { 
        targetId: fuseTarget.id, 
        materialIds: Array.from(selectedIds) 
      });
      alert(`Fusion Successful! Scholar reached Level ${res.data.newLevel} (+${res.data.expGained} EXP)`);
      cancelAction();
      fetchInventory();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to fuse');
    }
  };

  const handleEquipDirect = async (slot) => {
    if (!selectedChar) return;
    try {
      await api.post('/party/equip', { slot, userCharacterId: selectedChar.id });
      // Update local party state
      const newParty = [...party];
      // If this char was in another slot, remove it from there
      const prevSlot = newParty.indexOf(selectedChar.id);
      if (prevSlot !== -1) newParty[prevSlot] = null;
      
      newParty[slot - 1] = selectedChar.id;
      setParty(newParty);
      alert(`Equipped ${selectedChar.name} to Slot ${slot}!`);
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to equip');
    }
  };

  // Pre-calculate QoL projections
  const projectedSellValue = Array.from(selectedIds).reduce((total, id) => {
    const char = characters.find(c => c.id === id);
    return total + (char ? RARITY_SELL_VALUE[char.rarity] : 0);
  }, 0);

  const projectedExpGained = Array.from(selectedIds).reduce((total, id) => {
    const char = characters.find(c => c.id === id);
    return total + (char ? RARITY_EXP_VALUE[char.rarity] : 0);
  }, 0);

  const projectedTotalExp = fuseTarget ? fuseTarget.experience + projectedExpGained : 0;
  const projectedLevel = Math.floor(projectedTotalExp / 100) + 1;

  if (loading) return <div className="min-h-screen flex items-center justify-center text-slate-400">Loading Databanks...</div>;

  return (
    <div className="min-h-screen p-4 md:p-8 pb-32">
      <div className="w-full max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-4">
            <button onClick={() => navigate('/')} className="text-slate-400 hover:text-white transition-colors">
              <ChevronLeft size={24} />
            </button>
            <h1 className="text-3xl font-bold flex items-center gap-3">
              <UserIcon className="text-blue-400" /> Your Scholars
            </h1>
          </div>
          
          {mode === 'view' && (
            <div className="flex items-center gap-4 flex-wrap">
              <select 
                value={sortBy} 
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-blue-500"
              >
                <option value="newest">Sort: Newest</option>
                <option value="rarity">Sort: Rarity</option>
                <option value="damage">Sort: Power</option>
                <option value="level">Sort: Level</option>
              </select>
              <button 
                onClick={() => setMode('fuseTarget')}
                className="flex items-center gap-2 px-4 py-2 bg-emerald-600/20 text-emerald-400 border border-emerald-500/50 rounded-xl text-sm font-bold hover:bg-emerald-600/30 transition-colors"
              >
                <Zap size={16} /> Fuse
              </button>
              <button 
                onClick={() => setMode('sell')}
                className="flex items-center gap-2 px-4 py-2 bg-red-600/20 text-red-400 border border-red-500/50 rounded-xl text-sm font-bold hover:bg-red-600/30 transition-colors"
              >
                <Coins size={16} /> Sell
              </button>
            </div>
          )}
        </div>

        {/* Action Banners */}
        {mode === 'sell' && (
          <div className="bg-red-900/30 border-l-4 border-red-500 p-4 mb-8 rounded-r-xl flex flex-col md:flex-row justify-between md:items-center gap-4 animate-in slide-in-from-top-4 duration-300">
            <div>
              <h3 className="font-bold text-red-400">Sell Mode</h3>
              <p className="text-sm text-slate-400">Click and drag to select, or use bulk select below.</p>
              <div className="flex gap-2 mt-3 items-center flex-wrap">
                <span className="text-[10px] font-bold text-slate-500 uppercase">Select All:</span>
                {['R', 'SR', 'SSR', 'UR'].map(r => (
                  <button key={r} onClick={() => handleBulkSelect(r)} className="text-[10px] font-bold bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg text-slate-300 transition-colors">+{r}</button>
                ))}
                <div className="w-px h-4 bg-slate-700 mx-1"></div>
                <button onClick={() => setSelectedIds(new Set())} className="text-[10px] font-bold bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg text-slate-400 transition-colors">Clear</button>
              </div>
            </div>
            <div className="flex flex-col md:items-end gap-3">
              <div className="text-sm text-slate-300 flex items-center gap-3 bg-slate-900/50 px-4 py-2 rounded-xl border border-slate-800/50">
                <span>Selected: <strong className="text-white">{selectedIds.size}</strong></span>
                <div className="w-1.5 h-1.5 rounded-full bg-slate-600"></div>
                <span>Value: <strong className="text-yellow-400 flex items-center gap-1 inline-flex"><Sparkles size={12}/>{projectedSellValue.toLocaleString()}</strong></span>
              </div>
              <div className="flex gap-2 w-full md:w-auto">
                <button onClick={cancelAction} className="flex-1 px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-sm font-medium transition-colors">Cancel</button>
                <button onClick={handleSellConfirm} disabled={selectedIds.size === 0} className="flex-1 px-6 py-2 bg-red-600 hover:bg-red-500 text-white font-bold rounded-lg text-sm disabled:opacity-50 transition-colors">Confirm Sell</button>
              </div>
            </div>
          </div>
        )}

        {mode === 'fuseTarget' && (
          <div className="bg-emerald-900/30 border-l-4 border-emerald-500 p-4 mb-8 rounded-r-xl flex justify-between items-center animate-in slide-in-from-top-4 duration-300">
            <div>
              <h3 className="font-bold text-emerald-400 flex items-center gap-2"><AlertCircle size={18}/> Fusion: Select Target</h3>
              <p className="text-sm text-slate-400">Select the scholar you want to level up.</p>
            </div>
            <button onClick={cancelAction} className="px-6 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-sm font-medium transition-colors">Cancel</button>
          </div>
        )}

        {mode === 'fuseMaterials' && (
          <div className="bg-emerald-900/30 border-l-4 border-emerald-500 p-4 mb-8 rounded-r-xl flex flex-col md:flex-row justify-between md:items-center gap-4 animate-in slide-in-from-top-4 duration-300">
            <div>
              <h3 className="font-bold text-emerald-400">Fusion: Select Materials</h3>
              <p className="text-sm text-slate-400">Target: <span className="text-white font-bold">{fuseTarget?.name}</span> (Current Lvl {fuseTarget?.level})</p>
              <div className="flex gap-2 mt-3 items-center flex-wrap">
                <span className="text-[10px] font-bold text-slate-500 uppercase">Select All:</span>
                {['R', 'SR', 'SSR', 'UR'].map(r => (
                  <button key={r} onClick={() => handleBulkSelect(r)} className="text-[10px] font-bold bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg text-slate-300 transition-colors">+{r}</button>
                ))}
                <div className="w-px h-4 bg-slate-700 mx-1"></div>
                <button onClick={() => setSelectedIds(new Set())} className="text-[10px] font-bold bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg text-slate-400 transition-colors">Clear</button>
              </div>
            </div>
            <div className="flex flex-col md:items-end gap-3">
              <div className="text-sm text-slate-300 flex items-center gap-3 bg-slate-900/50 px-4 py-2 rounded-xl border border-slate-800/50">
                <span>Materials: <strong className="text-white">{selectedIds.size}</strong></span>
                <div className="w-1.5 h-1.5 rounded-full bg-slate-600"></div>
                <span>New Level: <strong className="text-emerald-400">{projectedLevel}</strong> <span className="text-slate-500 text-xs">(+{projectedExpGained} EXP)</span></span>
              </div>
              <div className="flex gap-2 w-full md:w-auto">
                <button onClick={cancelAction} className="flex-1 px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-sm font-medium transition-colors">Cancel</button>
                <button onClick={handleFuseConfirm} disabled={selectedIds.size === 0} className="flex-1 px-6 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-sm disabled:opacity-50 transition-colors">Fuse Scholars</button>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {sortedCharacters.map((char, index) => {
            const style = getRarityStyle(char.rarity);
            const isSelected = selectedIds.has(char.id);
            const isTarget = fuseTarget?.id === char.id;
            const isEquipped = party.includes(char.id);
            
            let extraClasses = '';
            if (mode !== 'view') {
              if (isTarget) extraClasses = 'ring-4 ring-emerald-500 opacity-100 scale-105';
              else if (isSelected && mode === 'sell') extraClasses = 'ring-4 ring-red-500 opacity-100 scale-105';
              else if (isSelected && mode === 'fuseMaterials') extraClasses = 'ring-4 ring-yellow-500 opacity-100 scale-105';
              else extraClasses = 'opacity-60 hover:opacity-100';
            }

            return (
              <div 
                key={char.id || index} 
                onMouseDown={() => handleMouseDown(char)}
                onMouseEnter={() => handleMouseEnter(char)}
                onDragStart={(e) => e.preventDefault()}
                className={`cursor-pointer select-none group bg-slate-800 rounded-2xl border-2 transition-all ${style.border} ${style.shadow} ${extraClasses} overflow-hidden flex flex-col relative`}
              >
                {isSelected && (
                  <div className="absolute top-2 right-2 z-20 bg-white text-black rounded-full p-0.5 shadow-lg">
                    <Check size={16} strokeWidth={4} />
                  </div>
                )}
                {isEquipped && mode === 'view' && (
                   <div className="absolute top-2 right-2 z-20 bg-emerald-500 text-black rounded-full p-1 shadow-lg">
                     <Shield size={12} strokeWidth={4} />
                   </div>
                )}
                
                <div className={`h-24 flex items-center justify-center bg-slate-900/50 border-b border-slate-700/50 relative overflow-hidden pointer-events-none`}>
                   <div className={`absolute inset-0 opacity-20 ${style.bg} blur-xl group-hover:opacity-40 transition-opacity`} />
                  <UserIcon size={40} className={`relative z-10 ${style.text}`} />
                </div>
                
                <div className="p-4 flex flex-col flex-1 pointer-events-none">
                  <span className={`self-start text-[9px] font-black px-2 py-0.5 rounded-sm mb-2 ${style.bg} ${char.rarity === 'SSR' || char.rarity === 'USR' ? 'text-black' : 'text-white'}`}>
                    {char.rarity}
                  </span>
                  
                  <h3 className="font-bold text-sm leading-tight mb-4 flex-1">{char.name}</h3>
                  
                  <div className="flex justify-between items-center text-xs border-t border-slate-700 pt-2 mt-auto">
                    <span className="text-slate-500 font-bold">LVL {char.level}</span>
                    <span className="text-white font-mono font-bold">{char.base_stat + (char.level * 2)}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Detail Modal */}
      {selectedChar && mode === 'view' && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200" onMouseDown={() => setSelectedChar(null)}>
          <div 
            onMouseDown={(e) => e.stopPropagation()} 
            className={`w-full max-w-md bg-slate-900 border-2 ${getRarityStyle(selectedChar.rarity).border} rounded-3xl overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200`}
          >
            <div className="flex justify-between items-center p-6 border-b border-slate-800">
              <h2 className="text-2xl font-bold">Scholar Details</h2>
              <button onMouseDown={() => setSelectedChar(null)} className="text-slate-400 hover:text-white transition-colors">
                <X size={24} />
              </button>
            </div>
            
            <div className="p-8 flex flex-col items-center">
              <div className={`w-32 h-32 rounded-full border-4 ${getRarityStyle(selectedChar.rarity).border} flex items-center justify-center bg-slate-800 mb-6 relative overflow-hidden`}>
                 <div className={`absolute inset-0 opacity-20 ${getRarityStyle(selectedChar.rarity).bg} blur-xl`} />
                 <UserIcon size={64} className={`relative z-10 ${getRarityStyle(selectedChar.rarity).text}`} />
              </div>
              
              <span className={`inline-block px-4 py-1 rounded-full text-xs font-black mb-4 ${getRarityStyle(selectedChar.rarity).bg} ${selectedChar.rarity === 'SSR' || selectedChar.rarity === 'USR' ? 'text-black' : 'text-white'}`}>
                {selectedChar.rarity}
              </span>
              
              <h3 className="text-3xl font-black mb-2 text-center">{selectedChar.name}</h3>
              <p className="text-slate-400 text-center mb-4 italic">"{selectedChar.description}"</p>
              <div className="text-xs font-bold text-slate-500 bg-slate-800 px-3 py-1.5 rounded-lg mb-6 uppercase tracking-widest border border-slate-700">Category: {selectedChar.category}</div>
              
              <div className="w-full bg-slate-800 rounded-2xl p-6 grid grid-cols-2 gap-4 mb-8">
                <div className="flex flex-col items-center border-r border-slate-700">
                  <span className="text-xs font-bold text-slate-500 mb-1">LEVEL</span>
                  <span className="text-2xl font-mono font-bold text-white">{selectedChar.level}</span>
                  <span className="text-[10px] text-slate-600 mt-1">EXP: {selectedChar.experience}</span>
                </div>
                <div className="flex flex-col items-center">
                  <span className="text-xs font-bold text-slate-500 mb-1">BASE POWER</span>
                  <span className="text-2xl font-mono font-bold text-white">{selectedChar.base_stat + (selectedChar.level * 2)}</span>
                </div>
              </div>

              {/* Direct Equip Section */}
              <div className="w-full border-t border-slate-800 pt-6">
                 <h4 className="text-sm font-bold text-slate-400 mb-4 flex items-center gap-2"><Shield size={16}/> Equip to Formation</h4>
                 <div className="flex justify-between gap-2">
                   {[1, 2, 3, 4, 5].map(slot => {
                     const isEquippedHere = party[slot - 1] === selectedChar.id;
                     return (
                       <button 
                         key={slot}
                         onClick={() => handleEquipDirect(slot)}
                         className={`flex-1 aspect-square rounded-xl border-2 font-bold transition-all flex items-center justify-center text-sm
                           ${isEquippedHere ? 'bg-emerald-600 border-emerald-400 text-white ring-2 ring-emerald-500/50' : 'bg-slate-800 border-slate-700 text-slate-500 hover:border-blue-500 hover:text-white'}`}
                       >
                         {slot}
                       </button>
                     );
                   })}
                 </div>
              </div>

              <p className="mt-6 text-[10px] text-slate-600 uppercase font-bold tracking-tighter">
                Acquired: {new Date(selectedChar.acquired_at).toLocaleDateString()}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Inventory;
