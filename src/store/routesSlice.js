import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { pb } from '../lib/pocketbase.js';

export const fetchRoutes = createAsyncThunk('routes/fetchAll', async () => {
  const records = await pb.collection('routes').getFullList({ sort: 'number' });
  return records;
});

export const fetchHalts = createAsyncThunk('routes/fetchHalts', async (routeId) => {
  const records = await pb.collection('halts').getFullList({
    filter: `route = "${routeId}"`,
    sort: 'order',
  });
  return { routeId, halts: records };
});

const routesSlice = createSlice({
  name: 'routes',
  initialState: {
    items: [],
    haltsByRoute: {}, // routeId -> ordered halts[]
    status: 'idle',
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchRoutes.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(fetchRoutes.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload;
      })
      .addCase(fetchRoutes.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.error.message;
      })
      .addCase(fetchHalts.fulfilled, (state, action) => {
        state.haltsByRoute[action.payload.routeId] = action.payload.halts;
      });
  },
});

export default routesSlice.reducer;
