import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { api } from "../api";
import { commentApi } from "../api/comment-api";

// Async thunks
export const fetchCommentsByTask = createAsyncThunk(
  "comments/getCommentsByTask",
  async (taskId, { rejectWithValue }) => {
    try {
      const response = await commentApi.getCommentsByTask(taskId);
      return { taskId, comments: response.data };
    } catch (error) {
      return rejectWithValue(error.message || "Failed to fetch comments");
    }
  }
);

export const createComment = createAsyncThunk(
  "comments/createComment",
  async (commentData, { rejectWithValue }) => {
    try {
      const response = await commentApi.createComment(commentData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.message || "Failed to create comment");
    }
  }
);

export const updateComment = createAsyncThunk(
  "comments/updateComment",
  async ({ commentId, data }, { rejectWithValue }) => {
    try {
      const response = await commentApi.updateComment(commentId, data);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.message || "Failed to update comment");
    }
  }
);

export const deleteComment = createAsyncThunk(
  "comments/deleteComment",
  async (commentId, { rejectWithValue }) => {
    try {
      await commentApi.deleteComment(commentId);
      return commentId;
    } catch (error) {
      return rejectWithValue(error.message || "Failed to delete comment");
    }
  }
);

export const toggleLikeComment = createAsyncThunk(
  "comments/toggleLikeComment",
  async (commentId, { rejectWithValue }) => {
    try {
      const response = await commentApi.toggleLikeComment(commentId);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.message || "Failed to toggle like");
    }
  }
);

// Initial state
const initialState = {
  commentsByTask: {}, // { taskId: [comments] }
  loading: false,
  error: null,
};

// Comment slice
const commentSlice = createSlice({
  name: "comments",
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    // Fetch comments by task
    builder
      .addCase(fetchCommentsByTask.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCommentsByTask.fulfilled, (state, action) => {
        state.loading = false;
        state.commentsByTask[action.payload.taskId] = action.payload.comments;
      })
      .addCase(fetchCommentsByTask.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // Create comment
    builder
      .addCase(createComment.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createComment.fulfilled, (state, action) => {
        state.loading = false;
        const comment = action.payload;
        const taskId = comment.taskId;
        
        if (!state.commentsByTask[taskId]) {
          state.commentsByTask[taskId] = [];
        }
        
        // If it's a reply, find parent and add to replies
        if (comment.parentCommentId) {
          const addToReplies = (comments) => {
            for (const c of comments) {
              if (c.id === comment.parentCommentId) {
                if (!c.replies) c.replies = [];
                c.replies.push(comment);
                return true;
              }
              if (c.replies && addToReplies(c.replies)) {
                return true;
              }
            }
            return false;
          };
          addToReplies(state.commentsByTask[taskId]);
        } else {
          // Top-level comment
          state.commentsByTask[taskId].push(comment);
        }
      })
      .addCase(createComment.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // Update comment
    builder
      .addCase(updateComment.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateComment.fulfilled, (state, action) => {
        state.loading = false;
        const updatedComment = action.payload;
        const taskId = updatedComment.taskId;
        
        const updateInComments = (comments) => {
          for (let i = 0; i < comments.length; i++) {
            if (comments[i].id === updatedComment.id) {
              comments[i] = updatedComment;
              return true;
            }
            if (comments[i].replies && updateInComments(comments[i].replies)) {
              return true;
            }
          }
          return false;
        };
        
        if (state.commentsByTask[taskId]) {
          updateInComments(state.commentsByTask[taskId]);
        }
      })
      .addCase(updateComment.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // Delete comment
    builder
      .addCase(deleteComment.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteComment.fulfilled, (state, action) => {
        state.loading = false;
        const commentId = action.payload;
        
        const removeFromComments = (comments) => {
          for (let i = 0; i < comments.length; i++) {
            if (comments[i].id === commentId) {
              comments.splice(i, 1);
              return true;
            }
            if (comments[i].replies && removeFromComments(comments[i].replies)) {
              return true;
            }
          }
          return false;
        };
        
        Object.keys(state.commentsByTask).forEach(taskId => {
          if (state.commentsByTask[taskId]) {
            removeFromComments(state.commentsByTask[taskId]);
          }
        });
      })
      .addCase(deleteComment.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // Toggle like comment
    builder
      .addCase(toggleLikeComment.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(toggleLikeComment.fulfilled, (state, action) => {
        state.loading = false;
        const updatedComment = action.payload;
        const taskId = updatedComment.taskId;
        
        const updateInComments = (comments) => {
          for (let i = 0; i < comments.length; i++) {
            if (comments[i].id === updatedComment.id) {
              comments[i].likes = updatedComment.likes;
              return true;
            }
            if (comments[i].replies && updateInComments(comments[i].replies)) {
              return true;
            }
          }
          return false;
        };
        
        if (state.commentsByTask[taskId]) {
          updateInComments(state.commentsByTask[taskId]);
        }
      })
      .addCase(toggleLikeComment.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { clearError } = commentSlice.actions;
export default commentSlice.reducer;

