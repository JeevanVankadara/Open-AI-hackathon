import { Link } from 'react-router';
import Icon from './icon.component';

const PageTitle = ({ backTo, children }) => (
  <div className="flex items-center gap-2 py-3">
    {backTo && (
      <Link to={backTo} aria-label="Back" className="-ml-3 flex size-11 items-center justify-center rounded-xl">
        <Icon name="back" />
      </Link>
    )}
    <h1 className="text-xl font-semibold">{children}</h1>
  </div>
);

export default PageTitle;
