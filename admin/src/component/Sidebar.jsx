import { NavLink } from "react-router-dom";
import { useContext } from "react";
import { AdminContext } from "../context/AdminContext.jsx";

const Sidebar = () => {
  const { aToken } = useContext(AdminContext);

  return (
    <div className="w-56 min-h-screen border-r bg-white p-4 text-sm">
      {aToken && (
        <ul className="space-y-1">
          <li>
            <NavLink to="/admin-dashboard" className={({isActive}) => `block px-3 py-2 rounded ${isActive ? "bg-blue-100 text-blue-600" : ""}`}>Dashboard</NavLink>
          </li>
          <li>
            <NavLink to="/all-appointments" className={({isActive}) => `block px-3 py-2 rounded ${isActive ? "bg-blue-100 text-blue-600" : ""}`}>Appointments</NavLink>
          </li>
          <li>
            <NavLink to="/add-doctor" className={({isActive}) => `block px-3 py-2 rounded ${isActive ? "bg-blue-100 text-blue-600" : ""}`}>Add Doctor</NavLink>
          </li>
          <li>
            <NavLink to="/doctor-list" className={({isActive}) => `block px-3 py-2 rounded ${isActive ? "bg-blue-100 text-blue-600" : ""}`}>Doctors List</NavLink>
          </li>
        </ul>
      )}
      {!aToken && (
        <ul className="space-y-1">
          <li>
            <NavLink to="/doctor-dashboard" className={({isActive}) => `block px-3 py-2 rounded ${isActive ? "bg-blue-100 text-blue-600" : ""}`}>Dashboard</NavLink>
          </li>
          <li>
            <NavLink to="/doctor-appointments" className={({isActive}) => `block px-3 py-2 rounded ${isActive ? "bg-blue-100 text-blue-600" : ""}`}>Appointments</NavLink>
          </li>
          <li>
            <NavLink to="/doctor-profile" className={({isActive}) => `block px-3 py-2 rounded ${isActive ? "bg-blue-100 text-blue-600" : ""}`}>Profile</NavLink>
          </li>
        </ul>
      )}
    </div>
  );
};

export default Sidebar;
