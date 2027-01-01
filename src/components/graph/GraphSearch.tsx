import { SearchInput } from '@/components/ui';

export interface GraphSearchProps {
  value: string;
  onChange: (value: string) => void;
}

export function GraphSearch({ value, onChange }: GraphSearchProps) {
  return (
    <SearchInput
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onClear={() => onChange('')}
      placeholder="Search node name, ID, or description…"
      aria-label="Search knowledge graph nodes"
    />
  );
}
