import { PageTitle, ts } from '../../components/ui';
import { useApi } from '../../hooks';

interface Log { user_id: number; ip: string; email: string; created_at: string }

export default function StudentLogActivity() {
  const { data } = useApi<Log[]>('/student/logins');
  return (
    <>
      <PageTitle title="My Log Activities" />
      <div className="container-fluid">
        <div className="row">
          <div className="col-12">
            <div className="card">
              <div className="card-body">
                <div className="table-responsive">
                  <table className="table table-hover">
                    <thead className="thead-dark">
                      <tr>
                        <th scope="col">#</th><th scope="col">User ID</th><th scope="col">IP</th><th scope="col">Email</th>
                        <th scope="col">City</th><th scope="col">Country</th><th scope="col">Logged In Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(data ?? []).map((l, i) => (
                        <tr key={i}>
                          <td>{i + 1}</td><td>{l.user_id}</td><td>{l.ip}</td><td>{l.email}</td><td></td><td></td><td>{ts(l.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
