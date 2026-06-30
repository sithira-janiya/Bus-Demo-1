import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { pb } from '../lib/pocketbase.js';

// Load a trip together with its route's ordered halts and confirmed events.
export const fetchTrip = createAsyncThunk('trip/fetch', async (tripId) => {
  const trip = await pb.collection('trips').getOne(tripId);
  const [halts, events] = await Promise.all([
    pb.collection('halts').getFullList({ filter: `route = "${trip.route}"`, sort: 'order' }),
    pb.collection('halt_events').getFullList({ filter: `trip = "${tripId}"`, sort: 'arrived_at' }),
  ]);
  return { trip, halts, events };
});

// Driver starts a new trip on a route.
export const createTrip = createAsyncThunk('trip/create', async ({ routeId, busNumber }) => {
  const trip = await pb.collection('trips').create({
    route: routeId,
    bus_number: busNumber || '',
    status: 'running',
    started_at: new Date().toISOString(),
  });
  return trip;
});

// Confirm the bus reached a halt: append an event and advance the trip.
export const confirmHalt = createAsyncThunk(
  'trip/confirmHalt',
  async ({ tripId, haltId, status, note }, { getState }) => {
    const event = await pb.collection('halt_events').create({
      trip: tripId,
      halt: haltId,
      arrived_at: new Date().toISOString(),
      status: status || 'picked_up',
      note: note || '',
    });

    // Is this the final halt on the route? If so, complete the trip.
    const halts = getState().trip.halts;
    const isLast = halts.length > 0 && halts[halts.length - 1].id === haltId;
    const trip = await pb.collection('trips').update(tripId, {
      current_halt: haltId,
      ...(isLast ? { status: 'completed' } : {}),
    });
    return { event, trip };
  },
);

export const setTripStatus = createAsyncThunk('trip/setStatus', async ({ tripId, status }) => {
  return pb.collection('trips').update(tripId, { status });
});

// Undo the most recent confirmation (mis-tap recovery).
export const undoLastEvent = createAsyncThunk('trip/undo', async (_, { getState }) => {
  const { trip, events, halts } = getState().trip;
  if (!events.length) return null;
  const last = events[events.length - 1];
  await pb.collection('halt_events').delete(last.id);

  const remaining = events.slice(0, -1);
  const prevHaltId = remaining.length ? remaining[remaining.length - 1].halt : null;
  const updated = await pb.collection('trips').update(trip.id, {
    current_halt: prevHaltId,
    // if we undid the completing event, drop back to running
    ...(trip.status === 'completed' ? { status: 'running' } : {}),
  });
  return { removedId: last.id, trip: updated };
});

function upsertEventList(events, incoming) {
  const idx = events.findIndex((e) => e.id === incoming.id);
  const next = idx >= 0 ? events.map((e) => (e.id === incoming.id ? incoming : e)) : [...events, incoming];
  return next.sort((a, b) => new Date(a.arrived_at) - new Date(b.arrived_at));
}

const tripSlice = createSlice({
  name: 'trip',
  initialState: {
    trip: null,
    halts: [],
    events: [],
    status: 'idle',
    error: null,
  },
  reducers: {
    // Called from realtime subscriptions.
    realtimeEvent(state, action) {
      const { action: act, record } = action.payload;
      if (act === 'delete') {
        state.events = state.events.filter((e) => e.id !== record.id);
      } else {
        state.events = upsertEventList(state.events, record);
      }
    },
    realtimeTrip(state, action) {
      if (state.trip && state.trip.id === action.payload.id) {
        state.trip = action.payload;
      }
    },
    clearTrip(state) {
      state.trip = null;
      state.halts = [];
      state.events = [];
      state.status = 'idle';
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTrip.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchTrip.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.trip = action.payload.trip;
        state.halts = action.payload.halts;
        state.events = action.payload.events;
      })
      .addCase(fetchTrip.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.error.message;
      })
      .addCase(confirmHalt.fulfilled, (state, action) => {
        state.events = upsertEventList(state.events, action.payload.event);
        state.trip = action.payload.trip;
      })
      .addCase(setTripStatus.fulfilled, (state, action) => {
        state.trip = action.payload;
      })
      .addCase(undoLastEvent.fulfilled, (state, action) => {
        if (!action.payload) return;
        state.events = state.events.filter((e) => e.id !== action.payload.removedId);
        state.trip = action.payload.trip;
      });
  },
});

export const { realtimeEvent, realtimeTrip, clearTrip } = tripSlice.actions;
export default tripSlice.reducer;

// --- selectors ---
export const selectCurrentHaltOrder = (state) => {
  const { trip, halts } = state.trip;
  if (!trip?.current_halt) return 0;
  const current = halts.find((h) => h.id === trip.current_halt);
  return current ? current.order : 0;
};
