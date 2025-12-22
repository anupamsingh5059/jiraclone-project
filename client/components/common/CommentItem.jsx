"use client";

import { memo, useState } from "react";
import { useDispatch } from "react-redux";
import PropTypes from "prop-types";
import {
  Heart,
  Reply,
  Edit2,
  Trash2,
  MoreVertical,
} from "lucide-react";

import { Button } from "@/components/ui/Button";
import { Avatar, AvatarFallback } from "@/components/ui/Avatar";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/DropdownMenu";
import {
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogContent,
} from "@/components/ui/Dialog";

import CommentEditor from "@/components/common/CommentEditor";
import CommentContent from "@/components/common/CommentContent";
import { getInitials, formatDate } from "@/lib/taskUtils";

import {
  deleteComment,
  toggleLikeComment,
  createComment,
} from "@/redux/slices/commentSlice";

const CommentItem = memo(function CommentItem({
  comment,
  depth,
  currentUser,
  users,
  taskId,
  projectId,
  onEdit,
  isEditing = false,
}) {
  const dispatch = useDispatch();

  const [isReplying, setIsReplying] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const isOwner = currentUser?.id === comment.user?.id;
  const isLiked = comment.likes?.includes(currentUser?.id);

  const handleEdit = () => {
    onEdit?.(comment);
    setIsReplying(false);
  };

  const handleReply = async (content) => {
    await dispatch(
      createComment({
        taskId,
        projectId,
        parentCommentId: comment.id,
        content,
      })
    );
    setIsReplying(false);
  };

  const handleDelete = async () => {
    await dispatch(deleteComment(comment.id));
    setIsDeleteOpen(false);
  };

  const handleLike = () => {
    dispatch(toggleLikeComment(comment.id));
  };

  return (
    <div className={depth > 0 ? "ml-8 border-l-2 border-border pl-6 mt-6" : "mt-6"}>
      <div className="flex gap-3">
        <Avatar className="h-9 w-9 shrink-0">
          <AvatarFallback>
            {getInitials(comment.user?.fullname || "U")}
          </AvatarFallback>
        </Avatar>

        <div className="flex-1 space-y-3">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-sm font-medium">
                {comment.user?.fullname}
              </div>
              <div className="text-xs text-muted-foreground">
                {formatDate(comment.createdAt)}
              </div>
            </div>

            {isOwner && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon-sm">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={handleEdit}>
                    <Edit2 className="h-4 w-4 mr-2" />
                    Edit
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setIsDeleteOpen(true)}
                    className="text-red-600 focus:text-red-600"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>

          {/* Comment Content */}
          <CommentContent 
            content={comment.content}
          />

          {/* Actions */}
          {!isEditing && (
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLike}
                className="text-muted-foreground"
              >
                <Heart
                  className={`h-4 w-4 mr-1 ${
                    isLiked ? "fill-red-500 text-red-500" : ""
                  }`}
                />
                <span className="text-xs">{comment.likes?.length || 0}</span>
              </Button>

              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setIsReplying(true);
                }}
                className="text-muted-foreground"
              >
                <Reply className="h-4 w-4 mr-1" />
                Reply
              </Button>
            </div>
          )}

          {/* Reply Editor */}
          {isReplying && (
            <div className="mt-4">
              <CommentEditor
                onSubmit={handleReply}
                onCancel={() => setIsReplying(false)}
                users={users}
                placeholder="Write a reply..."
                submitLabel="Reply"
                minHeight={150}
              />
            </div>
          )}

          {/* Nested Replies */}
          {comment.replies?.map((reply) => (
            <CommentItem
              key={reply.id}
              comment={reply}
              depth={depth + 1}
              currentUser={currentUser}
              users={users}
              taskId={taskId}
              projectId={projectId}
              onEdit={onEdit}
              isEditing={isEditing}
            />
          ))}
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Comment?</DialogTitle>
            <DialogDescription>
              This action cannot be undone. The comment and all its replies will be permanently deleted.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
});

CommentItem.displayName = "CommentItem";

CommentItem.propTypes = {
  comment: PropTypes.shape({
    id: PropTypes.string.isRequired,
    content: PropTypes.string.isRequired,
    createdAt: PropTypes.string.isRequired,
    user: PropTypes.shape({
      id: PropTypes.string.isRequired,
      fullname: PropTypes.string.isRequired,
    }),
    likes: PropTypes.arrayOf(PropTypes.string),
    replies: PropTypes.arrayOf(PropTypes.object),
  }).isRequired,
  depth: PropTypes.number.isRequired,
  currentUser: PropTypes.shape({
    id: PropTypes.string.isRequired,
  }),
  users: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string.isRequired,
      username: PropTypes.string.isRequired,
      fullname: PropTypes.string.isRequired,
    })
  ),
  taskId: PropTypes.string.isRequired,
  projectId: PropTypes.string.isRequired,
  onEdit: PropTypes.func,
  isEditing: PropTypes.bool,
};

export default CommentItem;