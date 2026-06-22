import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api';
import { ChevronLeft, Plus, Trash2, Save, BookText } from 'lucide-react';

function ManageDeck() {
  const { deckId } = useParams();
  const [deck, setDeck] = useState(null);
  const [cards, setCards] = useState([]);
  const [newCard, setNewDeck] = useState({ front: '', back: '' });
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchDeckDetails();
  }, [deckId]);

  const fetchDeckDetails = async () => {
    try {
      // Get deck info (I need to add a specific route for this or filter from all decks)
      const decksRes = await api.get('/study/decks');
      const currentDeck = decksRes.data.find(d => d.id === parseInt(deckId));
      if (!currentDeck) {
        navigate('/');
        return;
      }
      setDeck(currentDeck);

      // Get cards for this deck
      const cardsRes = await api.get(`/study/review`); // This only gets cards due...
      // I need a route to get ALL cards for a deck.
      const allCardsRes = await api.get(`/study/decks/${deckId}/cards`);
      setCards(allCardsRes.data);
      setLoading(false);
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  const handleAddCard = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post(`/study/decks/${deckId}/cards`, newCard);
      setCards([...cards, res.data]);
      setNewDeck({ front: '', back: '' });
    } catch (err) {
      alert('Failed to add card');
    }
  };

  const handleDeleteCard = async (cardId) => {
    if (!window.confirm('Delete this card?')) return;
    try {
      await api.delete(`/study/cards/${cardId}`);
      setCards(cards.filter(c => c.id !== cardId));
    } catch (err) {
      alert('Failed to delete card');
    }
  };

  if (loading || !deck) return <div className="min-h-screen flex items-center justify-center text-slate-400">Opening Archive...</div>;

  return (
    <div className="min-h-screen p-4 md:p-8 pb-32">
      <div className="w-full max-w-4xl mx-auto">
        <div className="flex items-center gap-4 mb-8">
          <button onClick={() => navigate('/')} className="text-slate-400 hover:text-white transition-colors">
            <ChevronLeft size={24} />
          </button>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <BookText className="text-blue-400" /> {deck.name}
          </h1>
        </div>

        {/* Add Card Form */}
        <div className="bg-slate-800 p-8 rounded-3xl border border-slate-700 mb-12 shadow-xl">
           <h2 className="text-xl font-bold mb-6 flex items-center gap-2"><Plus size={20}/> Add New Card</h2>
           <form onSubmit={handleAddCard} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Question / Front</label>
                <input 
                  type="text" 
                  required
                  value={newCard.front}
                  onChange={e => setNewDeck({...newCard, front: e.target.value})}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500"
                  placeholder="The question..."
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Answer / Back</label>
                <input 
                  type="text" 
                  required
                  value={newCard.back}
                  onChange={e => setNewDeck({...newCard, back: e.target.value})}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500"
                  placeholder="The answer..."
                />
              </div>
              <div className="md:col-span-2 flex justify-end">
                <button type="submit" className="bg-blue-600 hover:bg-blue-500 text-white font-bold px-8 py-3 rounded-xl transition-all flex items-center gap-2">
                  <Save size={18} /> Store in Databank
                </button>
              </div>
           </form>
        </div>

        {/* Card List */}
        <h2 className="text-xl font-bold mb-6">Existing Cards ({cards.length})</h2>
        <div className="space-y-4">
           {cards.map(card => (
             <div key={card.id} className="bg-slate-900 border border-slate-800 p-6 rounded-2xl flex justify-between items-center group hover:border-slate-600 transition-colors">
                <div>
                   <div className="text-xs font-bold text-blue-500 uppercase mb-1">Q: {card.front}</div>
                   <div className="text-lg text-white">A: {card.back}</div>
                </div>
                <button 
                  onClick={() => handleDeleteCard(card.id)}
                  className="p-3 text-slate-600 hover:text-red-500 hover:bg-red-500/10 rounded-xl transition-all opacity-0 group-hover:opacity-100"
                >
                  <Trash2 size={20} />
                </button>
             </div>
           ))}
           {cards.length === 0 && (
             <div className="text-center py-12 border-2 border-dashed border-slate-800 rounded-2xl text-slate-500 font-medium">
               This deck has no cards. Add your first one above!
             </div>
           )}
        </div>
      </div>
    </div>
  );
}

export default ManageDeck;
