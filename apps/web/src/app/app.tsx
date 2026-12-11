import './app.scss';
import { Route, Routes } from 'react-router-dom';
import Profile from './modules/user/profile/profile';
import MapsRoot from './modules/maps/maps-root/maps-root';
import Footer from './modules/layout/footer/footer';
import { useAppDispatch } from './store';
import { userLoad } from './store/user/middlewares';
import { type SnackbarOrigin, SnackbarProvider } from 'notistack';

const NOTIFICATION_DURATION_MS = 15000;

function App() {
  const dispatch = useAppDispatch();
  dispatch(userLoad());

  const position: SnackbarOrigin = {
    vertical: 'bottom',
    horizontal: 'left',
  };

  return (
    <SnackbarProvider
      maxSnack={3}
      autoHideDuration={NOTIFICATION_DURATION_MS}
      anchorOrigin={position}
    >
      <div className="app">
        <Routes>
          <Route path="/" element={<MapsRoot />} />

          <Route path="/profile" element={<Profile />} />
        </Routes>

        <Footer />
      </div>
    </SnackbarProvider>
  );
}

export default App;
