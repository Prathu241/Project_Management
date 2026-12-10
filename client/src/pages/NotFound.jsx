import { Link } from 'react-router-dom';
import { Blank } from '../components/ui';
import { AlertIcon } from '@primer/octicons-react';

export default function NotFound({ message = "This page doesn't exist." }) {
  return <Blank icon={AlertIcon} title="Nothing here" action={<Link className="btn" to="/">Back to dashboard</Link>}>{message}</Blank>;
}
