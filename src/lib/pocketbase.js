import PocketBase from 'pocketbase';

const url = import.meta.env.VITE_PB_URL || 'http://127.0.0.1:8090';

export const pb = new PocketBase(url);

// We manage realtime subscriptions ourselves; disable auto-cancellation so
// overlapping list requests during navigation don't reject.
pb.autoCancellation(false);
