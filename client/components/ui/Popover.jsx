"use client"

import * as React from "react"
import { createPortal } from "react-dom"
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
  
  const handleClick = (e) => {
    onOpenChange(true)
    if (asChild && children?.props?.onClick) {
      children.props.onClick(e)
    }
  }
  
  if (asChild) {
    const child = React.Children.only(children)
    return React.cloneElement(child, {
      ...props,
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
  const [position, setPosition] = React.useState({ top: 0, left: 0 })
  
  React.useEffect(() => {
    const updatePosition = () => {
      if (open && triggerRef.current && contentRef.current) {
        const triggerRect = triggerRef.current.getBoundingClientRect()
        const contentRect = contentRef.current.getBoundingClientRect()
        
        let top = 0
        let left = 0
        
        if (side === "bottom") {
          top = triggerRect.bottom + sideOffset
        } else if (side === "top") {
          top = triggerRect.top - contentRect.height - sideOffset
        } else {
          top = triggerRect.top
        }
        
        if (align === "start") {
          left = triggerRect.left
        } else if (align === "end") {
          left = triggerRect.right - contentRect.width
        } else {
          left = triggerRect.left + triggerRect.width / 2 - contentRect.width / 2
        }
        
        setPosition({ top, left })
      }
    }
    
    if (open) {
      updatePosition()
      window.addEventListener("resize", updatePosition)
      window.addEventListener("scroll", updatePosition, true)
      return () => {
        window.removeEventListener("resize", updatePosition)
        window.removeEventListener("scroll", updatePosition, true)
      }
    }
  }, [open, side, align, sideOffset, triggerRef])
  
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
  
  const alignClasses = {
    start: "",
    center: "-translate-x-1/2",
    end: "-translate-x-full",
  }
  
  const content = (
    <div
      ref={contentRef}
      className={cn(
        "fixed z-50 min-w-[8rem] rounded-md border bg-popover p-1 text-popover-foreground shadow-md",
        alignClasses[align],
        "animate-in fade-in-0 zoom-in-95",
        className
      )}
      style={{
        top: `${position.top}px`,
        left: `${position.left}px`,
      }}
      {...props}
    >
      {children}
    </div>
  )
  
  return typeof window !== "undefined" && typeof document !== "undefined" 
    ? React.createPortal(content, document.body) 
    : null
})
PopoverContent.displayName = "PopoverContent"

export { Popover, PopoverTrigger, PopoverContent }

