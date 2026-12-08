import './index.css';

import { context, requestExpandedMode } from '@devvit/web/client';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

export const Splash = () => {
  const name = context.username ? `u/${context.username}` : 'detective';
  return (
    <div className="splash">
      <div className="splash-badge" aria-hidden="true">
        🛡️
      </div>
      <h1>
        Scam<span>Spot</span>
      </h1>
      <p>5 messages. Some are scams. Spot them before they spot you, {name}.</p>
      <div className="splash-meta">New puzzle every day · about 1 minute</div>
      <button onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}>Play today's puzzle</button>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
