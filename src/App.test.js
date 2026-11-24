import { configureStore } from '@reduxjs/toolkit';
import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import App from './App';
import loginReducer from './features/login/loginSlice';
import userReducer from './features/user/userSlice';

test('an anonymous visitor is redirected from the squad builder to the landing page', async () => {
  const store = configureStore({ reducer: { login: loginReducer, user: userReducer } });
  global.fetch = jest.fn().mockResolvedValue({
    status: 401,
    ok: false,
    json: async () => ({ error: 'Please log in to continue.' }),
  });
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={['/Formations']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <App />
      </MemoryRouter>
    </Provider>
  );
  expect(await screen.findByRole('button', { name: 'Play now' })).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Build your squad' })).not.toBeInTheDocument();
});
