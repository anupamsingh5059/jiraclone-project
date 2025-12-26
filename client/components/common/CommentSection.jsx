"use client";

import PropTypes from "prop-types";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import CommentEditor from "@/components/common/CommentEditor";
import CommentItem from "@/components/common/CommentItem";

import {
  fetchCommentsByTask,
  createComment,
  updateComment,
} from "@/redux/slices/commentSlice";

const CommentSection = ({ taskId, projectId }) => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { commentsByTask, loading } = useSelector((state) => state.comments);
  const {users: projectUsers} = useSelector((state) => state.projects);
  const comments = commentsByTask[taskId] || [];
  console.log("projectId", projectId)
  console.log("taskId", taskId)
  console.log("commentsByTask", commentsByTask)
  console.log("user", user)

  // State for edit mode
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editorContent, setEditorContent] = useState("");
  const [editorMode, setEditorMode] = useState("create"); // "create" or "edit"

  useEffect(() => {
    if (taskId) dispatch(fetchCommentsByTask(taskId));
  }, [taskId, dispatch]);

  const handleCreate = async (content) => {
    await dispatch(
      createComment({
        taskId,
        projectId,
        content,
      })
    );
    dispatch(fetchCommentsByTask(taskId));
    setEditorContent("");
    setEditorMode("create");
    setEditingCommentId(null);
  };

  const handleUpdate = async (content) => {
    if (!editingCommentId) return;
    
    await dispatch(
      updateComment({
        commentId: editingCommentId,
        data: { content },
      })
    );
    dispatch(fetchCommentsByTask(taskId));
    setEditorContent("");
    setEditorMode("create");
    setEditingCommentId(null);
  };

  const handleEdit = (comment) => {
    setEditorContent(comment.content);
    setEditingCommentId(comment.id);
    setEditorMode("edit");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCancel = () => {
    setEditorContent("");
    setEditorMode("create");
    setEditingCommentId(null);
  };

  const handleSubmit = async (content) => {
    if (editorMode === "edit") {
      await handleUpdate(content);
    } else {
      await handleCreate(content);
    }
  };

  return (
    <div className="space-y-6">
      {/* Unified Editor for Create/Edit */}
      <CommentEditor
      projectId={projectId}
        initialValue={editorContent}
        onSubmit={handleSubmit}
        onCancel={editorMode === "edit" ? handleCancel : undefined}
        placeholder={
          editorMode === "edit"
            ? "Edit your comment…"
            : "Write a comment… use @ to mention"
        }
        submitLabel={editorMode === "edit" ? "Save Changes" : "Comment"}
        isLoading={loading}
        minHeight={100}
      />

      {/* Comments */}
      {comments.map((comment) => (
        <CommentItem
          key={comment.id}
          comment={comment}
          depth={0}
          currentUser={user}
          users={projectUsers}
          taskId={taskId}
          projectId={projectId}
          onEdit={handleEdit}
          isEditing={editingCommentId === comment.id}
        />
      ))}
    </div>
  );
};

CommentSection.propTypes = {
  taskId: PropTypes.string.isRequired,
  projectId: PropTypes.string.isRequired,
};

export default CommentSection;
