import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CommentDiscussionIcon, PaperAirplaneIcon } from '@primer/octicons-react';
import { api, errMsg } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { useToast } from '../../lib/toast';
import { getSocket } from '../../lib/socket';
import { Avatar, Spinner, Blank } from '../../components/ui';
import { timeAgo } from '../../lib/utils';

export default function Chat({ team }) {
  const { user } = useAuth();
  const toast = useToast();
  const [msgs, setMsgs] = useState(null);
  const [online, setOnline] = useState([]);
  const [typing, setTyping] = useState({});
  const [body, setBody] = useState('');
  const scroller = useRef(null);
  const lastTyped = useRef(0);
  const people = [...team.members, team.guide].filter(Boolean);
  const nameOf = (id) => people.find((p) => p._id === id)?.name || 'Someone';

  useEffect(() => {
    api.get(`/chat/${team._id}`).then((r) => setMsgs(r.data)).catch((e) => toast(errMsg(e), 'error'));
    const s = getSocket();
    if (!s) return undefined;
    const onMsg = (m) => m.team === team._id && setMsgs((x) => (x?.some((y) => y._id === m._id) ? x : [...(x || []), m]));
    const onPres = (p) => p.teamId === team._id && setOnline(p.users);
    const onTyping = (t) => {
      if (t.teamId !== team._id) return;
      setTyping((x) => ({ ...x, [t.userId]: Date.now() }));
    };
    s.on('chat:message', onMsg);
    s.on('presence', onPres);
    s.on('chat:typing', onTyping);
    s.emit('presence:get', team._id);
    const retry = setTimeout(() => s.emit('presence:get', team._id), 800);
    const sweep = setInterval(() => setTyping((x) => Object.fromEntries(Object.entries(x).filter(([, t]) => Date.now() - t < 3000))), 1000);
    return () => { s.off('chat:message', onMsg); s.off('presence', onPres); s.off('chat:typing', onTyping); clearInterval(sweep); clearTimeout(retry); };
  }, [team._id, toast]);

  useEffect(() => { scroller.current?.scrollTo(0, scroller.current.scrollHeight); }, [msgs?.length]);

  const send = async (e) => {
    e.preventDefault();
    const text = body.trim();
    if (!text) return;
    setBody('');
    try {
      const { data } = await api.post(`/chat/${team._id}`, { body: text });
      setMsgs((x) => (x?.some((y) => y._id === data._id) ? x : [...(x || []), data]));
    } catch (err) { toast(errMsg(err), 'error'); setBody(text); }
  };
  const onType = (v) => {
    setBody(v);
    if (Date.now() - lastTyped.current > 1500) { lastTyped.current = Date.now(); getSocket()?.emit('chat:typing', team._id); }
  };
  const typers = Object.keys(typing).filter((id) => id !== user._id).map(nameOf);

  return (
    <div className="layout-side" style={{ gridTemplateColumns: 'minmax(0,1fr) 260px' }}>
      <div className="chat">
        <div className="chat-scroll" ref={scroller}>
          {!msgs ? <Spinner /> : !msgs.length ? <Blank icon={CommentDiscussionIcon} title="Start a conversation">Team chat is live. Messages appear instantly for everyone on the team. Use @username to ping someone.</Blank> : msgs.map((m) => {
            const me = m.user?._id === user._id;
            const staff = ['guide', 'admin', 'super_admin'].includes(m.user?.role);
            return (
              <div key={m._id} className={`msg ${me ? 'me' : ''}`}>
                <Avatar user={m.user} size={30} />
                <div>
                  <div className="meta" style={{ textAlign: me ? 'right' : 'left' }}>{me ? 'You' : m.user?.name}{staff && ' · staff'} · {timeAgo(m.createdAt)}</div>
                  <div className={`b ${staff && !me ? 'staff' : ''}`} style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{m.body.split(/(@[a-z0-9_.-]+)/gi).map((p, i) => (p.startsWith('@') ? <b key={i} style={{ background: 'var(--cyan)', color: '#000', padding: '0 3px' }}>{p}</b> : p))}</div>
                </div>
              </div>
            );
          })}
        </div>
        <div className="typing">{typers.length > 0 && `${typers.join(', ')} ${typers.length > 1 ? 'are' : 'is'} typing…`}</div>
        <form className="chat-input" onSubmit={send}>
          <input value={body} maxLength={2000} onChange={(e) => onType(e.target.value)} placeholder="Message the team… (@username to mention)" />
          <button className="btn btn-primary" disabled={!body.trim()}><PaperAirplaneIcon /> Send</button>
        </form>
      </div>
      <div className="box" style={{ alignSelf: 'start' }}>
        <div className="box-header"><h4>Online now</h4><span className="Counter">{online.length}</span></div>
        {people.map((p) => (
          <Link key={p._id} to={`/u/${p.username}`} className="box-row" style={{ color: 'var(--fg)' }}>
            <span className={online.includes(p._id) ? 'avatar-online' : ''}><Avatar user={p} size={28} /></span>
            <span className="grow bold small">{p.name}</span>
            <span className="Label" style={{ background: online.includes(p._id) ? 'var(--green)' : undefined, color: online.includes(p._id) ? '#000' : undefined }}>{online.includes(p._id) ? 'online' : 'away'}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
