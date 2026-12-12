"use client";

import { useEffect, useId, useRef, useState } from "react";

export interface DropdownOption {
  value: string;
  label: string;
}

interface DropdownProps {
  name: string;
  label: string;
  options: DropdownOption[];
  defaultValue?: string;
  value?: string;
  onChange?: (value: string) => void;
  boxed?: boolean;
  className?: string;
}

export function Dropdown({
  name,
  label,
  options,
  defaultValue = "",
  value,
  onChange,
  boxed = false,
  className = "",
}: DropdownProps) {
  const uid = useId();
  const labelId = `${uid}-l`;
  const valueId = `${uid}-v`;

  const [internalValue, setInternalValue] = useState(defaultValue);
  const currentValue = value !== undefined ? value : internalValue;
  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === currentValue)
  );
  const selectedOption = options[selectedIndex] ?? options[0];

  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(selectedIndex);

  const rootRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  const openList = () => {
    setActiveIndex(selectedIndex);
    setOpen(true);
    requestAnimationFrame(() => {
      listRef.current?.focus({ preventScroll: true });
    });
  };

  const closeList = (returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) {
      btnRef.current?.focus();
    }
  };

  const pickIndex = (index: number) => {
    const opt = options[index];
    if (!opt) return;
    if (value === undefined) {
      setInternalValue(opt.value);
    }
    onChange?.(opt.value);
    closeList(true);
  };

  const handleTriggerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      openList();
    }
  };

  const handleListKeyDown = (e: React.KeyboardEvent<HTMLUListElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => Math.min(prev + 1, options.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => Math.max(prev - 1, 0));
    } else if (e.key === "Home") {
      e.preventDefault();
      setActiveIndex(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActiveIndex(options.length - 1);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      pickIndex(activeIndex);
    } else if (e.key === "Escape") {
      e.preventDefault();
      closeList(true);
    } else if (e.key === "Tab") {
      closeList(false);
    }
  };

  return (
    <div
      ref={rootRef}
      className={`mtas-dd ${boxed ? "boxed" : ""} ${className}`.trim()}
    >
      <span className="lbl" id={labelId}>
        {label}
      </span>
      <button
        ref={btnRef}
        type="button"
        className="mtas-dd-btn"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={`${labelId} ${valueId}`}
        onClick={() => (open ? closeList(true) : openList())}
        onKeyDown={handleTriggerKeyDown}
      >
        <span
          className={`mtas-dd-val ${selectedOption?.value === "" ? "is-empty" : ""}`}
          id={valueId}
        >
          {selectedOption?.label ?? ""}
        </span>
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      <ul
        ref={listRef}
        className="mtas-dd-list"
        role="listbox"
        tabIndex={-1}
        aria-labelledby={labelId}
        aria-activedescendant={open ? `${uid}-o${activeIndex}` : undefined}
        hidden={!open}
        onKeyDown={handleListKeyDown}
      >
        {options.map((opt, idx) => (
          <li
            key={opt.value || "__empty"}
            id={`${uid}-o${idx}`}
            role="option"
            data-v={opt.value}
            aria-selected={idx === selectedIndex}
            className={idx === activeIndex ? "act" : undefined}
            onMouseMove={() => setActiveIndex(idx)}
            onClick={() => pickIndex(idx)}
          >
            {opt.label}
          </li>
        ))}
      </ul>
      <input type="hidden" name={name} value={currentValue} />
    </div>
  );
}
