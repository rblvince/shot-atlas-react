import { useEffect } from 'react';

const SITE_NAME = 'Atlante delle inquadrature';

// Tab title of the current page, so screen readers and the history list tell the pages apart.
export default function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · ${SITE_NAME}` : SITE_NAME;
  }, [title]);
}
