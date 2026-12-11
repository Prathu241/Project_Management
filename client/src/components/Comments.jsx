import { useState } from 'react';
import { CommentDiscussionIcon, TrashIcon } from '@primer/octicons-react';
import { api, errMsg } from '../lib/api';
import { useFetch } from '../lib/useFetch';
import { useAuth } from '../lib/auth';
import { useToast } from '../lib/toast';
import { timeAgo, isAdmin } from '../lib/utils';
import { Avatar, Markdown, MarkdownEditor, RoleLabel, Spinner } from './ui';

export default function Comments({ entityType, entityId, title = 'Discussion' }) {
  const { user } = useAuth();
  const toast = useToast();
  const { data, loading, setData } = useFetch(`/comments`, { params: { entityType, entityId }, initial: [] });
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);

  const post = async () => {
    if (!body.trim()) return;
    setBusy(true);
    try {
      const { data: c } = await api.post('/comments', { entityType, entityId, body });
      setData([...(data || []), c]);
      setBody('');
    } catch (e) {
      toast(errMsg(e), 'error');
    } finally {
      setBusy(false);
    }
  };
  const remove = async (id) => {
    await api.delete(`/comments/${id}`);
    setData(data.filter((c) => c._id !== id));
  };

  return (
    <div>
      <h3 className="row mb-3"><CommentDiscussionIcon /> {title} <span className="Counter">{data?.length || 0}</span></h3>
      {loading ? <Spinner /> : data.map((c) => (
        <div key={c._id} className="comment">
          <Avatar user={c.author} size={36} />
          <div className="bubble">
            <div className={`head ${['guide', 'admin', 'super_admin'].includes(c.author.role) ? 'staff' : ''}`}>
              <span><b style={{ color: 'var(--fg)' }}>{c.author.name}</b> <span className="small">@{c.author.username}</span> commented {timeAgo(c.createdAt)}</span>
              <span className="row"><RoleLabel role={c.author.role} />
                {(c.author._id === user._id || isAdmin(user)) && <button className="btn btn-invisible btn-xs" onClick={() => remove(c._id)} title="Delete"><TrashIcon size={12} /></button>}
              </span>
            </div>
            <div className="content"><Markdown>{c.body}</Markdown></div>
          </div>
        </div>
      ))}
      <div className="comment">
        <Avatar user={user} size={36} />
        <div className="grow">
          <MarkdownEditor value={body} onChange={setBody} rows={4} placeholder="Leave a comment. Use @username to mention someone." />
          <div className="row mt-2" style={{ justifyContent: 'flex-end' }}>
            <button className="btn btn-primary" disabled={busy || !body.trim()} onClick={post}>Comment</button>
          </div>
        </div>
      </div>
    </div>
  );
}
