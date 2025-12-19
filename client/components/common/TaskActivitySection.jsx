"use client";

import PropTypes from "prop-types";
import { useState } from "react";
import { MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Avatar, AvatarFallback } from "@/components/ui/Avatar";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { getInitials, formatDate } from "@/lib/taskUtils";

const TaskActivitySection = ({ task }) => {
  const [activeTab, setActiveTab] = useState("comments");
  const [commentText, setCommentText] = useState("");

  return (
    <div className="space-y-4">
      <div className="text-xs text-muted-foreground space-y-1">
        <div>Created {formatDate(task.createdAt, { emptyText: "Unknown" })}</div>
        {task.updatedAt && (
          <div>Updated {formatDate(task.updatedAt, { emptyText: "Unknown" })}</div>
        )}
      </div>

      <h3 className="text-sm font-semibold">Activity</h3>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <div className="flex items-center justify-between mb-4">
          <TabsList className="h-9 bg-muted/50">
            <TabsTrigger value="comments" className="text-xs px-3 py-1.5">
              Comments
            </TabsTrigger>
            <TabsTrigger value="history" className="text-xs px-3 py-1.5">
              History
            </TabsTrigger>
            <TabsTrigger value="worklog" className="text-xs px-3 py-1.5">
              Work log
            </TabsTrigger>
          </TabsList>
          <Button variant="ghost" size="icon-sm" className="h-8 w-8 hover:bg-muted">
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </div>

        <TabsContent value="comments" className="space-y-4 mt-4">
          {/* Comment input */}
          <div className="flex items-start gap-3">
            <Avatar className="h-8 w-8 shrink-0">
              <AvatarFallback className="text-xs">
                {getInitials(task.createdBy?.fullname || "U")}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 space-y-3">
              <textarea
                placeholder="Add a comment..."
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 resize-none"
                rows={3}
              />
              <div className="flex items-center justify-end">
                <Button size="sm" className="h-8 px-4">
                  Comment
                </Button>
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="history" className="space-y-4 mt-4">
          <div className="text-sm text-muted-foreground">
            No history available
          </div>
        </TabsContent>

        <TabsContent value="worklog" className="space-y-4 mt-4">
          <div className="text-sm text-muted-foreground">
            No work log entries
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

TaskActivitySection.propTypes = {
  task: PropTypes.shape({
    createdAt: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date)]),
    updatedAt: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date)]),
    createdBy: PropTypes.shape({
      fullname: PropTypes.string,
    }),
  }).isRequired,
};

export default TaskActivitySection;

