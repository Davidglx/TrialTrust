import { useEffect, useState } from 'react';
import { NavigationHelpers } from '../helpers/navigation-helpers';
export function useAppNavigation() {
  const [route, setRoute] = useState(() => ({
    workspace: window.location.pathname.replace(/\/$/, '') === '/workspace',
    key: 0,
  }));
  useEffect(() => {
    function update() {
      setRoute((current) => ({
        workspace: window.location.pathname.replace(/\/$/, '') === '/workspace',
        key: current.key + 1,
      }));
    }
    function openWorkspace(event: MouseEvent) {
      const destination = NavigationHelpers.workspaceDestination(event);
      if (!destination) return;
      event.preventDefault();
      window.history.pushState(null, '', destination);
      window.scrollTo({ top: 0, behavior: 'instant' });
      update();
    }
    document.addEventListener('click', openWorkspace);
    window.addEventListener('popstate', update);
    return () => {
      document.removeEventListener('click', openWorkspace);
      window.removeEventListener('popstate', update);
    };
  }, []);
  return route;
}
