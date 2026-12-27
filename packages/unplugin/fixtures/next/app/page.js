import _ from 'lodash';
import Client from './client.tsx';
import { result } from '../src/result.ts';

export default function Page() {
  return (
    <main>
      <pre>{JSON.stringify({ ...result(), jsx: _.isEqual([1], [1]) })}</pre>
      <Client />
    </main>
  );
}
