import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiUrl } from './apiUrl';

const OfferContext = createContext(null);

export function OfferProvider({ children }) {
  const [offer, setOffer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [closed, setClosed] = useState(false);

  const loadOffer = useCallback(() => {
    setLoading(true);
    setOffer(null);
    fetch(apiUrl('/content'))
      .then((response) => (response.ok ? response.json() : null))
      .then((content) => setOffer(content?.offer || null))
      .catch(() => setOffer(null))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadOffer();
    const syncOffer = (event) => {
      if (event.key === 'websiteContentRevision') loadOffer();
    };
    addEventListener('storage', syncOffer);
    addEventListener('websiteContentRevision', loadOffer);
    return () => {
      removeEventListener('storage', syncOffer);
      removeEventListener('websiteContentRevision', loadOffer);
    };
  }, [loadOffer]);

  useEffect(() => {
    if (offer?.enabled !== true) setClosed(false);
  }, [offer?.enabled]);

  const isVisible = useMemo(() => {
    if (loading || closed || offer?.enabled !== true || !offer.startDate || !offer.endDate) return false;
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    return today >= offer.startDate && today <= offer.endDate;
  }, [loading, closed, offer]);

  const value = useMemo(() => ({
    offer,
    loading,
    isVisible,
    closeOffer: () => setClosed(true),
  }), [offer, loading, isVisible]);

  return <OfferContext.Provider value={value}>{children}</OfferContext.Provider>;
}

export function useOffer() {
  const context = useContext(OfferContext);
  if (!context) throw new Error('useOffer must be used within OfferProvider');
  return context;
}
