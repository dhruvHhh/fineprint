import { useEffect, useState } from 'react';

interface Props {
  message: string;
  /** Runs once the toast has faded out. */
  onDone: () => void;
}

export default function Toast({ message, onDone }: Props) {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setLeaving(true), 3000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div
      role="status"
      onAnimationEnd={() => leaving && onDone()}
      className={`fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-ink px-4 py-2 text-sm font-medium text-cream shadow-sm ${
        leaving ? 'animate-fade-out' : 'animate-fade-in'
      }`}
    >
      {message}
    </div>
  );
}
