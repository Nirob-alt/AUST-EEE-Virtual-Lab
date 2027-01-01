
import { useState } from "react";

export default function CircuitBuilder() {
  const [components, setComponents] = useState([]);
  const [selected, setSelected] = useState(null);
  const [voltage, setVoltage] = useState(12);
  const [running, setRunning] = useState(false);

  const addComponent = (type) => {
    const newItem = {
      id: Date.now() + Math.random(),
      type,
      value:
        type === "Battery" ? 12 :
        type === "Resistor" ? 100 :
        0
    };

    setComponents((prev) => [...prev, newItem]);
    setSelected(newItem.id);
    setRunning(false);
  };

  const updateValue = (value) => {
    setComponents((prev) =>
      prev.map((item) =>
        item.id === selected
          ? { ...item, value: Number(value) }
          : item
      )
    );
    setRunning(false);
  };

  const removeComponent = () => {
    setComponents((prev) =>
      prev.filter((item) => item.id !== selected)
    );
    setSelected(null);
    setRunning(false);
  };

  const resistors = components.filter(
    (item) => item.type === "Resistor"
  );

  const totalResistance = resistors.reduce(
    (sum, item) => sum + Math.max(0, item.value),
    0
  );

  const current =
    totalResistance > 0 ? voltage / totalResistance : 0;

  const selectedItem = components.find(
    (item) => item.id === selected
  );

  const symbols = {
    Battery: "🔋",
    Resistor: "〰️",
    Ammeter: "Ⓐ",
    Voltmeter: "Ⓥ"
  };

  return (
    <div className="circuit-builder">

      <div className="builder-header">
        <div>
          <span className="builder-tag">EEE 1242 · SIMULATOR</span>
          <h2>Virtual Circuit Builder</h2>
          <p>Build and analyze a basic DC circuit.</p>
        </div>

        <button
          className="reset-btn"
          onClick={() => {
            setComponents([]);
            setSelected(null);
            setRunning(false);
          }}
        >
          Reset Circuit
        </button>
      </div>

      <div className="builder-layout">

        <aside className="component-panel">
          <h3>Components</h3>
          <p>Add components to your board.</p>

          {Object.keys(symbols).map((type) => (
            <button
              key={type}
              className="component-btn"
              onClick={() => addComponent(type)}
            >
              <span>{symbols[type]}</span>
              {type}
              <span>+</span>
            </button>
          ))}
        </aside>

        <section className="board-section">
          <div className="board-heading">
            <h3>Circuit Board</h3>
            <span>{components.length} Components</span>
          </div>

          <div className="circuit-board">
            {components.length === 0 ? (
              <div className="empty-board">
                <span>⚡</span>
                <h3>Your circuit board is empty</h3>
                <p>Select components from the left panel.</p>
              </div>
            ) : (
              <div className="component-grid">
                {components.map((item) => (
                  <button
                    key={item.id}
                    className={
                      "placed-component " +
                      (selected === item.id ? "chosen" : "")
                    }
                    onClick={() => setSelected(item.id)}
                  >
                    <span className="component-symbol">
                      {symbols[item.type]}
                    </span>
                    <strong>{item.type}</strong>
                    <small>
                      {item.type === "Resistor"
                        ? `${item.value} Ω`
                        : item.type === "Battery"
                        ? `${item.value} V`
                        : "Instrument"}
                    </small>
                  </button>
                ))}
              </div>
            )}
          </div>

          {selectedItem && (
            <div className="editor-panel">
              <h3>Edit Component: {selectedItem.type}</h3>

              {(selectedItem.type === "Resistor" ||
                selectedItem.type === "Battery") && (
                <label>
                  {selectedItem.type === "Resistor"
                    ? "Resistance (Ω)"
                    : "Voltage (V)"}

                  <input
                    type="number"
                    min="0"
                    value={selectedItem.value}
                    onChange={(e) => updateValue(e.target.value)}
                  />
                </label>
              )}

              <button
                className="delete-btn"
                onClick={removeComponent}
              >
                Delete Component
              </button>
            </div>
          )}
        </section>

      </div>

      <section className="simulation-panel">
        <h3>Simulation Settings</h3>

        <label>
          Supply Voltage (V)
          <input
            type="number"
            min="0"
            value={voltage}
            onChange={(e) => {
              setVoltage(Math.max(0, Number(e.target.value)));
              setRunning(false);
            }}
          />
        </label>

        <button
          className="run-btn"
          onClick={() => setRunning(true)}
        >
          ▶ Run Simulation
        </button>

        {running && (
          <div className="simulation-result">
            <h3>Simulation Results</h3>

            {resistors.length === 0 ? (
              <p>Add at least one resistor to calculate current.</p>
            ) : (
              <>
                <div className="result-grid">
                  <div>
                    <small>Total Resistance</small>
                    <strong>{totalResistance.toFixed(2)} Ω</strong>
                  </div>

                  <div>
                    <small>Circuit Current</small>
                    <strong>{current.toFixed(4)} A</strong>
                  </div>

                  <div>
                    <small>Supply Voltage</small>
                    <strong>{voltage.toFixed(2)} V</strong>
                  </div>
                </div>

                <p className="calculation-note">
                  Series resistor assumption:
                  I = V / R = {voltage} / {totalResistance}
                </p>
              </>
            )}
          </div>
        )}

        <p className="model-note">
          Model: Ideal DC source with series resistors.
          Instruments are currently visual components;
          their electrical connections are not simulated yet.
        </p>
      </section>

    </div>
  );
}
