import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { api } from "../api";
import { projectApi } from "../api/project-api";

// Async thunks
export const fetchProjects = createAsyncThunk(
  "projects/getAllProjects",
  async (params, { rejectWithValue }) => {
    try {
      console.log("fetchProjects", params);
      const response = await api.getAllProjects(params || {});
      return response;
    } catch (error) {
      return rejectWithValue(error.message || "Failed to fetch projects");
    }
  }
);

export const createProject = createAsyncThunk(
  "projects/createProject",
  async (projectData, { rejectWithValue }) => {
    try {
      const response = await api.createProject(projectData);
      return response.data;
    } catch (error) {
      // Extract error message from various possible locations
      const errorMessage = 
        error.data?.message || 
        error.message || 
        error.response?.data?.message ||
        "Failed to create project";
      
      return rejectWithValue(errorMessage);
    }
  }
);

export const fetchProjectById = createAsyncThunk(
  "projects/getProjectById",
  async (id, { rejectWithValue }) => {
    try {
      const response = await api.getProjectById(id);
      return response.data;
    } catch (error) {
      // Extract error message from various possible locations
      const errorMessage = 
        error.data?.message || 
        error.data?.errors?.[0]?.msg ||
        error.message || 
        error.response?.data?.message ||
        "Failed to fetch project";
      
      return rejectWithValue(errorMessage);
    }
  }
);

export const addCustomStatus = createAsyncThunk(
  "projects/addCustomStatus",
  async ({ projectId, statusData }, { rejectWithValue }) => {
    try {
      const response = await projectApi.addCustomStatus(projectId, statusData);
      return { project: response.data, status: statusData };
    } catch (error) {
      return rejectWithValue(error.message || "Failed to add custom status");
    }
  }
);

export const fetchProjectStatuses = createAsyncThunk(
  "projects/getProjectStatuses",
  async (projectId, { rejectWithValue }) => {
    try {
      const response = await projectApi.getProjectStatuses(projectId);
      console.log('response project statuses', response);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.message || "Failed to fetch project statuses");
    }
  }
);

export const updateCustomStatus = createAsyncThunk(
  "projects/updateCustomStatus",
  async ({ projectId, statusId, statusData }, { rejectWithValue }) => {
    try {
      const response = await projectApi.updateCustomStatus(projectId, statusId, statusData);
      return { status: response.data, projectId };
    } catch (error) {
      return rejectWithValue(error.message || "Failed to update custom status");
    }
  }
);

export const deleteCustomStatus = createAsyncThunk(
  "projects/deleteCustomStatus",
  async ({ projectId, statusId }, { rejectWithValue }) => {
    try {
      await projectApi.deleteCustomStatus(projectId, statusId);
      return { projectId, statusId };
    } catch (error) {
      return rejectWithValue(error.message || "Failed to delete custom status");
    }
  }
);

export const moveStatus = createAsyncThunk(
  "projects/moveStatus",
  async ({ projectId, statusId, direction }, { rejectWithValue }) => {
    try {
      const response = await projectApi.moveStatus(projectId, statusId, direction);
      return { projectId, statuses: response.data };
    } catch (error) {
      return rejectWithValue(error.message || "Failed to move status");
    }
  }
);

// Initial state
const initialState = {
  projects: [],
  currentProject: null,
  projectStatuses: [], // Array of statuses for current project
  pagination: {
    page: 1,
    limit: 10,
    total: 0,
    pages: 0,
  },
  loading: false,
  error: null,
};

// Project slice
const projectSlice = createSlice({
  name: "projects",
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    setFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    clearCurrentProject: (state) => {
      state.currentProject = null;
    },
    setPage: (state, action) => {
      state.pagination.page = action.payload;
    },
    addProject: (state, action) => {
      state.projects.unshift(action.payload);
      state.pagination.total += 1;
    },
  },
  extraReducers: (builder) => {
    // Fetch projects
    builder
      .addCase(fetchProjects.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchProjects.fulfilled, (state, action) => {
        state.loading = false;
        state.projects = action.payload.data;
        if (action.payload.pagination) {
          state.pagination = {
            ...state.pagination,
            ...action.payload.pagination,
          };
        }
      })
      .addCase(fetchProjects.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // Fetch project by ID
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

    // Create project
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

    // Add custom status
    builder
      .addCase(addCustomStatus.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addCustomStatus.fulfilled, (state, action) => {
        state.loading = false;
        if (state.currentProject?.id === action.payload.project.id) {
          state.currentProject = action.payload.project;
        }
        // Update project in list if it exists
        const projectIndex = state.projects.findIndex(p => p.id === action.payload.project.id);
        if (projectIndex !== -1) {
          state.projects[projectIndex] = action.payload.project;
        }
      })
      .addCase(addCustomStatus.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // Update custom status
    builder
      .addCase(updateCustomStatus.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateCustomStatus.fulfilled, (state, action) => {
        state.loading = false;
        // Update the status in projectStatuses array
        const statusIndex = state.projectStatuses.findIndex(
          s => s.id === action.payload.status.id
        );
        if (statusIndex !== -1) {
          state.projectStatuses[statusIndex] = action.payload.status;
        }
      })
      .addCase(updateCustomStatus.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // Delete custom status
    builder
      .addCase(deleteCustomStatus.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteCustomStatus.fulfilled, (state, action) => {
        state.loading = false;
        // Remove the deleted status from projectStatuses array
        state.projectStatuses = state.projectStatuses.filter(
          status => status.id !== action.payload.statusId
        );
      })
      .addCase(deleteCustomStatus.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // Fetch project statuses
    builder
      .addCase(fetchProjectStatuses.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchProjectStatuses.fulfilled, (state, action) => {
        state.loading = false;
        console.log('✅ fetchProjectStatuses fulfilled - Received data:', action.payload);
        console.log('✅ fetchProjectStatuses - Data type:', Array.isArray(action.payload) ? 'Array' : typeof action.payload);
        console.log('✅ fetchProjectStatuses - Data length:', Array.isArray(action.payload) ? action.payload.length : 'N/A');
        state.projectStatuses = action.payload;
      })
      .addCase(fetchProjectStatuses.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // Move status
    builder
      .addCase(moveStatus.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(moveStatus.fulfilled, (state, action) => {
        state.loading = false;
        // Update projectStatuses with the sorted list from backend
        state.projectStatuses = action.payload.statuses;
      })
      .addCase(moveStatus.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { clearError, setFilters, clearCurrentProject, setPage, addProject } = projectSlice.actions;
export default projectSlice.reducer;

