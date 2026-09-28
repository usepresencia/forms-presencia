'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown } from 'lucide-react';
import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import type { OptionViewModel } from '@/api/presentation/form/QuestionViewModel';
import { cn } from '@/lib/_utils/cn';

interface DropdownFieldProps {
  id: string;
  options: OptionViewModel[];
  defaultValue?: string;
  describedBy?: string;
  invalid: boolean;
}

/** Estilo de campo do web-presencia (inputClass), com a cor do brand no foco. */
const fieldClass =
  'w-full rounded-lg border border-border bg-card px-4 py-3 text-lg text-foreground focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20';

function subscribeNoop(): () => void {
  return () => {};
}

/**
 * Com JavaScript: lista desenhada no visual do DropdownMenu do web-presencia.
 * Sem JavaScript: <select> nativo, para o formulário continuar funcionando.
 */
export function DropdownField(props: DropdownFieldProps) {
  const enhanced = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );
  return enhanced ? <CustomDropdown {...props} /> : <NativeDropdown {...props} />;
}

function NativeDropdown({ id, options, defaultValue, describedBy, invalid }: DropdownFieldProps) {
  return (
    <select
      id={id}
      name="value"
      autoFocus
      defaultValue={defaultValue ?? ''}
      aria-describedby={describedBy}
      aria-invalid={invalid}
      className={fieldClass}
    >
      <option value="">Selecione</option>
      {options.map((option) => (
        <option key={option.id} value={option.id}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

function CustomDropdown({ id, options, defaultValue, describedBy, invalid }: DropdownFieldProps) {
  const listId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(defaultValue ?? '');
  const [active, setActive] = useState(0);
  const selectedIndex = options.findIndex((o) => o.id === selected);
  const optionId = (index: number) => `${listId}-opt-${index}`;

  useEffect(() => {
    if (!open) return;
    function onOutside(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [open]);

  function openList() {
    setActive(selectedIndex >= 0 ? selectedIndex : 0);
    setOpen(true);
  }

  function choose(index: number) {
    const option = options[index];
    if (!option) return;
    setSelected(option.id);
    setOpen(false);
    triggerRef.current?.focus();
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
    if (!open) {
      if (event.key === 'Enter' && selected) {
        event.preventDefault();
        triggerRef.current?.form?.requestSubmit();
      } else if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
        event.preventDefault();
        openList();
      }
      return;
    }
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        setActive((i) => Math.min(i + 1, options.length - 1));
        return;
      case 'ArrowUp':
        event.preventDefault();
        setActive((i) => Math.max(i - 1, 0));
        return;
      case 'Home':
        event.preventDefault();
        setActive(0);
        return;
      case 'End':
        event.preventDefault();
        setActive(options.length - 1);
        return;
      case 'Enter':
      case ' ':
        event.preventDefault();
        choose(active);
        return;
      case 'Escape':
        event.preventDefault();
        setOpen(false);
        return;
      case 'Tab':
        setOpen(false);
        return;
    }
    if (event.key.length === 1 && /\S/.test(event.key)) {
      const letter = event.key.toLowerCase();
      const next = options.findIndex((o, i) => i > active && o.label.toLowerCase().startsWith(letter));
      const first = options.findIndex((o) => o.label.toLowerCase().startsWith(letter));
      const target = next >= 0 ? next : first;
      if (target >= 0) setActive(target);
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <input type="hidden" name="value" value={selected} />
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        autoFocus
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? optionId(active) : undefined}
        aria-describedby={describedBy}
        aria-invalid={invalid}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onKeyDown}
        className={cn(fieldClass, 'flex items-center justify-between gap-2 text-left')}
      >
        <span className={cn('truncate', selectedIndex < 0 && 'text-muted-foreground')}>
          {selectedIndex >= 0 ? options[selectedIndex].label : 'Selecione'}
        </span>
        <motion.span
          aria-hidden="true"
          className="shrink-0"
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.2, ease: 'easeInOut' }}
        >
          <ChevronDown className="h-5 w-5" />
        </motion.span>
      </button>

      <AnimatePresence>
        {open ? (
          <motion.ul
            id={listId}
            role="listbox"
            initial={{ y: -4, scale: 0.98, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: -4, scale: 0.98, opacity: 0 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className="border-border bg-card absolute top-full right-0 left-0 z-50 mt-1 max-h-72 overflow-auto rounded-xl border p-1 shadow-md"
          >
            {options.map((option, index) => (
              <li
                key={option.id}
                id={optionId(index)}
                role="option"
                aria-selected={option.id === selected}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setActive(index)}
                onClick={() => choose(index)}
                className={cn(
                  'flex cursor-pointer items-center justify-between gap-2 rounded-md px-3 py-2.5 text-base transition-colors',
                  index === active && 'bg-brand-light',
                  option.id === selected && 'font-semibold',
                )}
              >
                <span>{option.label}</span>
                {option.id === selected ? <Check aria-hidden="true" className="text-brand h-4 w-4 shrink-0" /> : null}
              </li>
            ))}
          </motion.ul>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
