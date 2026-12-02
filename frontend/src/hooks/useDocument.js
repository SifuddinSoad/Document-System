import { useCallback, useEffect, useState } from 'react';
import { documentService } from '../services/document.service';

const useDocument = (id) => {
  const [document, setDocument] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setDocument(await documentService.get(id));
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  return { document, setDocument, loading, error, reload: load };
};

export default useDocument;
