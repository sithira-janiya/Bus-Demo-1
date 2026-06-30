import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { pb } from './pocketbase.js';
import { fetchTrip, clearTrip, realtimeEvent, realtimeTrip } from '../store/tripSlice.js';

// Loads a trip and keeps it live: subscribes to the trip record and its
// halt_events, dispatching updates into the store as they arrive.
export function useTripRealtime(tripId) {
  const dispatch = useDispatch();

  useEffect(() => {
    if (!tripId) return undefined;
    let active = true;

    dispatch(fetchTrip(tripId));

    const unsubs = [];
    pb.collection('halt_events')
      .subscribe('*', (e) => dispatch(realtimeEvent({ action: e.action, record: e.record })), {
        filter: `trip = "${tripId}"`,
      })
      .then((u) => {
        if (active) unsubs.push(u);
        else u();
      })
      .catch(() => {});

    pb.collection('trips')
      .subscribe(tripId, (e) => dispatch(realtimeTrip(e.record)))
      .then((u) => {
        if (active) unsubs.push(u);
        else u();
      })
      .catch(() => {});

    return () => {
      active = false;
      unsubs.forEach((u) => u());
      dispatch(clearTrip());
    };
  }, [tripId, dispatch]);
}
