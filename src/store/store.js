import { configureStore } from '@reduxjs/toolkit';
import routesReducer from './routesSlice.js';
import tripReducer from './tripSlice.js';

export const store = configureStore({
  reducer: {
    routes: routesReducer,
    trip: tripReducer,
  },
});
