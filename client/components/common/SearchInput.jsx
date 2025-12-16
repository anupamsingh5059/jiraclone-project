"use client";

import { Search } from "lucide-react";
import { Input } from "../ui/Input";
import { cn } from "@/lib/utils";
import PropTypes from "prop-types";

const SearchInput = ({ className, placeholder = "Search projects, tasks...", ...props }) => {
  return (
    <div className={cn("relative", className)}>
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
      <Input
        className={cn("pl-10", className)}
        placeholder={placeholder}
        {...props}
      />
    </div>
  );
};

export default SearchInput;

SearchInput.propTypes = {
  className: PropTypes.string,
  placeholder: PropTypes.string,
  props: PropTypes.object,
};

