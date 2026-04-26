import { Buffer } from 'buffer'; // <--- ADD THIS
window.Buffer = Buffer;        // <--- ADD THIS

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { WagmiProvider } from 'wagmi'
import { http, createConfig } from 'wagmi'
import { mainnet, sepolia } from 'wagmi/chains'
import './index.css'
import App from './App.jsx'

// Wagmi configuration - Sepolia testnet for production
const config = createConfig({
  chains: [sepolia],
  transports: {
    [sepolia.id]: http('https://eth-sepolia.g.alchemy.com/v2/43BB0KpCnJSqwnBmX4EkO'),
  },
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <WagmiProvider config={config}>
      <App />
    </WagmiProvider>
  </StrictMode>,
)