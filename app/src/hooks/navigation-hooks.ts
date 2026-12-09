import { useEffect, useState } from 'react';
import { DocsHelpers } from '../helpers/docs-helpers';
import { NavigationHelpers } from '../helpers/navigation-helpers';
function currentRoute() {
  const path = window.location.pathname;
  return {
    workspace: path.replace(/\/$/, '') === '/workspace',
    docs: DocsHelpers.slugFromPath(path),
  };
}
export function useAppNavigation() {
  const [route, setRoute] = useState(() => ({ ...currentRoute(), key: 0 }));
  useEffect(() => {
    function update() {
      setRoute((current) => ({ ...currentRoute(), key: current.key + 1 }));
    }
    function openRoute(event: MouseEvent) {
      const destination =
        NavigationHelpers.workspaceDestination(event) ?? NavigationHelpers.docsDestination(event);
      if (!destination) return;
      event.preventDefault();
      window.history.pushState(null, '', destination);
      if (!destination.hash) window.scrollTo({ top: 0, behavior: 'instant' });
      update();
    }
    document.addEventListener('click', openRoute);
    window.addEventListener('popstate', update);
    return () => {
      document.removeEventListener('click', openRoute);
      window.removeEventListener('popstate', update);
    };
  }, []);
  return route;
}
