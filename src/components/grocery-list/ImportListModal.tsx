import { useState } from 'react';
import { ClipboardPaste, Apple, FileText, Check, AlertCircle, RefreshCw, ShoppingCart, Share2, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { AisleIcon } from '../ui/AisleIcon';
import { useGroceryStore } from '../../stores/useGroceryStore';
import { parseGroceryText } from '../../utils/listParser';
import type { GroceryItem } from '../../types';

type ImportSource = 'choose' | 'paste' | 'apple-guide' | 'google-connect' | 'google-loading' | 'google-pick';

interface ImportListModalProps {
  open: boolean;
  onClose: () => void;
}

// Simulated Google Shopping List data for demo
const mockGoogleLists = [
  {
    id: 'shopping-list-1',
    name: 'Shopping List',
    items: ['Milk', 'Eggs', 'Bread', 'Chicken breast', 'Broccoli', 'Rice', 'Olive oil', 'Yogurt'],
  },
  {
    id: 'shopping-list-2',
    name: 'Costco Run',
    items: ['Paper towels', 'Chicken thighs', 'Frozen berries', 'Almond milk', 'Granola bars'],
  },
];

export function ImportListModal({ open, onClose }: ImportListModalProps) {
  const [source, setSource] = useState<ImportSource>('choose');
  const [pasteText, setPasteText] = useState('');
  const [preview, setPreview] = useState<GroceryItem[]>([]);
  const [error, setError] = useState('');
  const [added, setAdded] = useState(0);
  const [googleConnected, setGoogleConnected] = useState(false);

  const addItem = useGroceryStore((s) => s.addItem);
  const items = useGroceryStore((s) => s.items);

  function reset() {
    setSource('choose');
    setPasteText('');
    setPreview([]);
    setError('');
    setAdded(0);
  }

  function handleClose() {
    reset();
    onClose();
  }

  function handleParse() {
    const parsed = parseGroceryText(pasteText);
    if (parsed.length === 0) {
      setError('No items found. Try pasting your list with one item per line.');
      return;
    }
    setError('');
    setPreview(parsed);
  }

  function handleReadClipboard() {
    navigator.clipboard.readText().then((text) => {
      if (text.trim()) {
        setPasteText(text);
        setSource('paste');
      } else {
        setError('Clipboard is empty. Copy your list first, then try again.');
      }
    }).catch(() => {
      // Clipboard API denied -- fall back to manual paste
      setSource('paste');
    });
  }

  function handleGoogleConnect() {
    setSource('google-loading');
    // Simulate OAuth flow
    setTimeout(() => {
      setGoogleConnected(true);
      setSource('google-pick');
    }, 1500);
  }

  function handleGoogleListSelect(listItems: string[]) {
    const text = listItems.join('\n');
    const parsed = parseGroceryText(text);
    setPreview(parsed);
  }

  function handleAddAll() {
    const existingNames = new Set(items.map((i) => i.name.toLowerCase()));
    let count = 0;
    for (const item of preview) {
      if (!existingNames.has(item.name.toLowerCase())) {
        addItem(item);
        existingNames.add(item.name.toLowerCase());
        count++;
      }
    }
    setAdded(count);
    setTimeout(() => {
      handleClose();
    }, 1200);
  }

  function handleRemovePreviewItem(id: string) {
    setPreview((prev) => prev.filter((item) => item.id !== id));
  }

  return (
    <Modal open={open} onClose={handleClose} title="Import List">
      <AnimatePresence mode="wait">
        {/* Step 1: Choose source */}
        {source === 'choose' && added === 0 && (
          <motion.div
            key="choose"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-3"
          >
            <p className="text-sm text-[#8a7e6b] mb-4">
              Bring in your grocery list from anywhere.
            </p>

            {/* Paste a List */}
            <button
              onClick={() => setSource('paste')}
              className="w-full flex items-center gap-4 p-4 sketch-border-sm hover:border-primary-300 hover:bg-primary-50/50 transition-all text-left group"
            >
              <div className="w-10 h-10 rounded-xl bg-primary-100 flex items-center justify-center text-primary-600 shrink-0">
                <ClipboardPaste size={20} />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-[#3d3527] group-hover:text-primary-700 transition-colors">
                  Paste a List
                </p>
                <p className="text-xs text-[#a89878] mt-0.5">
                  From Notes, texts, recipes, or any app
                </p>
              </div>
              <ChevronRight size={16} className="text-[#c4b99a]" />
            </button>

            {/* Apple Reminders */}
            <button
              onClick={() => setSource('apple-guide')}
              className="w-full flex items-center gap-4 p-4 sketch-border-sm hover:border-primary-300 hover:bg-primary-50/50 transition-all text-left group"
            >
              <div className="w-10 h-10 rounded-xl bg-surface-tertiary flex items-center justify-center shrink-0">
                <Apple size={20} className="text-[#5a4e3c]" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-[#3d3527] group-hover:text-primary-700 transition-colors">
                  Apple Reminders
                </p>
                <p className="text-xs text-[#a89878] mt-0.5">
                  Import from your Reminders lists
                </p>
              </div>
              <ChevronRight size={16} className="text-[#c4b99a]" />
            </button>

            {/* Google Shopping List */}
            <button
              onClick={googleConnected ? () => setSource('google-pick') : handleGoogleConnect}
              className="w-full flex items-center gap-4 p-4 sketch-border-sm hover:border-primary-300 hover:bg-primary-50/50 transition-all text-left group"
            >
              <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center shrink-0">
                <ShoppingCart size={20} className="text-blue-600" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-[#3d3527] group-hover:text-primary-700 transition-colors">
                  Google Shopping List
                </p>
                <p className="text-xs text-[#a89878] mt-0.5">
                  {googleConnected ? 'Connected -- tap to import' : 'Sign in with Google to sync'}
                </p>
              </div>
              {googleConnected ? (
                <span className="text-xs text-primary-600 font-medium">Connected</span>
              ) : (
                <ChevronRight size={16} className="text-[#c4b99a]" />
              )}
            </button>

            {error && (
              <p className="text-xs text-danger-600 flex items-center gap-1 mt-2">
                <AlertCircle size={12} /> {error}
              </p>
            )}
          </motion.div>
        )}

        {/* Paste input */}
        {source === 'paste' && preview.length === 0 && added === 0 && (
          <motion.div
            key="paste"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-3"
          >
            <button
              onClick={() => { setSource('choose'); setError(''); setPasteText(''); }}
              className="text-xs text-[#a89878] hover:text-[#5a4e3c]"
            >
              Back
            </button>

            <p className="text-sm text-[#8a7e6b]">
              Paste your list below. One item per line, or separated by commas.
            </p>

            <textarea
              value={pasteText}
              onChange={(e) => { setPasteText(e.target.value); setError(''); }}
              placeholder={`milk\neggs\nbananas\n2 chicken breasts\nbread\ncheddar cheese`}
              rows={8}
              autoFocus
              className="w-full sketch-border paper-bg px-4 py-3 text-sm text-[#3d3527] placeholder:text-[#c4b99a] focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 focus:outline-none resize-none font-[family-name:var(--font-sans)]"
            />

            {error && (
              <p className="text-xs text-danger-600 flex items-center gap-1">
                <AlertCircle size={12} /> {error}
              </p>
            )}

            <Button onClick={handleParse} disabled={!pasteText.trim()} className="w-full">
              <FileText size={16} />
              Parse Items
            </Button>
          </motion.div>
        )}

        {/* Apple Reminders guide */}
        {source === 'apple-guide' && preview.length === 0 && added === 0 && (
          <motion.div
            key="apple-guide"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-4"
          >
            <button
              onClick={() => { setSource('choose'); setError(''); }}
              className="text-xs text-[#a89878] hover:text-[#5a4e3c]"
            >
              Back
            </button>

            <div className="space-y-3">
              <p className="text-sm font-semibold text-[#3d3527]">
                Import from Apple Reminders
              </p>

              <div className="space-y-3">
                <div className="flex gap-3 items-start">
                  <div className="w-6 h-6 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">1</div>
                  <div>
                    <p className="text-sm text-[#3d3527]">Open <strong>Reminders</strong> on your iPhone or Mac</p>
                    <p className="text-xs text-[#a89878] mt-0.5">Go to your grocery list</p>
                  </div>
                </div>

                <div className="flex gap-3 items-start">
                  <div className="w-6 h-6 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">2</div>
                  <div>
                    <p className="text-sm text-[#3d3527]">Select all items</p>
                    <p className="text-xs text-[#a89878] mt-0.5">
                      <strong>iPhone:</strong> Tap <span className="inline-flex items-center gap-0.5"><Share2 size={10} /></span> Share, then Copy<br />
                      <strong>Mac:</strong> Cmd+A to select all, then Cmd+C to copy
                    </p>
                  </div>
                </div>

                <div className="flex gap-3 items-start">
                  <div className="w-6 h-6 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">3</div>
                  <p className="text-sm text-[#3d3527]">Tap the button below to paste your items</p>
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <Button onClick={handleReadClipboard} className="w-full">
                <ClipboardPaste size={16} />
                Paste from Clipboard
              </Button>

              <button
                onClick={() => setSource('paste')}
                className="w-full text-xs text-[#a89878] hover:text-[#5a4e3c] py-2"
              >
                Or type/paste manually instead
              </button>
            </div>

            {error && (
              <p className="text-xs text-danger-600 flex items-center gap-1">
                <AlertCircle size={12} /> {error}
              </p>
            )}
          </motion.div>
        )}

        {/* Google -- connecting */}
        {source === 'google-loading' && (
          <motion.div
            key="google-loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center py-8"
          >
            <RefreshCw size={28} className="animate-spin text-blue-600 mb-3" />
            <p className="text-sm text-[#8a7e6b]">
              Connecting to Google...
            </p>
            <p className="text-xs text-[#a89878] mt-1">
              Sign in to access your shopping lists
            </p>
          </motion.div>
        )}

        {/* Google -- pick a list */}
        {source === 'google-pick' && preview.length === 0 && added === 0 && (
          <motion.div
            key="google-pick"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-3"
          >
            <button
              onClick={() => { setSource('choose'); setError(''); }}
              className="text-xs text-[#a89878] hover:text-[#5a4e3c]"
            >
              Back
            </button>

            <div className="flex items-center gap-2 mb-1">
              <ShoppingCart size={16} className="text-blue-600" />
              <p className="text-sm font-semibold text-[#3d3527]">
                Your Google Lists
              </p>
            </div>

            <div className="space-y-2">
              {mockGoogleLists.map((list) => (
                <button
                  key={list.id}
                  onClick={() => handleGoogleListSelect(list.items)}
                  className="w-full flex items-center gap-3 p-3 sketch-border-sm hover:border-primary-300 hover:bg-primary-50/50 transition-all text-left group"
                >
                  <div className="flex-1">
                    <p className="text-sm font-medium text-[#3d3527] group-hover:text-primary-700 transition-colors">
                      {list.name}
                    </p>
                    <p className="text-xs text-[#a89878] mt-0.5">
                      {list.items.length} items -- {list.items.slice(0, 3).join(', ')}
                      {list.items.length > 3 ? '...' : ''}
                    </p>
                  </div>
                  <ChevronRight size={16} className="text-[#c4b99a]" />
                </button>
              ))}
            </div>

            <p className="text-xs text-[#a89878] text-center pt-1">
              Lists from Google Shopping List and Google Keep
            </p>
          </motion.div>
        )}

        {/* Preview parsed items */}
        {preview.length > 0 && added === 0 && (
          <motion.div
            key="preview"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0 }}
            className="space-y-3"
          >
            <div className="flex items-center justify-between">
              <button
                onClick={() => { setPreview([]); setError(''); }}
                className="text-xs text-[#a89878] hover:text-[#5a4e3c]"
              >
                Back
              </button>
              <span className="text-xs text-[#a89878]">
                {preview.length} items found
              </span>
            </div>

            <div className="max-h-64 overflow-y-auto space-y-1 -mx-1 px-1">
              {preview.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg bg-surface-secondary group"
                >
                  <AisleIcon category={item.category} size={16} className="text-[#8a7e6b]" />
                  <span className="text-sm text-[#3d3527] flex-1 truncate">
                    {item.name}
                  </span>
                  {item.quantity > 1 && (
                    <span className="text-xs text-[#a89878]">x{item.quantity}</span>
                  )}
                  <span className="text-xs text-[#a89878] capitalize">{item.category}</span>
                  <button
                    onClick={() => handleRemovePreviewItem(item.id)}
                    className="text-[#c4b99a] hover:text-danger-500 opacity-0 group-hover:opacity-100 transition-opacity text-xs ml-1"
                    title="Remove"
                  >
                    &times;
                  </button>
                </div>
              ))}
            </div>

            <Button onClick={handleAddAll} className="w-full">
              Add {preview.length} Items to List
            </Button>
          </motion.div>
        )}

        {/* Success */}
        {added > 0 && (
          <motion.div
            key="success"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center py-6"
          >
            <div className="w-12 h-12 rounded-full bg-primary-100 flex items-center justify-center mb-3">
              <Check size={24} className="text-primary-600" />
            </div>
            <p className="text-sm font-medium text-[#3d3527]">
              Added {added} item{added !== 1 ? 's' : ''} to your list
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </Modal>
  );
}
