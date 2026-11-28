import { createSlice } from '@reduxjs/toolkit';

const userSlice = createSlice({
  name: 'user',
  initialState: { profile: null, status: 'loading' },
  reducers: {
    setUser(state, action) {
      state.profile = action.payload;
      state.status = action.payload ? 'authenticated' : 'anonymous';
    },
    setSessionError(state) {
      state.status = 'error';
    },
  },
});

export const { setUser, setSessionError } = userSlice.actions;
export default userSlice.reducer;
