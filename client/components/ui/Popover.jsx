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
  const [position, setPosition] = React.useState({ top: 0, left: 0 })
  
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
  
  React.useEffect(() => {
    if (!open || !triggerRef.current) {
      setPosition({ top: 0, left: 0 })
      return
    }
    
    const updatePosition = () => {
      if (!triggerRef.current) return
      
      const triggerRect = triggerRef.current.getBoundingClientRect()
      const scrollX = window.scrollX || window.pageXOffset
      const scrollY = window.scrollY || window.pageYOffset
      
      let top = 0
      let left = 0
      const contentWidth = 384 // w-96 = 384px
      
      if (side === "bottom") {
        top = triggerRect.bottom + scrollY + sideOffset
        if (align === "start") left = triggerRect.left + scrollX
        else if (align === "center") left = triggerRect.left + scrollX + (triggerRect.width / 2) - (contentWidth / 2)
        else if (align === "end") left = triggerRect.right + scrollX - contentWidth
      } else if (side === "top") {
        const contentHeight = contentRef.current?.offsetHeight || 400
        top = triggerRect.top + scrollY - contentHeight - sideOffset
        if (align === "start") left = triggerRect.left + scrollX
        else if (align === "center") left = triggerRect.left + scrollX + (triggerRect.width / 2) - (contentWidth / 2)
        else if (align === "end") left = triggerRect.right + scrollX - contentWidth
      } else if (side === "right") {
        left = triggerRect.right + scrollX + sideOffset
        if (align === "start") top = triggerRect.top + scrollY
        else if (align === "center") top = triggerRect.top + scrollY + (triggerRect.height / 2)
        else if (align === "end") top = triggerRect.bottom + scrollY
      } else if (side === "left") {
        left = triggerRect.left + scrollX - contentWidth - sideOffset
        if (align === "start") top = triggerRect.top + scrollY
        else if (align === "center") top = triggerRect.top + scrollY + (triggerRect.height / 2)
        else if (align === "end") top = triggerRect.bottom + scrollY
      }
      
      setPosition({ top, left })
    }
    
    updatePosition()
    window.addEventListener("scroll", updatePosition, true)
    window.addEventListener("resize", updatePosition)
    
    return () => {
      window.removeEventListener("scroll", updatePosition, true)
      window.removeEventListener("resize", updatePosition)
    }
  }, [open, side, align, sideOffset])
  
  if (!open) return null
  
  const content = (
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
        "fixed z-[9999] min-w-32 rounded-md border bg-popover p-1 text-popover-foreground shadow-lg",
        className
      )}
      style={{ top: `${position.top}px`, left: `${position.left}px` }}
      {...props}
    >
      {children}
    </div>
  )
  
  if (typeof window !== "undefined") {
    return createPortal(content, document.body)
  }
  
  return content
})
PopoverContent.displayName = "PopoverContent"

export { Popover, PopoverTrigger, PopoverContent }

