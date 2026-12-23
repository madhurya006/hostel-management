import { useAuth } from '../../auth';
import { DataTable, Greeting, PageTitle, ts } from '../../components/ui';
import { useApi } from '../../hooks';
import type { Counts } from '../../types';
import { Counters } from '../Counters';

export default function AdminDashboard() {
  const { user } = useAuth();
  const dash = useApi<{ counts: Counts }>('/admin/dashboard');
  const logs = useApi<{ id: number; email: string; created_at: string }[]>('/admin/logins');
  return (
    <>
      <PageTitle><Greeting name={user!.name} admin /></PageTitle>
      <div className="container-fluid">
        <Counters counts={dash.data?.counts} courses />
        <div className="col-12">
          <div className="card">
            <div className="card-body">
              <div className="table-responsive">
                <DataTable className="table table-striped table-bordered no-wrap" dark={false}
                  headers={['#', "Student's Email", 'Last Activity']}
                  rows={(logs.data ?? []).map((l, i) => ({ key: l.id, cells: [i + 1, l.email, ts(l.created_at)] }))} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
