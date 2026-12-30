import { createContext, useContext } from 'react';

export const PortalContext = createContext<HTMLElement | null | undefined>(undefined);

/** Where a popup must render to keep the client's look and dark mode. */
export const usePortal = () => useContext(PortalContext);
