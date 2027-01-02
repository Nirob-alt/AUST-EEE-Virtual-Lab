
import { Link, useParams } from "react-router-dom";
import experiments from "../data/experiments";
import "./ExperimentPage.css";

function ExperimentPage() {
  const { id } = useParams();

  const experiment = experiments.find((item) => item.id === id);

  if (!experiment) {
    return (
      <div className="experiment-not-found">
        <h2>Experiment Not Found</h2>
        <Link to="/">Back to Home</Link>
      </div>
    );
  }

  // Experiment 01 will remain empty for now
  if (experiment.id === "01") {
    return (
      <div className="empty-experiment-page">
        <Link to="/" className="back-link">← Back to Experiments</Link>
      </div>
    );
  }

  return (
    <div className="experiment-page">

      <header className="experiment-header">
        <Link to="/" className="back-link">
          ← All Experiments
        </Link>

        <span>EXPERIMENT {experiment.id}</span>
        <h1>{experiment.name}</h1>
        <p>{experiment.description}</p>
      </header>

      <main className="experiment-content">

        <section className="experiment-info">
          <h2>Experiment Details</h2>
          <p>
            Experiment content will be added here.
          </p>
        </section>

        <section className="experiment-info">
          <h2>Objective</h2>
          <p>To be added.</p>
        </section>

        <section className="experiment-info">
          <h2>Theory</h2>
          <p>To be added.</p>
        </section>

        <section className="experiment-info">
          <h2>Required Equipment</h2>
          <p>To be added.</p>
        </section>

        <section className="experiment-info">
          <h2>Circuit Diagram & Simulation</h2>
          <p>To be added.</p>
        </section>

        <section className="experiment-info">
          <h2>Observation Table</h2>
          <p>To be added.</p>
        </section>

        <section className="experiment-info">
          <h2>Calculation</h2>
          <p>To be added.</p>
        </section>

        <section className="experiment-info">
          <h2>Result & Discussion</h2>
          <p>To be added.</p>
        </section>

      </main>
    </div>
  );
}

export default ExperimentPage;
