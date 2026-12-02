import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import AppHeader from '../../components/AppHeader';
import StartSection from '../../components/StartSection';
import FilterTabs from '../../components/FilterTabs';
import DocumentRow from '../../components/DocumentRow';
import EmptyState from '../../components/EmptyState';
import Spinner from '../../components/Spinner';
import Button from '../../components/Button';
import UploadModal from '../../components/UploadModal';
import RenameModal from '../../components/RenameModal';
import ConfirmModal from '../../components/ConfirmModal';
import useDocuments from '../../hooks/useDocuments';
import useDebounce from '../../hooks/useDebounce';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { documentService } from '../../services/document.service';
import { shareService } from '../../services/share.service';
import { documentPath } from '../../constants/routes';
import styles from './Documents.module.css';

const EMPTY_COPY = {
  all: { title: 'No documents yet', description: 'Create a blank document or upload a file to get started.' },
  owned: { title: 'You have not created any documents', description: 'Documents you create will show up here.' },
  shared: { title: 'Nothing shared with you yet', description: 'When someone shares a document with you, it will appear here.' },
};

const Documents = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const filter = ['all', 'owned', 'shared'].includes(params.get('filter')) ? params.get('filter') : 'all';
  const [search, setSearch] = useState('');
  const q = useDebounce(search.trim(), 300);
  const { documents, setDocuments, loading, error, reload } = useDocuments(filter, q);

  const [creating, setCreating] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [renaming, setRenaming] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [leaving, setLeaving] = useState(null);

  const setFilter = (f) => setParams(f === 'all' ? {} : { filter: f });

  const createBlank = async () => {
    setCreating(true);
    try {
      const doc = await documentService.create();
      navigate(documentPath(doc.id));
    } catch (err) {
      toast.error(err.message);
      setCreating(false);
    }
  };

  const rename = async (title) => {
    const updated = await documentService.update(renaming.id, { title });
    setDocuments((docs) => docs.map((d) => (d.id === updated.id ? { ...d, title: updated.title, updatedAt: updated.updatedAt } : d)));
    toast.success('Document renamed');
  };

  const remove = async () => {
    try {
      await documentService.remove(deleting.id);
      setDocuments((docs) => docs.filter((d) => d.id !== deleting.id));
      toast.success('Document deleted');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const leave = async () => {
    try {
      await shareService.revoke(leaving.id, user.id);
      setDocuments((docs) => docs.filter((d) => d.id !== leaving.id));
      toast.success('Removed from your list');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const empty = q ? { title: 'No matching documents', description: `Nothing matches “${q}”.` } : EMPTY_COPY[filter];

  return (
    <div className={styles.page}>
      <AppHeader search={search} onSearchChange={setSearch} />
      <StartSection onCreate={createBlank} onUpload={() => setUploadOpen(true)} creating={creating} />

      <main className={styles.main}>
        <div className={styles.toolbar}>
          <FilterTabs value={filter} onChange={setFilter} />
          <span className={styles.sortNote}>Sorted by last modified</span>
        </div>

        <div className={styles.tableWrap}>
          <div className={styles.headRow} aria-hidden="true">
            <span>Name</span><span>Owner</span><span>Last modified</span><span />
          </div>

          {loading && documents.length === 0 ? (
            <div className={styles.center}><Spinner size={28} label="Loading documents" /></div>
          ) : error ? (
            <EmptyState icon="cloudOff" title="Could not load documents" description={error.message} action={<Button variant="secondary" onClick={reload}>Try again</Button>} />
          ) : documents.length === 0 ? (
            <EmptyState title={empty.title} description={empty.description} />
          ) : (
            documents.map((doc) => (
              <DocumentRow key={doc.id} document={doc} onRename={setRenaming} onDelete={setDeleting} onLeave={setLeaving} />
            ))
          )}
        </div>
      </main>

      <UploadModal
        open={uploadOpen}
        context="home"
        onClose={() => setUploadOpen(false)}
        onImported={(doc) => navigate(documentPath(doc.id))}
        onAttached={() => reload()}
      />
      <RenameModal open={Boolean(renaming)} initialTitle={renaming?.title} onClose={() => setRenaming(null)} onSubmit={rename} />
      <ConfirmModal
        open={Boolean(deleting)}
        title="Delete document?"
        message={`“${deleting?.title}” and its attachments will be permanently deleted for everyone it is shared with. This cannot be undone.`}
        confirmLabel="Delete"
        danger
        onClose={() => setDeleting(null)}
        onConfirm={remove}
      />
      <ConfirmModal
        open={Boolean(leaving)}
        title="Remove from your list?"
        message={`You will lose access to “${leaving?.title}”. The owner can share it with you again.`}
        confirmLabel="Remove"
        danger
        onClose={() => setLeaving(null)}
        onConfirm={leave}
      />
    </div>
  );
};

export default Documents;
