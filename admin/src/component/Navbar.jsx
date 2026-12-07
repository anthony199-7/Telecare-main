import { useContext } from "react";
import { AdminContext } from "../context/AdminContext.jsx";
import { DoctorContext } from "../context/DoctorContext.jsx";
import { useNavigate } from "react-router-dom";

const Navbar = () => {
  const { aToken, setAToken } = useContext(AdminContext);
  const { dToken, setDToken } = useContext(DoctorContext);
  const navigate = useNavigate();

  const logout = () => {
    if (aToken) {
      setAToken("");
      localStorage.removeItem("aToken");
    }
    if (dToken) {
      setDToken("");
      localStorage.removeItem("dToken");
    }
    navigate("/");
  };

  return (
    <div className="flex items-center justify-between px-6 py-3 border-b bg-white">
      <div className="flex items-center gap-2">
        <span className="text-xl font-bold text-blue-600">Telecare</span>
        <span className="text-xs border rounded-full px-2 py-0.5">
          {aToken ? "Admin" : "Doctor"}
        </span>
      </div>
      <button onClick={logout} className="bg-blue-600 text-white text-sm px-6 py-1.5 rounded-full">
        Logout
      </button>
    </div>
  );
};

export default Navbar;
