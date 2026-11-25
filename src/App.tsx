// src/App.tsx

import React from 'react';
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
// The celebrate and village pages were built with the original homepage's global
// styles loaded alongside them. Keep loading them, in the original order, so
// those pages look exactly as they always have.
import './components/starter-styles/starter-styles.css';
import './components/starter-styles/experiences.css';
import './components/BadgeStats/BadgeStats.css';
import './components/Footer/Footer.css';
import './components/starter-styles/HomePage.css';
import CelebratePage from './routes/CelebratePage';
import VillagePage from './routes/VillagePage';
import HomePage from './home/ConfettiHome';

const App = () => {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/celebrate" element={<CelebratePage />} />
        {/* v3 Phase 4-6: standalone while /celebrate is still being finished */}
        <Route path="/village" element={<VillagePage />} />
      </Routes>
    </Router>
  );
};

export default App;
