'use client';

import { useState } from 'react';
import Link from 'next/link';

export default function SetupPage() {
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  async function handleImport() {
    if (!password) {
      setMessage('Enter admin password');
      return;
    }
    setStatus('loading');
    setMessage('');
    try {
      const res = await fetch('/api/admin/setup', {
        method: 'POST',
        headers: { Authorization: `Bearer ${password}` },
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setStatus('success');
        setMessage(
          `Imported ${data.teamsImported} teams and ${data.gamesCreated} games. Ready for pick entry!`
        );
      } else {
        setStatus('error');
        setMessage(data.error ?? 'Import failed');
      }
    } catch {
      setStatus('error');
      setMessage('Network error — try again');
    }
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="max-w-lg mx-auto px-4 py-12">
        <Link href="/admin" className="text-blue-600 hover:underline text-sm">
          ← Admin
        </Link>

        <h1 className="text-2xl font-bold text-gray-900 mt-6 mb-2">Import 2026 Bracket</h1>
        <p className="text-gray-500 text-sm mb-8">
          Fetches all 64 teams from ESPN with exact names, seeds, and regions. Run once before
          entering picks. Safe to re-run if the bracket changes (e.g. First Four results).
        </p>

        <div className="bg-white border border-gray-200 rounded-xl p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Admin Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleImport()}
              placeholder="Enter password"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <button
            onClick={handleImport}
            disabled={status === 'loading'}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-medium py-2 rounded-lg text-sm transition-colors"
          >
            {status === 'loading' ? 'Importing from ESPN…' : 'Import Bracket from ESPN'}
          </button>

          {message && (
            <div
              className={`text-sm rounded-lg px-4 py-3 ${
                status === 'success'
                  ? 'bg-green-50 text-green-800 border border-green-200'
                  : 'bg-red-50 text-red-700 border border-red-200'
              }`}
            >
              {message}
            </div>
          )}

          {status === 'success' && (
            <Link
              href="/admin/picks"
              className="block text-center bg-gray-900 hover:bg-gray-800 text-white font-medium py-2 rounded-lg text-sm transition-colors"
            >
              Go to Pick Entry →
            </Link>
          )}
        </div>
      </div>
    </main>
  );
}
