import { useState, useEffect } from "react";

const MEETING_TYPES = [
  { id: 1, name: "Quick Chat", duration: 15, color: "#E8F5E9", accent: "#2E7D32", icon: "⚡" },
  { id: 2, name: "Strategy Session", duration: 30, color: "#E3F2FD", accent: "#1565C0", icon: "🎯" },
  { id: 3, name: "Deep Dive", duration: 60, color: "#FFF3E0", accent: "#E65100", icon: "🔬" },
];

const TIMES = [
  "9:00 AM","9:30 AM","10:00 AM","10:30 AM","11:00 AM","11:30 AM",
  "12:00 PM","12:30 PM","1:00 PM","1:30 PM","2:00 PM","2:30 PM",
  "3:00 PM","3:30 PM","4:00 PM","4:30 PM","5:00 PM",
];

const DAYS = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

function getDaysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate();
}
function getFirstDayOfMonth(year, month) {
  return new Date(year, month, 1).getDay();
}

export default function CalendlyClone() {
  const [step, setStep] = useState(0);
  const [selectedType, setSelectedType] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedTime, setSelectedTime] = useState(null);
  const [month, setMonth] = useState(new Date().getMonth());
  const [year, setYear] = useState(new Date().getFullYear());
  const [form, setForm] = useState({ name: "", email: "", notes: "" });
  const [bookedSlots, setBookedSlots] = useState({});
  const [animating, setAnimating] = useState(false);

  useEffect(() => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,700;1,9..40,400&family=Playfair+Display:wght@400;600;700&display=swap";
    document.head.appendChild(link);
    return () => document.head.removeChild(link);
  }, []);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const goStep = (s) => {
    setAnimating(true);
    setTimeout(() => { setStep(s); setAnimating(false); }, 200);
  };

  const handleBook = () => {
    const key = selectedDate.toDateString();
    setBookedSlots(prev => ({ ...prev, [key]: [...(prev[key] || []), selectedTime] }));
    goStep(4);
  };

  const availableTimes = TIMES.filter(t => {
    if (!selectedDate) return true;
    const key = selectedDate.toDateString();
    return !(bookedSlots[key] || []).includes(t);
  });

  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);
  const calendarDays = [];
  for (let i = 0; i < firstDay; i++) calendarDays.push(null);
  for (let i = 1; i <= daysInMonth; i++) calendarDays.push(i);

  const accent = selectedType ? MEETING_TYPES.find(m => m.id === selectedType)?.accent : "#1a1a1a";

  return (
    <div style={{ width: "100%", marginTop: 18, borderTop: "1px solid #eee", paddingTop: 18 }}>
      <div style={{
        width: "100%",
        background: "#fff",
        borderRadius: 20,
        boxShadow: "0 1px 3px rgba(0,0,0,.04), 0 20px 60px rgba(0,0,0,.07)",
        overflow: "hidden",
        display: "flex",
        flexDirection: window.innerWidth < 900 ? "column" : "row",
        minHeight: 540,
      }}>
        <div style={{
          width: window.innerWidth < 900 ? "100%" : 260,
          minWidth: window.innerWidth < 900 ? "100%" : 260,
          background: "#1a1a1a",
          color: "#fff",
          padding: "36px 28px",
          display: "flex",
          flexDirection: "column",
          gap: 20,
        }}>
          <div style={{
            width: 52, height: 52, borderRadius: "50%",
            background: "linear-gradient(135deg, #ff6b35, #f7c948)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 22, fontWeight: 700, color: "#1a1a1a",
            fontFamily: "'Playfair Display', serif",
          }}>H</div>
          <div>
            <div style={{ fontSize: 12, letterSpacing: 2, textTransform: "uppercase", opacity: .5, marginBottom: 6 }}>Booking with</div>
            <div style={{ fontSize: 22, fontWeight: 700, fontFamily: "'Playfair Display', serif" }}>Hudson</div>
            <div style={{ fontSize: 13, opacity: .5, marginTop: 2 }}>Learn2Surf San Diego</div>
          </div>
          <div style={{ width: "100%", height: 1, background: "rgba(255,255,255,.1)" }} />
          {selectedType && (
            <div style={{ opacity: animating ? 0 : 1, transition: "opacity .2s" }}>
              <div style={{ fontSize: 11, letterSpacing: 1.5, textTransform: "uppercase", opacity: .4, marginBottom: 8 }}>Selected</div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                <span style={{ fontSize: 18 }}>{MEETING_TYPES.find(m=>m.id===selectedType)?.icon}</span>
                <span style={{ fontWeight: 600, fontSize: 15 }}>{MEETING_TYPES.find(m=>m.id===selectedType)?.name}</span>
              </div>
              <div style={{ fontSize: 13, opacity: .5 }}>{MEETING_TYPES.find(m=>m.id===selectedType)?.duration} min</div>
              {selectedDate && <div style={{ marginTop: 12, fontSize: 14, opacity: .8 }}>📅 {MONTHS[selectedDate.getMonth()]} {selectedDate.getDate()}, {selectedDate.getFullYear()}</div>}
              {selectedTime && <div style={{ marginTop: 6, fontSize: 14, opacity: .8 }}>🕐 {selectedTime}</div>}
            </div>
          )}
          <div style={{ flex: 1 }} />
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            {[0,1,2,3].map(i => <div key={i} style={{ width: step >= i ? 28 : 10, height: 4, borderRadius: 2, background: step >= i ? "rgba(255,255,255,.7)" : "rgba(255,255,255,.15)", transition: "all .3s ease" }} />)}
          </div>
        </div>

        <div style={{ flex: 1, padding: "36px 40px", opacity: animating ? 0 : 1, transform: animating ? "translateY(8px)" : "translateY(0)", transition: "all .25s ease", overflow: "auto" }}>
          {step === 0 && <div><h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: 26, fontWeight: 600, margin: 0, marginBottom: 4 }}>Pick a lesson type</h2><p style={{ color: "#888", fontSize: 14, margin: 0, marginBottom: 28 }}>Choose what fits your needs.</p><div style={{ display: "flex", flexDirection: "column", gap: 14 }}>{MEETING_TYPES.map(mt => <button key={mt.id} onClick={() => { setSelectedType(mt.id); goStep(1); }} style={{ display: "flex", alignItems: "center", gap: 16, padding: "20px 22px", borderRadius: 14, border: "2px solid #eee", background: "#fff", cursor: "pointer", transition: "all .15s", textAlign: "left" }}><span style={{ fontSize: 30 }}>{mt.icon}</span><div style={{ flex: 1 }}><div style={{ fontWeight: 600, fontSize: 16, color: "#1a1a1a" }}>{mt.name}</div><div style={{ fontSize: 13, color: "#999", marginTop: 2 }}>{mt.duration} minutes</div></div><div style={{ fontSize: 20, color: "#ccc" }}>→</div></button>)}</div></div>}

          {step === 1 && <div><button onClick={() => goStep(0)} style={{ background: "none", border: "none", cursor: "pointer", color: "#999", fontSize: 13, padding: 0, marginBottom: 16 }}>← Back</button><h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: 26, fontWeight: 600, margin: 0, marginBottom: 4 }}>Choose a date</h2><p style={{ color: "#888", fontSize: 14, margin: 0, marginBottom: 24 }}>Select from available dates below.</p><div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}><button onClick={() => { if (month === 0) { setMonth(11); setYear(y=>y-1); } else setMonth(m=>m-1); }} style={{ background: "none", border: "1px solid #e0e0e0", borderRadius: 8, padding: "6px 12px", cursor: "pointer", fontSize: 14 }}>‹</button><span style={{ fontWeight: 600, fontSize: 16 }}>{MONTHS[month]} {year}</span><button onClick={() => { if (month === 11) { setMonth(0); setYear(y=>y+1); } else setMonth(m=>m+1); }} style={{ background: "none", border: "1px solid #e0e0e0", borderRadius: 8, padding: "6px 12px", cursor: "pointer", fontSize: 14 }}>›</button></div><div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 2, marginBottom: 4 }}>{DAYS.map(d => <div key={d} style={{ textAlign: "center", fontSize: 11, fontWeight: 600, color: "#aaa", padding: "4px 0", textTransform: "uppercase", letterSpacing: 1 }}>{d}</div>)}</div><div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 3 }}>{calendarDays.map((day, i) => { if (!day) return <div key={`e${i}`} />; const date = new Date(year, month, day); const isPast = date < today; const isWeekend = date.getDay() === 0 || date.getDay() === 6; const isSelected = selectedDate && selectedDate.toDateString() === date.toDateString(); const isToday = date.toDateString() === today.toDateString(); const disabled = isPast || isWeekend; return <button key={i} disabled={disabled} onClick={() => { setSelectedDate(date); setSelectedTime(null); goStep(2); }} style={{ width: "100%", aspectRatio: "1", borderRadius: 10, border: isSelected ? `2px solid ${accent}` : isToday ? "2px solid #ddd" : "1px solid transparent", background: isSelected ? accent : disabled ? "transparent" : "#fafafa", color: isSelected ? "#fff" : disabled ? "#ccc" : "#1a1a1a", fontWeight: isToday ? 700 : 500, fontSize: 14, cursor: disabled ? "default" : "pointer", transition: "all .15s", display: "flex", alignItems: "center", justifyContent: "center" }}>{day}</button>; })}</div></div>}

          {step === 2 && <div><button onClick={() => goStep(1)} style={{ background: "none", border: "none", cursor: "pointer", color: "#999", fontSize: 13, padding: 0, marginBottom: 16 }}>← Back</button><h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: 26, fontWeight: 600, margin: 0, marginBottom: 4 }}>Pick a time</h2><p style={{ color: "#888", fontSize: 14, margin: 0, marginBottom: 24 }}>{selectedDate && `${MONTHS[selectedDate.getMonth()]} ${selectedDate.getDate()}, ${selectedDate.getFullYear()}`} · {MEETING_TYPES.find(m=>m.id===selectedType)?.duration} min</p><div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>{availableTimes.map(t => <button key={t} onClick={() => { setSelectedTime(t); goStep(3); }} style={{ padding: "14px 8px", borderRadius: 10, border: `1.5px solid ${selectedTime === t ? accent : "#e8e8e8"}`, background: selectedTime === t ? accent : "#fff", color: selectedTime === t ? "#fff" : "#1a1a1a", fontWeight: 500, fontSize: 14, cursor: "pointer", transition: "all .15s" }}>{t}</button>)}</div></div>}

          {step === 3 && <div><button onClick={() => goStep(2)} style={{ background: "none", border: "none", cursor: "pointer", color: "#999", fontSize: 13, padding: 0, marginBottom: 16 }}>← Back</button><h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: 26, fontWeight: 600, margin: 0, marginBottom: 4 }}>Your details</h2><p style={{ color: "#888", fontSize: 14, margin: 0, marginBottom: 28 }}>Almost there — just need a few things.</p>{[{ label: "Name", key: "name", type: "text", placeholder: "Jane Smith" },{ label: "Email", key: "email", type: "email", placeholder: "jane@company.com" }].map(f => <div key={f.key} style={{ marginBottom: 20 }}><label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#666", marginBottom: 6, textTransform: "uppercase", letterSpacing: 1 }}>{f.label}</label><input type={f.type} value={form[f.key]} onChange={e => setForm(prev => ({ ...prev, [f.key]: e.target.value }))} placeholder={f.placeholder} style={{ width: "100%", padding: "12px 14px", borderRadius: 10, border: "1.5px solid #e0e0e0", fontSize: 15, outline: "none", transition: "border .15s", boxSizing: "border-box", fontFamily: "inherit" }} /></div>)}<div style={{ marginBottom: 28 }}><label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#666", marginBottom: 6, textTransform: "uppercase", letterSpacing: 1 }}>Notes (optional)</label><textarea value={form.notes} onChange={e => setForm(prev => ({ ...prev, notes: e.target.value }))} placeholder="Anything you'd like to discuss?" rows={3} style={{ width: "100%", padding: "12px 14px", borderRadius: 10, border: "1.5px solid #e0e0e0", fontSize: 15, outline: "none", resize: "vertical", fontFamily: "inherit", boxSizing: "border-box" }} /></div><button onClick={handleBook} disabled={!form.name || !form.email} style={{ width: "100%", padding: "16px", borderRadius: 12, border: "none", background: (!form.name || !form.email) ? "#ddd" : accent, color: "#fff", fontSize: 16, fontWeight: 600, cursor: (!form.name || !form.email) ? "default" : "pointer", transition: "all .15s", fontFamily: "inherit" }}>Confirm Booking</button></div>}

          {step === 4 && <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: 400, textAlign: "center" }}><div style={{ width: 72, height: 72, borderRadius: "50%", background: accent, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 36, marginBottom: 24 }}>✓</div><h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: 28, fontWeight: 600, margin: 0, marginBottom: 8 }}>You're booked!</h2><p style={{ color: "#888", fontSize: 15, margin: 0, marginBottom: 24, maxWidth: 320 }}>A confirmation has been sent to <strong style={{ color: "#1a1a1a" }}>{form.email}</strong></p><div style={{ background: "#fafafa", borderRadius: 14, padding: "20px 28px", textAlign: "left", width: "100%", maxWidth: 340 }}><div style={{ fontSize: 13, color: "#999", marginBottom: 12, textTransform: "uppercase", letterSpacing: 1 }}>Summary</div><div style={{ fontSize: 15, fontWeight: 600, marginBottom: 4 }}>{MEETING_TYPES.find(m=>m.id===selectedType)?.icon} {MEETING_TYPES.find(m=>m.id===selectedType)?.name}</div><div style={{ fontSize: 14, color: "#666" }}>{selectedDate && `${MONTHS[selectedDate.getMonth()]} ${selectedDate.getDate()}, ${selectedDate.getFullYear()}`}</div><div style={{ fontSize: 14, color: "#666" }}>{selectedTime} · {MEETING_TYPES.find(m=>m.id===selectedType)?.duration} min</div></div><button onClick={() => { setStep(0); setSelectedType(null); setSelectedDate(null); setSelectedTime(null); setForm({ name: "", email: "", notes: "" }); }} style={{ marginTop: 28, padding: "12px 28px", borderRadius: 10, border: "1.5px solid #ddd", background: "#fff", fontSize: 14, fontWeight: 500, cursor: "pointer", fontFamily: "inherit" }}>Book another</button></div>}
        </div>
      </div>
    </div>
  );
}
