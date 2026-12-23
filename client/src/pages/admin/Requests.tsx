import { alertError, api } from '../../api';
import { DataTable, PageTitle } from '../../components/ui';
import { useApi } from '../../hooks';
import type { Leave, Ticket } from '../../types';

function ListPage({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <>
      <PageTitle title={title} />
      <div className="container-fluid">
        <div className="row">
          <div className="col-12">
            <div className="card">
              <div className="card-body">
                <h6 className="card-subtitle">{subtitle}</h6>
                <div className="table-responsive">{children}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function useDelete(path: string, reload: () => void) {
  return async (id: number) => {
    if (!confirm('Do you want to delete?')) return;
    try { await api(`${path}/${id}`, { method: 'DELETE' }); alert('Record has been deleted'); reload(); } catch (e) { alertError(e); }
  };
}
const delIcon = (onClick: () => void) => (
  <a href="#" title="Delete Record" onClick={(e) => { e.preventDefault(); onClick(); }}><i className="icon-close" style={{ color: 'red' }} /></a>
);

/** view_leave_applications.php */
export function LeaveApplications() {
  const { data, reload } = useApi<Leave[]>('/admin/leaves');
  const del = useDelete('/admin/leaves', reload);
  const rows = [...(data ?? [])].sort((a, b) => a.id - b.id);
  return (
    <ListPage title="Student's Temporary Leave" subtitle="Displaying all students who have applied for temporary leave.">
      <DataTable headers={['#', 'Registration No.', 'Name', 'Leave From', 'Leave To', 'Reason', 'Actions']}
        rows={rows.map((l, i) => ({ key: l.id, cells: [i + 1, l.reg_no ?? '', l.student ?? '', l.leave_from, l.leave_to, l.reason, delIcon(() => del(l.id))] }))} />
    </ListPage>
  );
}

/** view_enquicompl.php, plus a Status column and a "mark as resolved" action for the warden */
export function EnquiriesComplaints() {
  const { data, reload } = useApi<Ticket[]>('/admin/tickets');
  const del = useDelete('/admin/tickets', reload);
  const resolve = async (t: Ticket) => {
    if (!confirm('Mark this as resolved?')) return;
    try {
      await api(`/admin/tickets/${t.id}`, { method: 'PATCH', body: { status: 'resolved', admin_response: t.admin_response ?? undefined } });
      reload();
    } catch (e) { alertError(e); }
  };
  const rows = [...(data ?? [])].sort((a, b) => a.id - b.id);
  return (
    <ListPage title="Enquiries and Complaints" subtitle="Displaying all enquiries and complaints.">
      <DataTable headers={['#', 'Registration No.', 'Type', 'Complaint Type', 'Description', 'Status', 'Actions']}
        rows={rows.map((t, i) => ({
          key: t.id,
          cells: [
            i + 1, t.reg_no ?? '', t.type, t.type === 'complaint' ? t.category : '', t.description,
            t.status === 'resolved' ? 'Resolved' : 'Pending',
            <>
              {t.status !== 'resolved' && (
                <><a href="#" title="Mark as Resolved" onClick={(e) => { e.preventDefault(); resolve(t); }}>
                  <i className="icon-check" style={{ color: 'green' }} />
                </a>{' '}&nbsp;</>
              )}
              {delIcon(() => del(t.id))}
            </>,
          ],
        }))} />
    </ListPage>
  );
}
