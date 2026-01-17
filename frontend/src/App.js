import React from 'react';
import LogInteraction from './components/LogInteraction';
import './App.css';

function App() {
  return (
    <div className="app">
      <header>
        <div className="header-content">
          <h1>CRM - HCP Interaction </h1>
          {/* <p>Document and analyze healthcare professional interactions</p> */}
        </div>
      </header>

      <main>
        <LogInteraction />
      </main>
    </div>
  );
}

export default App;