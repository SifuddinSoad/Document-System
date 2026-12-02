import { useState } from 'react';
import Modal from '../Modal';
import Button from '../Button';
import Input from '../Input';
import Avatar from '../Avatar';
import Icon from '../Icon';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { shareService } from '../../services/share.service';
import { ROLE_LABELS, SHARE_ROLES } from '../../constants/config';
import { documentPath } from '../../constants/routes';
import { EMAIL_RE } from '../../utils/formErrors';
import styles from './ShareModal.module.css';

const ShareModal = ({ open, document: doc, members, onMembersChange, onDocumentChange, onClose }) => {
  const { user } = useAuth();
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('editor');
  const [error, setError] = useState('');
  const [inviting, setInviting] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [transferTo, setTransferTo] = useState(null);
  const isOwner = doc.isOwner;
  const linkOn = doc.linkAccess && doc.linkAccess !== 'restricted';

  const patchDoc = async (fn, message) => {
    try {
      const updated = await fn();
      onDocumentChange?.(updated);
      if (message) toast.success(message);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const copyLink = async () => {
    const url = `${window.location.origin}${documentPath(doc.id)}${linkOn && doc.linkToken ? `?key=${doc.linkToken}` : ''}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Link copied');
    } catch {
      toast.error('Could not copy the link');
    }
  };

  const transfer = async () => {
    const target = transferTo;
    setTransferTo(null);
    await patchDoc(() => shareService.transfer(doc.id, target.id), `${target.name} is now the owner`);
    shareService.list(doc.id).then(onMembersChange).catch(() => {});
  };

  const invite = async (e) => {
    e.preventDefault();
    const value = email.trim().toLowerCase();
    if (!EMAIL_RE.test(value)) return setError('Enter a valid email address');
    if (value === user.email) return setError('You already own this document');
    setInviting(true);
    setError('');
    try {
      const member = await shareService.grant(doc.id, { email: value, role });
      const exists = members.some((m) => m.id === member.id);
      onMembersChange(exists ? members.map((m) => (m.id === member.id ? member : m)) : [...members, member]);
      setEmail('');
      toast.success(`Shared with ${member.name} as ${ROLE_LABELS[member.role]}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setInviting(false);
    }
  };

  const changeRole = async (member, nextRole) => {
    setBusyId(member.id);
    try {
      const updated = await shareService.updateRole(doc.id, member.id, nextRole);
      onMembersChange(members.map((m) => (m.id === updated.id ? updated : m)));
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (member) => {
    setBusyId(member.id);
    try {
      await shareService.revoke(doc.id, member.id);
      onMembersChange(members.filter((m) => m.id !== member.id));
      toast.success(`Removed ${member.name}`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Modal
      open={open}
      title={`Share “${doc.title}”`}
      onClose={onClose}
      width={560}
      footer={
        <div className={styles.footer}>
          <Button variant="secondary" icon={<Icon name="link" size={16} />} onClick={copyLink}>Copy link</Button>
          <Button variant="secondary" onClick={onClose}>Done</Button>
        </div>
      }
    >
      {isOwner && (
        <div className={styles.settingsRow}>
          <button type="button" className={styles.gear} onClick={() => setShowSettings((v) => !v)} aria-expanded={showSettings} aria-label="Sharing settings" title="Settings">
            <Icon name="settings" size={18} />
          </button>
        </div>
      )}
      {isOwner && showSettings && (
        <div className={styles.settings}>
          <label className={styles.check}>
            <input
              type="checkbox"
              checked={doc.restrictCopy}
              onChange={(e) => patchDoc(() => shareService.setSettings(doc.id, { restrictCopy: e.target.checked }), 'Settings saved')}
            />
            Viewers and commenters can't download, print or copy
          </label>
        </div>
      )}
      {transferTo && (
        <div className={styles.confirm} role="alert">
          <p>Make <b>{transferTo.name}</b> the owner? You will become an editor and can no longer manage sharing or delete this document.</p>
          <div className={styles.confirmActions}>
            <Button variant="secondary" size="sm" onClick={() => setTransferTo(null)}>Cancel</Button>
            <Button size="sm" onClick={transfer}>Transfer</Button>
          </div>
        </div>
      )}
      {isOwner ? (
        <form className={styles.invite} onSubmit={invite} noValidate>
          <Input
            className={styles.email}
            label="Add people by email"
            type="email"
            placeholder="name@example.com"
            value={email}
            onChange={(e) => { setEmail(e.target.value); setError(''); }}
            error={error}
          />
          <label className={styles.roleField}>
            <span className={styles.label}>Access</span>
            <select className={styles.select} value={role} onChange={(e) => setRole(e.target.value)}>
              {SHARE_ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
            </select>
          </label>
          <Button type="submit" loading={inviting} className={styles.inviteButton}>Invite</Button>
        </form>
      ) : (
        <p className={styles.readOnly}>Only the owner can change who has access to this document.</p>
      )}

      <div className={styles.people}>
        <h3 className={styles.heading}>People with access</h3>
        <ul className={styles.list}>
          {members.map((m, i) => (
            <li key={m.id} className={styles.person}>
              <Avatar name={m.name} size={36} muted={i > 0} />
              <span className={styles.personInfo}>
                <span className={styles.personName}>{m.name}{m.id === user.id ? ' (you)' : ''}</span>
                <span className={styles.personEmail}>{m.email}</span>
              </span>
              {m.role === 'owner' || !isOwner ? (
                <span className={styles.roleText}>{ROLE_LABELS[m.role]}</span>
              ) : (
                <span className={styles.personActions}>
                  <label>
                    <span className="visually-hidden">Access for {m.name}</span>
                    <select
                      className={styles.roleSelect}
                      value={m.role}
                      disabled={busyId === m.id}
                      onChange={(e) => (e.target.value === 'transfer' ? setTransferTo(m) : changeRole(m, e.target.value))}
                    >
                      {SHARE_ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                      <option value="transfer">Transfer ownership</option>
                    </select>
                  </label>
                  <button type="button" className={styles.remove} disabled={busyId === m.id} onClick={() => remove(m)} aria-label={`Remove ${m.name}`}>
                    <Icon name="close" size={16} strokeWidth={2} />
                  </button>
                </span>
              )}
            </li>
          ))}
        </ul>
      </div>

      <div className={styles.general}>
        <h3 className={styles.heading}>General access</h3>
        <div className={styles.generalRow}>
          <span className={`${styles.linkIcon} ${linkOn ? styles.linkOn : ''}`}><Icon name={linkOn ? 'globe' : 'lock'} size={18} /></span>
          <span className={styles.generalText}>
            {isOwner ? (
              <label>
                <span className="visually-hidden">Who can open with the link</span>
                <select
                  className={styles.plainSelect}
                  value={linkOn ? 'link' : 'restricted'}
                  onChange={(e) => patchDoc(() => shareService.setLinkAccess(doc.id, e.target.value === 'link' ? 'viewer' : 'restricted'))}
                >
                  <option value="restricted">Restricted</option>
                  <option value="link">Anyone with the link</option>
                </select>
              </label>
            ) : (
              <span className={styles.personName}>{linkOn ? 'Anyone with the link' : 'Restricted'}</span>
            )}
            <span className={styles.personEmail}>
              {linkOn ? 'Anyone signed in who has the link can open it' : 'Only people with access can open with the link'}
            </span>
          </span>
          {linkOn && isOwner && (
            <label>
              <span className="visually-hidden">Role for people with the link</span>
              <select className={styles.roleSelect} value={doc.linkAccess} onChange={(e) => patchDoc(() => shareService.setLinkAccess(doc.id, e.target.value))}>
                {['viewer', 'commenter', 'editor'].map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
              </select>
            </label>
          )}
          {linkOn && !isOwner && <span className={styles.roleText}>{ROLE_LABELS[doc.linkAccess]}</span>}
        </div>
      </div>
    </Modal>
  );
};

export default ShareModal;
