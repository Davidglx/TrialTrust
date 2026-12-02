import { Slide, ToastContainer } from 'react-toastify';
import { NotificationsRoot } from './AppNotifications.styles';

export function AppNotifications() {
  return (
    <NotificationsRoot>
      <ToastContainer
        aria-label="Notifications"
        position="bottom-right"
        role="status"
        transition={Slide}
        limit={3}
        newestOnTop
        autoClose={5000}
        hideProgressBar
        draggable={false}
      />
    </NotificationsRoot>
  );
}
