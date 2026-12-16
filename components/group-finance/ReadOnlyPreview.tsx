'use client';
import { createContext, useContext, type ReactNode } from 'react';
const PreviewContext=createContext(false);
export function ReadOnlyPreview({children}:{children:ReactNode}) { return <PreviewContext.Provider value={true}>{children}</PreviewContext.Provider>; }
export function useReadOnlyPreview() { return useContext(PreviewContext); }
