import { useContext, useState } from "react";
import { AdminContext } from "../context/AdminContext.jsx";
import { DoctorContext } from "../context/DoctorContext.jsx";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const Login = () => {
  const [state, setState] = useState("Admin"); // Admin | Doctor
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { setAToken, backendUrl } = useContext(AdminContext);
  const { setDToken } = useContext(DoctorContext);
  const navigate = useNavigate();

  const onSubmit = async (e) => {
    e.preventDefault();
    try {
      if (state === "Admin") {
        const { data } = await axios.post(backendUrl + "/api/admin/login", { email, password });
        if (data.success) {
          localStorage.setItem("aToken", data.token);
          setAToken(data.token);
          navigate("/add-doctor");
        } else alert(data.message);
      } else {
        const { data } = await axios.post(backendUrl + "/api/doctor/login", { email, password });
        if (data.success) {
          localStorage.setItem("dToken", data.token);
          setDToken(data.token);
          navigate("/doctor-dashboard");
        } else alert(data.message);
      }
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <form onSubmit={onSubmit} className="min-h-[80vh] flex items-center justify-center">
      <div className="border shadow-lg rounded-xl p-8 w-96">
        <p className="text-2xl font-semibold text-center">{state} Login</p>
        <div className="mt-4 text-sm">
          <p>Email</p>
          <input value={email} onChange={(e)=>setEmail(e.target.value)} className="border rounded w-full p-2 mt-1" type="email" required />
          <p className="mt-3">Password</p>
          <input value={password} onChange={(e)=>setPassword(e.target.value)} className="border rounded w-full p-2 mt-1" type="password" required />
        </div>
        <button className="bg-blue-600 text-white w-full py-2 rounded mt-4">Login</button>
        <p className="text-sm mt-3 text-center">
          {state === "Admin" ? "Doctor Login? " : "Admin Login? "}
          <span onClick={()=>setState(state==="Admin"?"Doctor":"Admin")} className="text-blue-600 underline cursor-pointer">
            Click here
          </span>
        </p>
      </div>
    </form>
  );
};

export default Login;
