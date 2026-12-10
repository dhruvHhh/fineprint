import { useEffect, useState } from 'react';

interface Props {
  onSearch: (value: string) => void;
}

export default function SearchInput({ onSearch }: Props) {
  const [value, setValue] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => onSearch(value.trim()), 250);
    return () => clearTimeout(timer);
  }, [value, onSearch]);

  return (
    <label className="block sm:w-64">
      <span className="sr-only">Search products by name</span>
      <input
        type="search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="Search by name"
        className="w-full rounded-lg border border-line bg-card px-3 py-2 text-sm placeholder:text-muted"
      />
    </label>
  );
}
