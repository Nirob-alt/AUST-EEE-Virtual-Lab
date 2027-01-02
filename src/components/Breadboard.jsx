
import React, { useState, useEffect } from "react";
import "./Breadboard.css";

const ROWS = 13;
const COLS = 30;

const GAP_X = 25;
const GAP_Y = 28;

const START_X = 120;
const START_Y = 80;

const BOARD_WIDTH = 900;
const BOARD_HEIGHT = 430;

const getPosition = (point) => {
  if (point.type === "terminal") {
    return point.terminal === "positive"
      ? { x: 900, y: START_Y }
      : { x: 900, y: START_Y + 12 * GAP_Y };
  }

  return {
    x: START_X + point.col * GAP_X,
    y: START_Y + point.row * GAP_Y
  };
};

function Breadboard() {
  const [components, setComponents] = useState([]);
  const [wires, setWires] = useState([]);
  const [selected, setSelected] = useState(null);

  const [wireColor, setWireColor] = useState("#dc2626");
  const [mode, setMode] = useState("component");
  const [wireStart, setWireStart] = useState(null);

  const [resistorValue, setResistorValue] = useState(1.0);
  const [voltage, setVoltage] = useState(12);
  const [powerOn, setPowerOn] = useState(false);

  // Live galvanometer readings
  const [galvanometerReadings, setGalvanometerReadings] = useState([]);

  const selectedComponent = components.find(
    item => item.id === selected
  );

  const selectedPotentiometer =
    selectedComponent?.type === "potentiometer"
      ? selectedComponent
      : null;

  const selectedGalvanometer =
    selectedComponent?.type === "galvanometer"
      ? selectedComponent
      : null;

  const getElectricalGroup = (row, col) => {
    if (row === 0) return "positive-rail";
    if (row === 12) return "negative-rail";

    if (row >= 1 && row <= 5) {
      return `upper-${col}`;
    }

    if (row >= 7 && row <= 11) {
      return `lower-${col}`;
    }

    return null;
  };

  const getBreadboardConnections = () => {
    const connections = [];

    for (let col = 0; col < COLS; col++) {
      for (let row = 1; row < 5; row++) {
        connections.push({
          id: `upper-${col}-${row}`,
          start: { type: "hole", row, col },
          end: { type: "hole", row: row + 1, col },
          color: "#888888",
          internal: true
        });
      }

      for (let row = 7; row < 11; row++) {
        connections.push({
          id: `lower-${col}-${row}`,
          start: { type: "hole", row, col },
          end: { type: "hole", row: row + 1, col },
          color: "#888888",
          internal: true
        });
      }

      if (col < COLS - 1) {
        connections.push({
          id: `positive-rail-${col}`,
          start: { type: "hole", row: 0, col },
          end: { type: "hole", row: 0, col: col + 1 },
          color: "red",
          internal: true
        });

        connections.push({
          id: `negative-rail-${col}`,
          start: { type: "hole", row: 12, col },
          end: { type: "hole", row: 12, col: col + 1 },
          color: "black",
          internal: true
        });
      }
    }

    connections.push({
      id: "positive-terminal-connection",
      start: { type: "terminal", terminal: "positive" },
      end: { type: "hole", row: 0, col: 0 },
      color: "red",
      internal: true
    });

    connections.push({
      id: "negative-terminal-connection",
      start: { type: "terminal", terminal: "negative" },
      end: { type: "hole", row: 12, col: 0 },
      color: "black",
      internal: true
    });

    return connections;
  };

  // Update circuit
  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent("circuit-updated", {
        detail: {
          components,
          wires: [...wires, ...getBreadboardConnections()],
          voltage,
          powerOn
        }
      })
    );
  }, [components, wires, voltage, powerOn]);

  // Receive galvanometer readings
  useEffect(() => {
    const handleGalvanometerUpdate = (event) => {
      setGalvanometerReadings(event.detail?.readings || []);
    };

    window.addEventListener(
      "galvanometer-updated",
      handleGalvanometerUpdate
    );

    return () => {
      window.removeEventListener(
        "galvanometer-updated",
        handleGalvanometerUpdate
      );
    };
  }, []);

  // Add resistor
  const addResistor = () => {
    const id = Date.now();

    setComponents(prev => [
      ...prev,
      {
        id,
        type: "resistor",
        value: resistorValue,
        start: null,
        end: null
      }
    ]);

    setSelected(id);
    setMode("component");
    setWireStart(null);
  };

  // Add potentiometer
  const addPotentiometer = () => {
    const id = Date.now();

    setComponents(prev => [
      ...prev,
      {
        id,
        type: "potentiometer",
        totalResistance: 10,
        position: 50,
        pins: []
      }
    ]);

    setSelected(id);
    setMode("component");
    setWireStart(null);
  };

  // Add galvanometer
  const addGalvanometer = () => {
    const id = Date.now();

    setComponents(prev => [
      ...prev,
      {
        id,
        type: "galvanometer",
        resistance: 100,
        fullScaleCurrent: 0.001,
        start: null,
        end: null
      }
    ]);

    setSelected(id);
    setMode("component");
    setWireStart(null);
  };

  // Add wire mode
  const addWire = () => {
    setMode("wire");
    setWireStart(null);
    setSelected(null);
  };

  const handleEndpoint = (point) => {
    if (mode !== "wire") return;

    if (!wireStart) {
      setWireStart(point);
      return;
    }

    const a = getPosition(wireStart);
    const b = getPosition(point);

    if (a.x === b.x && a.y === b.y) return;

    setWires(prev => [
      ...prev,
      {
        id: Date.now(),
        start: wireStart,
        end: point,
        color: wireColor
      }
    ]);

    setWireStart(null);
    setMode("component");
  };

  // Handle hole click
  const handleHoleClick = (row, col) => {
    const hole = {
      type: "hole",
      row,
      col
    };

    window.dispatchEvent(
      new CustomEvent("breadboard-hole-selected", {
        detail: { row, col }
      })
    );

    if (mode === "wire") {
      handleEndpoint(hole);
      return;
    }

    if (!selectedComponent) return;
    if (row === 6) return;

    const newGroup = getElectricalGroup(row, col);

    // Resistor terminals
    if (selectedComponent.type === "resistor") {
      setComponents(prev =>
        prev.map(item => {
          if (item.id !== selected) return item;

          if (!item.start) {
            return { ...item, start: hole };
          }

          if (!item.end) {
            const firstGroup = getElectricalGroup(
              item.start.row,
              item.start.col
            );

            if (firstGroup === newGroup) {
              alert("Choose a different electrical group!");
              return item;
            }

            return { ...item, end: hole };
          }

          return item;
        })
      );

      return;
    }

    // Galvanometer terminals
    if (selectedComponent.type === "galvanometer") {
      setComponents(prev =>
        prev.map(item => {
          if (item.id !== selected) return item;

          if (!item.start) {
            return { ...item, start: hole };
          }

          if (!item.end) {
            const firstGroup = getElectricalGroup(
              item.start.row,
              item.start.col
            );

            if (firstGroup === newGroup) {
              alert("Choose a different electrical group!");
              return item;
            }

            return { ...item, end: hole };
          }

          return item;
        })
      );

      return;
    }

    // Potentiometer pins
    if (selectedComponent.type === "potentiometer") {
      setComponents(prev =>
        prev.map(item => {
          if (item.id !== selected) return item;

          if (item.pins.length >= 3) return item;

          const existingGroups = item.pins.map(pin =>
            getElectricalGroup(pin.row, pin.col)
          );

          if (existingGroups.includes(newGroup)) {
            alert(
              "Potentiometer pins must use three different electrical groups!"
            );
            return item;
          }

          return {
            ...item,
            pins: [...item.pins, hole]
          };
        })
      );
    }
  };

  // Change potentiometer position
  const updatePotentiometer = (value) => {
    setComponents(prev =>
      prev.map(item =>
        item.id === selected && item.type === "potentiometer"
          ? { ...item, position: Number(value) }
          : item
      )
    );
  };

  // Delete selected component or wire
  const deleteSelected = () => {
    if (selected === null) return;

    setComponents(prev =>
      prev.filter(item => item.id !== selected)
    );

    setWires(prev =>
      prev.filter(item => item.id !== selected)
    );

    setSelected(null);
  };

  const cancelAction = () => {
    setMode("component");
    setWireStart(null);
    setSelected(null);
  };

  const renderHole = (row, col) => {
    const pos = getPosition({
      type: "hole",
      row,
      col
    });

    return (
      <g
        key={`${row}-${col}`}
        onClick={() => handleHoleClick(row, col)}
        style={{ cursor: "pointer" }}
      >
        <circle
          cx={pos.x}
          cy={pos.y}
          r="10"
          fill="transparent"
        />

        <circle
          cx={pos.x}
          cy={pos.y}
          r="5"
          fill="#292929"
          stroke="#777"
          strokeWidth="1"
          pointerEvents="none"
        />
      </g>
    );
  };

  return (
    <section className="breadboard-section" id="breadboard">

      <h2>Interactive Electronics Lab</h2>

      <p>
        Build and test your circuits using a realistic virtual breadboard.
      </p>

      {/* DC Power Supply */}

      <div className="power-supply">
        <div className="power-header">
          <h3>DC Power Supply</h3>

          <span className={powerOn ? "power-on" : "power-off"}>
            {powerOn ? "● OUTPUT ON" : "● OUTPUT OFF"}
          </span>
        </div>

        <div className="power-controls">
          <label>
            Output Voltage (V)

            <input
              type="number"
              min="0"
              max="30"
              step="0.1"
              value={voltage}
              onChange={e =>
                setVoltage(
                  Math.min(30, Math.max(0, Number(e.target.value)))
                )
              }
            />
          </label>

          <button
            className={powerOn ? "power-button off" : "power-button"}
            onClick={() => setPowerOn(prev => !prev)}
          >
            {powerOn ? "Turn OFF" : "Turn ON"}
          </button>
        </div>

        <div className="terminal-list">
          <button
            className="terminal positive"
            onClick={() =>
              handleEndpoint({
                type: "terminal",
                terminal: "positive"
              })
            }
          >
            + RED TERMINAL
          </button>

          <button
            className="terminal negative"
            onClick={() =>
              handleEndpoint({
                type: "terminal",
                terminal: "negative"
              })
            }
          >
            − BLACK TERMINAL
          </button>
        </div>

        <p className="power-note">
          {mode === "wire"
            ? "Select the first and second connection points."
            : "Select Add Wire to connect the power supply."}
        </p>
      </div>

      {/* Toolbar */}

      <div className="breadboard-toolbar">

        <label>
          Resistor (kΩ)

          <select
            value={resistorValue}
            onChange={e =>
              setResistorValue(Number(e.target.value))
            }
          >
            {Array.from({ length: 141 }, (_, i) => {
              const value = (i + 10) / 10;

              return (
                <option key={value} value={value}>
                  {value.toFixed(1)} kΩ
                </option>
              );
            })}
          </select>
        </label>

        <button onClick={addResistor}>
          + Add Resistor
        </button>

        <button onClick={addPotentiometer}>
          + Add Potentiometer
        </button>

        <button onClick={addGalvanometer}>
          + Add Galvanometer
        </button>

        <button onClick={addWire}>
          + Add Wire
        </button>

        <label>
          Wire Color

          <select
            value={wireColor}
            onChange={e => setWireColor(e.target.value)}
          >
            <option value="#dc2626">Red</option>
            <option value="#111827">Black</option>
            <option value="#2563eb">Blue</option>
          </select>
        </label>

        <button onClick={deleteSelected}>
          Delete Selected
        </button>

        <button onClick={cancelAction}>
          Cancel
        </button>
      </div>

      {/* Potentiometer controls */}

      {selectedPotentiometer && (
        <div className="potentiometer-controls">
          <h3>Potentiometer Settings</h3>

          <p>
            Total Resistance: {selectedPotentiometer.totalResistance} kΩ
          </p>

          <label>
            Wiper Position: {selectedPotentiometer.position}%

            <input
              type="range"
              min="0"
              max="100"
              step="1"
              value={selectedPotentiometer.position}
              onChange={e =>
                updatePotentiometer(e.target.value)
              }
            />
          </label>

          <p>
            Pin 1 → Pin 2:{" "}
            {(selectedPotentiometer.totalResistance *
              selectedPotentiometer.position / 100).toFixed(2)} kΩ
          </p>

          <p>
            Pin 2 → Pin 3:{" "}
            {(selectedPotentiometer.totalResistance *
              (100 - selectedPotentiometer.position) / 100).toFixed(2)} kΩ
          </p>
        </div>
      )}

      {/* Galvanometer settings */}

      {selectedGalvanometer && (() => {
        const reading = galvanometerReadings.find(
          r => r.id === selectedGalvanometer.id
        );

        return (
          <div className="potentiometer-controls">
            <h3>Galvanometer Settings</h3>

            <p>
              Coil Resistance: {selectedGalvanometer.resistance} Ω
            </p>

            <p>
              Full Scale Current:{" "}
              {(selectedGalvanometer.fullScaleCurrent * 1000).toFixed(2)} mA
            </p>

            <p>
              Current Reading:{" "}
              {reading
                ? `${reading.currentMilliAmp.toFixed(3)} mA`
                : "0.000 mA"}
            </p>

            <p>
              Deflection:{" "}
              {reading
                ? `${reading.deflectionAngle.toFixed(1)}°`
                : "0.0°"}
            </p>

            <p style={{
              color: reading?.overRange ? "#dc2626" : "#16a34a",
              fontWeight: "bold"
            }}>
              {reading?.overRange ? "OVERLOAD!" : "NORMAL"}
            </p>

            <p>
              Terminal 1:{" "}
              {selectedGalvanometer.start
                ? `Row ${selectedGalvanometer.start.row}, Column ${selectedGalvanometer.start.col}`
                : "Not connected"}
            </p>

            <p>
              Terminal 2:{" "}
              {selectedGalvanometer.end
                ? `Row ${selectedGalvanometer.end.row}, Column ${selectedGalvanometer.end.col}`
                : "Not connected"}
            </p>
          </div>
        );
      })()}

      {/* Status */}

      <p className="breadboard-status">
        {mode === "wire"
          ? wireStart
            ? "Now select the second connection point."
            : "Select the first connection point."
          : selectedPotentiometer
            ? `Select ${3 - selectedPotentiometer.pins.length} more holes for Potentiometer pins.`
            : selectedGalvanometer
              ? !selectedGalvanometer.start
                ? "Select the first Galvanometer terminal."
                : !selectedGalvanometer.end
                  ? "Select the second Galvanometer terminal."
                  : "Galvanometer terminals selected."
              : selectedComponent?.type === "resistor"
                ? "Select two different holes for resistor legs."
                : "Select a component or add a new one."}
      </p>

      {/* Breadboard */}

      <div className="breadboard-scroll">
        <svg
          className="breadboard"
          viewBox="0 0 960 500"
          style={{
            display: "block",
            width: "1100px",
            minWidth: "1100px",
            maxWidth: "none",
            height: "auto"
          }}
        >
          <rect
            x="30"
            y="35"
            width={BOARD_WIDTH}
            height={BOARD_HEIGHT}
            rx="18"
            fill="#f0eee7"
            stroke="#c4bfb2"
            strokeWidth="3"
          />

          <rect
            x="45"
            y="48"
            width="870"
            height="400"
            rx="12"
            fill="#f8f7f1"
            stroke="#dedbd1"
          />

          {/* Positive rail */}

          <rect
            x="85"
            y="62"
            width="790"
            height="38"
            rx="8"
            fill="#f1e9df"
          />

          <line
            x1="95"
            y1="80"
            x2="875"
            y2="80"
            stroke="#dc2626"
            strokeWidth="2"
            strokeDasharray="5 4"
          />

          <text x="58" y="85" fontSize="18" fontWeight="bold" fill="#dc2626">
            +
          </text>

          {/* Negative rail */}

          <rect
            x="85"
            y="390"
            width="790"
            height="38"
            rx="8"
            fill="#e9e9e9"
          />

          <line
            x1="95"
            y1="408"
            x2="875"
            y2="408"
            stroke="#222"
            strokeWidth="2"
            strokeDasharray="5 4"
          />

          <text x="58" y="414" fontSize="18" fontWeight="bold" fill="#222">
            −
          </text>

          {/* Column numbers */}

          {Array.from({ length: COLS }).map((_, col) => (
            <g key={`number-${col}`}>
              <text
                x={START_X + col * GAP_X}
                y="120"
                textAnchor="middle"
                fontSize="11"
                fill="#555"
              >
                {col + 1}
              </text>

              <text
                x={START_X + col * GAP_X}
                y="365"
                textAnchor="middle"
                fontSize="11"
                fill="#555"
              >
                {col + 1}
              </text>
            </g>
          ))}

          {/* Row labels */}

          {["A", "B", "C", "D", "E"].map((letter, i) => (
            <text
              key={letter}
              x="88"
              y={START_Y + (i + 1) * GAP_Y + 5}
              fontSize="13"
              fontWeight="bold"
              textAnchor="middle"
              fill="#555"
            >
              {letter}
            </text>
          ))}

          {["F", "G", "H", "I", "J"].map((letter, i) => (
            <text
              key={letter}
              x="88"
              y={START_Y + (i + 7) * GAP_Y + 5}
              fontSize="13"
              fontWeight="bold"
              textAnchor="middle"
              fill="#555"
            >
              {letter}
            </text>
          ))}

          {/* Center gap */}

          <rect
            x="85"
            y={START_Y + 5 * GAP_Y + 8}
            width="790"
            height="45"
            rx="5"
            fill="#dedbd2"
          />

          <text
            x="480"
            y={START_Y + 6 * GAP_Y + 5}
            textAnchor="middle"
            fontSize="12"
            fill="#888"
          >
            CENTER GAP
          </text>

          {/* Holes */}

          {Array.from({ length: COLS }).map((_, col) => (
            <React.Fragment key={`rails-${col}`}>
              {renderHole(0, col)}
              {renderHole(12, col)}
            </React.Fragment>
          ))}

          {Array.from({ length: 5 }).map((_, i) => (
            <React.Fragment key={`holes-${i}`}>
              {Array.from({ length: COLS }).map((_, col) => (
                <React.Fragment key={`${i}-${col}`}>
                  {renderHole(i + 1, col)}
                  {renderHole(i + 7, col)}
                </React.Fragment>
              ))}
            </React.Fragment>
          ))}

          {/* Power terminals */}

          <circle
            cx="900"
            cy={START_Y}
            r="13"
            fill="#dc2626"
            stroke="white"
            strokeWidth="3"
            onClick={() =>
              handleEndpoint({
                type: "terminal",
                terminal: "positive"
              })
            }
            style={{ cursor: "pointer" }}
          />

          <circle
            cx="900"
            cy={START_Y + 12 * GAP_Y}
            r="13"
            fill="#111827"
            stroke="white"
            strokeWidth="3"
            onClick={() =>
              handleEndpoint({
                type: "terminal",
                terminal: "negative"
              })
            }
            style={{ cursor: "pointer" }}
          />

          {/* Resistors */}

          {components.map(item => {
            if (
              item.type !== "resistor" ||
              !item.start ||
              !item.end
            ) return null;

            const a = getPosition(item.start);
            const b = getPosition(item.end);

            return (
              <g
                key={item.id}
                onClick={() => setSelected(item.id)}
                style={{ cursor: "pointer" }}
              >
                <line
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={selected === item.id ? "#eab308" : "#b45309"}
                  strokeWidth="9"
                  strokeLinecap="round"
                />

                <text
                  x={(a.x + b.x) / 2}
                  y={(a.y + b.y) / 2 - 12}
                  fill="#111"
                  fontSize="12"
                  textAnchor="middle"
                  pointerEvents="none"
                >
                  {Number(item.value).toFixed(1)} kΩ
                </text>
              </g>
            );
          })}

          {/* Potentiometers */}

          {components.map(item => {
            if (
              item.type !== "potentiometer" ||
              item.pins.length !== 3
            ) return null;

            const p1 = getPosition(item.pins[0]);
            const p2 = getPosition(item.pins[1]);
            const p3 = getPosition(item.pins[2]);

            const centerX = (p1.x + p2.x + p3.x) / 3;
            const centerY = (p1.y + p2.y + p3.y) / 3;

            return (
              <g
                key={item.id}
                onClick={() => setSelected(item.id)}
                style={{ cursor: "pointer" }}
              >
                <line
                  x1={p1.x}
                  y1={p1.y}
                  x2={centerX}
                  y2={centerY}
                  stroke="#64748b"
                  strokeWidth="5"
                />

                <line
                  x1={p2.x}
                  y1={p2.y}
                  x2={centerX}
                  y2={centerY}
                  stroke="#64748b"
                  strokeWidth="5"
                />

                <line
                  x1={p3.x}
                  y1={p3.y}
                  x2={centerX}
                  y2={centerY}
                  stroke="#64748b"
                  strokeWidth="5"
                />

                <circle
                  cx={centerX}
                  cy={centerY}
                  r="18"
                  fill="#2563eb"
                  stroke={selected === item.id ? "#eab308" : "#1e3a8a"}
                  strokeWidth="4"
                />

                <text
                  x={centerX}
                  y={centerY + 4}
                  fill="white"
                  fontSize="10"
                  fontWeight="bold"
                  textAnchor="middle"
                >
                  POT
                </text>

                {[p1, p2, p3].map((pin, index) => {
                  const selectedPin = item.pins[index];

                  return (
                    <g
                      key={index}
                      style={{ cursor: "crosshair" }}
                      onClick={(e) => {
                        e.stopPropagation();

                        window.dispatchEvent(
                          new CustomEvent("breadboard-hole-selected", {
                            detail: {
                              row: selectedPin.row,
                              col: selectedPin.col
                            }
                          })
                        );
                      }}
                    >
                      <circle
                        cx={pin.x}
                        cy={pin.y}
                        r="13"
                        fill="transparent"
                      />

                      <circle
                        cx={pin.x}
                        cy={pin.y}
                        r="8"
                        fill={index === 1 ? "#16a34a" : "#2563eb"}
                        stroke="white"
                        strokeWidth="2"
                        pointerEvents="none"
                      />

                      <text
                        x={pin.x}
                        y={pin.y - 13}
                        fill="#111"
                        fontSize="11"
                        textAnchor="middle"
                        fontWeight="bold"
                        pointerEvents="none"
                      >
                        {index + 1}
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          })}

          {/* Galvanometers with live needle */}

          {components.map(item => {
            if (
              item.type !== "galvanometer" ||
              !item.start ||
              !item.end
            ) return null;

            const a = getPosition(item.start);
            const b = getPosition(item.end);

            const centerX = (a.x + b.x) / 2;
            const centerY = (a.y + b.y) / 2;

            const reading = galvanometerReadings.find(
              r => r.id === item.id
            );

            const angle = reading?.deflectionAngle ?? 0;
            const radians = (angle - 90) * Math.PI / 180;

            const needleLength = 20;

            const needleX =
              centerX + Math.cos(radians) * needleLength;

            const needleY =
              centerY + 8 + Math.sin(radians) * needleLength;

            return (
              <g
                key={item.id}
                onClick={() => setSelected(item.id)}
                style={{ cursor: "pointer" }}
              >
                <line
                  x1={a.x}
                  y1={a.y}
                  x2={centerX - 28}
                  y2={centerY}
                  stroke="#64748b"
                  strokeWidth="5"
                />

                <line
                  x1={centerX + 28}
                  y1={centerY}
                  x2={b.x}
                  y2={b.y}
                  stroke="#64748b"
                  strokeWidth="5"
                />

                <circle
                  cx={centerX}
                  cy={centerY}
                  r="29"
                  fill="#f8fafc"
                  stroke={selected === item.id ? "#eab308" : "#334155"}
                  strokeWidth="4"
                />

                <path
                  d={`M ${centerX - 18} ${centerY + 12} A 22 22 0 0 1 ${centerX + 18} ${centerY + 12}`}
                  fill="none"
                  stroke="#334155"
                  strokeWidth="2"
                />

                {/* Scale markings */}

                {[-90, -45, 0, 45, 90].map(degree => {
                  const tickRadians = (degree - 90) * Math.PI / 180;

                  const x1 = centerX + Math.cos(tickRadians) * 19;
                  const y1 = centerY + 8 + Math.sin(tickRadians) * 19;

                  const x2 = centerX + Math.cos(tickRadians) * 24;
                  const y2 = centerY + 8 + Math.sin(tickRadians) * 24;

                  return (
                    <line
                      key={degree}
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke="#334155"
                      strokeWidth="1.5"
                    />
                  );
                })}

                {/* Needle */}

                <line
                  x1={centerX}
                  y1={centerY + 8}
                  x2={needleX}
                  y2={needleY}
                  stroke={reading?.overRange ? "#dc2626" : "#dc2626"}
                  strokeWidth="3"
                  strokeLinecap="round"
                  style={{
                    transition: "all 0.2s ease"
                  }}
                />

                <circle
                  cx={centerX}
                  cy={centerY + 8}
                  r="4"
                  fill="#dc2626"
                />

                <text
                  x={centerX}
                  y={centerY + 43}
                  textAnchor="middle"
                  fontSize="11"
                  fill="#111"
                  fontWeight="bold"
                >
                  G
                </text>

                <text
                  x={centerX}
                  y={centerY - 36}
                  textAnchor="middle"
                  fontSize="10"
                  fill="#111"
                >
                  Galvanometer
                </text>

                <text
                  x={centerX}
                  y={centerY + 57}
                  textAnchor="middle"
                  fontSize="10"
                  fill={reading?.overRange ? "#dc2626" : "#166534"}
                  fontWeight="bold"
                >
                  {reading
                    ? `${reading.currentMilliAmp.toFixed(2)} mA`
                    : "0.00 mA"}
                </text>

                {reading?.overRange && (
                  <text
                    x={centerX}
                    y={centerY + 69}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#dc2626"
                    fontWeight="bold"
                  >
                    OVERLOAD
                  </text>
                )}
              </g>
            );
          })}

          {/* Jumper wires */}

          {wires.map(item => {
            const a = getPosition(item.start);
            const b = getPosition(item.end);

            return (
              <g
                key={item.id}
                onClick={() => setSelected(item.id)}
                style={{ cursor: "pointer" }}
              >
                <line
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={item.color}
                  strokeWidth={selected === item.id ? 8 : 5}
                  strokeLinecap="round"
                />
              </g>
            );
          })}

        </svg>
      </div>

      {/* Instructions */}

      <div className="breadboard-instructions">
        <h3>How to use the Breadboard</h3>

        <ol>
          <li>Rows A-E are connected vertically in each column.</li>
          <li>Rows F-J are connected vertically in each column.</li>
          <li>The upper and lower groups are separated by the center gap.</li>
          <li>The red rail is positive and the black rail is negative.</li>
          <li>Add a resistor and select two different electrical groups.</li>
          <li>Add a potentiometer and select three different electrical groups.</li>
          <li>Add a galvanometer and select two different electrical groups.</li>
          <li>Select Add Wire, then select two connection points.</li>
          <li>Turn ON the power supply to energize the circuit.</li>
        </ol>
      </div>

    </section>
  );
}

export default Breadboard;
