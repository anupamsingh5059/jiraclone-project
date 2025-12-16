"use client";

import { Card, CardContent } from "../ui/Card";
import { cn } from "@/lib/utils";

const StatCard = ({ 
  title, 
  value, 
  change, 
  icon: Icon, 
  trend = "up",
  className,
  gradient,
  index = 0
}) => {
  return (
    <div className="h-full">
      <Card className={cn("relative overflow-hidden h-full transition-all duration-300 hover:shadow-lg", className)}>
        <div 
          className="absolute top-0 right-0 w-32 h-32 opacity-5 blur-3xl" 
          style={{ background: gradient || "linear-gradient(135deg, #667eea 0%, #764ba2 100%)" }} 
        />
        <CardContent className="p-6 relative">
          <div className="flex items-center justify-between mb-4">
            <div 
              className={cn(
                "p-3 rounded-xl transition-transform duration-200 hover:scale-110",
                gradient ? "bg-primary/10" : "bg-primary/10"
              )}
            >
              {Icon && <Icon size={24} className="text-primary" />}
            </div>
            {change && (
              <span 
                className={cn(
                  "text-xs font-semibold px-2 py-1 rounded-full",
                  trend === "up" 
                    ? "bg-success-bg text-success-foreground border border-success-border" 
                    : "bg-error-bg text-error-foreground border border-error-border"
                )}
              >
                {trend === "up" ? "↑" : "↓"} {change}%
              </span>
            )}
          </div>
          <div>
            <p className="text-sm text-muted-foreground mb-1">{title}</p>
            <p className="text-3xl font-bold">
              {value}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default StatCard;

