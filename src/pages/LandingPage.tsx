import React from "react";
import { Link } from "react-router-dom";
import {
  ArrowForward,
  BarChart,
  FileDownloadOutlined,
  LayersOutlined,
  MapOutlined,
  PlaceOutlined,
  Tune,
} from "@mui/icons-material";
import styles from "./LandingPage.module.scss";

const steps = [
  {
    number: "01",
    icon: <MapOutlined />,
    title: "Choose a community measure",
    description:
      "text here",
  },
  {
    number: "02",
    icon: <LayersOutlined />,
    title: "Add context to the map",
    description:
      "text here",
  },
  {
    number: "03",
    icon: <BarChart />,
    title: "Explore and share what you find",
    description:
      "text here",
  },
];

const features = [
  {
    icon: <Tune />,
    title: "Make the map yours",
    description:
      "Adjust map layers, switch basemaps, and add side-by-side maps to compare places or measures.",
  },
  {
    icon: <BarChart />,
    title: "Go beyond the map",
    description:
      "Use Data Analyzer to explore distributions and filter communities by indicator values.",
  },
  {
    icon: <FileDownloadOutlined />,
    title: "Take your work with you",
    description:
      "Review the data table, export rows as CSV, or capture a snapshot of your map view.",
  },
];

export const LandingPage: React.FC = () => (
  <main className={styles.page}>
    <header className={styles.header}>
      <a className={styles.brand} href="#top" aria-label="CCSVI home">
        <span className={styles.brandMark}>
          <PlaceOutlined />
        </span>
        <span>
          <strong>CCSVI</strong>
          <small>Hawaiʻi community explorer</small>
        </span>
      </a>
      <nav className={styles.nav} aria-label="Main navigation">
        <a href="#how-it-works">How it works</a>
        <a href="#features">What you can do</a>
        <Link className={styles.navCta} to="/map">
          Open the map <ArrowForward />
        </Link>
      </nav>
    </header>

    <section className={styles.hero} id="top">
      <div className={styles.heroCopy}>
        <div className={styles.eyebrow}>
          <span /> A Hawaiʻi-focused mapping tool
        </div>
        <h1>
          The Community Census and Spatial Visualization Index
        </h1>
        <p className={styles.heroText}>
          Bring community characteristics, climate hazards, and local resources into one place.
          Start with a map, follow your questions, and see what the data can tell you.
        </p>
        <div className={styles.heroActions}>
          <Link className={styles.primaryButton} to="/map">
            Start exploring <ArrowForward />
          </Link>
          <a className={styles.textLink} href="#how-it-works">
            Take a quick tour
          </a>
        </div>
        <div className={styles.heroNote}>
          <span className={styles.noteIcon}>
            <PlaceOutlined />
          </span>
          <span>
            <strong>Made for Hawaiʻi</strong>
            <br />
            Explore census block groups and Hawaiian Home Lands
          </span>
        </div>
      </div>

      <div
        className={styles.mapVisual}
        role="img"
        aria-label="Illustration of a community map with layered data"
      >
        <div className={styles.mapTopline}>
          <span>
            <i /> COMMUNITY VIEW
          </span>
          <span className={styles.mapBadge}>Hawaiʻi</span>
        </div>
        <div className={styles.mapCanvas}>
          <div className={`${styles.island} ${styles.islandOne}`} />
          <div className={`${styles.island} ${styles.islandTwo}`} />
          <div className={`${styles.island} ${styles.islandThree}`} />
          <div className={`${styles.island} ${styles.islandFour}`} />
          <div className={`${styles.island} ${styles.islandFive}`} />
          <div className={styles.mapGrid} />
          <span className={`${styles.mapPin} ${styles.pinOne}`} />
          <span className={`${styles.mapPin} ${styles.pinTwo}`} />
          <span className={`${styles.mapPin} ${styles.pinThree}`} />
          <div className={styles.mapTooltip}>
            <span /> Community indicators <b>+ layers</b>
          </div>
          <span className={styles.mapLabel}>KAUAʻI</span>
          <span className={styles.mapLabelMaui}>MAUI</span>
          <span className={styles.mapLabelHawaii}>HAWAIʻI</span>
        </div>
        <div className={styles.mapFooter}>
          <span>
            <i className={styles.legendHigh} /> Higher relative measure
          </span>
          <span>
            <i className={styles.legendLow} /> Lower relative measure
          </span>
          <span className={styles.scale}>— &nbsp; 20 mi</span>
        </div>
        <div className={styles.floatingCard}>
          <span className={styles.floatingIcon}>
            <LayersOutlined />
          </span>
          <span>
            <small>BUILD A VIEW</small>
            <strong>People + place + climate</strong>
          </span>
          <span className={styles.cardArrow}>
            <ArrowForward />
          </span>
        </div>
      </div>
      <div className={styles.heroGlow} />
    </section>

    <section className={styles.guide} id="how-it-works">
      <div className={styles.sectionHeading}>
        <span className={styles.sectionKicker}>A quick-start guide</span>
        <h2>
          Start with a question.
          <br />
          <em>Build a view around it.</em>
        </h2>
        <p>You don’t need a GIS background. Here’s a simple way to get started.</p>
      </div>
      <div className={styles.steps}>
        {steps.map((step) => (
          <article className={styles.step} key={step.number}>
            <div className={styles.stepTop}>
              <span className={styles.stepNumber}>{step.number}</span>
              <span className={styles.stepIcon}>{step.icon}</span>
            </div>
            <h3>{step.title}</h3>
            <p>{step.description}</p>
          </article>
        ))}
      </div>
    </section>

    <section className={styles.featureSection} id="features">
      <div className={styles.featureIntro}>
        <span className={styles.sectionKicker}>Your workspace</span>
        <h2>
          One map.
          <br />
          <em>Many ways to explore.</em>
        </h2>
        <p>Use a few tools or take a deeper look. You’re in control of the view.</p>
        <Link className={styles.featureLink} to="/map">
          Explore the dashboard <ArrowForward />
        </Link>
      </div>
      <div className={styles.featureList}>
        {features.map((feature, index) => (
          <article className={styles.feature} key={feature.title}>
            <span className={styles.featureIcon}>{feature.icon}</span>
            <div>
              <span className={styles.featureIndex}>0{index + 1}</span>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
            </div>
            <ArrowForward className={styles.featureArrow} />
          </article>
        ))}
      </div>
    </section>

    <section className={styles.cta}>
      <div className={styles.ctaPattern} />
      <div className={styles.ctaCopy}>
        <span className={styles.sectionKicker}>Ready when you are</span>
        <h2>
          Let’s explore
          <br />
          what’s happening <em>here.</em>
        </h2>
      </div>
      <Link className={styles.ctaButton} to="/map">
        Open the dashboard <ArrowForward />
      </Link>
    </section>

    <footer className={styles.footer}>
      <a className={styles.brand} href="#top">
        <span className={styles.brandMark}>
          <PlaceOutlined />
        </span>
        <span>
          <strong>CCSVI</strong>
          <small>Hawaiʻi community explorer</small>
        </span>
      </a>
      <span>Explore with curiosity. Interpret with care.</span>
    </footer>
  </main>
);
