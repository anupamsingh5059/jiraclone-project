"use client";

import { useEffect, useCallback, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Bell, Check, CheckCheck, X, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/Popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import {
  fetchNotifications,
  markNotificationAsRead,
  selectNotifications,
  selectUnreadCount,
} from "@/redux/slices/notificationSlice";
import { useRouter } from "next/navigation";

export default function NotificationDropdown() {
  const dispatch = useDispatch();
  const router = useRouter();
  const notifications = useSelector(selectNotifications);
  const unreadCount = useSelector(selectUnreadCount);
  const loading = useSelector((state) => state.notifications.loading);
  const [open, setOpen] = useState(false);

  const loadNotifications = useCallback(() => {
    dispatch(fetchNotifications({ limit: 20, unread: false }));
  }, [dispatch]);

  useEffect(() => {
    loadNotifications();
    const interval = setInterval(loadNotifications, 60000);
    return () => clearInterval(interval);
  }, [loadNotifications]);

  const handleMarkAsRead = async (notificationId, e) => {
    e.stopPropagation();
    await dispatch(markNotificationAsRead(notificationId));
  };

  const handleNotificationClick = (notification) => {
    if (!notification.read) {
      dispatch(markNotificationAsRead(notification.id));
    }
    setOpen(false);
    if (notification.link) {
      router.push(notification.link);
    }
  };

  const handleMarkAllAsRead = async () => {
    const unreadNotifications = notifications.filter((n) => !n.read);
    for (const notification of unreadNotifications) {
      await dispatch(markNotificationAsRead(notification.id));
    }
  };

  const formatTime = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now - date) / 1000);

    if (diffInSeconds < 60) return "Just now";
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
    return date.toLocaleDateString();
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case "task_created":
      case "task_assigned":
        return "📋";
      case "task_status_changed":
        return "🔄";
      case "comment_added":
        return "💬";
      case "project_added":
        return "📁";
      case "team_added":
        return "👥";
      default:
        return "🔔";
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button 
          variant="ghost" 
          size="icon" 
          className="relative hover:bg-accent transition-colors"
          onClick={() => setOpen(!open)}
        >
          <Bell size={20} className={cn(unreadCount > 0 && "text-primary")} />
          {unreadCount > 0 && (
            <Badge
              variant="destructive"
              className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs font-semibold animate-pulse"
            >
              {unreadCount > 9 ? "9+" : unreadCount}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        side="bottom"
        align="end"
        className="w-96 p-0 shadow-lg border-2 z-[9999]"
        sideOffset={8}
      >
        <div className="flex flex-col max-h-[600px]">
          <div className="flex items-center justify-between p-4 border-b bg-primary/5">
            <div className="flex items-center gap-2">
              <Bell size={18} className="text-primary" />
              <h3 className="font-semibold text-base">Notifications</h3>
            </div>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <>
                  <Badge variant="secondary" className="text-xs font-medium">
                    {unreadCount} unread
                  </Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs"
                    onClick={handleMarkAllAsRead}
                  >
                    Mark all read
                  </Button>
                </>
              )}
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => setOpen(false)}
              >
                <X size={14} />
              </Button>
            </div>
          </div>

          <ScrollArea className="flex-1 max-h-[500px]">
            {loading && notifications.length === 0 ? (
              <div className="p-8 text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
                <p className="text-sm text-muted-foreground">Loading notifications...</p>
              </div>
            ) : notifications.length === 0 ? (
              <div className="p-12 text-center">
                <Bell size={48} className="mx-auto mb-3 opacity-30 text-muted-foreground" />
                <p className="text-sm font-medium text-muted-foreground">No notifications yet</p>
                <p className="text-xs text-muted-foreground mt-1">You&apos;re all caught up!</p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {notifications.map((notification) => (
                  <div
                    key={notification.id}
                    className={cn(
                      "p-4 cursor-pointer transition-all duration-200",
                      !notification.read 
                        ? "bg-primary/5 border-l-4 border-l-primary hover:bg-primary/10" 
                        : "hover:bg-accent/50"
                    )}
                    onClick={() => handleNotificationClick(notification)}
                  >
                    <div className="flex items-start gap-3">
                      <div className={cn(
                        "text-2xl mt-0.5 shrink-0",
                        !notification.read && "animate-bounce"
                      )}>
                        {getNotificationIcon(notification.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <p
                            className={cn(
                              "text-sm leading-tight",
                              !notification.read 
                                ? "font-semibold text-foreground" 
                                : "font-medium text-foreground/90"
                            )}
                          >
                            {notification.title}
                          </p>
                          {!notification.read && (
                            <div className="h-2 w-2 rounded-full bg-primary shrink-0 mt-1.5"></div>
                          )}
                        </div>
                        {notification.body && (
                          <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2 leading-relaxed">
                            {notification.body}
                          </p>
                        )}
                        <div className="flex items-center justify-between mt-2.5">
                          <p className="text-xs text-muted-foreground">
                            {formatTime(notification.created_at || notification.createdAt)}
                          </p>
                          {notification.link && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-6 px-2 text-xs"
                              onClick={(e) => {
                                e.stopPropagation();
                                router.push(notification.link);
                                setOpen(false);
                              }}
                            >
                              View <ExternalLink size={12} className="ml-1" />
                            </Button>
                          )}
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 shrink-0"
                        onClick={(e) => handleMarkAsRead(notification.id, e)}
                      >
                        {notification.read ? (
                          <CheckCheck size={14} className="text-muted-foreground" />
                        ) : (
                          <Check size={14} className="text-primary" />
                        )}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>

          {notifications.length > 0 && (
            <div className="p-3 border-t bg-muted/30">
              <Button
                variant="outline"
                size="sm"
                className="w-full text-xs font-medium"
                onClick={loadNotifications}
              >
                Refresh Notifications
              </Button>
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

