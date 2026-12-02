import { useCallback, useEffect, useState } from 'react';
import { documentService } from '../services/document.service';

const useDocuments = (filter, q) => {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setDocuments(await documentService.list({ filter, ...(q && { q }) }));
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [filter, q]);

  useEffect(() => { load(); }, [load]);

  return { documents, setDocuments, loading, error, reload: load };
};

export default useDocuments;
