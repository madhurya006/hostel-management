import { useAuth } from '../../auth';
import { Greeting, PageTitle } from '../../components/ui';
import { useApi } from '../../hooks';
import type { Counts } from '../../types';
import { Counters } from '../Counters';

export default function StudentDashboard() {
  const { user } = useAuth();
  const { data } = useApi<{ counts: Counts }>('/student/dashboard');
  return (
    <>
      <PageTitle><Greeting name={user!.name.split(' ')[0]} /></PageTitle>
      <div className="container-fluid">
        <Counters counts={data?.counts} />
      </div>
    </>
  );
}
