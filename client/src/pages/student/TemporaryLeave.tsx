import { useState } from 'react';
import { alertError, api } from '../../api';
import { FieldCard, PageTitle } from '../../components/ui';
import { useApi } from '../../hooks';

const empty = { reason: '', leave_from: '', leave_to: '' };

export default function StudentTemporaryLeave() {
  const me = useApi<{ reg_no: string }>('/student/profile');
  const [f, setF] = useState(empty);
  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api('/student/leaves', { method: 'POST', body: f });
      alert('Leave application submitted successfully!');
      setF(empty);
    } catch (err) { alertError(err); }
  }

  return (
    <>
      <PageTitle title="Temporary Leave Application Form" />
      <div className="container-fluid">
        <form onSubmit={onSubmit} onReset={() => setF(empty)}>
          <div className="row">
            {/* the registration number now comes from the signed-in account */}
            <FieldCard title="Registration Number" group="form-group mb-4"><input type="text" className="form-control" value={me.data?.reg_no ?? ''} readOnly /></FieldCard>
            <FieldCard title="Reason" group="form-group mb-4"><input type="text" className="form-control" value={f.reason} onChange={set('reason')} required /></FieldCard>
            <FieldCard title="Leave From"><input type="date" className="form-control" value={f.leave_from} onChange={set('leave_from')} required /></FieldCard>
            <FieldCard title="Leave To"><input type="date" className="form-control" value={f.leave_to} onChange={set('leave_to')} required /></FieldCard>
          </div>
          <div className="form-actions">
            <div className="text-center">
              <button type="submit" className="btn btn-success">Submit</button>{' '}
              <button type="reset" className="btn btn-dark">Reset</button>
            </div>
          </div>
        </form>
      </div>
    </>
  );
}
