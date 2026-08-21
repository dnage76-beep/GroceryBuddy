import { useState } from 'react';
import { MapPin, Loader2 } from 'lucide-react';
import { Card } from './ui/Card';
import { useSettingsStore } from '../stores/useSettingsStore';
import { postLocation } from '../lib/api';

export function ZipPrompt({ onComplete }: { onComplete?: () => void }) {
  const [zip, setZip] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const setZipSetting = useSettingsStore((s) => s.setZip);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!/^\d{5}$/.test(zip)) {
      setError('Enter a 5-digit US ZIP code');
      return;
    }

    setLoading(true);
    setError(null);

    const result = await postLocation(zip);
    setLoading(false);

    if (!result) {
      setError('Could not resolve location. Check your connection and try again.');
      return;
    }

    setZipSetting(zip);
    onComplete?.();
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <Card className="max-w-sm w-full">
        <div className="text-center mb-4">
          <div className="w-12 h-12 rounded-full bg-primary-100 flex items-center justify-center mx-auto mb-3">
            <MapPin size={24} className="text-primary-600" />
          </div>
          <h2 className="text-lg font-bold text-[#3d3527] font-[family-name:var(--font-heading)]">
            Where do you shop?
          </h2>
          <p className="text-sm text-[#8a7e6b] mt-1">
            Enter your ZIP code to find nearby stores and real prices.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="text"
            inputMode="numeric"
            maxLength={5}
            placeholder="e.g. 60067"
            value={zip}
            onChange={(e) => setZip(e.target.value.replace(/\D/g, '').slice(0, 5))}
            className="w-full px-4 py-3 text-center text-xl font-bold tracking-widest paper-bg sketch-border focus:outline-none focus:ring-2 focus:ring-primary-300 text-[#3d3527]"
            autoFocus
          />

          {error && (
            <p className="text-xs text-red-600 text-center">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading || zip.length < 5}
            className="flex items-center justify-center gap-2 w-full py-3 bg-primary-600 text-white sketch-border-alt font-medium hover:bg-primary-700 active:bg-primary-800 disabled:opacity-50 transition-colors sketch-shadow font-[family-name:var(--font-heading)] text-lg"
          >
            {loading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Finding stores...
              </>
            ) : (
              <>
                <MapPin size={18} />
                Find My Stores
              </>
            )}
          </button>
        </form>
      </Card>
    </div>
  );
}
