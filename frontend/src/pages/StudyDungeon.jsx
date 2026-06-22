import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { ChevronLeft, Brain, CheckCircle2, Zap, Clock, ArrowRight, Sparkles, XCircle, RefreshCw } from 'lucide-react';

function StudyDungeon() {
  const [cards, setCards] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [finished, setFinished] = useState(false);
  const [totalSessionReward, setTotalSessionReward] = useState(0);
  const [startTime, setStartTime] = useState(Date.now());
  const [elapsedMs, setElapsedMs] = useState(0);
  const [choices, setChoices] = useState([]);
  const [answered, setAnswered] = useState(false);
  const [selectedChoice, setSelectedChoice] = useState(null);
  const [lastEarned, setLastEarned] = useState(null);
  const [history, setHistory] = useState([]); // array of true/false
  const navigate = useNavigate();

  useEffect(() => {
    fetchCards();
  }, []);

  // Visual Timer Effect
  useEffect(() => {
    if (answered || loading || finished || cards.length === 0) return;
    const interval = setInterval(() => {
      setElapsedMs(Date.now() - startTime);
    }, 50); // 20fps for smooth bar
    return () => clearInterval(interval);
  }, [answered, loading, finished, cards.length, startTime]);

  const getCurrentExpectedReward = () => {
    const sec = elapsedMs / 1000;
    if (sec <= 5) return 250;
    if (sec <= 9) return 200;
    if (sec <= 29) return 150;
    return 50;
  };

  const generateChoices = (allCards, currentCard) => {
    const otherAnswers = allCards
      .filter(c => c.id !== currentCard.id)
      .map(c => c.back);
    
    // Shuffle and pick up to 3 wrong answers
    const shuffledWrong = otherAnswers.sort(() => 0.5 - Math.random()).slice(0, 3);
    const combined = [currentCard.back, ...shuffledWrong];
    return combined.sort(() => 0.5 - Math.random());
  };

  const fetchCards = async () => {
    try {
      const res = await api.get('/study/review');
      const fetchedCards = res.data;
      setCards(fetchedCards);
      if (fetchedCards.length > 0) {
        setChoices(generateChoices(fetchedCards, fetchedCards[0]));
        setStartTime(Date.now());
      }
      setLoading(false);
    } catch (err) {
      console.error('Failed to fetch cards');
      setLoading(false);
    }
  };

  const restockDungeon = async () => {
    setLoading(true);
    try {
      const res = await api.get('/study/restock');
      const fetchedCards = res.data;
      setCards(fetchedCards);
      if (fetchedCards.length > 0) {
        setChoices(generateChoices(fetchedCards, fetchedCards[0]));
        setCurrentIndex(0);
        setFinished(false);
        setTotalSessionReward(0);
        setElapsedMs(0);
        setAnswered(false);
        setSelectedChoice(null);
        setLastEarned(null);
        setHistory([]);
        setStartTime(Date.now());
      }
      setLoading(false);
    } catch (err) {
      console.error('Failed to restock cards');
      setLoading(false);
    }
  };

  const handleAnswer = async (choice) => {
    if (answered) return;
    
    const card = cards[currentIndex];
    const isCorrect = choice === card.back;
    
    setAnswered(true);
    setSelectedChoice(choice);
    setHistory(prev => [...prev, isCorrect]);
    
    const timeTaken = Math.floor(elapsedMs / 1000);
    const grade = isCorrect ? 5 : 1;

    try {
      const res = await api.post(`/study/review/${card.id}`, { grade, timeTaken });
      const earned = res.data.reward || 0;
      setTotalSessionReward(prev => prev + earned);
      setLastEarned(earned);
      
      const user = JSON.parse(localStorage.getItem('user'));
      if (user) {
        user.currency += earned;
        localStorage.setItem('user', JSON.stringify(user));
      }
    } catch (err) {
      console.error('Failed to submit review');
      setAnswered(false);
    }
  };

  const handleNext = useCallback(() => {
    if (currentIndex + 1 < cards.length) {
      const nextCard = cards[currentIndex + 1];
      setCurrentIndex(prev => prev + 1);
      setChoices(generateChoices(cards, nextCard));
      setAnswered(false);
      setSelectedChoice(null);
      setLastEarned(null);
      setElapsedMs(0);
      setStartTime(Date.now());
    } else {
      setFinished(true);
    }
  }, [currentIndex, cards]);

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (loading || finished || cards.length === 0) return;
      if (answered) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleNext();
        }
        return;
      }
      if (['1', '2', '3', '4'].includes(e.key)) {
        const idx = parseInt(e.key) - 1;
        if (choices[idx]) handleAnswer(choices[idx]);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [answered, choices, loading, finished, cards.length, handleNext]);

  // --- Render Helpers ---
  const getTimerStyles = () => {
    const sec = elapsedMs / 1000;
    if (sec <= 5) return { color: 'bg-emerald-500', width: `${100 - (sec/5)*100}%` };
    if (sec <= 9) return { color: 'bg-yellow-400', width: `${100 - ((sec-5)/4)*100}%` };
    if (sec <= 29) return { color: 'bg-orange-500', width: `${100 - ((sec-9)/20)*100}%` };
    return { color: 'bg-red-500', width: '0%' };
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center text-slate-400">Entering Dungeon...</div>;

  if (finished) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4">
        <div className="bg-slate-800 p-12 rounded-3xl border border-slate-700 text-center max-w-md w-full shadow-2xl">
          <div className="bg-emerald-500/20 p-6 rounded-full w-fit mx-auto mb-6">
            <CheckCircle2 className="text-emerald-400 size-16" />
          </div>
          <h2 className="text-3xl font-bold mb-2">Dungeon Cleared!</h2>
          <p className="text-slate-400 mb-8">You survived today's trials.</p>
          <div className="bg-slate-900 p-4 rounded-xl mb-8 flex items-center justify-between border border-slate-700">
            <span className="text-slate-500 font-bold">Total Session Loot:</span>
            <span className="text-yellow-500 font-black text-2xl flex items-center gap-1"><Sparkles size={18}/> {totalSessionReward}</span>
          </div>
          <div className="flex flex-col gap-3">
            <button 
              onClick={restockDungeon}
              className="w-full bg-emerald-600 hover:bg-emerald-500 py-4 rounded-xl font-bold transition-colors shadow-lg shadow-emerald-900/30 flex items-center justify-center gap-2"
            >
              <RefreshCw size={20} /> Explore Deeper (Restock)
            </button>
            <button 
              onClick={() => navigate('/')}
              className="w-full bg-slate-700 hover:bg-slate-600 py-4 rounded-xl font-bold transition-colors"
            >
              Return to Academy
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (cards.length === 0) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 text-center">
        <div className="bg-blue-500/20 p-6 rounded-full w-fit mx-auto mb-6">
           <Zap className="text-blue-400 size-16" />
        </div>
        <h2 className="text-2xl font-bold mb-4">The Dungeon is Empty</h2>
        <p className="text-slate-400 mb-8">No monsters left. You've completed all scheduled studies!</p>
        <div className="flex flex-col gap-4 max-w-xs mx-auto w-full">
           <button 
             onClick={restockDungeon}
             className="w-full bg-emerald-600 hover:bg-emerald-500 py-4 rounded-xl font-bold transition-colors shadow-lg shadow-emerald-900/30 flex items-center justify-center gap-2"
           >
             <RefreshCw size={20} /> Search for Monsters
           </button>
           <button onClick={() => navigate('/')} className="text-blue-400 hover:text-blue-300 font-bold flex items-center gap-2 justify-center">
             <ChevronLeft size={20} /> Back to Dashboard
           </button>
        </div>
      </div>
    );
  }

  const currentCard = cards[currentIndex];
  const timerStyle = getTimerStyles();
  const expectedReward = getCurrentExpectedReward();

  return (
    <div className="min-h-screen p-4 md:p-8 flex flex-col items-center pb-32">
      {/* Header */}
      <div className="w-full max-w-3xl flex justify-between items-center mb-6">
        <button onClick={() => navigate('/')} className="text-slate-400 hover:text-white transition-colors">
          <ChevronLeft size={24} />
        </button>
        <div className="flex flex-col items-center">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">Encounter {currentIndex + 1} / {cards.length}</span>
          <div className="flex gap-1">
            {cards.map((_, i) => {
              let dotColor = 'bg-slate-800';
              if (i === currentIndex) dotColor = 'bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.6)]';
              else if (i < history.length) {
                dotColor = history[i] ? 'bg-emerald-500' : 'bg-red-500';
              }
              return (
                <div key={i} className={`h-1.5 w-6 rounded-full transition-colors ${dotColor}`} />
              );
            })}
          </div>
        </div>
        <div className="text-right">
           <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">Total Loot</span>
           <span className="text-yellow-400 font-bold flex items-center justify-end gap-1"><Sparkles size={14}/> {totalSessionReward}</span>
        </div>
      </div>

      {/* Timer Bar */}
      <div className="w-full max-w-3xl mb-8 relative">
        <div className="flex justify-between items-center mb-2">
           <div className="flex items-center gap-2 text-slate-400 font-mono text-sm">
             <Clock size={16} /> {(elapsedMs / 1000).toFixed(1)}s
           </div>
           <div className="flex items-center gap-1 font-bold text-sm">
             <span className="text-slate-500 uppercase text-[10px]">Potential Reward:</span>
             <span className={`${expectedReward === 250 ? 'text-emerald-400' : expectedReward === 200 ? 'text-yellow-400' : expectedReward === 150 ? 'text-orange-400' : 'text-red-400'}`}>
               {answered ? (lastEarned > 0 ? lastEarned : 0) : expectedReward}
             </span>
           </div>
        </div>
        <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
           <div 
             className={`h-full ${answered ? 'bg-slate-600' : timerStyle.color} transition-all ease-linear`} 
             style={{ width: answered ? '0%' : timerStyle.width, transitionDuration: answered ? '0ms' : '50ms' }}
           />
        </div>
      </div>

      {/* Question Card */}
      <div className="w-full max-w-3xl bg-slate-800 rounded-3xl border-2 border-slate-700 p-8 md:p-12 shadow-2xl mb-8 flex flex-col items-center justify-center min-h-[250px] relative">
        {answered && lastEarned > 0 && (
          <div className="absolute -top-6 bg-emerald-500 text-black font-black px-6 py-2 rounded-full shadow-lg shadow-emerald-500/20 animate-in slide-in-from-bottom-4 zoom-in-75 flex items-center gap-2">
            <CheckCircle2 size={20} /> Correct! +{lastEarned} Shards
          </div>
        )}
        {answered && lastEarned === 0 && (
          <div className="absolute -top-6 bg-red-500 text-white font-black px-6 py-2 rounded-full shadow-lg shadow-red-500/20 animate-in slide-in-from-bottom-4 zoom-in-75 flex items-center gap-2">
            <XCircle size={20} /> Incorrect
          </div>
        )}

        <Brain className={`${answered ? (lastEarned > 0 ? 'text-emerald-500/30' : 'text-red-500/30') : 'text-blue-500/30'} mb-6`} size={56} />
        <h3 className="text-center text-2xl md:text-3xl font-bold leading-relaxed text-white">
          {currentCard.front}
        </h3>
      </div>

      {/* Choices Grid */}
      <div className="w-full max-w-3xl grid grid-cols-1 sm:grid-cols-2 gap-4">
        {choices.map((choice, idx) => {
          const isCorrect = choice === currentCard.back;
          const isSelected = selectedChoice === choice;
          
          let btnStyle = "bg-slate-800 border-slate-700 hover:border-blue-500 hover:bg-slate-700 text-slate-200";
          let icon = null;
          
          if (answered) {
             if (isCorrect) {
               btnStyle = "bg-emerald-500/20 border-emerald-500 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.2)]";
               icon = <CheckCircle2 className="ml-auto" size={20} />;
             } else if (isSelected && !isCorrect) {
               btnStyle = "bg-red-500/20 border-red-500 text-red-400";
               icon = <XCircle className="ml-auto" size={20} />;
             } else {
               btnStyle = "bg-slate-900 border-slate-800 text-slate-600 opacity-50";
             }
          }

          return (
            <button
              key={idx}
              disabled={answered}
              onClick={() => handleAnswer(choice)}
              className={`p-6 rounded-2xl border-2 font-medium text-lg transition-all text-left flex items-center gap-4 relative overflow-hidden ${btnStyle}`}
            >
              {!answered && (
                <span className="absolute top-2 left-2 text-[10px] font-black text-slate-600 bg-slate-900 px-2 py-0.5 rounded-md">
                  {idx + 1}
                </span>
              )}
              <span className="flex-1 mt-2 md:mt-0">{choice}</span>
              {icon}
            </button>
          );
        })}
      </div>

      {/* Manual Continue Button */}
      {answered && (
        <div className="fixed bottom-0 left-0 right-0 p-4 bg-slate-950/80 backdrop-blur-md border-t border-slate-800 flex justify-center animate-in slide-in-from-bottom-12 duration-300">
          <div className="w-full max-w-3xl flex justify-end">
            <button 
              onClick={handleNext}
              className="flex items-center gap-2 px-8 py-4 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl shadow-lg transition-all"
            >
              Next Encounter <ArrowRight size={20} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default StudyDungeon;
