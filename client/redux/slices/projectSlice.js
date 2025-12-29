import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { api } from "../api";
import { projectApi } from "../api/project-api";

// ────────────────────────────────────────────────────────────────
// Async Thunks
// ────────────────────────────────────────────────────────────────

export const fetchProjects = createAsyncThunk(
  "projects/fetchAll",
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await api.getAllProjects(params);
      return response; // expected: { data: [...projects], pagination: {...} }
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message || "Failed to fetch projects"
      );
    }
  }
);

export const createProject = createAsyncThunk(
  "projects/create",
  async (projectData, { rejectWithValue }) => {
    try {
      const response = await api.createProject(projectData);
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message || "Failed to create project"
      );
    }
  }
);

export const fetchProjectById = createAsyncThunk(
  "projects/fetchById",
  async (id, { rejectWithValue }) => {
    try {
      const response = await api.getProjectById(id);
      return response.data; // { project, teams, members, assignedMembers }
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message || "Failed to fetch project"
      );
    }
  }
);

export const fetchProjectStatuses = createAsyncThunk(
  "projects/fetchStatuses",
  async (projectId, { rejectWithValue }) => {
    try {
      const response = await projectApi.getProjectStatuses(projectId);
      return response.data; // array of statuses
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message || "Failed to fetch project statuses"
      );
    }
  }
);

export const addCustomStatus = createAsyncThunk(
  "projects/addCustomStatus",
  async ({ projectId, name }, { rejectWithValue }) => {
    try {
      const response = await projectApi.addCustomStatus(projectId, { name });
      return response.data; // new status object
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message || "Failed to add custom status"
      );
    }
  }
);

export const updateCustomStatus = createAsyncThunk(
  "projects/updateCustomStatus",
  async ({ projectId, statusId, name }, { rejectWithValue }) => {
    try {
      const response = await projectApi.updateCustomStatus(projectId, statusId, { name });
      return response.data; // updated status
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message || "Failed to update custom status"
      );
    }
  }
);

export const deleteCustomStatus = createAsyncThunk(
  "projects/deleteCustomStatus",
  async ({ projectId, statusId }, { rejectWithValue }) => {
    try {
      await projectApi.deleteCustomStatus(projectId, statusId);
      return { statusId };
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message || "Failed to delete custom status"
      );
    }
  }
);

export const moveStatus = createAsyncThunk(
  "projects/moveStatus",
  async ({ projectId, statusId, direction }, { rejectWithValue }) => {
    try {
      const response = await projectApi.moveStatus(projectId, statusId, { direction });
      return response.data; // updated array of statuses
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message || "Failed to move status"
      );
    }
  }
);

export const addProjectMembers = createAsyncThunk(
  "projects/addMembers",
  async ({ projectId, userIds }, { rejectWithValue }) => {
    try {
      const response = await projectApi.addProjectMembers(projectId, { userIds });
      return response.data; // { project, teams, members, assignedMembers }
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message || "Failed to add project members"
      );
    }
  }
);

// ────────────────────────────────────────────────────────────────
// Initial State
// ────────────────────────────────────────────────────────────────

const initialState = {
  projects: [],
  currentProject: null,           // full detailed project object
  projectStatuses: [],            // array of status objects for current project
  pagination: {
    page: 1,
    limit: 10,
    total: 0,
    pages: 0,
  },
  loading: false,
  error: null,
};

// ────────────────────────────────────────────────────────────────
// Slice
// ────────────────────────────────────────────────────────────────

const projectSlice = createSlice({
  name: "projects",
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    clearCurrentProject: (state) => {
      state.currentProject = null;
      state.projectStatuses = [];
    },
    setPage: (state, action) => {
      state.pagination.page = action.payload;
    },
  },

  extraReducers: (builder) => {
    // fetchProjects
    builder
      .addCase(fetchProjects.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchProjects.fulfilled, (state, action) => {
        state.loading = false;
        state.projects = action.payload.data || [];
        if (action.payload.pagination) {
          state.pagination = { ...state.pagination, ...action.payload.pagination };
        }
      })
      .addCase(fetchProjects.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // createProject
    builder
      .addCase(createProject.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createProject.fulfilled, (state, action) => {
        state.loading = false;
        state.projects.unshift(action.payload);
        state.pagination.total += 1;
      })
      .addCase(createProject.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // fetchProjectById
    builder
      .addCase(fetchProjectById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchProjectById.fulfilled, (state, action) => {
        state.loading = false;
        state.currentProject = action.payload;
      })
      .addCase(fetchProjectById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // fetchProjectStatuses
    builder
      .addCase(fetchProjectStatuses.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchProjectStatuses.fulfilled, (state, action) => {
        state.loading = false;
        state.projectStatuses = Array.isArray(action.payload) ? action.payload : [];
      })
      .addCase(fetchProjectStatuses.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // addCustomStatus
    builder.addCase(addCustomStatus.fulfilled, (state, action) => {
      state.projectStatuses.push(action.payload);
    });

    // updateCustomStatus
    builder.addCase(updateCustomStatus.fulfilled, (state, action) => {
      const updated = action.payload;
      const index = state.projectStatuses.findIndex((s) => s.id === updated.id);
      if (index !== -1) {
        state.projectStatuses[index] = updated;
      }
    });

    // deleteCustomStatus
    builder.addCase(deleteCustomStatus.fulfilled, (state, action) => {
      state.projectStatuses = state.projectStatuses.filter(
        (s) => s.id !== action.payload.statusId
      );
    });

    // moveStatus
    builder.addCase(moveStatus.fulfilled, (state, action) => {
      state.projectStatuses = action.payload || [];
    });

    // addProjectMembers
    builder
      .addCase(addProjectMembers.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addProjectMembers.fulfilled, (state, action) => {
        state.loading = false;
        if (action.payload?.project?.id === state.currentProject?.id) {
          state.currentProject = {
            ...state.currentProject,
            ...action.payload.project,
            teams: action.payload.teams,
            members: action.payload.members,
            assignedMembers: action.payload.assignedMembers,
          };
        }
      })
      .addCase(addProjectMembers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { clearError, clearCurrentProject, setPage } = projectSlice.actions;
export default projectSlice.reducer;