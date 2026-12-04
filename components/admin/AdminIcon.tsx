const paths: Record<string, string> = {
  accounts: 'M3 5h18v14H3z M3 9h18 M7 15h4',
  transactions: 'M3 7h17 M16 3l4 4-4 4 M21 17H4 M8 13l-4 4 4 4',
  notifications: 'M6 9a6 6 0 0 1 12 0v6l2 3H4l2-3z M10 21h4',
  overview: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  requests: 'M6 3h12v18H6z M9 8h6 M9 12h6 M9 16h4',
  clients: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M16 4a4 4 0 0 1 0 8 M22 21v-2a4 4 0 0 0-3-3.87 M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  content: 'M4 4h16v16H4z M4 9h16 M9 9v11',
  documents: 'M14 2H6v20h14V8z M14 2v6h6 M9 13h8 M9 17h6',
  settings: 'M12 3v3 M12 18v3 M3 12h3 M18 12h3 M5.6 5.6l2.1 2.1 M16.3 16.3l2.1 2.1 M5.6 18.4l2.1-2.1 M16.3 7.7l2.1-2.1 M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
};
export default function AdminIcon({ name, size = 20 }: { name: string; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name] || paths.overview} /></svg>;
}
