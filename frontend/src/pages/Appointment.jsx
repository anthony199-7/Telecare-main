import { useContext, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { AppContext } from "../context/AppContext.jsx";

//  Create Doctor Appointment Page
const Appointment = () => {
  const { docId } = useParams();
  const { doctors, currencySymbol, backendUrl, token } = useContext(AppContext);
  const navigate = useNavigate();

  const [docInfo, setDocInfo] = useState(null);
  const [docSlots, setDocSlots] = useState([]); // 7 days x slots
  const [slotIndex, setSlotIndex] = useState(0);
  const [slotTime, setSlotTime] = useState("");

  const daysOfWeek = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

  useEffect(() => {
    setDocInfo(doctors.find((d) => d._id === docId));
  }, [doctors, docId]);

  // Generate slots for next 7 days
  useEffect(() => {
    if (!docInfo) return;
    setDocSlots([]);
    const today = new Date();
    const slotsPerDay = [];
    for (let i = 0; i < 7; i++) {
      const curr = new Date(today);
      curr.setDate(today.getDate() + i);
      const end = new Date(curr);
      end.setHours(21, 0, 0, 0);
      if (i === 0) {
        curr.setHours(Math.max(curr.getHours() + 1, 10));
        curr.setMinutes(curr.getMinutes() > 30 ? 30 : 0);
      } else {
        curr.setHours(10, 0, 0, 0);
      }
      const daySlots = [];
      while (curr < end) {
        const formatted = curr.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
        // skip already booked
        const dateKey = `${curr.getDate()}_${curr.getMonth() + 1}_${curr.getFullYear()}`;
        const booked = docInfo.slots_booked?.[dateKey] || [];
        if (!booked.includes(formatted)) {
          daySlots.push({ datetime: new Date(curr), time: formatted });
        }
        curr.setMinutes(curr.getMinutes() + 30);
      }
      slotsPerDay.push(daySlots);
    }
    setDocSlots(slotsPerDay);
  }, [docInfo]);

  const bookAppointment = async () => {
    if (!token) {
      alert("Please login to book appointment");
      return navigate("/login");
    }
    if (!slotTime) return alert("Please select a time slot");
    try {
      const selectedSlot = docSlots[slotIndex]?.find(
        (slot) => slot.time === slotTime,
      );
      if (!selectedSlot) return alert("Please select a valid time slot");
      const date = selectedSlot.datetime;
      const slotDate = `${date.getDate()}_${date.getMonth() + 1}_${date.getFullYear()}`;
      const { data } = await axios.post(
        backendUrl + "/api/user/book-appointment",
        { docId, slotDate, slotTime },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (data.success) {
        alert("Appointment booked!");
        navigate("/my-appointments");
      } else alert(data.message);
    } catch (e) {
      alert(e.response?.data?.message || e.message);
    }
  };

  if (!docInfo) return <div className="py-8">Loading doctor...</div>;

  return (
    <div>
      {/* Doctor header */}
      <div className="flex flex-col sm:flex-row gap-4 mt-4">
        <img src={docInfo.image} alt={docInfo.name} className="w-56 rounded-lg bg-blue-50 object-cover" />
        <div className="border rounded-lg p-6 flex-1">
          <p className="text-2xl font-semibold">{docInfo.name}</p>
          <p className="text-sm text-gray-500 mt-1">{docInfo.degree} - {docInfo.speciality}</p>
          <p className="text-sm mt-1">Experience: {docInfo.experience}</p>
          <p className="mt-3 font-medium">About:</p>
          <p className="text-sm text-gray-600">{docInfo.about}</p>
          <p className="mt-2">Appointment fee: <b>{currencySymbol}{docInfo.fees}</b></p>
        </div>
      </div>

      {/* Slots */}
      <div className="mt-6">
        <p className="font-medium">Booking slots</p>
        <div className="flex gap-3 mt-3 overflow-x-auto">
          {docSlots.map((daySlots, i) => (
            <div
              key={i}
              onClick={() => { setSlotIndex(i); setSlotTime(""); }}
              className={`min-w-16 text-center rounded-full px-3 py-4 cursor-pointer border ${slotIndex === i ? "bg-blue-600 text-white" : ""}`}
            >
              <p>{daySlots[0] ? daysOfWeek[daySlots[0].datetime.getDay()] : "—"}</p>
              <p>{daySlots[0] ? daySlots[0].datetime.getDate() : ""}</p>
            </div>
          ))}
        </div>
        <div className="flex gap-2 mt-3 flex-wrap">
          {docSlots[slotIndex]?.map((s, i) => (
            <button
              key={i}
              onClick={() => setSlotTime(s.time)}
              className={`border rounded-full px-4 py-1 text-sm ${s.time === slotTime ? "bg-blue-600 text-white" : ""}`}
            >
              {s.time}
            </button>
          ))}
        </div>
        <button onClick={bookAppointment} className="bg-blue-600 text-white px-10 py-2.5 rounded-full mt-4">
          Book an appointment
        </button>
      </div>
    </div>
  );
};

export default Appointment;
