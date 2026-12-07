import { createContext, useState } from "react";

export const DoctorContext = createContext();

const DoctorContextProvider = ({ children }) => {
  const backendUrl = import.meta.env.VITE_BACKEND_URL || "http://localhost:4000";
  const [dToken, setDToken] = useState(localStorage.getItem("dToken") || "");

  return (
    <DoctorContext.Provider value={{ dToken, setDToken, backendUrl }}>
      {children}
    </DoctorContext.Provider>
  );
};

export default DoctorContextProvider;
