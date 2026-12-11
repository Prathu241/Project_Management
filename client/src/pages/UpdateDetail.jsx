import { useParams, Link } from 'react-router-dom';
import { ArrowLeftIcon } from '@primer/octicons-react';
import { useFetch } from '../lib/useFetch';
import { useAuth } from '../lib/auth';
import { Spinner, ErrorBox } from '../components/ui';
import UpdateCard from '../components/UpdateCard';
import Comments from '../components/Comments';
import { isAdmin } from '../lib/utils';

export default function UpdateDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { data, loading, error, setData } = useFetch(`/updates/${id}`);
  if (loading) return <Spinner />;
  return (
    <div className="container-md">
      <Link to="/updates" className="row small mb-3"><ArrowLeftIcon /> All updates</Link>
      <ErrorBox error={error} />
      {data && <>
        <UpdateCard u={data} onChange={setData} canReview={isAdmin(user) || user.role === 'guide'} />
        <hr />
        <Comments entityType="update" entityId={data._id} />
      </>}
    </div>
  );
}
