import Link from 'next/link';

export default function AdminHome() {
  return (
    <main className="min-h-screen bg-gray-50">
      <div className="max-w-xl mx-auto px-4 py-12">
        <div className="flex items-center gap-4 mb-8">
          <Link href="/" className="text-blue-600 hover:underline text-sm">
            ← Leaderboard
          </Link>
        </div>

        <h1 className="text-2xl font-bold text-gray-900 mb-6">Admin</h1>

        <div className="grid gap-4">
          <Link
            href="/admin/setup"
            className="bg-white border border-gray-200 rounded-xl p-5 hover:border-blue-300 hover:bg-blue-50 transition-colors block"
          >
            <div className="font-semibold text-gray-800">1. Import Bracket from ESPN</div>
            <div className="text-sm text-gray-500 mt-1">
              One-time setup — imports all 64 teams with seeds and regions.
            </div>
          </Link>

          <Link
            href="/admin/picks"
            className="bg-white border border-gray-200 rounded-xl p-5 hover:border-blue-300 hover:bg-blue-50 transition-colors block"
          >
            <div className="font-semibold text-gray-800">2. Enter Bracket Picks</div>
            <div className="text-sm text-gray-500 mt-1">
              Click to select each person&apos;s 63 picks from their bracket sheets.
            </div>
          </Link>

          <Link
            href="/admin/results"
            className="bg-white border border-gray-200 rounded-xl p-5 hover:border-blue-300 hover:bg-blue-50 transition-colors block"
          >
            <div className="font-semibold text-gray-800">3. Override Results</div>
            <div className="text-sm text-gray-500 mt-1">
              Manually correct any ESPN result that is wrong.
            </div>
          </Link>
        </div>
      </div>
    </main>
  );
}
