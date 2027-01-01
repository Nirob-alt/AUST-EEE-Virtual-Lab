
import React, { useState } from "react";
import "./CircuitSimulator.css";

function CircuitSimulator() {
  const [voltage, setVoltage] = useState(12);
  const [resistance, setResistance] = useState(100);
  const [result, setResult] = useState(null);

  const runSimulation = () => {
    const V = Number(voltage);
    const R = Number(resistance);

    if (V < 0 || R <= 0 || !Number.isFinite(V) || !Number.isFinite(R)) {
      alert("Please enter valid values!");
      return;
    }

    const current = V / R;
    const power = V * current;

    setResult({
      voltage: V,
      resistance: R,
      current: current,
      power: power
    });
  };

  return (
    <div className="simulator">
      <h2>DC Circuit Simulator</h2>
      <p>Ohm's Law Verification</p>

      <div className="sim-input">
        <label>Voltage (V)</label>
        <input
          type="number"
          value={voltage}
          onChange={(e) => setVoltage(e.target.value)}
        />

        <label>Resistance (Ω)</label>
        <input
          type="number"
          value={resistance}
          onChange={(e) => setResistance(e.target.value)}
        />

        <button onClick={runSimulation}>
          Run Simulation
        </button>
      </div>

      {result && (
        <div className="sim-result">
          <h3>Simulation Results</h3>
          <p>Voltage: {result.voltage} V</p>
          <p>Resistance: {result.resistance} Ω</p>
          <p>Current: {result.current.toFixed(4)} A</p>
          <p>Power: {result.power.toFixed(4)} W</p>
          <h4>Ohm's Law: V = IR</h4>
        </div>
      )}
    </div>
  );
}

export default CircuitSimulator;
