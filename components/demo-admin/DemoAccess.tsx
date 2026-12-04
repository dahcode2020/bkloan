'use client';
import { createContext, useContext, useState, type ReactNode } from 'react';
import { ReadOnlyPreview } from '@/components/group-finance/ReadOnlyPreview';
import { DEMO_PASSWORD, DEMO_USERS } from '@/lib/demo-admin/data';
const DemoContext = createContext<{ user: typeof DEMO_USERS[number] | null; login:(email:string,password:string)=>boolean; logout:()=>void } | null>(null);
export function DemoAccessProvider({ children }: { children:ReactNode }) {
  const [user,setUser]=useState<typeof DEMO_USERS[number]|null>(null);
  function login(email:string,password:string) {
    const match=DEMO_USERS.find(entry=>entry.email===email.trim().toLowerCase());
    if (!match || password!==DEMO_PASSWORD) return false;
    setUser(match);return true;
  }
  // Presentation gate only, not authentication. No cookies, storage or provider calls.
  return <DemoContext.Provider value={{user,login,logout:()=>setUser(null)}}><ReadOnlyPreview>{children}</ReadOnlyPreview></DemoContext.Provider>;
}
export function useDemoAccess() { return useContext(DemoContext); }
