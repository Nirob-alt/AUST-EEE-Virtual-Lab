
import { Link } from "react-router-dom";
import experiments from "../data/experiments";
import "./Home.css";

console.log("Experiments:", experiments);
console.log("Total Experiments:", experiments.length);
function Home() {
  return (
    <div className="home-container">

      <header className="home-header">
        <div className="home-logo">EEE VIRTUAL LAB</div>
        <p>AUST | Department of Computer Science and Engineering</p>
      </header>

      <section className="home-hero">
        <span className="hero-tag">AUST EEE 1242</span>
        <h1>Electrical Engineering Virtual Lab</h1>
        <p>
          Explore electrical circuits, perform experiments
          and understand fundamental electrical principles.
        </p>
      </section>

      <section className="experiments-section">
        <div className="section-heading">
          <h2>Experiments</h2>
          <p>Select an experiment to get started.</p>
        </div>

        <h2>Total Experiments: {experiments.length}</h2>
        <div className="experiment-grid">
          {experiments.map((experiment) => (
            <Link
              to={`/experiment/${experiment.id}`}
              className="experiment-card"
              key={experiment.id}
            >
              <div className="experiment-number">
                EXPERIMENT {experiment.id}
              </div>

              <h3>{experiment.name}</h3>

              <p>{experiment.description}</p>

              <div className="experiment-footer">
                <span>{experiment.category}</span>
                <span className="card-arrow">→</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <footer className="home-footer">
        <p>© 2027 AUST EEE Virtual Lab | Developed by Nirob Paul</p>
      </footer>

    </div>
  );
}

export default Home;
