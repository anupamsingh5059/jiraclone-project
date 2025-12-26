"use client";

import PropTypes from "prop-types";
import { useState } from "react";
import { MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { formatDate } from "@/lib/taskUtils";
import CommentSection from "./CommentSection";

const TaskActivitySection = ({ task }) => {
  const [activeTab, setActiveTab] = useState("comments");
console.log("taskcomment", task)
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
          <CommentSection 
            taskId={task.id} 
            projectId={task.projectId}
          />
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
    id: PropTypes.string.isRequired,
    projectId: PropTypes.string.isRequired,
    createdAt: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date)]),
    updatedAt: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date)]),
    createdBy: PropTypes.shape({
      fullname: PropTypes.string,
    }),
  }).isRequired,
};

export default TaskActivitySection;

