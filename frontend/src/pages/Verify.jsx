import { useContext, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AppContext } from "../context/AppContext.jsx";
import axios from "axios";

// Stripe return: /verify?success=true&appointmentId=xxx
const Verify = () => {
  const [params] = useSearchParams();
  const { backendUrl, token } = useContext(AppContext);
  const navigate = useNavigate();

  useEffect(() => {
    const verify = async () => {
      try {
        const { data } = await axios.post(
          backendUrl + "/api/user/verifyStripe",
          {
            success: params.get("success"),
            appointmentId: params.get("appointmentId"),
          },
          { headers: { token } }
        );
        navigate("/my-appointments");
      } catch (e) {
        navigate("/my-appointments");
      }
    };
    if (token) verify();
  }, [token]);

  return <div className="py-10 text-center">Verifying payment...</div>;
};

export default Verify;
