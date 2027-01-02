
import solveCircuit, { measureResistance } from "./circuitSolver";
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

  // Listen for breadboard hole selection
  useEffect(() => {
    const handleHole = (event) => {
      const point = event.detail;

      if (activeProbe === "red") {
        setRedPoint(point);
        setStatus("Red probe connected");
        setActiveProbe(null);
      } else if (activeProbe === "black") {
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

  // Receive circuit updates
  useEffect(() => {
    const updateCircuit = (event) => {
      setCircuit(event.detail);
    };

    window.addEventListener("circuit-updated", updateCircuit);

    return () => {
      window.removeEventListener("circuit-updated", updateCircuit);
    };
  }, []);

  const ammeterConnection =
    mode === "DCA" && redPoint && blackPoint
      ? { start: redPoint, end: blackPoint }
      : null;

  // Main circuit measurement
  const measurement = solveCircuit(
    circuit.components,
    circuit.wires,
    circuit.voltage,
    circuit.powerOn,
    ammeterConnection
  );

  // Send galvanometer readings to Breadboard
  useEffect(() => {
    const result = solveCircuit(
      circuit.components,
      circuit.wires,
      circuit.voltage,
      circuit.powerOn
    );

    window.dispatchEvent(
      new CustomEvent("galvanometer-updated", {
        detail: {
          success: result.success,
          readings: result.success
            ? result.galvanometerReadings || []
            : []
        }
      })
    );
  }, [circuit]);

  const measure = () => {
    if (!redPoint || !blackPoint) {
      setStatus("Connect both probes first");
      setValue("----");
      return;
    }

    // Resistance measurement
    if (mode === "OHM") {
      if (circuit.powerOn) {
        setStatus("Turn OFF power supply before measuring resistance");
        setValue("----");
        return;
      }

      const result = measureResistance(
        circuit.components,
        circuit.wires,
        redPoint,
        blackPoint
      );

      if (!result.success) {
        setStatus(result.message || "Open circuit");
        setValue("OL");
        return;
      }

      const resistance = result.resistance;

      if (resistance >= 1000000) {
        setValue((resistance / 1000000).toFixed(3) + " MΩ");
      } else if (resistance >= 1000) {
        setValue((resistance / 1000).toFixed(3) + " kΩ");
      } else {
        setValue(resistance.toFixed(3) + " Ω");
      }

      setStatus("Resistance measurement successful");
      return;
    }

    // DCV and DCA require a valid powered circuit
    if (!measurement.success) {
      setStatus(measurement.message || "Circuit error");
      setValue("----");
      return;
    }

    // DC Voltage
    if (mode === "DCV") {
      const redVoltage = measurement.getNodeVoltage(redPoint);
      const blackVoltage = measurement.getNodeVoltage(blackPoint);

      if (
        redVoltage === undefined ||
        blackVoltage === undefined
      ) {
        setStatus("Probe point is not connected to the circuit");
        setValue("----");
        return;
      }

      const result = redVoltage - blackVoltage;

      setValue(result.toFixed(3) + " V");
      setStatus("Measurement successful");
      return;
    }

    // DC Current
    if (mode === "DCA") {
      if (measurement.ammeterCurrent === undefined) {
        setStatus("Current measurement unavailable");
        setValue("----");
        return;
      }

      const current = measurement.ammeterCurrent;

      if (Math.abs(current) < 1) {
        setValue((current * 1000).toFixed(3) + " mA");
      } else {
        setValue(current.toFixed(3) + " A");
      }

      setStatus("Current measurement successful");
      return;
    }

    setStatus("This measurement mode is not available yet");
    setValue("----");
  };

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

          <select
            value={mode}
            onChange={(e) => {
              setMode(e.target.value);
              setValue("0.000");
              setStatus("Ready");
            }}
          >
            <option value="DCV">DC Voltage (V)</option>
            <option value="DCA">DC Current (A)</option>
            <option value="OHM">Resistance (Ω)</option>
            <option value="CONT">Continuity</option>
            <option value="ACV">AC Voltage (V)</option>
          </select>

          <button onClick={measure}>Measure</button>

          <button
            onClick={() => {
              setActiveProbe("red");
              setStatus("Select a hole for Red Probe");
            }}
          >
            Connect Red Probe
          </button>

          <button
            onClick={() => {
              setActiveProbe("black");
              setStatus("Select a hole for Black Probe");
            }}
          >
            Connect Black Probe
          </button>

          <p>
            Red:{" "}
            {redPoint
              ? `Row ${redPoint.row + 1}, Hole ${redPoint.col + 1}`
              : "Not connected"}
          </p>

          <p>
            Black:{" "}
            {blackPoint
              ? `Row ${blackPoint.row + 1}, Hole ${blackPoint.col + 1}`
              : "Not connected"}
          </p>

          {mode === "DCA" && (
            <p>
              <strong>DCA:</strong> Disconnect one circuit connection
              first, then connect the probes across the two open ends.
            </p>
          )}

          {mode === "OHM" && (
            <p>
              <strong>OHM:</strong> Turn OFF the power supply.
              Connect the probes to both ends of the resistor.
            </p>
          )}
        </div>

        <div className="meter-probes">
          <div className="probe red-probe">
            RED PROBE (+)
          </div>

          <div className="probe black-probe">
            BLACK PROBE (-)
          </div>
        </div>
      </div>
    </section>
  );
}

export default Multimeter;
