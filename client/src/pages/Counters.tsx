import { Feather } from '../components/ui';
import type { Counts } from '../types';

/** The card-group of counters at the top of both dashboards. */
export function Counters({ counts, courses }: { counts?: Counts; courses?: boolean }) {
  const c = counts ?? { students: 0, rooms: 0, booked: 0, courses: 0 };
  return (
    <div className="card-group">
      <div className="card border-right">
        <div className="card-body">
          <div className="d-flex d-lg-flex d-md-block align-items-center">
            <div>
              <div className="d-inline-flex align-items-center">
                <h2 className="text-dark mb-1 font-weight-medium">{c.students}</h2>
              </div>
              <h6 className="text-muted font-weight-normal mb-0 w-100 text-truncate">Registered Students</h6>
            </div>
            <div className="ml-auto mt-md-3 mt-lg-0">
              <span className="opacity-7 text-muted"><Feather name="user-plus" /></span>
            </div>
          </div>
        </div>
      </div>
      <div className="card border-right">
        <div className="card-body">
          <div className="d-flex d-lg-flex d-md-block align-items-center">
            <div>
              <h2 className="text-dark mb-1 w-100 text-truncate font-weight-medium">{c.rooms}</h2>
              <h6 className="text-muted font-weight-normal mb-0 w-100 text-truncate">Total Rooms</h6>
            </div>
            <div className="ml-auto mt-md-3 mt-lg-0">
              <span className="opacity-7 text-muted"><Feather name="grid" /></span>
            </div>
          </div>
        </div>
      </div>
      <div className="card border-right">
        <div className="card-body">
          <div className="d-flex d-lg-flex d-md-block align-items-center">
            <div>
              <div className="d-inline-flex align-items-center">
                <h2 className="text-dark mb-1 font-weight-medium">{c.booked}</h2>
              </div>
              <h6 className="text-muted font-weight-normal mb-0 w-100 text-truncate">Booked Rooms</h6>
            </div>
            <div className="ml-auto mt-md-3 mt-lg-0">
              <span className="opacity-7 text-muted"><Feather name="book-open" /></span>
            </div>
          </div>
        </div>
      </div>
      {courses && (
        <div className="card">
          <div className="card-body">
            <div className="d-flex d-lg-flex d-md-block align-items-center">
              <div>
                <h2 className="text-dark mb-1 font-weight-medium">{c.courses}</h2>
                <h6 className="text-muted font-weight-normal mb-0 w-100 text-truncate">Featured Courses</h6>
              </div>
              <div className="ml-auto mt-md-3 mt-lg-0">
                <span className="opacity-7 text-muted"><Feather name="globe" /></span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
