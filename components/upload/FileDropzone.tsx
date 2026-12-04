'use client';

/**
 * The big "Drop a spreadsheet here" box on the home page.
 * Users can drag a file onto it, click it, or press Enter/Space to pick a file.
 * It checks the file type and size, then hands the file to the analysis engine via `onFile`.
 * The file is read in the browser — nothing is uploaded at this point.
 */
import { useRef, useState } from 'react';

type Props = {
  onFile: (file: File) => void; // called with a valid file
  maxMb: number; // size limit in megabytes
};

// File types the picker shows by default.
const ACCEPT = '.xlsx,.xls,.csv';

export function FileDropzone({ onFile, maxMb }: Props) {
  const inputRef = useRef<HTMLInputElement>(null); // the hidden <input type="file">
  const [dragging, setDragging] = useState(false); // true while a file is held over the box (highlights it)
  const [error, setError] = useState<string | null>(null);

  /** Validate the chosen file, show a friendly error if it's wrong, otherwise start the scan. */
  function handle(file: File | undefined) {
    if (!file) return;
    if (!/\.(xlsx|xls|csv)$/i.test(file.name)) {
      setError('That file type isn’t supported. Use .xlsx, .xls or .csv.');
      return;
    }
    if (file.size > maxMb * 1024 * 1024) {
      setError(`That file is larger than ${maxMb} MB. Try a smaller export.`);
      return;
    }
    setError(null);
    onFile(file);
  }

  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        aria-label="Upload a spreadsheet"
        onClick={() => inputRef.current?.click()} // clicking the box opens the file picker
        onKeyDown={(e) => {
          // Keyboard users: Enter or Space also opens the picker.
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault(); // required so the browser allows dropping here
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault(); // stop the browser from opening the file itself
          setDragging(false);
          handle(e.dataTransfer.files?.[0]);
        }}
        className={`fp-card cursor-pointer rounded-[2.25rem] border-2 border-dashed px-6 py-20 text-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pulse ${
          dragging ? 'border-pulse bg-pulse/10 shadow-glow' : 'border-white/15 hover:border-pulse/60 hover:shadow-glow'
        }`}
      >
        {/* Upload arrow icon */}
        <div aria-hidden className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full border border-pulse/30 bg-pulse/10 text-[#8FA3FF]">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 16V4m0 0-4 4m4-4 4 4M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" /></svg>
        </div>
        <p className="text-xl font-semibold tracking-tight">Drop a spreadsheet here</p>
        <p className="mt-2 text-sm text-haze">
          or click to choose a file. .xlsx, .xls or .csv, up to {maxMb} MB.
        </p>
        {/* Hidden file picker, opened by the click/keyboard handlers above */}
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT}
          className="hidden"
          onChange={(e) => {
            handle(e.target.files?.[0]);
            e.target.value = ''; // reset so choosing the same file again still triggers a scan
          }}
        />
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm text-bolt">
          {error}
        </p>
      )}
    </div>
  );
}
