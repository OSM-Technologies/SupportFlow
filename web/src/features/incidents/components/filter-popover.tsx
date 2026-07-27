import { useState, useRef, useEffect } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface Option {
  id: string;
  name: string;
}

interface Props {
  label: string;
  options: Option[];
  selected: string[];
  onChange: (selected: string[]) => void;
}

export function FilterPopover({ label, options, selected, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggle = (id: string) => {
    if (selected.includes(id)) {
      onChange(selected.filter((s) => s !== id));
    } else {
      onChange([...selected, id]);
    }
  };

  const clearAll = () => onChange([]);

  return (
    <div ref={ref} className="relative">
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="gap-1.5 h-9"
        onClick={() => setOpen(!open)}
      >
        {label}
        {selected.length > 0 && (
          <Badge variant="secondary" className="ml-1 h-5 min-w-5 px-1 text-[10px]">
            {selected.length}
          </Badge>
        )}
      </Button>

      {open && (
        <div className="absolute left-0 top-full mt-1 z-50 w-56 rounded-md border bg-popover shadow-md">
          <div className="flex items-center justify-between px-3 py-2 border-b">
            <span className="text-xs font-medium text-muted-foreground">{label}</span>
            {selected.length > 0 && (
              <button type="button" className="text-xs text-primary hover:underline" onClick={clearAll}>
                Limpiar
              </button>
            )}
          </div>
          <div className="max-h-48 overflow-y-auto p-1">
            {options.length === 0 ? (
              <p className="px-3 py-4 text-xs text-muted-foreground text-center">Sin opciones</p>
            ) : (
              options.map((opt) => (
                <label
                  key={opt.id}
                  className="flex items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-accent cursor-pointer"
                >
                  <Checkbox
                    checked={selected.includes(opt.id)}
                    onCheckedChange={() => toggle(opt.id)}
                  />
                  {opt.name}
                </label>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
