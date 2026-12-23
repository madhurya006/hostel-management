import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { alertError, api } from '../../api';
import { DataTable, FieldCard, PageTitle, ts } from '../../components/ui';
import { useApi } from '../../hooks';
import type { Course } from '../../types';

export function ManageCourses() {
  const { data, reload } = useApi<Course[]>('/admin/courses');
  async function del(id: number) {
    if (!confirm('Do you want to delete')) return;
    try { await api(`/admin/courses/${id}`, { method: 'DELETE' }); alert('Record has been deleted'); reload(); } catch (e) { alertError(e); }
  }
  return (
    <>
      <PageTitle title="Course Management" />
      <div className="container-fluid">
        <div className="row">
          <div className="col-12">
            <div className="card">
              <div className="card-body">
                <Link to="/admin/add-courses"><button type="button" className="btn btn-block btn-md btn-success">Add New Course Details</button></Link>
                <hr />
                <div className="table-responsive">
                  <DataTable headers={['#', 'Course Full Name', 'Shortform', 'Course Code', 'Published On', 'Actions']}
                    rows={(data ?? []).map((c, i) => ({
                      key: c.id,
                      cells: [i + 1, c.full_name, c.short_name, c.code, ts(c.created_at), (
                        <>
                          <Link to={`/admin/edit-courses/${c.id}`} title="Edit"><i className="icon-note" /></Link>&nbsp;&nbsp;
                          <a href="#" title="Delete" onClick={(e) => { e.preventDefault(); del(c.id); }}><i className="icon-close" style={{ color: 'red' }} /></a>
                        </>
                      )],
                    }))} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

/** add-courses.php (no id) and edit-courses.php (with id). */
export function CourseForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const existing = useApi<Course>(id ? `/admin/courses/${id}` : null);
  const blank = { code: '', full_name: '', short_name: '' };
  const [f, setF] = useState(blank);
  const initial = existing.data ? { code: existing.data.code, full_name: existing.data.full_name, short_name: existing.data.short_name } : blank;
  useEffect(() => { if (existing.data) setF(initial); }, [existing.data]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (k: keyof typeof blank) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      if (id) {
        await api(`/admin/courses/${id}`, { method: 'PUT', body: f });
        alert('Selected course has been updated');
        navigate('/admin/manage-courses');
      } else {
        await api('/admin/courses', { method: 'POST', body: f });
        alert('Course has been added successfully');
        setF(blank);
      }
    } catch (err) { alertError(err); }
  }

  return (
    <>
      <PageTitle title={id ? 'Edit Courses' : 'Add Courses'} />
      <div className="container-fluid">
        <form onSubmit={onSubmit} onReset={(e) => { e.preventDefault(); setF(initial); }}>
          <div className="row">
            <FieldCard title="Course Code"><input type="text" placeholder="Enter Course Code" className="form-control" value={f.code} onChange={set('code')} required /></FieldCard>
            <FieldCard title="Course Full Name"><input type="text" placeholder="Enter Course Name" className="form-control" value={f.full_name} onChange={set('full_name')} required /></FieldCard>
            <FieldCard title="Course Shortform"><input type="text" placeholder="Example: BIT, MIT" className="form-control" value={f.short_name} onChange={set('short_name')} required /></FieldCard>
          </div>
          <div className="form-actions">
            <div className="text-center">
              <button type="submit" className="btn btn-success">{id ? 'Update' : 'Insert'}</button>{' '}
              <button type="reset" className="btn btn-danger">Reset</button>
            </div>
          </div>
        </form>
      </div>
    </>
  );
}
