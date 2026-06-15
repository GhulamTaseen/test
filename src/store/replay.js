import { createSlice } from '@reduxjs/toolkit';

const { reducer, actions } = createSlice({
  name: 'replay',
  initialState: {
    duration: 'empty',
  },
  reducers: {
    setToday(state) {
      state.duration = 'today';
    },
    reset(state) {
      state.duration = 'empty';
    },
  },
});

export { actions as replayActions };
export { reducer as replayReducer };
