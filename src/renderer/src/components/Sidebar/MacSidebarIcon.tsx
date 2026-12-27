/** Draw at one optical size so stroke weights stay consistent across library sections. */
const glyphs: Record<string, string> = {
  recent: 'M3 10a9 9 0 1 1 1.5 7M3 5v5h5M12 7v5l3 2',
  home: 'M2 10.4 12 2l10 8.4M5 8v11a2 2 0 0 0 2 2h3v-7h4v7h3a2 2 0 0 0 2-2V8',
  music_note:
    'M9 17.6V5.8L20 3v12.1M9 9l11-2.8M9 17.5c0 4.5-6.5 5-6.5 1.5s6.5-4.2 6.5-1.5ZM20 15c0 4.5-6.5 5-6.5 1.5s6.5-4.2 6.5-1.5Z',
  queue_music:
    'M2.5 5h10M2.5 10h8M2.5 15H7M16.5 17.5V7.3l5-1.2v3.7l-5 1.2M16.5 17.5c0 4.5-6.5 5-6.5 1.5s6.5-4.2 6.5-1.5Z',
  folder:
    'M2 7V5.5A1.5 1.5 0 0 1 3.5 4H9l2.3 2.5h9.2A1.5 1.5 0 0 1 22 8v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7ZM2 9.5h20',
  people:
    'M8.5 10.5a3.75 3.75 0 1 0 0-7.5 3.75 3.75 0 0 0 0 7.5ZM2 19c0-7.2 13-7.2 13 0q0 1-1 1H3q-1 0-1-1ZM15 4a3.3 3.3 0 1 1 0 6.6M17 14q5 1 5 5 0 1-1 1h-3',
  album:
    'M12 21.5a9.5 9.5 0 1 0 0-19 9.5 9.5 0 0 0 0 19ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM6 11a6 6 0 0 1 5-5m7 7a6 6 0 0 1-5 5',
  track_changes: 'M3 10v4m4-8v12m5-15v18m5-14v10m4-7v4',
  public:
    'M7 3h10M5 6h14M4.5 9h15A2.5 2.5 0 0 1 22 11.5v7a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 2 18.5v-7A2.5 2.5 0 0 1 4.5 9Z',
  favorite: 'M12 21S2 14.4 2 8.4C2 3 9 1 12 6.5 15 1 22 3 22 8.4 22 14.4 12 21 12 21Z',
  leaderboard: 'M3 20v-9h4v9ZM10 20V4h4v16ZM17 20V8h4v12Z',
  settings:
    'M9.7 4.1 10.4 2h3.2l.7 2.1 2.1.9 2-.9 2.3 2.3-.9 2 .9 2.1 1.4.4v3l-1.8.7-.9 2.1.8 1.5-2.3 2.3-2-.9-2.1.9-.5 1.5h-3l-.7-1.9-2.1-.9-1.8.9-2.3-2.3.9-2-.9-2.1-1.4-.6v-3l1.8-.7.9-2.1-.8-1.5 2.3-2.3 1.8.9ZM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z'
};

export default function MacSidebarIcon({ name }: { name: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className="icon"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={glyphs[name]} />
      {name === 'public' && (
        <path d="M10.5 12.5v5l4.25-2.5Z" fill="currentColor" strokeWidth="1.1" />
      )}
    </svg>
  );
}
