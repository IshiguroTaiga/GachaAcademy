import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import StudyDungeon from './pages/StudyDungeon';
import SummonAltar from './pages/SummonAltar';
import Inventory from './pages/Inventory';
import Party from './pages/Party';
import AdminPanel from './pages/AdminPanel';
import ManageDeck from './pages/ManageDeck';

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-slate-900 text-white font-sans selection:bg-blue-500/30">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/login" element={<Login />} />
          <Route path="/study" element={<StudyDungeon />} />
          <Route path="/summon" element={<SummonAltar />} />
          <Route path="/inventory" element={<Inventory />} />
          <Route path="/party" element={<Party />} />
          <Route path="/admin" element={<AdminPanel />} />
          <Route path="/manage/:deckId" element={<ManageDeck />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
