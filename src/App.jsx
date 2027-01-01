import Multimeter from "./components/Multimeter";
import Breadboard from "./components/Breadboard";
import CircuitSimulator from "./components/CircuitSimulator";
import CircuitBuilder from "./components/CircuitBuilder";
import { useState } from "react";
import "./index.css";

const experiments = [
  {
    no: "01",
    name: "Verification of Ohm's Law",
    category: "DC Circuit",
    description: "Study the relationship between voltage, current and resistance.",
    icon: "⚡",
  },
  {
    no: "02",
    name: "Verification of KVL",
    category: "DC Circuit",
    description: "Verify Kirchhoff's Voltage Law in an electrical circuit.",
    icon: "🔌",
  },
  {
    no: "03",
    name: "Verification of KCL",
    category: "DC Circuit",
    description: "Verify Kirchhoff's Current Law at a circuit node.",
    icon: "🔋",
  },
  {
    no: "04",
    name: "Series Circuit Analysis",
    category: "Circuit Analysis",
    description: "Explore voltage and current in series circuits.",
    icon: "📊",
  },
  {
    no: "05",
    name: "Parallel Circuit Analysis",
    category: "Circuit Analysis",
    description: "Study current distribution in parallel circuits.",
    icon: "🔧",
  },
  {
    no: "06",
    name: "AC Circuit Analysis",
    category: "AC Circuit",
    description: "Explore AC voltage, current and waveforms.",
    icon: "〰️",
  },
];

function App() {
  const [selectedExperiment, setSelectedExperiment] = useState(null);

if (selectedExperiment) {
  return (
    <div className="main-content">

      <button
        className="practice-button"
        onClick={() => setSelectedExperiment(null)}
        style={{ width: "150px", marginBottom: "25px" }}
      >
        ← Back to Dashboard
      </button>

      <section className="welcome">
        <span className="tag">EEE 1242 · VIRTUAL LAB</span>

        <h1>{selectedExperiment.name}</h1>

        <p>{selectedExperiment.description}</p>
      </section>

      {selectedExperiment.no === "01" ? (
        <OhmsLawLab />
      ) : (
        <section className="ohm-lab">
          <h2>{selectedExperiment.name}</h2>
          <p>
            This experiment is under development.
            It will be available soon.
          </p>
        </section>
      )}

    </div>
  );
}

  return (
    <div className="app">

      <aside className="sidebar">
        <h2 className="logo">⚡ EEE Virtual Lab</h2>
        <p className="subtitle">AUST CSE · EEE 1242</p>

        <nav>
          <a className="active" href="#dashboard">▦ Dashboard</a>
          <a href="#experiments">⚗ Experiments</a>
          <a href="#simulator">⌘ Circuit Simulator</a>
          <a href="#reports">▤ Lab Reports</a>
          <a href="#about">ⓘ About Lab</a>
        </nav>

        <div className="sidebar-bottom">
          <p>Developed by</p>
          <strong>Nirob Paul</strong>
          <small>AUST CSE Student</small>
        </div>
      </aside>

      <main className="main-content" id="dashboard">

        <header className="topbar">
          <div>
            <h3>Virtual Laboratory</h3>
            <p>Electrical & Electronic Engineering</p>
          </div>
          <span className="status">● Online Lab</span>
        </header>

        <section className="welcome">
          <span className="tag">AUST · EEE 1242</span>
          <h1>Welcome to EEE Virtual Lab</h1>
          <p>
            Learn, experiment and simulate electrical circuits
            in an interactive virtual laboratory.
          </p>
          <a href="#experiments" className="start-button">
            Explore Experiments →
          </a>
        </section>

        <section className="stats">
          <div className="stat-card">
            <span>⚗</span>
            <h2>06</h2>
            <p>Experiments Listed</p>
          </div>
          <div className="stat-card">
            <span>⌘</span>
            <h2>01</h2>
            <p>Virtual Simulator</p>
          </div>
          <div className="stat-card">
            <span>📄</span>
            <h2>00</h2>
            <p>Reports Created</p>
          </div>
        </section>

        <section className="experiment-section" id="experiments">
          <div className="section-heading">
            <div>
              <h2>Laboratory Experiments</h2>
              <p>Select an experiment to start practicing.</p>
            </div>
            <span className="view-all">EEE 1242</span>
          </div>

          <div className="experiment-grid">
            {experiments.map((exp) => (
              <article className="experiment-card" key={exp.no}>
                <div className="card-top">
                  <span className="experiment-icon">{exp.icon}</span>
                  <span className="experiment-no">{exp.no}</span>
                </div>

                <span className="category">{exp.category}</span>
                <h3>{exp.name}</h3>
                <p>{exp.description}</p>

                <button
                  className="practice-button"
                  onClick={() => setSelectedExperiment(exp)}
                >
                  Practice Now →
                </button>
              </article>
            ))}
          </div>
        </section>

        <OhmsLawLab />
        <CircuitBuilder />
         <CircuitSimulator />
         <Breadboard />
         <Multimeter />
        <footer id="about">
          <p>EEE Virtual Lab · Developed by Nirob Paul</p>
          <p>AUST CSE | Learning Through Simulation</p>
        </footer>

      </main>
    </div>
  );
}


function OhmsLawLab() {
  const [voltage, setVoltage] = useState(10);
  const [resistance, setResistance] = useState(5);

  const current = voltage / resistance;

  return (
    <section className="ohm-lab" id="simulator">
      <h2>Ohm's Law Virtual Experiment</h2>

      <p>Experiment: V = I × R</p>

      <div className="lab-controls">

        <div>
          <label>Voltage (V)</label>
          <input
            type="number"
            min="0"
            value={voltage}
            onChange={(e) =>
              setVoltage(Math.max(0, Number(e.target.value)))
            }
          />
        </div>

        <div>
          <label>Resistance (Ω)</label>
          <input
            type="number"
            min="0.01"
            value={resistance}
            onChange={(e) =>
              setResistance(Math.max(0.01, Number(e.target.value)))
            }
          />
        </div>

      </div>

      <div className="circuit-display">
        <h3>Virtual Circuit</h3>

        <div className="circuit">
          <span>🔋 Battery</span>
          <span>──────</span>
          <span>〰️ Resistor</span>
        </div>

        <p>Voltage: {voltage} V</p>
        <p>Resistance: {resistance} Ω</p>
      </div>

      <div className="result-box">
        <h3>Simulation Result</h3>

        <h1>{current.toFixed(3)} A</h1>

        <p>Calculated Current (I = V / R)</p>
      </div>

    </section>
  );
}


export default App;
