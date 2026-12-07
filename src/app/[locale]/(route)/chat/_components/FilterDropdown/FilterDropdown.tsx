"use client";

import { Filter } from "@/components";
import { useSearchParams } from "next/navigation";
import { useState, useRef } from "react";
import { createPortal } from "react-dom";
import useSelectedFilterText from "../../_hooks/useSelectedFilterText/useSelectedFilterText";
import { cn } from "@finditem/core/utils";
import { usePopoverOutsideClose, usePopoverPosition } from "@finditem/core/react";

interface FilterOption {
  label: string;
  value: string;
}

interface FilterDropdownProps {
  options: readonly FilterOption[];
  keyName: string;
  searchUpdateQuery: (key: string, value?: string) => void;
}

const FilterDropdown = ({ options, keyName, searchUpdateQuery }: FilterDropdownProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchParams = useSearchParams();
  const selectedText = useSelectedFilterText();
  usePopoverOutsideClose(isOpen, containerRef, dropdownRef, () => setIsOpen(false));
  usePopoverPosition(isOpen, containerRef, dropdownRef);

  const rawParam = searchParams.get(keyName);
  const normalized = (rawParam ?? "").toLowerCase();
  const defaultKey = keyName === "sort" ? "latest" : "all";
  const isDefault = normalized === "" || normalized === defaultKey;
  const isSelected = !isDefault;
  const effectiveKey = isDefault ? defaultKey : normalized;
  const displayText =
    selectedText[effectiveKey as keyof typeof selectedText] ?? selectedText[defaultKey];

  const handleOptionClick = (value: string) => {
    searchUpdateQuery(keyName, value);
    setIsOpen(false);
  };

  const toggleDropdown = () => setIsOpen((prev) => !prev);

  return (
    <>
      <div ref={containerRef}>
        <Filter
          ariaLabel={displayText}
          onSelected={isSelected}
          icon={{ name: "ArrowDown", size: 12 }}
          iconPosition="trailing"
          onClick={toggleDropdown}
        >
          {displayText}
        </Filter>
      </div>
      {isOpen &&
        createPortal(
          <div ref={dropdownRef} className="fixed z-50 flex flex-col">
            {options.map((option) => (
              <button
                key={option.value}
                onClick={() => handleOptionClick(option.value)}
                className={cn(
                  "glass-card w-full text-nowrap border border-white bg-flatGray-25/70 px-7 py-4 text-left text-h3-medium text-neutral-normal-default transition-colors flex-center",
                  "first:rounded-t-[20px] last:rounded-b-[20px]"
                )}
              >
                {option.label}
              </button>
            ))}
          </div>,
          document.body
        )}
    </>
  );
};

export default FilterDropdown;
