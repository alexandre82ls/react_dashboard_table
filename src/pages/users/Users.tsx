import DataTable from "../../components/dataTable/DataTable";
import "./Users.scss";
import { dataUsers } from '../../data';

const Users = () => {

  return (
    <div className="parent">
      <div className="div2">
        <DataTable rows={dataUsers} />
      </div>
    </div>
  );
};

export default Users;
