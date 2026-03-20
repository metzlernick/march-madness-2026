'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function RefreshButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [lastMsg, setLastMsg] = useState('');

  async function handleRefresh() {
    setLoading(true);
    setLastMsg('');
    try {
      const res = await fetch('/api/refresh', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        setLastMsg(`Updated ${data.gamesUpdated} game(s)`);
        router.refresh();
      } else {
        setLastMsg('Refresh failed');
      }
    } catch {
      setLastMsg('Network error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex items-center gap-3">
      <button
        onClick={handleRefresh}
        disabled={loading}
        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-sm font-medium rounded-lg transition-colors"
      >
        {loading ? '⟳ Refreshing…' : '⟳ Refresh Scores'}
      </button>
      {lastMsg && <span className="text-sm text-gray-500">{lastMsg}</span>}
    </div>
  );
}
