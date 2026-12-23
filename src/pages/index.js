import React from "react";
import Layout from "../components/layout";
import Hero from "../components/Home/Hero";
import { ScrollMarquee } from "../components/motion/primitives";
import { Contact, Quote, Stats, Work, Writing } from "../components/Home/Sections";

const IndexPage = () => (
  <Layout>
    <Hero />
    <Stats />
    <Work />
    <Writing />
    <ScrollMarquee rows={["Retrieval · Evaluation · Agents · Latency · Cost", "RAG · Observability · TypeScript · Python · Postgres"]} />
    <Quote />
    <Contact />
  </Layout>
);

export default IndexPage;
