"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

const PopoverContext = React.createContext({
  open: false,
  onOpenChange: () => {},
  triggerRef: null,
})

const Popover = ({ open, onOpenChange, children, ...props }) => {
  const triggerRef = React.useRef(null)
  
  return (
    <PopoverContext.Provider value={{ open, onOpenChange, triggerRef }}>
      <div className="relative inline-block" {...props}>
        {children}
      </div>
    </PopoverContext.Provider>
  )
}

const PopoverTrigger = React.forwardRef(({ asChild, children, className, ...props }, ref) => {
  const { onOpenChange, triggerRef } = React.useContext(PopoverContext)
  
  const handleClick = React.useCallback((e) => {
    onOpenChange(true)
    if (asChild && children?.props?.onClick) {
      children.props.onClick(e)
    }
  }, [onOpenChange, asChild, children])
  
  const mergedRef = React.useCallback((node) => {
    triggerRef.current = node
    if (typeof ref === "function") {
      ref(node)
    } else if (ref) {
      ref.current = node
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref])
  
  if (asChild) {
    const child = React.Children.only(children)
    return React.cloneElement(child, {
      ...props,
      ref: mergedRef,
      onClick: handleClick,
    })
  }
  
  return (
    <button
      ref={(node) => {
        triggerRef.current = node
        if (typeof ref === "function") {
          ref(node)
        } else if (ref) {
          ref.current = node
        }
      }}
      className={cn(className)}
      onClick={handleClick}
      {...props}
    >
      {children}
    </button>
  )
})
PopoverTrigger.displayName = "PopoverTrigger"

const PopoverContent = React.forwardRef(({ className, side = "bottom", align = "start", sideOffset = 4, children, ...props }, ref) => {
  const { open, onOpenChange, triggerRef } = React.useContext(PopoverContext)
  const contentRef = React.useRef(null)
  
  React.useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        contentRef.current &&
        !contentRef.current.contains(event.target) &&
        triggerRef.current &&
        !triggerRef.current.contains(event.target)
      ) {
        onOpenChange(false)
      }
    }
    
    if (open) {
      // Use setTimeout to ensure the click event has finished
      setTimeout(() => {
        document.addEventListener("mousedown", handleClickOutside)
      }, 0)
      return () => document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [open, onOpenChange, triggerRef])
  
  if (!open) return null
  
  const sideClasses = {
    top: "bottom-full",
    bottom: "top-full",
    left: "right-full",
    right: "left-full",
  }
  
  const alignClasses = {
    start: side === "bottom" || side === "top" ? "left-0" : "top-0",
    center: side === "bottom" || side === "top" ? "left-1/2 -translate-x-1/2" : "top-1/2 -translate-y-1/2",
    end: side === "bottom" || side === "top" ? "right-0" : "bottom-0",
  }
  
  const getOffsetStyle = () => {
    if (side === "bottom") return { marginTop: `${sideOffset}px` }
    if (side === "top") return { marginBottom: `${sideOffset}px` }
    if (side === "right") return { marginLeft: `${sideOffset}px` }
    if (side === "left") return { marginRight: `${sideOffset}px` }
    return {}
  }
  
  return (
    <div
      ref={(node) => {
        contentRef.current = node
        if (typeof ref === "function") {
          ref(node)
        } else if (ref) {
          ref.current = node
        }
      }}
      className={cn(
        "absolute z-50 min-w-32 rounded-md border bg-popover p-1 text-popover-foreground shadow-md",
        sideClasses[side] || sideClasses.bottom,
        alignClasses[align] || alignClasses.start,
        "animate-in fade-in-0 zoom-in-95",
        className
      )}
      style={getOffsetStyle()}
      {...props}
    >
      {children}
    </div>
  )
})
PopoverContent.displayName = "PopoverContent"

export { Popover, PopoverTrigger, PopoverContent }

