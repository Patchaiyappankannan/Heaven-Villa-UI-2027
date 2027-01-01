import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { OfferProvider } from './OfferContext.jsx';
import './index.css';
createRoot(document.getElementById('root')).render(<OfferProvider><App /></OfferProvider>);
