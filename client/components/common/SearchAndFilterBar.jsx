"use client";

import { Button } from "@/components/ui/Button";
import SearchInput from "@/components/common/SearchInput";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/Select";
import { Filter } from "lucide-react";
import { cn } from "@/lib/utils";
import PropTypes from "prop-types";

export default function SearchAndFilterBar({
  searchValue,
  onSearchChange,
  searchPlaceholder = "Search...",
  showFilter = true,
  onFilterClick,
  selectValue,
  onSelectChange,
  selectPlaceholder = "Filter by...",
  selectOptions = [],
  showSelect = false,
  actionButtons = [],
  className,
  searchClassName,
}) {
  return (
    <header className={cn("mb-8 border-b border-border shrink-0", className)}>
      <div className="px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex items-center justify-between">
          <div className="flex-1 max-w-2xl">
            <SearchInput
              value={searchValue}
              onChange={onSearchChange}
              placeholder={searchPlaceholder}
              className={cn("w-full", searchClassName)}
            />
          </div>
          <div className="flex items-center space-x-3 ml-4">
            {showSelect && (
              <Select value={selectValue} onValueChange={onSelectChange}>
                <SelectTrigger className="w-[200px]" size="sm">
                  <SelectValue placeholder={selectPlaceholder} />
                </SelectTrigger>
                <SelectContent>
                  {selectOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            {showFilter && !showSelect && (
              <Button
                variant="outline"
                size="sm"
                onClick={onFilterClick}
                className="flex items-center gap-2"
              >
                <Filter size={18} />
                <span>Filter</span>
              </Button>
            )}
            {actionButtons.map((button, index) => (
              <Button
                key={button.id || `action-button-${index}`}
                variant={button.variant || "default"}
                size={button.size || "sm"}
                onClick={button.onClick}
                disabled={button.disabled}
                className={cn("flex items-center gap-2", button.className)}
              >
                {button.icon && <button.icon size={18} />}
                {button.label && <span>{button.label}</span>}
                {button.children}
              </Button>
            ))}
          </div>
        </div>
      </div>
    </header>
  );
}

SearchAndFilterBar.propTypes = {
  searchValue: PropTypes.string.isRequired,
  onSearchChange: PropTypes.func.isRequired,
  searchPlaceholder: PropTypes.string,
  showFilter: PropTypes.bool,
  onFilterClick: PropTypes.func,
  selectValue: PropTypes.string,
  onSelectChange: PropTypes.func,
  selectPlaceholder: PropTypes.string,
  selectOptions: PropTypes.array,
  showSelect: PropTypes.bool,
  actionButtons: PropTypes.array,
  className: PropTypes.string,
  searchClassName: PropTypes.string,
};