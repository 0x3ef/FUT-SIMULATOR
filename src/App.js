import { useEffect } from 'react';
import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { request } from './config/api';
import { setSessionError, setUser } from './features/user/userSlice';
import Home from './pages/Home/Home';
import News from './pages/News/News';
import Support from './pages/Support/Support';
import Page404 from './pages/Page404/Page404';
import HomeGame from './pages/HomeGame/HomeGame';
import Profile from './pages/Profile/Profile';
import Formations from './pages/Formations/Formations';
import Collections from './pages/collections/Cards';
import './App.css';

function GameRoutes() {
  const { status } = useSelector(state => state.user);
  if (status === 'loading') return <p role="status">Checking your session…</p>;
  if (status === 'error') return <p role="alert">Could not check your session. Reload the page to try again.</p>;
  return status === 'authenticated' ? <Outlet /> : <Navigate to="/" replace />;
}

function App() {
  const dispatch = useDispatch();
  const { valueL, valueR } = useSelector(state => state.login);
  const status = useSelector(state => state.user.status);

  useEffect(() => {
    const forgetUser = () => dispatch(setUser(null));
    window.addEventListener('fut:session-expired', forgetUser);
    return () => window.removeEventListener('fut:session-expired', forgetUser);
  }, [dispatch]);

  useEffect(() => {
    if (status !== 'loading') return undefined;
    const controller = new AbortController();
    request('/me', { signal: controller.signal })
      .then(({ user }) => dispatch(setUser(user)))
      .catch(error => {
        if (error.name === 'AbortError') return;
        dispatch(error.status === 401 ? setUser(null) : setSessionError());
      });
    return () => controller.abort();
  }, [dispatch, status]);

  return (
    <div className={`App ${valueL || valueR ? 'overflow-hidden' : ''}`}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/news" element={<News />} />
        <Route path="/support" element={<Support />} />
        <Route element={<GameRoutes />}>
          <Route path="/HomeGame" element={<HomeGame />} />
          <Route path="/Profile" element={<Profile />} />
          <Route path="/NewsGame" element={<News game />} />
          <Route path="/Formations" element={<Formations />} />
          <Route path="/collection" element={<Collections />} />
        </Route>
        <Route path="*" element={<Page404 />} />
      </Routes>
    </div>
  );
}

export default App;
