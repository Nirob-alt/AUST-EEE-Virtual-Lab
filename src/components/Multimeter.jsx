
import solveCircuit from "./circuitSolver";
import React, { useState, useEffect } from "react";
import "./Multimeter.css";

function Multimeter() {
  const [mode, setMode] = useState("DCV");
  const [value, setValue] = useState("0.000");
  const [status, setStatus] = useState("Ready");
  const [circuit, setCircuit] = useState({
  components: [],
  wires: [],
  voltage: 0,
  powerOn: false
});

  const [activeProbe, setActiveProbe] = useState(null);
  const [redPoint, setRedPoint] = useState(null);
  const [blackPoint, setBlackPoint] = useState(null);

  useEffect(() => {
    const handleHole = (event) => {
      const point = event.detail;

      if (activeProbe === "red") {
        setRedPoint(point);
        setStatus("Red probe connected");
        setActiveProbe(null);
      }

      if (activeProbe === "black") {
        setBlackPoint(point);
        setStatus("Black probe connected");
        setActiveProbe(null);
      }
    };

    window.addEventListener("breadboard-hole-selected", handleHole);

    return () => {
      window.removeEventListener("breadboard-hole-selected", handleHole);
    };
  }, [activeProbe]);

  
  const measure = () => {
  if (!redPoint || !blackPoint) {
    setStatus("Connect both probes first");
    return;
  }

  if (mode !== "DCV") {
    setStatus("Only DC Voltage is available now");
    setValue("----");
    return;
  }

  if (!measurement.success) {
    setStatus(measurement.message || "Circuit error");
    setValue("----");
    return;
  }

  const redVoltage = measurement.getNodeVoltage(redPoint);
  const blackVoltage = measurement.getNodeVoltage(blackPoint);

  if (redVoltage === undefined || blackVoltage === undefined) {
    setStatus("Probe point is not connected to the circuit");
    setValue("----");
    return;
  }

  const result = redVoltage - blackVoltage;

  setValue(result.toFixed(3) + " V");
  setStatus("Measurement successful");
};

  useEffect(() => {
  const updateCircuit = (event) => {
    setCircuit(event.detail);
  };

  window.addEventListener("circuit-updated", updateCircuit);

  return () => {
    window.removeEventListener("circuit-updated", updateCircuit);
  };
}, []);

console.log("Received Circuit Data:", circuit);
const measurement = solveCircuit(
  circuit.components,
  circuit.wires,
  circuit.voltage,
  circuit.powerOn
);


console.log("Solver Result:", measurement);
  return (
    <section className="multimeter">
      <h2>Digital Multimeter</h2>

      <div className="meter-body">
        <div className="meter-screen">
          <small>{mode}</small>
          <h1>{value}</h1>
          <span>{status}</span>
        </div>

        <div className="meter-controls">
          <label>Select Measurement</label>

          <select value={mode} onChange={e => setMode(e.target.value)}>
            <option value="DCV">DC Voltage (V)</option>
            <option value="DCA">DC Current (A)</option>
            <option value="OHM">Resistance (Ω)</option>
            <option value="CONT">Continuity</option>
            <option value="ACV">AC Voltage (V)</option>
          </select>

          <button onClick={measure}>Measure</button>

          <button onClick={() => setActiveProbe("red")}>
            Connect Red Probe
          </button>

          <button onClick={() => setActiveProbe("black")}>
            Connect Black Probe
          </button>

          <p>Red: {redPoint ? `Row ${redPoint.row + 1}, Hole ${redPoint.col + 1}` : "Not connected"}</p>

          <p>Black: {blackPoint ? `Row ${blackPoint.row + 1}, Hole ${blackPoint.col + 1}` : "Not connected"}</p>
        </div>

        <div className="meter-probes">
          <div className="probe red-probe">RED PROBE (+)</div>
          <div className="probe black-probe">BLACK PROBE (-)</div>
        </div>
      </div>
    </section>
  );
}

export default Multimeter;
